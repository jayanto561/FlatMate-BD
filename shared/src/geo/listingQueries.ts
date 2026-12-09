import {
  collection,
  getDocs,
  limit as fsLimit,
  orderBy,
  query,
  startAfter,
  where,
  type DocumentSnapshot,
} from 'firebase/firestore'
import { getDb } from '../db'
import { haversineKm } from './distance.ts'
import { geohashCoverForRadius, geohashRange } from './geoCover.ts'
import type { MatchListing } from '../matching'

/** One page of approved listings, newest first. Needs the index on (status, updatedAt). */
export async function fetchApprovedPage(
  pageSize = 24,
  cursor?: DocumentSnapshot,
): Promise<{ items: MatchListing[]; cursor?: DocumentSnapshot }> {
  const constraints = [
    where('status', '==', 'approved'),
    orderBy('updatedAt', 'desc'),
    fsLimit(pageSize),
    ...(cursor ? [startAfter(cursor)] : []),
  ]
  const snap = await getDocs(
    query(collection(getDb(), 'listings'), ...constraints),
  )
  return {
    items: snap.docs.map((d) => ({ ...(d.data() as MatchListing), id: d.id })),
    cursor:
      snap.docs.length === pageSize
        ? snap.docs[snap.docs.length - 1]
        : undefined,
  }
}

/**
 * Approved listings within a radius of a point, using geohash ranges (one query per cell, max 30 cells).
 * Needs the index on (status, geohash). Results are de-duplicated and sorted by distance.
 */
export async function fetchNearbyApproved(
  lat: number,
  lng: number,
  radiusKm = 5,
): Promise<(MatchListing & { distanceKm: number })[]> {
  const cells = geohashCoverForRadius(lat, lng, radiusKm)
  if (cells.length > 30)
    throw new Error('Search area is too large; reduce the radius.')
  const col = collection(getDb(), 'listings')
  const snaps = await Promise.all(
    cells.map((cell) => {
      const r = geohashRange(cell)
      return getDocs(
        query(
          col,
          where('status', '==', 'approved'),
          where('geohash', '>=', r.start),
          where('geohash', '<', r.end),
        ),
      )
    }),
  )
  const seen = new Map<string, MatchListing & { distanceKm: number }>()
  for (const snap of snaps) {
    for (const d of snap.docs) {
      const data = d.data() as MatchListing
      const loc = data.location
      if (!loc || seen.has(d.id)) continue
      const distanceKm = haversineKm(
        { lat, lng },
        { lat: loc.lat, lng: loc.lng },
      )
      if (distanceKm <= radiusKm)
        seen.set(d.id, { ...data, id: d.id, distanceKm })
    }
  }
  return [...seen.values()].sort((a, b) => a.distanceKm - b.distanceKm)
}
