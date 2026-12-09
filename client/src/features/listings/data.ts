import type { ApartmentDetails, SmokingRequirement } from '@shared'
import { listingTypes } from '@shared'
import type { ListingType } from '@shared'
export type PostType = ListingType
export interface Listing {
  id: string
  title: string
  area: string
  rent: number
  utilities?: number | null
  deposit?: number
  rentalKind?: 'room' | 'apartment'
  apartment?: ApartmentDetails | null
  smokingRequirement?: SmokingRequirement
  rentBasis?: string
  type: PostType
  author: string
  role: 'Owner' | 'Student'
  seats: number
  description: string
  amenities: string[]
  status: 'approved' | 'pending' | 'rejected'
  image: string
  /** Photos the owner uploaded for this post. Shown instead of the fallback picture. */
  photos?: string[]
}
export const postTypes: PostType[] = [...listingTypes]
export function filterListings(
  listings: Listing[],
  query: string,
  type: string,
  maxRent: number,
) {
  return listings.filter(
    (p) =>
      p.status === 'approved' &&
      listingTypes.includes(p.type) &&
      (!type || p.type === type) &&
      (p.utilities !== null || !Number.isFinite(maxRent)) &&
      p.rent + (p.utilities ?? 0) <= maxRent &&
      matchesQuery(p, query),
  )
}

/**
 * Every word typed must appear somewhere in the post: title, area, poster, description or amenities.
 * Case-insensitive; extra spaces are ignored, so "dhanmondi  room" matches a Dhanmondi room post.
 */
export function matchesQuery(p: Listing, query: string) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return true
  const haystack = [
    p.title,
    p.area,
    p.author,
    p.description,
    ...(p.amenities ?? []),
  ]
    .join(' ')
    .toLowerCase()
  return words.every((w) => haystack.includes(w))
}
export const money = (value: number) =>
  new Intl.NumberFormat('en-BD').format(value)

/**
 * Generic room photos (Unsplash licence, no attribution needed, shown by hotlink). Used only when an
 * owner has not uploaded their own photos. They are not photos of real Bangladeshi rooms.
 */
export const GENERIC_ROOM_PHOTOS = [
  'photo-1737045850127-826cbb1751e7',
  'photo-1737045466261-92204d753268',
  'photo-1707243794846-e9b391b07dcd',
  'photo-1757924461488-ef9ad0670978',
]

/** Picks one generic photo per listing id, so neighbouring posts do not all show the same picture. */
export function genericRoomPhoto(id: string): string {
  let hash = 0
  for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return GENERIC_ROOM_PHOTOS[hash % GENERIC_ROOM_PHOTOS.length]
}
