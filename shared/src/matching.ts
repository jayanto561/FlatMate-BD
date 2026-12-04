/** Deterministic preference alignment, never a prediction of living outcomes. */
export type Habits = {
  smoking: string
  sleep: string
  cleanliness: number
  guests: number
  noise: number
}
export type Preferences = {
  smoking: string
  sleep: string
  cleanliness: number
  guests: number
  noise: number
  meal: string
  gas: string
  amenities: string[]
  essential: string[]
}
export interface MatchProfile {
  occupation: string
  gender: string
  area: string
  minBudget: number
  maxBudget: number
  moveIn: string
  habits: Habits
  preferences: Preferences
}
export interface MatchListing {
  id: string
  title: string
  area: string
  rent: number
  utilities: number
  deposit: number
  rentBasis: string
  capacity: number
  seats: number
  availableFrom: string
  availableUntil: string
  tenantType: string
  gender: string
  type: string
  authorUid: string
  authorName: string
  authorRole: 'Owner' | 'Student'
  description: string
  amenities: string[]
  meal: string
  gas: string
  habits: Habits
  preferences: Preferences
  status: 'pending' | 'approved' | 'rejected'
  rejectionReason: string
}
export const emptyHabits = (): Habits => ({
  smoking: '',
  sleep: '',
  cleanliness: 0,
  guests: 0,
  noise: 0,
})
export const emptyPreferences = (): Preferences => ({
  ...emptyHabits(),
  meal: '',
  gas: '',
  amenities: [],
  essential: [],
})
export const emptyMatchProfile = (): MatchProfile => ({
  occupation: '',
  gender: '',
  area: '',
  minBudget: 0,
  maxBudget: 8000,
  moveIn: '',
  habits: emptyHabits(),
  preferences: emptyPreferences(),
})
export const emptyMatchListing = (): Omit<MatchListing, 'id'> => ({
  title: '',
  area: '',
  rent: 5000,
  utilities: 0,
  deposit: 0,
  rentBasis: 'seat',
  capacity: 1,
  seats: 1,
  availableFrom: '',
  availableUntil: '',
  tenantType: '',
  gender: '',
  type: 'Roommate needed',
  authorUid: '',
  authorName: '',
  authorRole: 'Student',
  description: '',
  amenities: [],
  meal: '',
  gas: '',
  habits: emptyHabits(),
  preferences: emptyPreferences(),
  status: 'pending',
  rejectionReason: '',
})
export const weights: Record<string, number> = {
  smoking: 4,
  sleep: 3,
  cleanliness: 3,
  guests: 2,
  noise: 3,
  meal: 2,
  gas: 1,
  amenities: 2,
}
const normal = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ')
const known = (v: unknown) =>
  v !== '' && v !== 0 && v !== undefined && v !== null
