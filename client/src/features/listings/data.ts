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
      `${p.title} ${p.area} ${p.author}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  )
}
export const money = (value: number) =>
  new Intl.NumberFormat('en-BD').format(value)
