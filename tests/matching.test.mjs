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

test("apartment mode uses whole-unit pricing and clears roommate conditions", async () => {
  const { changeRentalKind, emptyApartmentDetails } =
    await import("../shared/src/matching.ts");
  const l = room({ authorRole: "Owner" });
  l.habits.smoking = "Yes";
  l.preferences.smoking = "No";
  const a = changeRentalKind(l, "apartment");
  assert.equal(a.type, "Apartment for rent");
  assert.equal(a.rentBasis, "apartment");
  assert.equal(a.capacity, 1);
  assert.equal(a.seats, 1);
  assert.deepEqual(a.apartment, emptyApartmentDetails());
  assert.equal(a.habits.smoking, "");
  assert.equal(a.preferences.smoking, "");
  assert.doesNotThrow(() => validateListing(a));
  const restored = changeRentalKind(a, "room");
  assert.equal(restored.apartment, null);
  assert.equal(restored.rentBasis, "seat");
  assert.equal(restored.type, "Room for rent");
});
test("apartment validation requires sensible dimensions and whole-unit pricing", async () => {
  const { changeRentalKind } = await import("../shared/src/matching.ts");
  const a = changeRentalKind(room({ authorRole: "Owner" }), "apartment");
  for (const extra of [
    { bedrooms: 4, rooms: 3 },
    { bathrooms: 0 },
    { balconies: -1 },
    { kitchens: 0 },
    { floor: 1.5 },
    { areaSqft: 0 },
    { livingRoom: "yes" },
  ]) {
    assert.throws(() =>
      validateListing({ ...a, apartment: { ...a.apartment, ...extra } }),
    );
  }
  for (const extra of [
    { apartment: null },
    { rentBasis: "seat" },
    { capacity: 2 },
    { seats: 2 },
    { authorRole: "Student" },
    { type: "Roommate needed" },
  ])
    assert.throws(() => validateListing({ ...a, ...extra }));
  assert.doesNotThrow(() => validateListing({ ...a, seats: 0 }));
});
test("apartment budget is the whole rent and unavailable apartments are excluded", async () => {
  const { changeRentalKind } = await import("../shared/src/matching.ts");
  const a = changeRentalKind(
    room({ authorRole: "Owner", rent: 20000 }),
    "apartment",
  );
  assert.equal(matchListing(profile(), a), null);
  assert.notEqual(matchListing({ ...profile(), maxBudget: 25000 }, a), null);
  assert.equal(
    matchListing({ ...profile(), maxBudget: 25000 }, { ...a, seats: 0 }),
    null,
  );
});
test("legacy room records without rental kind remain valid", () => {
  const l = room();
  delete l.rentalKind;
  delete l.apartment;
  assert.doesNotThrow(() => validateListing(l));
});

test("owner smoking requirements filter both rooms and apartments by stated habits", async () => {
  const { changeRentalKind } = await import("../shared/src/matching.ts");
  const policies = {
    any: ["No", "Outside only", "Yes", ""],
    "non-smoker": ["No"],
    "outside-only": ["No", "Outside only"],
    smoker: ["Outside only", "Yes"],
  };
  for (const kind of ["room", "apartment"]) {
    const listing = changeRentalKind(
      room({ authorRole: "Owner", type: "Room for rent" }),
      kind,
    );
    for (const [requirement, accepted] of Object.entries(policies)) {
      for (const habit of ["No", "Outside only", "Yes", ""]) {
        const p = profile();
        p.habits.smoking = habit;
        const result = matchListing(p, {
          ...listing,
          smokingRequirement: requirement,
        });
        assert.equal(
          result !== null,
          accepted.includes(habit),
          `${kind} ${requirement} ${habit || "unknown"}`,
        );
        if (result && requirement !== "any")
          assert.ok(
            result.reasons.some((r) =>
              r.startsWith("Smoking requirement met:"),
            ),
          );
      }
    }
  }
});
test("smoking restrictions survive kind changes and high scores cannot override them", async () => {
  const { changeRentalKind } = await import("../shared/src/matching.ts");
  const l = room({
    authorRole: "Owner",
    type: "Room for rent",
    smokingRequirement: "non-smoker",
  });
  const apartment = changeRentalKind(l, "apartment");
  assert.equal(apartment.smokingRequirement, "non-smoker");
  assert.equal(
    changeRentalKind(apartment, "room").smokingRequirement,
    "non-smoker",
  );
  const p = profile();
  p.habits.smoking = "Yes";
  p.preferences.gas = "Line";
  assert.equal(matchListing(p, { ...apartment, gas: "Line" }), null);
});
test("legacy smoking requirements default to unrestricted and invalid policies are rejected", () => {
  const l = room();
  delete l.smokingRequirement;
  assert.notEqual(matchListing(profile(), l), null);
  assert.doesNotThrow(() => validateListing(l));
  assert.throws(() => validateListing({ ...l, smokingRequirement: "invalid" }));
  assert.equal(
    matchListing(profile(), { ...l, smokingRequirement: "invalid" }),
    null,
  );
});

