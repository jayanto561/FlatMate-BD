import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { encodeGeohash } from "../shared/src/geo/geohash.ts";
import { haversineKm } from "../shared/src/geo/distance.ts";
import {
  geohashCoverForRadius,
  geohashRange,
} from "../shared/src/geo/geoCover.ts";
import { rankListings } from "../shared/src/matching.ts";

const file = process.argv[2] ?? ".demo-data/final-lab-demo.json";
const data = JSON.parse(await readFile(file, "utf8"));
assert.equal(data.synthetic, true);
assert.equal(data.profiles.length, 10);
assert.equal(data.owners.length, 5);
assert.equal(data.listings.length, 30);
assert.equal(data.universities.length, 5);
assert.equal(
  data.universities.find((u) => u.id === "diu").name,
  "Daffodil International University",
);

const campus = data.universities.find((u) => u.id === "diu");
const cells = geohashCoverForRadius(campus.lat, campus.lng, 5);
const ranges = cells.map(geohashRange);
const withHashes = data.listings.map((l) => ({
  ...l,
  geohash: encodeGeohash(l.location.lat, l.location.lng, 6),
}));
const candidates = withHashes.filter(
  (l) =>
    l.status === "approved" &&
    ranges.some((r) => l.geohash >= r.start && l.geohash < r.end),
);
const nearby = candidates.filter((l) => haversineKm(campus, l.location) <= 5);
const distant = withHashes.filter(
  (l) => l.status === "approved" && haversineKm(campus, l.location) > 5,
);
assert.ok(
  nearby.length >= 5,
  `expected at least 5 nearby approved pins, got ${nearby.length}`,
);
assert.ok(
  distant.length >= 5,
  `expected at least 5 distant approved pins, got ${distant.length}`,
);
assert.equal(nearby.length, 10);
assert.ok(nearby.every((l) => l.geohash.length === 6));

const ranked = rankListings(data.profiles[0], data.listings);
const scores = new Map(ranked.map((r) => [r.listing.id, r.score]));
assert.ok(
  scores.get("demo-listing-01") >= 80,
  "high compatibility example missing",
);
assert.ok(
  scores.get("demo-listing-10") >= 50 && scores.get("demo-listing-10") < 80,
  "medium compatibility example missing",
);
assert.ok(
  scores.get("demo-listing-09") < 50,
  "low compatibility example missing",
);
const nullUtilities = data.listings.find((l) => l.id === "demo-listing-19");
assert.equal(rankListings(data.profiles[3], [nullUtilities]).length, 0);
assert.equal(
  rankListings(data.profiles[3], [{ ...nullUtilities, utilities: 0 }]).length,
  1,
  "null-utility listing should otherwise fit its profile",
);
const noSeats = data.listings.find((l) => l.id === "demo-listing-15");
assert.equal(rankListings(data.profiles[2], [noSeats]).length, 0);
assert.equal(
  rankListings(data.profiles[2], [
    { ...noSeats, seats: 1, occupancyStatus: "available" },
  ]).length,
  1,
  "zero-seat listing should otherwise fit its profile",
);
assert.ok(data.listings.some((l) => l.status === "pending"));
assert.ok(data.listings.some((l) => l.status === "rejected"));
assert.ok(data.listings.some((l) => l.gender === "Other"));
assert.ok(data.listings.every((l) => l.title.startsWith("DEMO")));
assert.ok(data.listings.every((l) => l.rent >= 2500 && l.rent <= 15000));
assert.ok(
  data.listings.every(
    (l) =>
      l.location.lat >= 20.5 &&
      l.location.lat <= 26.7 &&
      l.location.lng >= 88 &&
      l.location.lng <= 92.8,
  ),
);

console.log(
  `PASS: 10 profiles, 5 owners, 30 listings, 5 campuses; exact geohash-cover search returns ${nearby.length} DIU pins within 5 km and ${distant.length} approved pins outside; app matching engine scores high=${scores.get("demo-listing-01")}, medium=${scores.get("demo-listing-10")}, low=${scores.get("demo-listing-09")}; null utilities and zero seats excluded.`,
);
