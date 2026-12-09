import test from "node:test";
import assert from "node:assert/strict";
import {
  geohashCoverForRadius,
  geohashRange,
} from "../shared/src/geo/geoCover.ts";
import { encodeGeohash } from "../shared/src/geo/geohash.ts";
import { haversineKm } from "../shared/src/geo/distance.ts";

test("the cover includes the centre cell and every sampled point inside the radius", () => {
  const lat = 23.8152,
    lng = 90.4254,
    r = 5;
  const cover = new Set(geohashCoverForRadius(lat, lng, r));
  assert.ok(cover.has(encodeGeohash(lat, lng, 6)));
  for (let i = 0; i < 400; i++) {
    const angle = (i / 400) * 2 * Math.PI;
    const d = (r * 0.98 * Math.sqrt(i % 7)) / Math.sqrt(6);
    const la = lat + (d / 111) * Math.cos(angle);
    const ln =
      lng + (d / (111 * Math.cos((lat * Math.PI) / 180))) * Math.sin(angle);
    if (haversineKm({ lat, lng }, { lat: la, lng: ln }) <= r)
      assert.ok(cover.has(encodeGeohash(la, ln, 6)), "missed a point");
  }
});

test("the cover stays small for a 5 km search", () => {
  const cover = geohashCoverForRadius(23.8152, 90.4254, 5);
  assert.ok(
    cover.length > 5 && cover.length < 200,
    `unexpected cover size ${cover.length}`,
  );
});

test("ranges bracket every geohash that starts with the cell", () => {
  const { start, end } = geohashRange("wh4ef2");
  const inside = "wh4ef2zzzz";
  assert.ok(inside >= start && inside < end);
  assert.ok(!("wh4ef3" >= start && "wh4ef3" < end));
});

test("radius limits are enforced", () => {
  assert.throws(() => geohashCoverForRadius(23.8, 90.4, 0));
  assert.throws(() => geohashCoverForRadius(23.8, 90.4, 80));
});
