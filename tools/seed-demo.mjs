#!/usr/bin/env node
// Emulator-only deterministic lab fixture loader. Never points at a hosted Firebase project.
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { initializeApp, getApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { encodeGeohash } from "../shared/src/geo/geohash.ts";
import {
  geohashCoverForRadius,
  geohashRange,
} from "../shared/src/geo/geoCover.ts";
import { haversineKm } from "../shared/src/geo/distance.ts";
import { rankListings } from "../shared/src/matching.ts";

const PROJECT = "demo-flatmate-bd";
const PASSWORD = "FlatMateDemo-2027";
const mode = process.argv[2];
const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const input = resolve(
  ROOT,
  process.argv[3] ?? ".demo-data/final-lab-demo.json",
);
const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST;
const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST;
const storageHost = process.env.FIREBASE_STORAGE_EMULATOR_HOST;

function guard() {
  if (mode === "dry-run") return;
  const id =
    process.env.GCLOUD_PROJECT ??
    process.env.FIREBASE_PROJECT ??
    process.env.FIREBASE_CONFIG;
  if (process.env.FIREBASE_CONFIG) {
    try {
      if (JSON.parse(process.env.FIREBASE_CONFIG).projectId !== PROJECT)
        throw new Error("Wrong Firebase project.");
    } catch (e) {
      if (e instanceof SyntaxError)
        throw new Error("Invalid FIREBASE_CONFIG; refusing to continue.");
      throw e;
    }
  }
  if (id && id !== PROJECT && id !== JSON.stringify({ projectId: PROJECT }))
    throw new Error(`Refusing project ${id}; expected ${PROJECT}.`);
  for (const [name, value] of [
    ["Auth", authHost],
    ["Firestore", firestoreHost],
    ["Storage", storageHost],
  ]) {
    if (!value || !/^127\.0\.0\.1:|^localhost:/.test(value))
      throw new Error(
        `${name} emulator is not configured at localhost; refusing all writes.`,
      );
  }
  if (!["seed", "clean", "verify"].includes(mode))
    throw new Error(
      "Usage: node tools/seed-demo.mjs dry-run|seed|verify|clean [fixture.json]",
    );
}

guard();
if (mode === "dry-run") {
  const fixture = JSON.parse(await readFile(input, "utf8"));
  if (
    fixture.synthetic !== true ||
    fixture.demoVersion !== 1 ||
    fixture.profiles?.length !== 10 ||
    fixture.owners?.length !== 5 ||
    fixture.listings?.length !== 30
  )
    throw new Error(
      "Fixture shape/count validation failed; no data will be written.",
    );
  console.log(
    `DRY RUN only: ${fixture.profiles.length} clients, ${fixture.owners.length} owners, 1 emulator administrator, ${fixture.listings.length} listings, ${fixture.universities.length} universities. Target project: ${PROJECT}; no Firebase connection or writes.`,
  );
  process.exit(0);
}
if (!getApps().length)
  initializeApp({
    projectId: PROJECT,
    storageBucket: `${PROJECT}.appspot.com`,
  });
const auth = getAuth();
const db = getFirestore();
const bucket = getStorage().bucket();
const stamp = Timestamp.fromDate(new Date("2026-12-11T06:00:00.000Z"));

const clientIds = Array.from(
  { length: 10 },
  (_, i) => `demo-client-${String(i + 1).padStart(2, "0")}`,
);
const ownerIds = Array.from(
  { length: 5 },
  (_, i) => `demo-owner-${String(i + 1).padStart(2, "0")}`,
);
const adminId = "demo-admin-final-lab";
const authIds = [...clientIds, ...ownerIds, adminId];
const cleanupIds = {
  client_users: clientIds,
  owner_users: ownerIds,
  admin_users: [adminId],
  matching_profiles: clientIds,
  owner_properties: Array.from(
    { length: 5 },
    (_, i) => `demo-property-${String(i + 1).padStart(2, "0")}`,
  ),
  listings: Array.from(
    { length: 30 },
    (_, i) => `demo-listing-${String(i + 1).padStart(2, "0")}`,
  ),
  listing_reviews: [
    ...Array.from(
      { length: 30 },
      (_, i) => `demo-review-${String(i + 1).padStart(2, "0")}`,
    ),
    "demo-review-edit-reapprove",
    "demo-review-edit-reapprove-2",
  ],
  universities: [],
  demoFixtureManifests: ["demo-final-lab"],
  seatRequests: [
    "demo-seat-pending",
    "demo-seat-accepted",
    "demo-seat-declined",
    "demo-seat-released",
  ],
  conversations: [
    "demo-listing-01__demo-client-01",
    "demo-listing-02__demo-client-02",
  ],
  notifications: [
    "demo-notice-unread",
    "demo-notice-read",
    "demo-notice-decision",
  ],
  reports: ["demo-report-listing", "demo-report-user"],
  identityVerifications: ["demo-client-01"],
  verifiedUsers: ["demo-owner-02"],
  blocks: ["demo-client-03_demo-owner-03"],
  requests: ["demo-request-01"],
};

async function getFixture() {
  try {
    return JSON.parse(await readFile(input, "utf8"));
  } catch (e) {
    throw new Error(
      `Fixture not found. Run: python3 scripts/generate_matching_data.py --lab-demo --output ${input}`,
    );
  }
}

async function clean() {
  // Target only this fixture's deterministic prefixes/IDs; never clear a project or whole collection.
  const manifestRef = db
    .collection("demoFixtureManifests")
    .doc("demo-final-lab");
  const manifest = await manifestRef.get();
  const demoUid = (uid) => authIds.includes(uid);
  const [
    allListings,
    allProperties,
    allRequests,
    allReviews,
    allReports,
    allBlocks,
    allVerifications,
    allBadges,
    allRoomRequests,
  ] = await Promise.all([
    db.collection("listings").get(),
    db.collection("owner_properties").get(),
    db.collection("seatRequests").get(),
    db.collection("listing_reviews").get(),
    db.collection("reports").get(),
    db.collection("blocks").get(),
    db.collection("identityVerifications").get(),
    db.collection("verifiedUsers").get(),
    db.collection("requests").get(),
  ]);
  const demoListings = allListings.docs.filter(
    (d) => d.id.startsWith("demo-listing-") || demoUid(d.get("authorUid")),
  );
  const demoListingIds = new Set(demoListings.map((d) => d.id));
  // Callable-created threads and notification triggers use random child/document IDs.
  // Scope them to these synthetic UIDs and listing IDs so cleanup remains targeted.
  const threads = await db.collection("conversations").get();
  for (const thread of threads.docs) {
    const participants = thread.get("participants") ?? [];
    if (
      !demoListingIds.has(thread.get("listingId")) ||
      !participants.some(demoUid)
    )
      continue;
    const messages = await thread.ref.collection("messages").get();
    for (const message of messages.docs) await message.ref.delete();
    await thread.ref.delete();
  }
  const allNotices = await db.collection("notifications").get();
  for (const notice of allNotices.docs)
    if (authIds.includes(notice.get("recipientUid"))) await notice.ref.delete();
  const dynamicRefs = [
    ...allListings.docs
      .filter((d) => demoListings.includes(d))
      .map((d) => d.ref),
    ...allProperties.docs
      .filter(
        (d) => d.id.startsWith("demo-property-") || demoUid(d.get("ownerUid")),
      )
      .map((d) => d.ref),
    ...allRequests.docs
      .filter(
        (d) =>
          demoListingIds.has(d.get("listingId")) ||
          demoUid(d.get("ownerUid")) ||
          demoUid(d.get("requesterUid")),
      )
      .map((d) => d.ref),
    ...allReviews.docs
      .filter((d) => demoListingIds.has(d.get("listingId")))
      .map((d) => d.ref),
    ...allReports.docs
      .filter((d) => demoUid(d.get("reporterUid")))
      .map((d) => d.ref),
    ...allBlocks.docs
      .filter((d) => demoUid(d.get("blockerUid")))
      .map((d) => d.ref),
    ...allVerifications.docs.filter((d) => demoUid(d.id)).map((d) => d.ref),
    ...allBadges.docs.filter((d) => demoUid(d.id)).map((d) => d.ref),
    ...allRoomRequests.docs
      .filter((d) => demoUid(d.get("requesterUid")))
      .map((d) => d.ref),
  ];
  for (const ref of dynamicRefs) await ref.delete();
  for (const id of authIds) {
    try {
      await auth.deleteUser(id);
    } catch (e) {
      if (e.code !== "auth/user-not-found") throw e;
    }
  }
  for (const [name, ids] of Object.entries(cleanupIds)) {
    const batch = db.batch();
    for (const id of ids) batch.delete(db.collection(name).doc(id));
    await batch.commit();
  }
  for (const id of manifest.get("insertedUniversities") ?? [])
    await db.collection("universities").doc(id).delete();
  for (const uid of [...clientIds, ...ownerIds]) {
    const [files] = await bucket.getFiles({
      prefix: `idVerifications/${uid}/`,
    });
    await Promise.all(
      files.map((file) => file.delete({ ignoreNotFound: true })),
    );
  }
  console.log(
    "Removed only deterministic DEMO users and fixture records from the local emulator.",
  );
}

async function verify() {
  const fixture = await getFixture();
  for (const id of authIds) await auth.getUser(id);
  const adminUser = await auth.getUser(adminId);
  if (adminUser.customClaims?.admin !== true)
    throw new Error("Demo admin custom claim missing.");
  const [
    clientDocs,
    ownerDocs,
    properties,
    listingDocs,
    universityDocs,
    requestDocs,
  ] = await Promise.all([
    db.collection("client_users").get(),
    db.collection("owner_users").get(),
    db.collection("owner_properties").get(),
    db.collection("listings").get(),
    db.collection("universities").get(),
    db.collection("seatRequests").get(),
  ]);
  for (const id of clientIds) {
    if (
      !clientDocs.docs.some((d) => d.id === id) ||
      !(await db.collection("matching_profiles").doc(id).get()).exists
    )
      throw new Error(`Client profile/Auth relationship missing for ${id}.`);
  }
  for (const id of ownerIds)
    if (!ownerDocs.docs.some((d) => d.id === id))
      throw new Error(`Owner profile missing for ${id}.`);
  for (const listing of fixture.listings) {
    const saved = listingDocs.docs.find((d) => d.id === listing.id);
    if (
      !saved ||
      saved.get("geohash") !==
        encodeGeohash(saved.get("location").lat, saved.get("location").lng, 6)
    )
      throw new Error(`Listing/geohash invalid: ${listing.id}.`);
    const property = await db
      .collection("owner_properties")
      .doc(saved.get("propertyId"))
      .get();
    if (!property.exists || property.get("ownerUid") !== saved.get("authorUid"))
      throw new Error(
        `Owner/property/listing relationship invalid: ${listing.id}.`,
      );
  }
  if (
    clientDocs.docs.filter((d) => d.id.startsWith("demo-client-")).length <
      10 ||
    ownerDocs.docs.filter((d) => d.id.startsWith("demo-owner-")).length < 5 ||
    properties.docs.filter((d) => d.id.startsWith("demo-property-")).length < 5
  )
    throw new Error("Expected seeded account/property counts not found.");
  if (
    universityDocs.docs.filter((d) =>
      ["diu", "ju", "du", "buet", "nsu"].includes(d.id),
    ).length < 5
  )
    throw new Error("Expected campus university records not found.");
  const campus = fixture.universities.find((u) => u.id === "diu"),
    ranges = geohashCoverForRadius(campus.lat, campus.lng, 5).map(geohashRange);
  const snapshots = await Promise.all(
    ranges.map((r) =>
      db
        .collection("listings")
        .where("status", "==", "approved")
        .where("geohash", ">=", r.start)
        .where("geohash", "<", r.end)
        .get(),
    ),
  );
  const candidates = new Map(
    snapshots.flatMap((s) => s.docs).map((d) => [d.id, d]),
  );
  const nearby = [...candidates.values()].filter(
    (d) => haversineKm(campus, d.get("location")) <= 5,
  );
  const distant = listingDocs.docs.filter(
    (d) =>
      d.get("status") === "approved" &&
      d.get("location") &&
      haversineKm(campus, d.get("location")) > 5,
  );
  if (nearby.length < 5 || distant.length < 5)
    throw new Error(
      `Nearby geo query boundary failed (${nearby.length} near, ${distant.length} far).`,
    );
  const profile = (
    await db.collection("matching_profiles").doc(clientIds[0]).get()
  ).data();
  const savedListings = fixture.listings.map((l) => ({
    ...l,
    geohash: encodeGeohash(l.location.lat, l.location.lng, 6),
    ...(l.id === "demo-listing-21"
      ? { status: "approved", rejectionReason: "" }
      : {}),
  }));
  const matches = rankListings(profile, savedListings);
  const byId = new Map(matches.map((m) => [m.listing.id, m.score]));
  if (!(
    byId.get("demo-listing-01") >= 80 &&
    byId.get("demo-listing-10") >= 50 &&
    byId.get("demo-listing-10") < 80 &&
    byId.get("demo-listing-09") < 50
  ))
    throw new Error(
      "The actual matching engine did not produce high/medium/low fixture examples.",
    );
  const statuses = requestDocs.docs
    .filter((d) => d.id.startsWith("demo-seat-"))
    .map((d) => d.get("status"));
  for (const expected of ["pending", "accepted", "declined", "released"])
    if (!statuses.includes(expected))
      throw new Error(`Seat request state missing: ${expected}.`);
  const conversation = await db
    .collection("conversations")
    .doc("demo-listing-01__demo-client-01")
    .get();
  const messages = await conversation.ref.collection("messages").get();
  if (!conversation.exists || messages.size < 2)
    throw new Error("Conversation/messages were not seeded.");
  const login = await fetch(
    `http://${authHost}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake-api-key`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: fixture.profiles[0].email,
        password: PASSWORD,
        returnSecureToken: true,
      }),
    },
  );
  if (!login.ok)
    throw new Error(
      `Could not authenticate synthetic client to exercise the callable (${login.status}).`,
    );
  const { idToken } = await login.json();
  const callable = await fetch(
    "http://127.0.0.1:5001/demo-flatmate-bd/asia-southeast1/requestSeat",
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        data: {
          listingId: "demo-listing-01",
          seats: 1,
          requesterName: fixture.profiles[0].name,
        },
      }),
    },
  );
  const callableResult = await callable.json();
  if (
    callableResult.error?.status !== "FAILED_PRECONDITION" ||
    !String(callableResult.error.message).toLowerCase().includes("pending")
  )
    throw new Error(
      "Existing requestSeat callable did not reject the seeded duplicate pending request as expected.",
    );
  console.log(
    `PASS: ${authIds.length} Auth users and role claims; 10 client profiles, 5 owners/properties, 30 linked listings, 5 campuses; geohash query ${nearby.length} within 5 km / ${distant.length} beyond; computed match scores ${byId.get("demo-listing-01")}/${byId.get("demo-listing-10")}/${byId.get("demo-listing-09")}; seat states, conversation/messages, and duplicate request callable verified.`,
  );
}

