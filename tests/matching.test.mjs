import test from "node:test";
import assert from "node:assert/strict";
import {
  emptyMatchProfile,
  emptyMatchListing,
  matchListing,
  rankListings,
  validateProfile,
  validateListing,
} from "../shared/src/matching.ts";
const profile = () => ({
  ...emptyMatchProfile(),
  area: "Dhaka",
  maxBudget: 8000,
});
const room = (extra = {}) => ({
  ...emptyMatchListing(),
  id: "a",
  title: "Test",
  area: "Dhanmondi, Dhaka",
  rent: 5000,
  authorUid: "owner",
  authorName: "Fictional owner",
  description: "Test room",
  availableFrom: "2026-01-01",
  status: "approved",
  ...extra,
});
test("hard constraints cannot be overridden by high compatibility", () => {
  const p = profile();
  p.preferences.smoking = "No";
  for (const extra of [
    { rent: 9000 },
    { rent: 7800, utilities: 500 },
    { seats: 0 },
    { status: "pending" },
    { status: "rejected" },
    { area: "Sylhet" },
    { tenantType: "Student" },
    { gender: "Female" },
  ])
    assert.equal(
      matchListing(
        p,
        room({ habits: { ...room().habits, smoking: "No" }, ...extra }),
      ),
      null,
    );
});
test("budget boundaries include utilities, not one-time deposit", () => {
  assert.notEqual(
    matchListing(
      profile(),
      room({ rent: 7500, utilities: 500, deposit: 25000 }),
    ),
    null,
  );
  assert.equal(matchListing({ ...profile(), minBudget: 6000 }, room()), null);
});
test("dates must cover requested move-in and unknown dates are excluded", () => {
  const p = { ...profile(), moveIn: "2026-12-04" };
  assert.notEqual(
    matchListing(p, room({ availableUntil: "2026-12-04" })),
    null,
  );
  for (const extra of [
    { availableFrom: "" },
    { availableFrom: "2026-12-05" },
    { availableUntil: "2026-12-03" },
  ])
    assert.equal(matchListing(p, room(extra)), null);
});
test("ordinal partial scores and reasons use the same calculation", () => {
  const p = profile();
  p.preferences.cleanliness = 5;
  const r = matchListing(
    p,
    room({ habits: { ...room().habits, cleanliness: 3 } }),
  );
  assert.equal(r.score, 50);
  assert.equal(r.coverage, 100);
  assert.match(r.differences[0], /partially/);
});
test("unknown values reduce coverage without fabricating disagreement", () => {
  const p = profile();
  p.preferences.smoking = "No";
  p.preferences.sleep = "Night";
  const r = matchListing(
    p,
    room({ habits: { ...room().habits, smoking: "No" } }),
  );
  assert.equal(r.score, 100);
  assert.equal(r.coverage, 57);
  assert.equal(r.unknown.length, 1);
});
test("no applicable weights gives no score rather than NaN or 100 percent", () => {
  const r = matchListing(profile(), room());
  assert.equal(r.score, null);
  assert.equal(r.coverage, 0);
});
test("essential mismatches and unknowns are both excluded", () => {
  const p = profile();
  p.preferences.smoking = "No";
  p.preferences.essential = ["smoking"];
  assert.equal(matchListing(p, room()), null);
  assert.equal(
    matchListing(p, room({ habits: { ...room().habits, smoking: "Yes" } })),
    null,
  );
});
test("facilities use partial overlap and exact overlap for essential", () => {
  const p = profile();
  p.preferences.amenities = ["Wi-Fi", "Lift"];
  assert.equal(matchListing(p, room({ amenities: ["Wi-Fi"] })).score, 50);
  p.preferences.essential = ["amenities"];
  assert.equal(matchListing(p, room({ amenities: ["Wi-Fi"] })), null);
});
test("mutual scoring uses weaker direction and enforces reverse essentials", () => {
  const p = profile();
  p.preferences.smoking = "No";
  p.habits.cleanliness = 1;
  const l = room();
  l.habits.smoking = "No";
  l.preferences.cleanliness = 5;
  let r = matchListing(p, l);
  assert.equal(r.score, 0);
  assert.equal(r.mutual, true);
  l.preferences.essential = ["cleanliness"];
  assert.equal(matchListing(p, l), null);
});
test("ordinary owner rental does not score landlord lifestyle preferences", () => {
  const p = profile();
  p.preferences.smoking = "No";
  const l = room({ type: "Room for rent" });
  l.habits.smoking = "No";
  l.preferences.smoking = "Yes";
  l.preferences.essential = ["smoking"];
  assert.equal(matchListing(p, l).score, 100);
  assert.equal(matchListing(p, l).mutual, false);
});
test("ranking is stable and prioritizes score then coverage", () => {
  const p = profile();
  p.preferences.smoking = "No";
  const a = room({ id: "a" }),
    b = room({ id: "b", habits: { ...room().habits, smoking: "No" } });
  assert.deepEqual(
    rankListings(p, [a, b]).map((r) => r.listing.id),
    ["b", "a"],
  );
  assert.deepEqual(
    rankListings(p, [room({ id: "z" }), a]).map((r) => r.listing.id),
    ["a", "z"],
  );
});
test("invalid budgets, capacity and date ranges are rejected", () => {
  assert.throws(() => validateProfile({ ...profile(), minBudget: 9000 }));
  assert.throws(() => validateProfile({ ...profile(), maxBudget: NaN }));
  assert.throws(() => validateListing(room({ seats: 2, capacity: 1 })));
  assert.throws(() => validateListing(room({ availableUntil: "2025-01-01" })));
  assert.doesNotThrow(() => validateListing(room()));
});
