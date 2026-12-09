import test from "node:test";
import assert from "node:assert/strict";
import {
  dHashFromGray,
  findCrossOwnerDuplicates,
  hammingHex,
  isSameImage,
} from "../shared/src/media/photoHash.ts";

const gradient = (flip = false) =>
  Array.from({ length: 8 }, (_, y) =>
    Array.from({ length: 9 }, (_, x) => (flip ? 255 - x * 28 : x * 28)),
  );

test("dHash is 16 hex characters and deterministic", () => {
  const a = dHashFromGray(gradient());
  assert.match(a, /^[0-9a-f]{16}$/);
  assert.equal(dHashFromGray(gradient()), a);
});

test("reversing brightness flips every bit of the hash", () => {
  const a = dHashFromGray(gradient());
  const b = dHashFromGray(gradient(true));
  assert.equal(hammingHex(a, b), 64);
  assert.equal(isSameImage(a, b), false);
});

test("hamming distance counts differing bits", () => {
  assert.equal(hammingHex("0000000000000000", "0000000000000001"), 1);
  assert.equal(hammingHex("ffffffffffffffff", "0000000000000000"), 64);
  assert.equal(hammingHex("ab", "abc"), Number.POSITIVE_INFINITY);
});

test("bad grid shapes are rejected", () => {
  assert.throws(() => dHashFromGray([[1, 2, 3]]));
});

test("duplicate photos are flagged across owners but not within one owner", () => {
  const h = "abcdef0123456789";
  const near = "abcdef0123456788"; // one bit away
  const flags = findCrossOwnerDuplicates([
    { id: "L1", authorUid: "a", photoHashes: [h] },
    { id: "L2", authorUid: "b", photoHashes: [near] },
    { id: "L3", authorUid: "a", photoHashes: [h] },
    { id: "L4", authorUid: "c", photoHashes: ["0000000000000000"] },
  ]);
  assert.deepEqual(flags.L1, ["L2"]);
  assert.deepEqual(flags.L2.sort(), ["L1", "L3"]);
  assert.equal(flags.L4, undefined);

});
