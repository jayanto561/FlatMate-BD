// Run only in a trusted environment using Application Default Credentials.
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
const [projectId, account, action] = process.argv.slice(2);
if (!projectId || !account || !["grant", "revoke"].includes(action)) {
  console.error(
    "Usage: npm run admin -- PROJECT_ID FIREBASE_AUTH_UID_OR_EMAIL grant|revoke",
  );
  process.exit(1);
}
initializeApp({ credential: applicationDefault(), projectId });
const auth = getAuth();
const user = account.includes("@")
  ? await auth.getUserByEmail(account)
  : await auth.getUser(account);
const claims = { ...user.customClaims };
if (action === "grant") claims.admin = true;
else delete claims.admin;
await auth.setCustomUserClaims(user.uid, claims);
console.log(
  `Admin claim ${action === "grant" ? "granted" : "revoked"} for ${user.email ?? user.uid}. Sign out and sign in again.`,
);
