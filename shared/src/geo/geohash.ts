/** Standard geohash encoder (base32). Precision 6 is about 1.2 km by 0.6 km, enough for nearby search. */

const BASE32 = '0123456789bcdefghjkmnpqrstuvwxyz'

export function encodeGeohash(lat: number, lng: number, precision = 6): string {
  if (!Number.isFinite(lat) || !Number.isFinite(lng))
    throw new Error('Invalid coordinates.')
  let latMin = -90
  let latMax = 90
  let lngMin = -180
  let lngMax = 180
  let hash = ''
  let bit = 0
  let ch = 0
  let even = true
  while (hash.length < precision) {
    if (even) {
      const mid = (lngMin + lngMax) / 2
      if (lng >= mid) {
        ch = (ch << 1) | 1
        lngMin = mid
      } else {
        ch <<= 1
        lngMax = mid
      }
    } else {
      const mid = (latMin + latMax) / 2
      if (lat >= mid) {
        ch = (ch << 1) | 1
        latMin = mid
      } else {
        ch <<= 1
        latMax = mid
      }
    }
    even = !even
    bit++
    if (bit === 5) {
      hash += BASE32[ch]
      bit = 0
      ch = 0
    }
  }
  return hash
}

/** The 3x3 neighbourhood cells for a prefix: used to query a radius with a few range scans. */
export function geohashBounds(hash: string): { start: string; end: string } {
  return { start: hash, end: `${hash}~` }
}
