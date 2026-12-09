import {
  estimateTransitMin,
  estimateWalkMin,
  haversineKm,
  type LatLng,
} from './distance.ts'
import { SEED_UNIVERSITIES, type University } from './universities.ts'

export interface NearbyUniversity {
  university: University
  km: number
  walkMin: number
  transitMin: number
}

export interface StudentProfileLike {
  isStudent?: boolean
  universityId?: string
}

/** Universities within `radiusKm` of a point, nearest first. */
export function nearbyUniversities(
  point: LatLng,
  radiusKm = 5,
  limit = 5,
  universities: readonly University[] = SEED_UNIVERSITIES,
): NearbyUniversity[] {
  return universities
    .filter((u) => u.active !== false)
    .map((university) => {
      const km = haversineKm(point, university)
      return {
        university,
        km,
        walkMin: estimateWalkMin(km),
        transitMin: estimateTransitMin(km),
      }
    })
    .filter((n) => n.km <= radiusKm)
    .sort(
      (a, b) => a.km - b.km || a.university.id.localeCompare(b.university.id),
    )
    .slice(0, Math.max(0, limit))
}

/** A student is someone who declared it and picked a university. */
export function studentEligibility(profile: StudentProfileLike): {
  eligible: boolean
  reason: string
} {
  if (!profile.isStudent)
    return { eligible: false, reason: 'Profile is not marked as a student.' }
  if (!profile.universityId)
    return {
      eligible: false,
      reason: 'Choose your university to see commute estimates.',
    }
  return { eligible: true, reason: 'Student with a university selected.' }
}

export interface CommuteEstimate {
  universityId: string
  universityName: string
  km: number
  walkMin: number
  transitMin: number
  /** 1 at <= 1 km, 0 at >= 10 km, linear in between. */
  score: number
}

/** Linear commute score: 1 at <= 1 km, 0 at >= 10 km. */
export function commuteScore(km: number): number {
  if (!Number.isFinite(km)) return 0
  if (km <= 1) return 1
  if (km >= 10) return 0
  return (10 - km) / 9
}

/** Commute from a listing pin to the student's university, or null when either is unknown. */
export function commuteForStudent(
  point: LatLng | null | undefined,
  universityId: string | undefined,
  universities: readonly University[] = SEED_UNIVERSITIES,
): CommuteEstimate | null {
  if (!point || !universityId) return null
  const university = universities.find((u) => u.id === universityId)
  if (!university) return null
  const km = haversineKm(point, university)
  return {
    universityId,
    universityName: university.shortName,
    km,
    walkMin: estimateWalkMin(km),
    transitMin: estimateTransitMin(km),
    score: commuteScore(km),
  }
}

/**
 * Blends a soft preference score (0-100) with a commute score at `weight`.
 * A null soft score stays null: commute alone never creates a percentage.
 */
export function blendCommute(
  softScore: number | null,
  commute: Pick<CommuteEstimate, 'score'> | null,
  weight = 0.15,
): number | null {
  if (softScore == null || commute == null) return softScore
  return Math.round((1 - weight) * softScore + weight * commute.score * 100)
}

/** Suggested universities for a listing pin, used for the owner preview and saved list. */
export function suggestUniversitiesForListing(
  point: LatLng,
  radiusKm = 5,
  limit = 5,
  universities: readonly University[] = SEED_UNIVERSITIES,
): NearbyUniversity[] {
  return nearbyUniversities(point, radiusKm, limit, universities)
}

/** Plain-language commute line, e.g. "12 min by rickshaw/bus to NSU (est.)". */
export function formatCommuteLine(n: {
  transitMin: number
  university: Pick<University, 'shortName'>
}): string {
  return `${n.transitMin} min by rickshaw/bus to ${n.university.shortName} (est.)`
}
