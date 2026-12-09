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
  deleteDoc,
  deleteField,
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
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), "owner_properties", "alice-property"), {
      id: "alice-property",
      ownerUid: "alice",
      name: "Alice House",
      kind: "House",
      address: "Dhaka",
      description: "",
      contact: "",
      phone: "",
      email: "",
      updatedAt: serverTimestamp(),
    });
  });
});
const db = (uid) =>
  env
    .authenticatedContext(uid, uid === "admin" ? { admin: true } : {})
    .firestore();
const listing = () => ({
  propertyId: "alice-property",
  unitName: "Room 201",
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

test("owners can submit apartment details with whole-apartment pricing", async () => {
  const { changeRentalKind } = await import("../shared/src/matching.ts");
  const a = changeRentalKind(
    { ...listing(), authorRole: "Owner" },
    "apartment",
  );
  await assertSucceeds(setDoc(doc(db("alice"), "listings", "room"), a));
});
test("apartment schema rejects invalid dimensions, seat pricing and missing layout", async () => {
  const { changeRentalKind } = await import("../shared/src/matching.ts");
  const a = changeRentalKind(
    { ...listing(), authorRole: "Owner" },
    "apartment",
  );
  const ref = doc(db("alice"), "listings", "room");
  for (const extra of [
    { rentBasis: "seat" },
    { capacity: 2 },
    { seats: 2 },
    { apartment: null },
    { authorRole: "Student" },
    { type: "Roommate needed" },
  ])
    await assertFails(setDoc(ref, { ...a, ...extra }));
  for (const extra of [
    { rooms: 0 },
    { bedrooms: 4, rooms: 3 },
    { bathrooms: 0 },
    { balconies: -1 },
    { kitchens: 0 },
    { floor: 1.5 },
    { areaSqft: 0 },
    { livingRoom: "yes" },
    { unexpected: true },
  ])
    await assertFails(
      setDoc(ref, { ...a, apartment: { ...a.apartment, ...extra } }),
    );
});
test("legacy rooms remain writable and room records cannot contain apartment layouts", async () => {
  const l = listing();
  delete l.rentalKind;
  delete l.apartment;
  await assertSucceeds(setDoc(doc(db("alice"), "listings", "room"), l));
  const { emptyApartmentDetails } = await import("../shared/src/matching.ts");
  await assertFails(
    setDoc(doc(db("alice"), "listings", "room"), {
      ...listing(),
      apartment: emptyApartmentDetails(),
    }),
  );
});

test("approved apartments can be edited and returned to review without changing unit pricing", async () => {
  const { changeRentalKind } = await import("../shared/src/matching.ts");
  const a = changeRentalKind(
    { ...listing(), authorRole: "Owner" },
    "apartment",
  );
  const ref = doc(db("alice"), "listings", "room");
  await assertSucceeds(setDoc(ref, a));
  await assertSucceeds(
    updateDoc(doc(db("admin"), "listings", "room"), {
      status: "approved",
      rejectionReason: "",
      updatedAt: serverTimestamp(),
    }),
  );
  await assertSucceeds(
    setDoc(ref, {
      ...a,
      apartment: { ...a.apartment, balconies: 2 },
      rent: 20000,
      seats: 0,
      updatedAt: serverTimestamp(),
    }),
  );
});

test("room and apartment smoking policies are saved and editable per post", async () => {
  const { changeRentalKind } = await import("../shared/src/matching.ts");
  for (const kind of ["room", "apartment"]) {
    const l = changeRentalKind({ ...listing(), authorRole: "Owner" }, kind);
    for (const policy of ["any", "non-smoker", "outside-only", "smoker"]) {
      await assertSucceeds(
        setDoc(doc(db("alice"), "listings", "room"), {
          ...l,
          smokingRequirement: policy,
          updatedAt: serverTimestamp(),
        }),
      );
    }
  }
});
test("invalid smoking policies are rejected and legacy posts without a policy remain valid", async () => {
  const ref = doc(db("alice"), "listings", "room");
  const l = listing();
  delete l.smokingRequirement;
  await assertSucceeds(setDoc(ref, l));
  for (const policy of ["invalid", null, 42])
    await assertFails(setDoc(ref, { ...l, smokingRequirement: policy }));
});

test("owners can create multiple properties and only read or edit their own", async () => {
  const p = {
    id: "new-house",
    ownerUid: "bob",
    name: "Bob House",
    kind: "House",
    address: "Dhaka",
    description: "",
    contact: "",
    phone: "",
    email: "",
    updatedAt: serverTimestamp(),
  };
  await assertSucceeds(
    setDoc(doc(db("bob"), "owner_properties", "new-house"), p),
  );
  await assertSucceeds(getDoc(doc(db("bob"), "owner_properties", "new-house")));
  await assertFails(getDoc(doc(db("alice"), "owner_properties", "new-house")));
  await assertFails(
    updateDoc(doc(db("alice"), "owner_properties", "new-house"), {
      name: "Changed",
      updatedAt: serverTimestamp(),
    }),
  );
  await assertSucceeds(
    updateDoc(doc(db("bob"), "owner_properties", "new-house"), {
      name: "Bob Second Name",
      updatedAt: serverTimestamp(),
    }),
  );
  await assertFails(
    setDoc(doc(db("bob"), "owner_properties", "fake-house"), {
      ...p,
      id: "fake-house",
      ownerUid: "alice",
    }),
  );
  await assertFails(
    getDoc(
      doc(
        env.unauthenticatedContext().firestore(),
        "owner_properties",
        "alice-property",
      ),
    ),
  );
});
test("room and apartment posts can only link to properties owned by the author", async () => {
  const { changeRentalKind } = await import("../shared/src/matching.ts");
  const ref = doc(db("alice"), "listings", "room");
  const l = { ...listing(), authorRole: "Owner", occupancyStatus: "available" };
  await assertSucceeds(setDoc(ref, l));
  await assertFails(setDoc(ref, { ...l, propertyId: "missing-house" }));
  await env.withSecurityRulesDisabled(async (c) =>
    setDoc(doc(c.firestore(), "owner_properties", "bob-property"), {
      ownerUid: "bob",
    }),
  );
  await assertFails(setDoc(ref, { ...l, propertyId: "bob-property" }));
  await assertSucceeds(setDoc(ref, changeRentalKind(l, "apartment")));
});
test("occupancy statuses must agree with vacancies", async () => {
  const ref = doc(db("alice"), "listings", "room"),
    l = listing();
  await assertSucceeds(
    setDoc(ref, { ...l, seats: 0, occupancyStatus: "rented" }),
  );
  await assertSucceeds(
    setDoc(ref, { ...l, seats: 0, occupancyStatus: "unavailable" }),
  );
  await assertFails(setDoc(ref, { ...l, seats: 1, occupancyStatus: "rented" }));
  await assertFails(
    setDoc(ref, { ...l, seats: 0, occupancyStatus: "available" }),
  );
  await assertFails(setDoc(ref, { ...l, occupancyStatus: "invalid" }));
});

test("incomplete imported posts cannot be approved and their original source is immutable for owners", async () => {
  const { changeRentalKind } = await import("../shared/src/matching.ts");
  const imported = {
    ...changeRentalKind({ ...listing(), authorRole: "Owner" }, "apartment"),
    needsCompletion: true,
    importSource: {
      file: "test.csv",
      rowId: "row-1",
      raw: { title: "Original" },
    },
  };
  await env.withSecurityRulesDisabled(async (c) =>
    setDoc(doc(c.firestore(), "listings", "room"), imported),
  );
  await assertFails(
    updateDoc(doc(db("admin"), "listings", "room"), {
      status: "approved",
      rejectionReason: "",
      updatedAt: serverTimestamp(),
    }),
  );
  await assertSucceeds(
    setDoc(doc(db("alice"), "listings", "room"), {
      ...imported,
      needsCompletion: false,
      updatedAt: serverTimestamp(),
    }),
  );
  const { deleteField } = await import("firebase/firestore");
  await assertSucceeds(
    updateDoc(doc(db("admin"), "listings", "room"), {
      importSource: deleteField(),
      status: "approved",
      rejectionReason: "",
      updatedAt: serverTimestamp(),
    }),
  );
  await assertFails(
    setDoc(doc(db("alice"), "listings", "room"), {
      ...imported,
      importSource: { file: "changed.csv" },
      updatedAt: serverTimestamp(),
    }),
  );
});

test("apartments with explicitly unspecified optional details can be approved with private source retention", async () => {
  const { changeRentalKind } = await import("../shared/src/matching.ts");
  const { writeBatch, deleteField } = await import("firebase/firestore");
  const a = {
    ...changeRentalKind({ ...listing(), authorRole: "Owner" }, "apartment"),
    needsCompletion: true,
    utilities: null,
    availableFrom: "",
    apartment: {
      rooms: null,
      bedrooms: 3,
      bathrooms: null,
      balconies: null,
      kitchens: null,
      floor: 5,
      areaSqft: null,
      livingRoom: null,
      diningRoom: null,
    },
    importSource: { rowId: "source-1", raw: { title: "Provided title" } },
  };
  await env.withSecurityRulesDisabled(async (c) =>
    setDoc(doc(c.firestore(), "listings", "room"), a),
  );
  const adminDb = db("admin"),
    batch = writeBatch(adminDb);
  batch.set(doc(adminDb, "listing_import_sources", "room"), {
    ownerUid: "alice",
    source: a.importSource,
    archivedAt: serverTimestamp(),
  });
  batch.update(doc(adminDb, "listings", "room"), {
    status: "approved",
    needsCompletion: false,
    importSource: deleteField(),
    updatedAt: serverTimestamp(),
  });
  await assertSucceeds(batch.commit());
  await assertSucceeds(
    getDoc(doc(env.unauthenticatedContext().firestore(), "listings", "room")),
  );
  await assertFails(
    getDoc(
      doc(
        env.unauthenticatedContext().firestore(),
        "listing_import_sources",
        "room",
      ),
    ),
  );
  await assertSucceeds(
    getDoc(doc(db("alice"), "listing_import_sources", "room")),
  );
});

test("unsupported listing categories cannot be created or approved", async () => {
  const retired = { ...listing(), type: "Retired category" };
  await assertFails(setDoc(doc(db("alice"), "listings", "room"), retired));
  await env.withSecurityRulesDisabled(async (c) =>
    setDoc(doc(c.firestore(), "listings", "room"), retired),
  );
  await assertFails(
    updateDoc(doc(db("admin"), "listings", "room"), {
      status: "approved",
      needsCompletion: false,
      rejectionReason: "",
      updatedAt: serverTimestamp(),
    }),
  );
});

// ---- Phase 5: conversations, messages, seat requests, blocks ----
test("participants can read threads; outsiders cannot", async () => {
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), "conversations", "c1"), {
      listingId: "room",
      listingTitle: "Room",
      participants: ["alice", "bob"],
      participantNames: { alice: "Alice", bob: "Bob" },
      lastMessageText: "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
  await assertSucceeds(getDoc(doc(db("bob"), "conversations", "c1")));
  await assertFails(getDoc(doc(db("carol"), "conversations", "c1")));
});

test("clients cannot write messages directly; the sendMessage callable does it with checks and limits", async () => {
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), "conversations", "c2"), {
      listingId: "room",
      listingTitle: "Room",
      participants: ["alice", "bob"],
      participantNames: { alice: "Alice", bob: "Bob" },
      lastMessageText: "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
  const ok = {
    senderUid: "bob",
    text: "Is it free in May?",
    createdAt: serverTimestamp(),
  };
  await assertFails(
    setDoc(doc(collection(db("bob"), "conversations", "c2", "messages")), ok),
  );
  await assertFails(
    setDoc(doc(collection(db("carol"), "conversations", "c2", "messages")), {
      ...ok,
      senderUid: "carol",
    }),
  );
  await assertFails(
    updateDoc(doc(db("bob"), "conversations", "c2"), {
      lastMessageText: "hi",
      updatedAt: serverTimestamp(),
    }),
  );
});