async function account(user, role) {
  const record = {
    uid: user.id,
    email: user.email,
    password: PASSWORD,
    displayName: user.name,
    disabled: false,
  };
  try {
    await auth.createUser(record);
  } catch (e) {
    if (e.code !== "auth/uid-already-exists") throw e;
    await auth.updateUser(user.id, record);
  }
  if (role === "admin")
    await auth.setCustomUserClaims(user.id, { admin: true });
  else await auth.setCustomUserClaims(user.id, {});
  return {
    uid: user.id,
    displayName: user.name,
    email: user.email,
    photoURL: "",
    provider: "password",
    status: user.status ?? "active",
    role,
    createdAt: stamp,
    lastLoginAt: stamp,
  };
}

async function main() {
  if (mode === "clean") return clean();
  if (mode === "verify") return verify();
  const fixture = await getFixture();
  if (
    fixture.synthetic !== true ||
    fixture.demoVersion !== 1 ||
    fixture.profiles.length !== 10 ||
    fixture.owners.length !== 5 ||
    fixture.listings.length !== 30
  )
    throw new Error("Fixture shape/count validation failed; refusing to seed.");
  const authById = new Map();
  for (const u of [...fixture.profiles, ...fixture.owners]) {
    const doc = await account(u, u.role);
    authById.set(u.id, doc);
    await db.collection(`${u.role}_users`).doc(u.id).set(doc);
  }
  const admin = {
    id: adminId,
    email: "admin@demo.flatmate.test",
    name: "DEMO Lab Administrator",
    role: "admin",
    status: "active",
  };
  const adminDoc = await account(admin, "admin");
  await db.collection("admin_users").doc(adminId).set(adminDoc);

  for (const p of fixture.profiles) {
    const { id, name, email, role, status, ...profile } = p;
    await db
      .collection("matching_profiles")
      .doc(id)
      .set({ ...profile, updatedAt: stamp });
  }
  const insertedUniversities = [];
  for (const u of fixture.universities) {
    const ref = db.collection("universities").doc(u.id);
    if (!(await ref.get()).exists) {
      await ref.create({ ...u, updatedAt: stamp });
      insertedUniversities.push(u.id);
    }
  }
  await db
    .collection("demoFixtureManifests")
    .doc("demo-final-lab")
    .set({ insertedUniversities, updatedAt: stamp });
  for (let i = 0; i < fixture.owners.length; i++) {
    const o = fixture.owners[i];
    await db
      .collection("owner_properties")
      .doc(`demo-property-${String(i + 1).padStart(2, "0")}`)
      .set({
        id: `demo-property-${String(i + 1).padStart(2, "0")}`,
        ownerUid: o.id,
        name: `DEMO ${["Ashulia Student House", "Savar Shared Residence", "Dhanmondi Family Flats", "Mirpur Green Homes", "Uttara Community Living"][i]}`,
        kind: [
          "Student residence",
          "Hostel",
          "Residential building",
          "Shared apartment",
          "House",
        ][i],
        address: `${["Ashulia", "Savar", "Dhanmondi", "Mirpur", "Uttara"][i]}, Dhaka`,
        description:
          "DEMO property record for university lab testing; fictional owner and address.",
        contact: o.name,
        phone: "",
        email: o.email,
        updatedAt: stamp,
      });
  }
  for (const item of fixture.listings) {
    const { reviewHistory, ...l } = item;
    const geo = l.location;
    const updates = {
      ...l,
      matchingVersion: 1,
      geohash: encodeGeohash(geo.lat, geo.lng, 6),
      photos: [`/demo-assets/room-${(Number(l.id.slice(-2)) % 2) + 1}.jpg`],
      updatedAt: stamp,
    };
    await db.collection("listings").doc(l.id).set(updates);
    if (l.status !== "pending")
      await db
        .collection("listing_reviews")
        .doc(`demo-review-${l.id.slice(-2)}`)
        .set({
          listingId: l.id,
          status: l.status,
          reason: l.rejectionReason || "DEMO sample moderation history.",
          reviewerUid: adminId,
          reviewedAt: stamp,
        });
  }

  // Review workbench scenarios; no authenticated client writes are simulated.
  const reviews = [
    {
      id: "demo-review-edit-reapprove",
      listingId: "demo-listing-21",
      status: "rejected",
      reason: "DEMO initial rejection: clarify utilities.",
      reviewerUid: adminId,
      reviewedAt: stamp,
    },
    {
      id: "demo-review-edit-reapprove-2",
      listingId: "demo-listing-21",
      status: "approved",
      reason: "DEMO re-approved after edit.",
      reviewerUid: adminId,
      reviewedAt: stamp,
    },
  ];
  for (const r of reviews)
    await db.collection("listing_reviews").doc(r.id).set(r);
  await db
    .collection("listings")
    .doc("demo-listing-21")
    .update({ status: "approved", rejectionReason: "" });

  // Seat workflow records, with available seat counts kept in agreement with accepted/released requests.
  await db.collection("listings").doc("demo-listing-02").update({ seats: 2 });
  const requests = [
    ["demo-seat-pending", "demo-listing-01", "demo-client-01", 1, "pending"],
    ["demo-seat-accepted", "demo-listing-02", "demo-client-02", 1, "accepted"],
    ["demo-seat-declined", "demo-listing-03", "demo-client-03", 1, "declined"],
    ["demo-seat-released", "demo-listing-04", "demo-client-04", 1, "released"],
  ];
  for (const [id, listingId, requesterUid, seats, status] of requests) {
    const l = fixture.listings.find((x) => x.id === listingId);
    await db
      .collection("seatRequests")
      .doc(id)
      .set({
        id,
        listingId,
        listingTitle: l.title,
        requesterUid,
        requesterName: fixture.profiles.find((x) => x.id === requesterUid).name,
        ownerUid: l.authorUid,
        seats,
        status,
        createdAt: stamp,
        updatedAt: stamp,
      });
  }
  // Listing status 4 is already available; released request has been restored.
  const conversationData = [
    [
      "demo-listing-01__demo-client-01",
      "demo-listing-01",
      "demo-client-01",
      "DEMO: Is the room available from January?",
    ],
    [
      "demo-listing-02__demo-client-02",
      "demo-listing-02",
      "demo-client-02",
      "DEMO: Thank you, I would like to confirm the move-in date.",
    ],
  ];
  for (let i = 0; i < conversationData.length; i++) {
    const [id, listingId, clientId, text] = conversationData[i];
    const l = fixture.listings.find((x) => x.id === listingId),
      c = fixture.profiles.find((x) => x.id === clientId);
    await db
      .collection("conversations")
      .doc(id)
      .set({
        listingId,
        listingTitle: l.title,
        participants: [l.authorUid, clientId],
        participantNames: { [l.authorUid]: l.authorName, [clientId]: c.name },
        lastMessageText: text,
        createdAt: stamp,
        updatedAt: stamp,
      });
    await db
      .collection("conversations")
      .doc(id)
      .collection("messages")
      .doc(`demo-message-${i + 1}-1`)
      .set({
        senderUid: clientId,
        text,
        createdAt: Timestamp.fromMillis(stamp.toMillis() - 60000),
      });
    await db
      .collection("conversations")
      .doc(id)
      .collection("messages")
      .doc(`demo-message-${i + 1}-2`)
      .set({
        senderUid: l.authorUid,
        text:
          i === 0
            ? "DEMO: Yes, a seat is available."
            : "DEMO: January 1 works for this demo listing.",
        createdAt: stamp,
      });
  }
  const notices = [
    [
      "demo-notice-unread",
      "demo-owner-01",
      "seat-request",
      "New seat request",
      "Someone asked for 1 seat(s) on a DEMO listing.",
      "/messages",
      false,
    ],
    [
      "demo-notice-read",
      "demo-client-01",
      "message",
      "New message",
      "DEMO sample conversation has a reply.",
      "/messages/demo-listing-01__demo-client-01",
      true,
    ],
    [
      "demo-notice-decision",
      "demo-client-02",
      "seat-decision",
      "Seat request accepted",
      "Your DEMO seat request was accepted.",
      "/messages",
      false,
    ],
  ];
  for (const [id, recipientUid, kind, title, body, link, read] of notices)
    await db
      .collection("notifications")
      .doc(id)
      .set({ recipientUid, kind, title, body, link, read, createdAt: stamp });
  await db
    .collection("reports")
    .doc("demo-report-listing")
    .set({
      reporterUid: "demo-client-01",
      targetType: "listing",
      targetId: "demo-listing-26",
      reason: "fake-listing",
      details: "DEMO sample report for moderation workflow.",
      status: "open",
      createdAt: stamp,
    });
  await db
    .collection("reports")
    .doc("demo-report-user")
    .set({
      reporterUid: "demo-client-02",
      targetType: "user",
      targetId: "demo-owner-05",
      reason: "other",
      details: "DEMO sample user report.",
      status: "open",
      createdAt: stamp,
    });
  await db
    .collection("blocks")
    .doc("demo-client-03_demo-owner-03")
    .set({
      blockerUid: "demo-client-03",
      blockedUid: "demo-owner-03",
      createdAt: stamp,
    });
  await db
    .collection("identityVerifications")
    .doc("demo-client-01")
    .set({
      status: "pending",
      storagePath: "idVerifications/demo-client-01/synthetic-demo-id.svg",
      createdAt: stamp,
    });
  await db
    .collection("verifiedUsers")
    .doc("demo-owner-02")
    .set({ verifiedAt: stamp });
  await db
    .collection("requests")
    .doc("demo-request-01")
    .set({
      type: "room",
      description: "DEMO: Student room request near DIU.",
      budget: 9000,
      area: "Ashulia, Savar",
      requesterUid: "demo-client-01",
      requesterName: fixture.profiles[0].name,
      requesterEmail: fixture.profiles[0].email,
      createdAt: stamp,
    });
  const idSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400"><rect width="100%" height="100%" fill="#e8f2ed"/><rect x="18" y="18" width="604" height="364" rx="20" fill="white" stroke="#16865b" stroke-width="4"/><text x="320" y="170" text-anchor="middle" font-family="sans-serif" font-size="32" fill="#123">SYNTHETIC DEMO ID</text><text x="320" y="225" text-anchor="middle" font-family="sans-serif" font-size="22" fill="#456">NO PERSONAL INFORMATION</text></svg>`;
  await bucket
    .file("idVerifications/demo-client-01/synthetic-demo-id.svg")
    .save(idSvg, {
      metadata: {
        contentType: "image/svg+xml",
        metadata: { firebaseStorageDownloadTokens: "demo-synthetic-id-token" },
      },
      resumable: false,
    });
  console.log(
    `Seeded emulator ${PROJECT}: ${clientIds.length} clients, ${ownerIds.length} owners, 1 administrator, ${fixture.listings.length} listings, ${fixture.universities.length} universities, ${requests.length} seat-request states, 2 conversations, moderation and notification fixtures.`,
  );
  console.log(
    `All demo accounts use password ${PASSWORD}; administrator: admin@demo.flatmate.test`,
  );
}

main().catch((e) => {
  console.error(`Demo seed failed: ${e.message}`);
  process.exitCode = 1;
});
