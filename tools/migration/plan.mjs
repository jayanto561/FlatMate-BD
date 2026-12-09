/**
 * Pure migration plan for legacy listings. Adds only missing optional fields with safe defaults.
 * It never changes status, seats, prices, ownership or approval, so visible listings keep their state.
 */
const BASE32 = "0123456789bcdefghjkmnpqrstuvwxyz";

export function geohash6(lat, lng) {
  let latMin = -90,
    latMax = 90,
    lngMin = -180,
    lngMax = 180,
    hash = "",
    bit = 0,
    ch = 0,
    even = true;
  while (hash.length < 6) {
    if (even) {
      const mid = (lngMin + lngMax) / 2;
      if (lng >= mid) {
        ch = (ch << 1) | 1;
        lngMin = mid;
      } else {
        ch <<= 1;
        lngMax = mid;
      }
    } else {
      const mid = (latMin + latMax) / 2;
      if (lat >= mid) {
        ch = (ch << 1) | 1;
        latMin = mid;
      } else {
        ch <<= 1;
        latMax = mid;
      }
    }
    even = !even;
    if (++bit === 5) {
      hash += BASE32[ch];
      bit = 0;
      ch = 0;
    }
  }
  return hash;
}

const hasLocation = (loc) =>
  loc && Number.isFinite(loc.lat) && Number.isFinite(loc.lng);

/** Returns { patch, skipped } for one listing document. Empty patch means nothing to do. */
export function planListingMigration(data) {
  if (data.importSource && data.needsCompletion === true) {
    return {
      patch: {},
      skipped: "Imported listing still needs completion; left for the owner.",
    };
  }
  const patch = {};
  if (data.matchingVersion !== 1) patch.matchingVersion = 1;
  if (!("rentAudience" in data)) patch.rentAudience = "anyone";
  if (!("location" in data)) patch.location = null;
  if (!("address" in data)) patch.address = "";
  if (!Array.isArray(data.nearbyUniversities)) patch.nearbyUniversities = [];
  if (!Array.isArray(data.photos)) patch.photos = [];
  if (!Array.isArray(data.photoHashes)) patch.photoHashes = [];
  if (hasLocation(data.location) && typeof data.geohash !== "string") {
    patch.geohash = geohash6(data.location.lat, data.location.lng);
  }
  return { patch, skipped: null };
}