test("clients cannot open threads directly, so blocks and limits cannot be skipped", async () => {
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), "blocks", "bob_alice"), {
      blockerUid: "bob",
      blockedUid: "alice",
      createdAt: serverTimestamp(),
    });
  });
  const newThread = (uid) => ({
    listingId: "room",
    listingTitle: "Room",
    participants: ["alice", uid],
    participantNames: { alice: "Alice", [uid]: "X" },
    lastMessageText: "",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await assertFails(
    setDoc(
      doc(db("alice"), "conversations", "blocked-thread"),
      newThread("bob"),
    ),
  );
  await assertFails(
    setDoc(
      doc(db("carol"), "conversations", "open-thread"),
      newThread("carol"),
    ),
  );
});

test("clients cannot create seat requests; the requestSeat callable does it; requesters may cancel their own pending request", async () => {
  const request = (uid) => ({
    id: "req1",
    listingId: "room",
    listingTitle: "Room",
    requesterUid: uid,
    requesterName: "Student",
    ownerUid: "alice",
    seats: 1,
    status: "pending",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await assertFails(
    setDoc(doc(db("bob"), "seatRequests", "req1"), request("bob")),
  );
  await assertFails(
    setDoc(doc(db("carol"), "seatRequests", "req1"), request("bob")),
  );
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), "seatRequests", "req1"), request("bob"));
  });
  await assertFails(
    setDoc(
      doc(db("alice"), "seatRequests", "req1"),
      { status: "accepted", updatedAt: serverTimestamp() },
      { merge: true },
    ),
  );
  await assertSucceeds(
    updateDoc(doc(db("bob"), "seatRequests", "req1"), {
      status: "cancelled",
      updatedAt: serverTimestamp(),
    }),
  );
});

