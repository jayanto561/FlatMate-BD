import test from "node:test";
import assert from "node:assert/strict";
import {
  blendCommute,
  commuteForStudent,
  commuteScore,
  estimateTransitMin,
  estimateWalkMin,
  haversineKm,
  isInBangladesh,
  nearbyUniversities,
  studentEligibility,
  SEED_UNIVERSITIES,
} from "../shared/src/geo/index.ts";
import {
  emptyMatchListing,
  emptyMatchProfile,
  matchListing,
} from "../shared/src/matching.ts";

const DHANMONDI = { lat: 23.7461, lng: 90.3742 };
const NSU = SEED_UNIVERSITIES.find((u) => u.id === "nsu");

test("haversine is zero for identical points and roughly correct for Dhaka to Savar", () => {
  assert.equal(haversineKm(DHANMONDI, DHANMONDI), 0);
  const km = haversineKm(DHANMONDI, { lat: 23.8849, lng: 90.2683 });
  assert.ok(km > 18 && km < 25, `expected ~20 km, got ${km}`);
});

test("walk and transit estimates follow the documented speeds", () => {
  // 1 km straight line x1.3 detour at 5 km/h = 15.6 min walk
  assert.equal(estimateWalkMin(1), 16);
  // 1 km x1.3 at 14 km/h + 5 min boarding = 5.57 + 5 min
  assert.equal(estimateTransitMin(1), 11);
  assert.equal(estimateWalkMin(0), 0);
});

test("Bangladesh bounds accept Dhaka and reject far-away points", () => {
  assert.equal(isInBangladesh(DHANMONDI), true);
  assert.equal(isInBangladesh({ lat: 28.61, lng: 77.2 }), false);
  assert.equal(isInBangladesh({ lat: Number.NaN, lng: 90 }), false);
});

test("commute score is 1 at or under 1 km, 0 at or over 10 km, linear between", () => {
  assert.equal(commuteScore(0.5), 1);
  assert.equal(commuteScore(1), 1);
  assert.equal(commuteScore(10), 0);
  assert.equal(commuteScore(15), 0);
  assert.ok(Math.abs(commuteScore(5.5) - 0.5) < 1e-9);
});

test("nearby universities are filtered by radius, sorted nearest first and limited", () => {
  const near = nearbyUniversities(DHANMONDI, 5, 5);
  assert.ok(near.length > 0 && near.length <= 5);
  for (let i = 1; i < near.length; i++) assert.ok(near[i - 1].km <= near[i].km);
  assert.ok(near.every((n) => n.km <= 5));
  assert.equal(nearbyUniversities(DHANMONDI, 0.01, 5).length, 0);
  assert.equal(nearbyUniversities(DHANMONDI, 50, 2).length, 2);
});

test("student eligibility needs both the student flag and a university", () => {
  assert.equal(studentEligibility({}).eligible, false);
  assert.equal(studentEligibility({ isStudent: true }).eligible, false);
  assert.equal(
    studentEligibility({ isStudent: true, universityId: "nsu" }).eligible,
    true,
  );
});

test("commuteForStudent returns null without a pin or known university", () => {
  assert.equal(commuteForStudent(null, "nsu"), null);
  assert.equal(commuteForStudent(DHANMONDI, undefined), null);
  assert.equal(commuteForStudent(DHANMONDI, "unknown-uni"), null);
  const c = commuteForStudent({ lat: NSU.lat, lng: NSU.lng }, "nsu");
  assert.equal(c.score, 1);
  assert.equal(c.km, 0);
});

test("blendCommute keeps a null soft score null and blends at 15 percent", () => {
  assert.equal(blendCommute(null, { score: 1 }), null);
  assert.equal(blendCommute(80, null), 80);
  assert.equal(blendCommute(100, { score: 1 }), 100);
  assert.equal(blendCommute(100, { score: 0 }), 85);
});

const studentProfile = (extra = {}) => ({
  ...emptyMatchProfile(),
  area: "Dhaka",
  maxBudget: 8000,
  isStudent: true,
  universityId: "nsu",
  preferences: { ...emptyMatchProfile().preferences, noise: 3 },
  ...extra,
});
const listing = (extra = {}) => ({
  ...emptyMatchListing(),
  id: "L1",
  title: "Room",
  area: "Dhanmondi, Dhaka",
  rent: 5000,
  utilities: 0,
  type: "Room for rent",
  authorUid: "owner",
  authorName: "Fictional owner",
  description: "Test",
  availableFrom: "2026-01-01",
  status: "approved",
  habits: { ...emptyMatchListing().habits, noise: 3 },
  ...extra,
});

test("rentAudience students is a hard filter for non-students", () => {
  const l = listing({ rentAudience: "students" });
  assert.equal(matchListing({ ...studentProfile(), isStudent: false }, l), null);
  assert.ok(matchListing(studentProfile(), l));
});

test("rentAudience professionals excludes students and admits others", () => {
  const l = listing({ rentAudience: "professionals" });
  assert.equal(matchListing(studentProfile(), l), null);
  assert.ok(matchListing({ ...studentProfile(), isStudent: false, universityId: undefined }, l));
});

test("legacy listings and profiles without new fields keep their behaviour", () => {
  const profile = { ...studentProfile(), isStudent: undefined, universityId: undefined };
  const result = matchListing(profile, listing());
  assert.ok(result);
  assert.equal(result.score, 100);
  assert.equal(result.commute, null);
});

test("commute blends into the score when the student has a pin and a university", () => {
  const near = matchListing(studentProfile(), listing({ location: { lat: NSU.lat, lng: NSU.lng } }));
  const far = matchListing(
    studentProfile(),
    listing({ location: { lat: NSU.lat + 0.135, lng: NSU.lng } }),
  );
  assert.equal(near.score, 100);
  assert.ok(far.commute.km > 14);
  assert.equal(far.score, 85);
  assert.match(near.reasons.join(" "), /Commute to NSU: 0\.0 km/);
});

test("no pin or no university leaves the score unchanged but lowers coverage", () => {
  const withPin = matchListing(studentProfile(), listing({ location: { lat: NSU.lat, lng: NSU.lng } }));
  const noPin = matchListing(studentProfile(), listing());
  const noUni = matchListing(studentProfile({ universityId: undefined }), listing({ location: { lat: NSU.lat, lng: NSU.lng } }));
  assert.equal(noPin.score, 100);
  assert.equal(noUni.score, 100);
  assert.ok(noPin.coverage < withPin.coverage);
  assert.ok(noUni.coverage < withPin.coverage);
  assert.equal(noPin.commute, null);
  assert.ok(noPin.unknown.some((s) => s.startsWith("Commute:")));
});

test("zero applicable weights still produce no percentage even with a commute", () => {
  const profile = studentProfile({ preferences: emptyMatchProfile().preferences });
  const result = matchListing(profile, listing({ location: { lat: NSU.lat, lng: NSU.lng } }));
  assert.equal(result.score, null);
});

test("commute line uses the short name and marks the estimate", async () => {
  const { formatCommuteLine } = await import("../shared/src/geo/studentRecommend.ts");
  assert.equal(
    formatCommuteLine({ transitMin: 12, university: { shortName: "NSU" } }),
    "12 min by rickshaw/bus to NSU (est.)",
  );
});
