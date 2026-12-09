import {
  blendCommute,
  commuteForStudent,
  type CommuteEstimate,
} from './geo/studentRecommend.ts'
import { SEED_UNIVERSITIES, type University } from './geo/universities.ts'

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
  /** Optional: legacy profiles without these fields behave as non-students. */
  isStudent?: boolean
  universityId?: string
}
export interface ApartmentDetails {
  rooms: number | null
  bedrooms: number | null
  bathrooms: number | null
  balconies: number | null
  kitchens: number | null
  floor: number | null
  areaSqft: number | null
  livingRoom: boolean | null
  diningRoom: boolean | null
}
export const emptyApartmentDetails = (): ApartmentDetails => ({
  rooms: 3,
  bedrooms: 2,
  bathrooms: 2,
  balconies: 1,
  kitchens: 1,
  floor: 1,
  areaSqft: 1000,
  livingRoom: true,
  diningRoom: true,
})
export function apartmentSummary(a: ApartmentDetails) {
  const count = (v: number | null, label: string) =>
    v == null ? `${label}: Not provided` : `${v} ${label}`
  const yesNo = (v: boolean | null) =>
    v == null ? 'Not provided' : v ? 'Yes' : 'No'
  return `${count(a.rooms, 'rooms')} · ${count(a.bedrooms, 'bedrooms')} · ${count(a.bathrooms, 'bathrooms')} · ${count(a.balconies, 'balconies')} · ${count(a.kitchens, 'kitchens')} · ${count(a.areaSqft, 'sq ft')} · ${a.floor == null ? 'Floor: Not provided' : a.floor === 0 ? 'Ground floor' : `Floor ${a.floor}`} · Living room: ${yesNo(a.livingRoom)} · Dining room: ${yesNo(a.diningRoom)}`
}
export const smokingRequirements = {
  any: 'No restriction — smokers and non-smokers welcome',
  'non-smoker': 'Non-smokers only',
  'outside-only': 'Smoking outside only',
  smoker: 'Smokers only',
} as const
export type SmokingRequirement = keyof typeof smokingRequirements
export function smokingRequirementLabel(value?: SmokingRequirement) {
  return smokingRequirements[value ?? 'any']
}
function meetsSmokingRequirement(
  requirement: SmokingRequirement | undefined,
  habit: string,
) {
  switch (requirement ?? 'any') {
    case 'any':
      return true
    case 'non-smoker':
      return habit === 'No'
    case 'outside-only':
      return habit === 'No' || habit === 'Outside only'
    case 'smoker':
      return habit === 'Yes' || habit === 'Outside only'
    default:
      return false
  }
}
export const rentAudiences = [
  'anyone',
  'students',
  'students-preferred',
  'professionals',
] as const
export type RentAudience = (typeof rentAudiences)[number]
export const MAX_LISTING_PHOTOS = 8

export const listingTypes = [
  'Room for rent',
  'Apartment for rent',
  'Roommate needed',
] as const
export type ListingType = (typeof listingTypes)[number]
export interface MatchListing {
  id: string
  title: string
  propertyId?: string
  unitName?: string
  needsCompletion?: boolean
  importSource?: { file: string; rowId: string; raw: Record<string, string> }
  allowedTenantTypes?: string[]
  occupancyStatus?: 'available' | 'rented' | 'unavailable'
  area: string
  rent: number
  utilities: number | null
  deposit: number
  rentBasis: string
  rentalKind?: 'room' | 'apartment'
  apartment?: ApartmentDetails | null
  capacity: number
  seats: number
  availableFrom: string
  availableUntil: string
  tenantType: string
  smokingRequirement?: SmokingRequirement
  gender: string
  type: ListingType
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
  /** Optional schema fields: legacy listings omit them and keep their behaviour. */
  location?: { lat: number; lng: number } | null
  address?: string
  rentAudience?: RentAudience
  nearbyUniversities?: string[]
  photos?: string[]
  /** Perceptual hashes (dHash) of each photo, computed in the browser on upload. */
  photoHashes?: string[]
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
  rentalKind: 'room',
  apartment: null,
  capacity: 1,
  seats: 1,
  availableFrom: '',
  availableUntil: '',
  tenantType: '',
  smokingRequirement: 'any',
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
/** Commute is a soft signal, worth 15% of the soft score when a student has a pin and university. */
export const COMMUTE_BLEND_WEIGHT = 0.15
/** Commute counts towards coverage as this many weight points, like one preference. */
export const COMMUTE_COVERAGE_WEIGHT = 15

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
  /** Total weight of preferences the profile actually stated. */
  applicableWeight: number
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
    applicableWeight: total,
  }
}
export interface MatchResult extends Alignment {
  listing: MatchListing
  mutual: boolean
  commute: CommuteEstimate | null
}

