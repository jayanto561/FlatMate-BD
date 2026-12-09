/** Straight-line and estimated travel time helpers. Estimates, not routed times. */

export interface LatLng {
  lat: number
  lng: number
}

/** Bangladesh bounding box used to reject pins placed outside the country. */
export const BANGLADESH_BOUNDS = {
  minLat: 20.5,
  maxLat: 26.7,
  minLng: 88,
  maxLng: 92.8,
} as const

/** Walking speed in km/h. */
export const WALK_SPEED_KMH = 5
/** Average public transport speed in km/h (rickshaw, bus mix). */
export const TRANSIT_SPEED_KMH = 14
/** Fixed waiting/boarding allowance added to transit trips, in minutes. */
export const TRANSIT_OVERHEAD_MIN = 5
/** Streets are not straight lines; straight-line distance is scaled by this detour factor. */
export const DETOUR_FACTOR = 1.3

const EARTH_RADIUS_KM = 6371

const toRad = (deg: number) => (deg * Math.PI) / 180

/** Great-circle distance between two points, in kilometres. */
export function haversineKm(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)))
}

/** Estimated walking time in minutes for a straight-line distance in km. */
export function estimateWalkMin(straightKm: number): number {
  return Math.round(((straightKm * DETOUR_FACTOR) / WALK_SPEED_KMH) * 60)
}

/** Estimated public transport time in minutes for a straight-line distance in km. */
export function estimateTransitMin(straightKm: number): number {
  return Math.round(
    ((straightKm * DETOUR_FACTOR) / TRANSIT_SPEED_KMH) * 60 +
      TRANSIT_OVERHEAD_MIN,
  )
}

export function isInBangladesh(p: LatLng): boolean {
  return (
    Number.isFinite(p.lat) &&
    Number.isFinite(p.lng) &&
    p.lat >= BANGLADESH_BOUNDS.minLat &&
    p.lat <= BANGLADESH_BOUNDS.maxLat &&
    p.lng >= BANGLADESH_BOUNDS.minLng &&
    p.lng <= BANGLADESH_BOUNDS.maxLng
  )
}