test("incomplete imported records never appear in matches and unknown layout is not invented", async () => {
  const { apartmentSummary } = await import("../shared/src/matching.ts");
  const l = room({
    needsCompletion: true,
    allowedTenantTypes: ["Student", "Job holder"],
  });
  assert.equal(matchListing({ ...profile(), occupation: "Student" }, l), null);
  const description = apartmentSummary({
    rooms: null,
    bedrooms: 3,
    bathrooms: null,
    balconies: null,
    kitchens: null,
    floor: 5,
    areaSqft: null,
    livingRoom: null,
    diningRoom: null,
  });
  assert.match(description, /3 bedrooms/);
  assert.match(description, /bathrooms: Not provided/);
  assert.match(description, /Living room: Not provided/);
});
test("multi-type tenant requirements retain every allowed occupation", () => {
  const l = room({
    tenantType: "",
    allowedTenantTypes: ["Student", "Job holder"],
  });
  assert.notEqual(
    matchListing({ ...profile(), occupation: "Student" }, l),
    null,
  );
  assert.notEqual(
    matchListing({ ...profile(), occupation: "Job holder" }, l),
    null,
  );
  assert.equal(matchListing({ ...profile(), occupation: "Family" }, l), null);
});

test("optional apartment details and unknown extra costs stay explicit without inventing values", async () => {
  const { changeRentalKind } = await import("../shared/src/matching.ts");
  const a = changeRentalKind(room({ authorRole: "Owner" }), "apartment");
  a.apartment = {
    rooms: null,
    bedrooms: 3,
    bathrooms: null,
    balconies: null,
    kitchens: null,
    floor: 5,
    areaSqft: null,
    livingRoom: null,
    diningRoom: null,
  };
  a.utilities = null;
  a.availableFrom = "";
  a.availableUntil = "";
  assert.doesNotThrow(() => validateListing(a));
  assert.equal(matchListing(profile(), a), null);
  a.utilities = 0;
  assert.notEqual(matchListing(profile(), a), null);
  assert.equal(matchListing({ ...profile(), moveIn: "2026-12-04" }, a), null);
});

test("unsupported listing categories cannot be validated or recommended", () => {
  const retired = room({ type: "Retired category" });
  assert.throws(() => validateListing(retired), /supported listing type/);
  assert.equal(matchListing(profile(), retired), null);
  assert.deepEqual(rankListings(profile(), [retired]), []);
});

test("changing saved preferences changes ranking without mutating the source feed", () => {
  const quiet = room({
    id: "quiet",
    type: "Room for rent",
    habits: { ...room().habits, noise: 1 },
  });
  const lively = room({
    id: "lively",
    type: "Room for rent",
    habits: { ...room().habits, noise: 5 },
  });
  const listings = [lively, quiet];
  const p = profile();
  p.preferences.noise = 1;
  assert.deepEqual(
    rankListings(p, listings).map((r) => r.listing.id),
    ["quiet", "lively"],
  );
  p.preferences.noise = 5;
  assert.deepEqual(
    rankListings(p, listings).map((r) => r.listing.id),
    ["lively", "quiet"],
  );
  p.preferences.essential = ["noise"];
  assert.deepEqual(
    rankListings(p, listings).map((r) => r.listing.id),
    ["lively"],
  );
  p.maxBudget = 4000;
  assert.deepEqual(rankListings(p, listings), []);
  assert.deepEqual(
    listings.map((l) => l.id),
    ["lively", "quiet"],
  );
});

test("recommendations exclude the signed-in client's own posts", () => {
  const own = room({ id: "mine", authorUid: "client-1" });
  const other = room({ id: "other", authorUid: "client-2" });
  assert.deepEqual(
    rankListings(profile(), [own, other], "client-1").map((r) => r.listing.id),
    ["other"],
  );
  assert.equal(rankListings(profile(), [own, other]).length, 2);
});