// ---- Phase 6: reports, identity review, public badge ----
test("reports are admin-only to read and cannot be created from the client", async () => {
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), "reports", "r1"), {
      reporterUid: "bob",
      targetType: "listing",
      targetId: "room",
      reason: "scam",
      details: "",
      status: "open",
      createdAt: serverTimestamp(),
    });
  });
  await assertFails(getDoc(doc(db("bob"), "reports", "r1")));
  await assertSucceeds(getDoc(doc(db("admin"), "reports", "r1")));
  await assertFails(
    setDoc(doc(db("bob"), "reports", "r2"), {
      reporterUid: "bob",
      targetType: "listing",
      targetId: "room",
      reason: "scam",
      details: "",
      status: "open",
      createdAt: serverTimestamp(),
    }),
  );
  await assertSucceeds(
    updateDoc(doc(db("admin"), "reports", "r1"), {
      status: "resolved",
      resolverUid: "admin",
      resolutionNote: "removed",
      resolvedAt: serverTimestamp(),
    }),
  );
});

test("identity status is readable by its owner, writable only by an admin decision, and the badge is public", async () => {
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), "identityVerifications", "bob"), {
      uid: "bob",
      status: "pending",
      storagePath: "idVerifications/bob/x.jpg",
      reason: "",
      reviewerUid: null,
      reviewedAt: null,
    });
    await setDoc(doc(c.firestore(), "verifiedUsers", "alice"), {
      verifiedAt: serverTimestamp(),
    });
  });
  await assertSucceeds(getDoc(doc(db("bob"), "identityVerifications", "bob")));
  await assertFails(getDoc(doc(db("carol"), "identityVerifications", "bob")));
  await assertFails(
    updateDoc(doc(db("bob"), "identityVerifications", "bob"), {
      status: "verified",
    }),
  );
  await assertFails(
    updateDoc(doc(db("admin"), "identityVerifications", "bob"), {
      status: "verified",
      reviewerUid: "someone-else",
      reviewedAt: serverTimestamp(),
      storagePath: deleteField(),
    }),
  );
  await assertSucceeds(
    updateDoc(doc(db("admin"), "identityVerifications", "bob"), {
      status: "verified",
      reviewerUid: "admin",
      reviewedAt: serverTimestamp(),
      storagePath: deleteField(),
    }),
  );
  await assertSucceeds(getDoc(doc(db("carol"), "verifiedUsers", "alice")));
  await assertFails(
    setDoc(doc(db("alice"), "verifiedUsers", "alice"), {
      verifiedAt: serverTimestamp(),
    }),
  );
});

