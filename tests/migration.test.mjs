import test from "node:test";
import assert from "node:assert/strict";
import { planListingMigration, geohash6 } from "../tools/migration/plan.mjs";

test("a legacy listing gets safe defaults and never its status or seats", () => {
  const { patch } = planListingMigration({
    status: "approved",
    seats: 2,
    rent: 6000,
  });
  assert.equal(patch.rentAudience, "anyone");
  assert.equal(patch.location, null);
  assert.deepEqual(patch.photos, []);
  assert.equal("status" in patch, false);
  assert.equal("seats" in patch, false);
});

test("the migration is idempotent: an up-to-date listing gets an empty patch", () => {
  const up = {
    matchingVersion: 1,
    rentAudience: "students",
    location: null,
    address: "",
    nearbyUniversities: [],
    photos: [],
    photoHashes: [],
  };
  assert.deepEqual(planListingMigration(up).patch, {});
});

test("a located listing gets a geohash once", () => {
  const { patch } = planListingMigration({
    location: { lat: 23.8152, lng: 90.4254 },
    rentAudience: "anyone",
    address: "",
    nearbyUniversities: [],
    photos: [],
    photoHashes: [],
    matchingVersion: 1,
  });
  assert.equal(patch.geohash, geohash6(23.8152, 90.4254));
  const again = planListingMigration({
    location: { lat: 23.8152, lng: 90.4254 },
    geohash: patch.geohash,
    rentAudience: "anyone",
    address: "",
    nearbyUniversities: [],
    photos: [],
    photoHashes: [],
    matchingVersion: 1,
  });
  assert.equal("geohash" in again.patch, false);
});

test("imported listings that still need completion are skipped, not changed", () => {
  const r = planListingMigration({
    importSource: { provider: "csv" },
    needsCompletion: true,
  });
  assert.deepEqual(r.patch, {});
  assert.match(r.skipped, /needs completion/);
});
