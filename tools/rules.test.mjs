import { before, after, beforeEach, test } from "node:test";
import { readFile } from "node:fs/promises";
import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} from "@firebase/rules-unit-testing";
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  collection,
  getDocs,
  query,
  where,
  serverTimestamp,
} from "firebase/firestore";
import {
  emptyMatchListing,
  emptyMatchProfile,
} from "../shared/src/matching.ts";
let env;
before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-flatmate-bd",
    firestore: {
      rules: await readFile(
        new URL("../firestore.rules", import.meta.url),
        "utf8",
      ),
    },
  });
});
after(async () => {
  await env?.cleanup();
});
beforeEach(async () => {
  await env.clearFirestore();
});
const db = (uid) =>
  env
    .authenticatedContext(uid, uid === "admin" ? { admin: true } : {})
    .firestore();
const listing = () => ({
  ...emptyMatchListing(),
  id: "room",
  title: "Test room",
  area: "Dhaka",
  description: "Test",
  authorUid: "alice",
  authorName: "Alice",
  availableFrom: "2026-01-01",
  matchingVersion: 1,
  updatedAt: serverTimestamp(),
});
async function seed() {
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), "listings", "room"), listing());
  });
}
test("users can save/read only their own private profile", async () => {
  const ref = doc(db("alice"), "matching_profiles", "alice");
  await assertSucceeds(
    setDoc(ref, {
      ...emptyMatchProfile(),
      area: "Dhaka",
      updatedAt: serverTimestamp(),
    }),
  );
  await assertSucceeds(getDoc(ref));
  await assertFails(getDoc(doc(db("bob"), "matching_profiles", "alice")));
  await assertFails(getDoc(doc(db("admin"), "matching_profiles", "alice")));
});
test("invalid budgets and unexpected profile fields are rejected", async () => {
  const ref = doc(db("alice"), "matching_profiles", "alice"),
    p = { ...emptyMatchProfile(), area: "Dhaka", updatedAt: serverTimestamp() };
  await assertFails(setDoc(ref, { ...p, minBudget: 9000, maxBudget: 8000 }));
  await assertFails(setDoc(ref, { ...p, role: "admin" }));
});
test("authors create pending listings and cannot self approve or impersonate", async () => {
  const ref = doc(db("alice"), "listings", "room");
  await assertSucceeds(setDoc(ref, listing()));
  await assertFails(
    updateDoc(ref, { status: "approved", updatedAt: serverTimestamp() }),
  );
  await assertFails(
    setDoc(doc(db("bob"), "listings", "room2"), { ...listing(), id: "room2" }),
  );
});
test("invalid capacity, dates and injected fields are rejected", async () => {
  const ref = doc(db("alice"), "listings", "room");
  await assertFails(setDoc(ref, { ...listing(), seats: 3, capacity: 1 }));
  await assertFails(
    setDoc(ref, { ...listing(), availableUntil: "2025-01-01" }),
  );
  await assertFails(
    setDoc(ref, { ...listing(), privateEmail: "hidden@example.test" }),
  );
});
test("another user cannot edit or read pending listings", async () => {
  await seed();
  await assertFails(
    updateDoc(doc(db("bob"), "listings", "room"), { title: "Changed" }),
  );
  await assertFails(getDoc(doc(db("bob"), "listings", "room")));
  await assertSucceeds(getDoc(doc(db("alice"), "listings", "room")));
});
test("admin approval publishes; anonymous queries must select approved", async () => {
  await seed();
  const anon = env.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(anon, "listings", "room")));
  await assertSucceeds(
    updateDoc(doc(db("admin"), "listings", "room"), {
      status: "approved",
      rejectionReason: "",
      updatedAt: serverTimestamp(),
    }),
  );
  await assertSucceeds(getDoc(doc(anon, "listings", "room")));
  await assertSucceeds(
    getDocs(
      query(collection(anon, "listings"), where("status", "==", "approved")),
    ),
  );
  await assertFails(getDocs(collection(anon, "listings")));
});
test("author edits return approved listings to pending", async () => {
  await seed();
  await assertSucceeds(
    updateDoc(doc(db("admin"), "listings", "room"), {
      status: "approved",
      rejectionReason: "",
      updatedAt: serverTimestamp(),
    }),
  );
  await assertFails(
    updateDoc(doc(db("alice"), "listings", "room"), {
      title: "Changed",
      updatedAt: serverTimestamp(),
    }),
  );
  await assertSucceeds(
    setDoc(doc(db("alice"), "listings", "room"), {
      ...listing(),
      title: "Changed",
    }),
  );
});
test("rejections require a reason", async () => {
  await seed();
  const ref = doc(db("admin"), "listings", "room");
  await assertFails(
    updateDoc(ref, {
      status: "rejected",
      rejectionReason: "",
      updatedAt: serverTimestamp(),
    }),
  );
  await assertSucceeds(
    updateDoc(ref, {
      status: "rejected",
      rejectionReason: "Confirm dates",
      updatedAt: serverTimestamp(),
    }),
  );
});
test("profile labels cannot grant admin access or overwrite other accounts", async () => {
  const a = {
    uid: "alice",
    displayName: "Alice",
    email: "a@example.test",
    photoURL: "",
    provider: "google.com",
    status: "active",
    role: "client",
    createdAt: serverTimestamp(),
    lastLoginAt: serverTimestamp(),
  };
  await assertSucceeds(setDoc(doc(db("alice"), "client_users", "alice"), a));
  await assertFails(
    updateDoc(doc(db("alice"), "client_users", "alice"), { role: "admin" }),
  );
  await assertFails(
    setDoc(doc(db("alice"), "admin_users", "alice"), { ...a, role: "admin" }),
  );
  await assertFails(getDoc(doc(db("bob"), "client_users", "alice")));
  await assertFails(
    updateDoc(doc(db("bob"), "client_users", "alice"), { status: "suspended" }),
  );
});
test("suspended users cannot publish or save preferences", async () => {
  await env.withSecurityRulesDisabled(async (c) =>
    setDoc(doc(c.firestore(), "client_users", "alice"), {
      status: "suspended",
    }),
  );
  await assertFails(setDoc(doc(db("alice"), "listings", "room"), listing()));
  await assertFails(
    setDoc(doc(db("alice"), "matching_profiles", "alice"), {
      ...emptyMatchProfile(),
      area: "Dhaka",
      updatedAt: serverTimestamp(),
    }),
  );
});

test("approval and its audit record commit atomically; audit history is immutable", async () => {
  const { writeBatch } = await import("firebase/firestore");
  await seed();
  const adminDb = db("admin"),
    batch = writeBatch(adminDb);
  batch.update(doc(adminDb, "listings", "room"), {
    status: "approved",
    rejectionReason: "",
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(adminDb, "listing_reviews", "review"), {
    listingId: "room",
    status: "approved",
    reason: "",
    reviewerUid: "admin",
    reviewedAt: serverTimestamp(),
  });
  await assertSucceeds(batch.commit());
  await assertFails(
    updateDoc(doc(adminDb, "listing_reviews", "review"), { reason: "Changed" }),
  );
  await assertFails(getDoc(doc(db("alice"), "listing_reviews", "review")));
});

test("a forged admin profile label does not authorize moderation", async () => {
  await seed();
  await env.withSecurityRulesDisabled(async (c) =>
    setDoc(doc(c.firestore(), "admin_users", "bob"), {
      role: "admin",
      status: "active",
    }),
  );
  await assertFails(
    updateDoc(doc(db("bob"), "listings", "room"), {
      status: "approved",
      rejectionReason: "",
      updatedAt: serverTimestamp(),
    }),
  );
});