export interface Alignment {
  score: number | null
  coverage: number
  reasons: string[]
  differences: string[]
  unknown: string[]
  blocked: boolean
}
function alignment(
  wanted: Preferences,
  actual: Habits & { meal?: string; gas?: string; amenities?: string[] },
): Alignment {
  let total = 0,
    evaluated = 0,
    points = 0
  const reasons: string[] = [],
    differences: string[] = [],
    unknown: string[] = []
  let blocked = false
  for (const [key, weight] of Object.entries(weights)) {
    const desired = wanted[key as keyof Preferences]
    const value = actual[key as keyof typeof actual]
    if (Array.isArray(desired) ? !desired.length : !known(desired)) continue
    total += weight
    const label =
      key === 'amenities' ? 'Facilities' : key[0].toUpperCase() + key.slice(1)
    if (!known(value)) {
      unknown.push(`${label}: not provided`)
      if (wanted.essential.includes(key)) blocked = true
      continue
    }
    let similarity: number
    if (Array.isArray(desired)) {
      const facilities = Array.isArray(value) ? value : []
      similarity =
        desired.filter((v) => facilities.includes(v)).length / desired.length
    } else if (typeof desired === 'number' && typeof value === 'number') {
      similarity = Math.max(0, 1 - Math.abs(desired - value) / 4)
    } else similarity = desired === value ? 1 : 0
    evaluated += weight
    points += weight * similarity
    if (similarity === 1) reasons.push(`${label}: matches your preference`)
    else
      differences.push(
        `${label}: ${similarity > 0 ? 'partially matches' : 'differs from'} your preference`,
      )
    if (wanted.essential.includes(key) && similarity !== 1) blocked = true
  }
  return {
    score: evaluated ? Math.round((points / evaluated) * 100) : null,
    coverage: total ? Math.round((evaluated / total) * 100) : 0,
    reasons,
    differences,
    unknown,
    blocked,
  }
}
export interface MatchResult extends Alignment {
  listing: MatchListing
  mutual: boolean
}
export function matchListing(
  profile: MatchProfile,
  listing: MatchListing,
): MatchResult | null {
  const cost = listing.rent + listing.utilities
  if (
    listing.status !== 'approved' ||
    listing.seats <= 0 ||
    cost < profile.minBudget ||
    cost > profile.maxBudget
  )
    return null
  if (profile.area && !normal(listing.area).includes(normal(profile.area)))
    return null
  if (listing.tenantType && listing.tenantType !== profile.occupation)
    return null
  if (listing.gender && listing.gender !== profile.gender) return null
  // Unknown dates cannot satisfy a specified move-in requirement.
  if (
    profile.moveIn &&
    (!listing.availableFrom ||
      listing.availableFrom > profile.moveIn ||
      (listing.availableUntil && listing.availableUntil < profile.moveIn))
  )
    return null
  const forward = alignment(profile.preferences, {
    ...listing.habits,
    meal: listing.meal,
    gas: listing.gas,
    amenities: listing.amenities,
  })
  if (forward.blocked) return null
  const reverse =
    listing.type === 'Room for rent'
      ? null
      : alignment(listing.preferences, profile.habits)
  if (reverse?.blocked) return null
  const mutual = reverse?.score != null && forward.score != null
  // The lower directional score prevents one-sided enthusiasm inflating a match.
  return {
    ...forward,
    listing,
    mutual,
    score: mutual ? Math.min(forward.score!, reverse!.score!) : forward.score,
    coverage: mutual
      ? Math.min(forward.coverage, reverse!.coverage)
      : forward.coverage,
    reasons: [
      ...forward.reasons,
      ...(mutual ? [`Household preference alignment: ${reverse!.score}%`] : []),
    ],
    differences: [
      ...forward.differences,
      ...(reverse?.differences.map((s) => `Household: ${s}`) ?? []),
    ],
    unknown: [
      ...forward.unknown,
      ...(reverse?.unknown.map((s) => `Household: ${s}`) ?? []),
    ],
  }
}
export function rankListings(profile: MatchProfile, listings: MatchListing[]) {
  return listings
    .map((l) => matchListing(profile, l))
    .filter((r): r is MatchResult => r !== null)
    .sort(
      (a, b) =>
        (b.score ?? -1) - (a.score ?? -1) ||
        b.coverage - a.coverage ||
        a.listing.rent - b.listing.rent ||
        a.listing.id.localeCompare(b.listing.id),
    )
}
export function validateProfile(p: MatchProfile) {
  if (
    !p.area.trim() ||
    !Number.isFinite(p.minBudget) ||
    !Number.isFinite(p.maxBudget) ||
    p.minBudget < 0 ||
    p.maxBudget <= 0 ||
    p.minBudget > p.maxBudget
  )
    throw new Error('Enter an area and a valid budget range.')
}
export function validateListing(l: Omit<MatchListing, 'id'>) {
  if (
    !l.title.trim() ||
    !l.area.trim() ||
    !l.description.trim() ||
    !l.authorUid ||
    !l.authorName.trim()
  )
    throw new Error('Complete the room details and sign in before publishing.')
  if (
    ![l.rent, l.utilities, l.deposit, l.capacity, l.seats].every(
      Number.isFinite,
    ) ||
    l.rent <= 0 ||
    l.utilities < 0 ||
    l.deposit < 0 ||
    !Number.isInteger(l.capacity) ||
    !Number.isInteger(l.seats) ||
    l.capacity < 1 ||
    l.seats < 0 ||
    l.seats > l.capacity
  )
    throw new Error('Check rent, shared costs and available seats.')
  if (
    !l.availableFrom ||
    (l.availableUntil && l.availableUntil < l.availableFrom)
  )
    throw new Error('Enter a valid availability date range.')
}