// ---- Phase 7: notifications ----
test("notifications: recipients read and mark read; nobody else or clients can create", async () => {
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), "notifications", "n1"), {
      recipientUid: "alice",
      kind: "message",
      title: "New message",
      body: "You have a new message.",
      link: "/messages/x",
      read: false,
      createdAt: serverTimestamp(),
    });
  });
  await assertSucceeds(getDoc(doc(db("alice"), "notifications", "n1")));
  await assertFails(getDoc(doc(db("bob"), "notifications", "n1")));
  await assertFails(
    setDoc(doc(db("alice"), "notifications", "n2"), {
      recipientUid: "alice",
      read: false,
      createdAt: serverTimestamp(),
    }),
  );
  await assertFails(
    updateDoc(doc(db("alice"), "notifications", "n1"), { title: "changed" }),
  );
  await assertSucceeds(
    updateDoc(doc(db("alice"), "notifications", "n1"), { read: true }),
  );
});

test("push tokens: a user saves and reads only their own browser token", async () => {
  const mine = () => ({
    uid: "alice",
    token: "tok-a",
    createdAt: serverTimestamp(),
  });
  await assertSucceeds(setDoc(doc(db("alice"), "pushTokens", "tok-a"), mine()));
  await assertSucceeds(getDoc(doc(db("alice"), "pushTokens", "tok-a")));
  await assertFails(getDoc(doc(db("bob"), "pushTokens", "tok-a")));
  // Not for someone else, not under a different id, no extra fields.
  await assertFails(
    setDoc(doc(db("bob"), "pushTokens", "tok-b"), {
      ...mine(),
      token: "tok-b",
    }),
  );
  await assertFails(setDoc(doc(db("alice"), "pushTokens", "other-id"), mine()));
  await assertFails(
    setDoc(doc(db("alice"), "pushTokens", "tok-a"), { ...mine(), admin: true }),
  );
  await assertFails(deleteDoc(doc(db("bob"), "pushTokens", "tok-a")));
  await assertSucceeds(deleteDoc(doc(db("alice"), "pushTokens", "tok-a")));
});

