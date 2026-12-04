import test from "node:test";
import assert from "node:assert/strict";
import {
  emptyProperty,
  validateProperty,
  propertyInventory,
} from "../shared/src/properties.ts";
import {
  emptyMatchListing,
  changeRentalKind,
  validateListing,
} from "../shared/src/matching.ts";
const room = (extra) => ({
  ...emptyMatchListing(),
  id: "room",
  title: "Room 201",
  area: "Dhaka",
  description: "Room",
  authorUid: "alice",
  authorName: "Alice",
  authorRole: "Owner",
  availableFrom: "2026-01-01",
  type: "Room for rent",
  propertyId: "home-a",
  unitName: "201",
  ...extra,
});
test("property names distinguish houses and reject blank or duplicate names", () => {
  const p = {
    ...emptyProperty("alice"),
    id: "home-a",
    name: "Green House",
    address: "Dhaka",
  };
  assert.doesNotThrow(() => validateProperty(p));
  assert.throws(() =>
    validateProperty({ ...p, id: "", name: "  GREEN   house  " }, [p]),
  );
  assert.doesNotThrow(() =>
    validateProperty({ ...p, name: "Green House" }, [p]),
  );
  assert.throws(() => validateProperty({ ...p, name: " " }));
});
test("rented units, vacancies and off-market units are counted separately", () => {
  const rooms = [
    room({ id: "1", capacity: 2, seats: 1, occupancyStatus: "available" }),
    room({ id: "2", seats: 0, occupancyStatus: "rented" }),
    room({ id: "3", seats: 0, occupancyStatus: "unavailable" }),
    room({ id: "4", seats: 0 }),
  ];
  const apartment = changeRentalKind(
    room({ id: "5", occupancyStatus: "rented", seats: 0 }),
    "apartment",
  );
  const inventory = propertyInventory([...rooms, apartment]);
  assert.deepEqual(inventory.rooms, {
    total: 4,
    available: 1,
    rented: 1,
    unavailable: 2,
    partiallyOccupied: 1,
  });
  assert.deepEqual(inventory.apartments, {
    total: 1,
    available: 0,
    rented: 1,
    unavailable: 0,
    partiallyOccupied: 0,
  });
  assert.equal(inventory.availableSeats, 1);
});
test("property grouping keeps another house out of its totals", () => {
  const listings = [
    room({ propertyId: "home-a" }),
    room({ propertyId: "home-b" }),
    room({ propertyId: undefined }),
  ];
  assert.equal(
    propertyInventory(listings.filter((l) => l.propertyId === "home-a")).rooms
      .total,
    1,
  );
});
test("rented and unavailable statuses cannot advertise vacancies", () => {
  assert.throws(() =>
    validateListing(room({ occupancyStatus: "rented", seats: 1 })),
  );
  assert.throws(() =>
    validateListing(room({ occupancyStatus: "available", seats: 0 })),
  );
  assert.doesNotThrow(() =>
    validateListing(room({ occupancyStatus: "rented", seats: 0 })),
  );
  const apartment = changeRentalKind(
    room({ occupancyStatus: "rented", seats: 0 }),
    "apartment",
  );
  assert.equal(apartment.seats, 0);
  assert.doesNotThrow(() => validateListing(apartment));
});
