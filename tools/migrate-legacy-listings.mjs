/**
 * Adds the phase 1-8 optional fields to existing listings.
 *
 *   node migrate-legacy-listings.mjs --project demo-flatmate-bd            # dry run (default)
 *   node migrate-legacy-listings.mjs --project my-project --apply          # writes changes
 *
 * Uses Application Default Credentials, or FIRESTORE_EMULATOR_HOST for the emulator.
 * Dry run is the default. Nothing is written unless --apply is passed.
 */
import { initializeApp, applicationDefault, cert } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { planListingMigration } from "./migration/plan.mjs";

const args = new Set(process.argv.slice(2));
const projectIdx = process.argv.indexOf("--project");
const projectId =
  projectIdx > -1 ? process.argv[projectIdx + 1] : process.env.GCLOUD_PROJECT;
if (!projectId) {
  console.error("Pass --project <id> (or set GCLOUD_PROJECT).");
  process.exit(1);
}
const apply = args.has("--apply");

initializeApp({
  credential: process.env.FIRESTORE_EMULATOR_HOST
    ? undefined
    : applicationDefault(),
  projectId,
});
const db = getFirestore();

const snap = await db.collection("listings").get();
const plans = [];
let skipped = 0;
for (const doc of snap.docs) {
  const { patch, skipped: why } = planListingMigration(doc.data());
  if (why) {
    skipped++;
    console.log(`SKIP ${doc.id}: ${why}`);
    continue;
  }
  if (Object.keys(patch).length) plans.push({ id: doc.id, patch });
}

console.log(
  `${apply ? "APPLYING" : "DRY RUN"}: ${snap.size} listings, ${plans.length} to update, ${skipped} skipped.`,
);
for (const p of plans.slice(0, 20))
  console.log(`  ${p.id}: ${Object.keys(p.patch).join(", ")}`);
if (plans.length > 20) console.log(`  ...and ${plans.length - 20} more`);

if (!apply) {
  console.log("No changes written. Re-run with --apply to write.");
  process.exit(0);
}

const BATCH = 400;
for (let i = 0; i < plans.length; i += BATCH) {
  const batch = db.batch();
  for (const p of plans.slice(i, i + BATCH)) {
    batch.update(db.collection("listings").doc(p.id), {
      ...p.patch,
      migratedAt: FieldValue.serverTimestamp(),
    });
  }
  await batch.commit();
  console.log(
    `committed ${Math.min(i + BATCH, plans.length)} / ${plans.length}`,
  );
}
console.log("Done. Run the script again to confirm nothing is left to update.");
