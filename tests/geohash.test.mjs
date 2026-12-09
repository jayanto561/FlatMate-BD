import test from "node:test";
import assert from "node:assert/strict";
import { encodeGeohash } from "../shared/src/geo/geohash.ts";

test("known geohash values", () => {
  assert.equal(encodeGeohash(57.64911, 10.40744, 11), "u4pruydqqvj");
  assert.equal(encodeGeohash(57.64911, 10.40744, 6), "u4pruy");
});

test("Dhaka University sits in its own precision-6 cell that neighbours nearby campuses", () => {
  const du = encodeGeohash(23.7337, 90.3925);
  const nsu = encodeGeohash(23.8152, 90.4254);
  assert.equal(du.length, 6);
  assert.notEqual(du, nsu);
  assert.equal(du.slice(0, 3), encodeGeohash(23.7337, 90.3925, 3));
});

test("rejects invalid coordinates", () => {
  assert.throws(() => encodeGeohash(Number.NaN, 90));
});