// ---- Phase 8: universities ----
test("universities are public to read; only admins write, inside Bangladesh bounds", async () => {
  const uni = {
    id: "uni-x",
    name: "Test University",
    shortName: "TU",
    lat: 23.8,
    lng: 90.4,
    updatedAt: serverTimestamp(),
  };
  await assertSucceeds(getDoc(doc(db("nobody"), "universities", "uni-x")));
  await assertFails(setDoc(doc(db("alice"), "universities", "uni-x"), uni));
  await assertSucceeds(setDoc(doc(db("admin"), "universities", "uni-x"), uni));
  await assertFails(
    setDoc(doc(db("admin"), "universities", "uni-y"), {
      ...uni,
      id: "uni-y",
      lat: 51.5,
    }),
  );
});

// ---- Emulator flow: checking for a thread or block that does not exist yet must not error ----
test("reading a missing conversation or block returns nothing instead of an evaluation error", async () => {
  await assertSucceeds(getDoc(doc(db("bob"), "conversations", "not-yet")));
  await assertSucceeds(getDoc(doc(db("bob"), "blocks", "bob_alice")));
});

// ---- Targeted hardening checks ----
test("blocks: rejects self-blocking and empty blockedUid while allowing valid blocks", async () => {
  await assertFails(
    setDoc(doc(db("alice"), "blocks", "alice_alice"), {
      blockerUid: "alice",
      blockedUid: "alice",
      createdAt: serverTimestamp(),
    }),
  );
  await assertFails(
    setDoc(doc(db("alice"), "blocks", "alice_"), {
      blockerUid: "alice",
      blockedUid: "",
      createdAt: serverTimestamp(),
    }),
  );
  await assertSucceeds(
    setDoc(doc(db("alice"), "blocks", "alice_bob"), {
      blockerUid: "alice",
      blockedUid: "bob",
      createdAt: serverTimestamp(),
    }),
  );
});

test("identityVerifications: admin review can delete storagePath but cannot alter it to another path", async () => {
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), "identityVerifications", "alice"), {
      uid: "alice",
      storagePath: "idVerifications/alice/id.jpg",
      status: "pending",
      submittedAt: serverTimestamp(),
    });
  });
  await assertFails(
    updateDoc(doc(db("admin"), "identityVerifications", "alice"), {
      status: "verified",
      reason: "",
      reviewerUid: "admin",
      reviewedAt: serverTimestamp(),
      storagePath: "idVerifications/other/hijack.jpg",
    }),
  );
  await assertSucceeds(
    updateDoc(doc(db("admin"), "identityVerifications", "alice"), {
      status: "verified",
      reason: "",
      reviewerUid: "admin",
      reviewedAt: serverTimestamp(),
      storagePath: deleteField(),
    }),
  );
});

test("listings: rejects more than 8 photos", async () => {
  await assertFails(
    setDoc(doc(db("alice"), "listings", "room"), {
      ...listing(),
      photos: Array.from({ length: 9 }, (_, i) => `https://example.test/${i}.jpg`),
    }),
  );
});

test("requests: allows valid area/budget and rejects negative budget or oversized area", async () => {
  const base = {
    type: "room",
    description: "Looking for a quiet room",
    area: "Dhanmondi",
    budget: 8000,
    requesterUid: "alice",
    requesterName: "Alice",
    requesterEmail: "alice@example.test",
    createdAt: serverTimestamp(),
  };
  await assertSucceeds(setDoc(doc(db("alice"), "requests", "req1"), base));
  await assertFails(
    setDoc(doc(db("alice"), "requests", "req2"), { ...base, budget: -100 }),
  );
  await assertFails(
    setDoc(doc(db("alice"), "requests", "req3"), {
      ...base,
      area: "a".repeat(121),
    }),
  );
});

test("server-only collections (rateLimits, aiUsage) deny all client and admin reads/writes", async () => {
  await assertFails(getDoc(doc(db("alice"), "rateLimits", "alice_msg_2026-12-09")));
  await assertFails(getDoc(doc(db("admin"), "aiUsage", "alice_2026-12-09")));
  await assertFails(
    setDoc(doc(db("alice"), "aiUsage", "alice_2026-12-09"), { count: 0 }),
  );
});