export function matchListing(
  profile: MatchProfile,
  listing: MatchListing,
  universities: readonly University[] = SEED_UNIVERSITIES,
): MatchResult | null {
  if (!listingTypes.includes(listing.type)) return null
  // Unknown extra costs cannot satisfy a hard total-monthly-budget constraint.
  if (listing.utilities == null) return null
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
  if (listing.needsCompletion) return null
  if (
    listing.allowedTenantTypes?.length
      ? !listing.allowedTenantTypes.includes(profile.occupation)
      : listing.tenantType && listing.tenantType !== profile.occupation
  )
    return null
  if (listing.gender && listing.gender !== profile.gender) return null
  // Hard audience rule: 'students' excludes non-students, 'professionals' excludes students.
  const audience = listing.rentAudience ?? 'anyone'
  if (audience === 'students' && !profile.isStudent) return null
  if (audience === 'professionals' && profile.isStudent) return null
  if (
    !meetsSmokingRequirement(listing.smokingRequirement, profile.habits.smoking)
  )
    return null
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
    listing.type === 'Room for rent' ||
    listing.type === 'Apartment for rent' ||
    listing.rentalKind === 'apartment'
      ? null
      : alignment(listing.preferences, profile.habits)
  if (reverse?.blocked) return null
  const mutual = reverse?.score != null && forward.score != null
  // The lower directional score prevents one-sided enthusiasm inflating a match.
  const baseScore = mutual
    ? Math.min(forward.score!, reverse!.score!)
    : forward.score
  const baseCoverage = mutual
    ? Math.min(forward.coverage, reverse!.coverage)
    : forward.coverage
  // Commute applies to students only. A missing pin or university lowers coverage
  // but leaves the score unchanged unless a commute value exists to blend in.
  const commuteApplies = profile.isStudent === true
  const commute = commuteApplies
    ? commuteForStudent(listing.location, profile.universityId, universities)
    : null
  const applicable = forward.applicableWeight
  let coverage = baseCoverage
  if (commuteApplies && applicable > 0) {
    const evaluatedBase = (baseCoverage / 100) * applicable
    coverage = Math.round(
      ((evaluatedBase + (commute ? COMMUTE_COVERAGE_WEIGHT : 0)) /
        (applicable + COMMUTE_COVERAGE_WEIGHT)) *
        100,
    )
  }
  const commuteLine = commute
    ? `Commute to ${commute.universityName}: ${commute.km.toFixed(1)} km · ~${commute.walkMin} min walk · ~${commute.transitMin} min by bus/rickshaw (est.)`
    : null
  return {
    ...forward,
    listing,
    mutual,
    commute,
    applicableWeight: applicable,
    score: blendCommute(baseScore, commute, COMMUTE_BLEND_WEIGHT),
    coverage,
    reasons: [
      ...forward.reasons,
      ...(commuteLine ? [commuteLine] : []),
      ...(audience === 'students-preferred' && profile.isStudent
        ? ['Listing prefers students and you are a student']
        : []),
      ...(listing.smokingRequirement && listing.smokingRequirement !== 'any'
        ? [
            `Smoking requirement met: ${smokingRequirementLabel(listing.smokingRequirement)}`,
          ]
        : []),
      ...(mutual ? [`Household preference alignment: ${reverse!.score}%`] : []),
    ],
    differences: [
      ...forward.differences,
      ...(reverse?.differences.map((s) => `Household: ${s}`) ?? []),
    ],
    unknown: [
      ...forward.unknown,
      ...(reverse?.unknown.map((s) => `Household: ${s}`) ?? []),
      ...(commuteApplies && !commute
        ? ['Commute: needs the listing pin and your university']
        : []),
    ],
  }
}
export function rankListings(
  profile: MatchProfile,
  listings: MatchListing[],
  viewerUid?: string,
) {
  return listings
    .filter((l) => !viewerUid || l.authorUid !== viewerUid)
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
  if (!listingTypes.includes(l.type))
    throw new Error('Choose a supported listing type.')
  if (
    l.allowedTenantTypes !== undefined &&
    (!Array.isArray(l.allowedTenantTypes) ||
      l.allowedTenantTypes.some(
        (t) => !['Student', 'Job holder', 'Family', 'Other'].includes(t),
      ))
  )
    throw new Error('Choose valid allowed tenant types.')
  if (
    l.propertyId !== undefined &&
    (typeof l.propertyId !== 'string' || l.propertyId.length > 128)
  )
    throw new Error('Choose a valid property.')
  if (
    l.unitName !== undefined &&
    (typeof l.unitName !== 'string' || l.unitName.length > 100)
  )
    throw new Error('Enter a valid room or apartment number.')
  if (
    l.occupancyStatus !== undefined &&
    (!['available', 'rented', 'unavailable'].includes(l.occupancyStatus) ||
      (l.occupancyStatus === 'available' ? l.seats <= 0 : l.seats !== 0))
  )
    throw new Error(
      'Availability status must agree with the number of available seats or apartments.',
    )

  if (
    l.smokingRequirement !== undefined &&
    !Object.hasOwn(smokingRequirements, l.smokingRequirement)
  )
    throw new Error('Choose a valid tenant smoking requirement.')
  if (
    l.rentalKind !== undefined &&
    !['room', 'apartment'].includes(l.rentalKind)
  )
    throw new Error('Choose Room or Apartment.')
  if (l.rentalKind === 'apartment') {
    const a = l.apartment
    if (!a)
      throw new Error(
        'Provide an apartment layout object; unknown values may be left blank.',
      )
    const bounds = {
      rooms: [1, 50],
      bedrooms: [0, 50],
      bathrooms: [1, 50],
      balconies: [0, 50],
      kitchens: [1, 10],
      floor: [0, 200],
      areaSqft: [100, 100000],
    } as const
    for (const key of Object.keys(bounds) as (keyof typeof bounds)[]) {
      const v = a[key],
        [min, max] = bounds[key]
      if (v !== null && (!Number.isInteger(v) || v < min || v > max))
        throw new Error(
          'Check apartment room counts, floor and size; leave unknown details blank.',
        )
    }
    if (a.bedrooms !== null && a.rooms !== null && a.bedrooms > a.rooms)
      throw new Error('Bedrooms cannot exceed total rooms.')
    if (
      [a.livingRoom, a.diningRoom].some(
        (v) => v !== null && typeof v !== 'boolean',
      )
    )
      throw new Error(
        'Choose Yes, No or Not provided for living and dining rooms.',
      )
    if (
      l.type !== 'Apartment for rent' ||
      l.authorRole !== 'Owner' ||
      l.rentBasis !== 'apartment' ||
      l.capacity !== 1 ||
      ![0, 1].includes(l.seats)
    )
      throw new Error(
        'An apartment must be an owner listing priced for the whole apartment, with available or unavailable status.',
      )
  } else if (
    l.apartment != null ||
    l.rentBasis === 'apartment' ||
    l.type === 'Apartment for rent'
  ) {
    throw new Error(
      'Room listings must use room or seat pricing and cannot include apartment details.',
    )
  }

  if (
    !l.title.trim() ||
    !l.area.trim() ||
    !l.description.trim() ||
    !l.authorUid ||
    !l.authorName.trim()
  )
    throw new Error(
      'Complete the listing details and sign in before publishing.',
    )
  if (
    ![l.rent, l.deposit, l.capacity, l.seats].every(Number.isFinite) ||
    l.rent <= 0 ||
    (l.utilities !== null &&
      (!Number.isFinite(l.utilities) || l.utilities < 0)) ||
    l.deposit < 0 ||
    !Number.isInteger(l.capacity) ||
    !Number.isInteger(l.seats) ||
    l.capacity < 1 ||
    l.seats < 0 ||
    l.seats > l.capacity
  )
    throw new Error('Check rent, shared costs and available seats.')
  if (
    (l.availableFrom && !/^\d{4}-\d{2}-\d{2}$/.test(l.availableFrom)) ||
    (l.availableUntil &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(l.availableUntil) ||
        (l.availableFrom && l.availableUntil < l.availableFrom)))
  )
    throw new Error('Enter a valid availability date range.')
}

/** Switch modes while retaining shared address, pricing and facility answers. */
export function changeRentalKind(
  l: MatchListing,
  kind: 'room' | 'apartment',
): MatchListing {
  if ((l.rentalKind ?? 'room') === kind) return l
  if (kind === 'apartment')
    return {
      ...l,
      rentalKind: kind,
      apartment: emptyApartmentDetails(),
      type: 'Apartment for rent',
      rentBasis: 'apartment',
      capacity: 1,
      seats:
        l.occupancyStatus === 'rented' || l.occupancyStatus === 'unavailable'
          ? 0
          : 1,
      meal: '',
      habits: emptyHabits(),
      preferences: emptyPreferences(),
    }
  return {
    ...l,
    rentalKind: kind,
    apartment: null,
    type: 'Room for rent',
    rentBasis: 'seat',
    capacity: 1,
    seats:
      l.occupancyStatus === 'rented' || l.occupancyStatus === 'unavailable'
        ? 0
        : 1,
  }
}
