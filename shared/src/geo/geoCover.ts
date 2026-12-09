import { encodeGeohash } from './geohash.ts'
import { haversineKm } from './distance.ts'

/** Geohash precision-6 cells that cover a circle. Sampled on a grid finer than one cell, so no cell is missed. */
export function geohashCoverForRadius(
  lat: number,
  lng: number,
  radiusKm: number,
): string[] {
  if (!(radiusKm > 0) || radiusKm > 50)
    throw new Error('Radius must be between 0 and 50 km.')
  const dLat = radiusKm / 111
  const dLng = radiusKm / (111 * Math.cos((lat * Math.PI) / 180))
  const step = 0.004 // about 450 m, finer than a precision-6 cell in both directions
  const cells = new Set<string>()
  for (let la = lat - dLat; la <= lat + dLat + step; la += step) {
    for (let ln = lng - dLng; ln <= lng + dLng + step; ln += step) {
      if (haversineKm({ lat, lng }, { lat: la, lng: ln }) <= radiusKm + 0.5)
        cells.add(encodeGeohash(la, ln, 6))
    }
  }
  return [...cells].sort()
}

/** Range bounds for one cell: any geohash that starts with the cell lies between these strings. */
export function geohashRange(cell: string): { start: string; end: string } {
  return { start: cell, end: `${cell}~` }
}
