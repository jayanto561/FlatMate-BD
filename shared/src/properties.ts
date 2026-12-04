import type { MatchListing } from './matching'
export interface OwnerProperty {
  id: string
  ownerUid: string
  name: string
  kind: string
  address: string
  description: string
  contact: string
  phone: string
  email: string
}
export const emptyProperty = (ownerUid: string): OwnerProperty => ({
  id: '',
  ownerUid,
  name: '',
  kind: 'Residential building',
  address: '',
  description: '',
  contact: '',
  phone: '',
  email: '',
})
export const normalizedName = (name: string) =>
  name.trim().toLocaleLowerCase().replace(/\s+/g, ' ')
export function validateProperty(
  p: OwnerProperty,
  existing: OwnerProperty[] = [],
) {
  if (!p.ownerUid || !p.name.trim() || !p.address.trim())
    throw new Error('Enter a property name and address.')
  if (
    p.name.trim().length > 100 ||
    p.address.trim().length > 300 ||
    p.description.length > 2000 ||
    p.contact.length > 100 ||
    p.phone.length > 40 ||
    p.email.length > 320
  )
    throw new Error('One of the property details is too long.')
  if (
    existing.some(
      (x) => x.id !== p.id && normalizedName(x.name) === normalizedName(p.name),
    )
  )
    throw new Error(
      'You already have a property with this name. Choose a distinct name.',
    )
}
export function propertyInventory(listings: MatchListing[]) {
  const summary = (units: MatchListing[]) => ({
    total: units.length,
    available: units.filter((l) => l.seats > 0).length,
    rented: units.filter((l) => l.occupancyStatus === 'rented').length,
    unavailable: units.filter(
      (l) => l.seats === 0 && l.occupancyStatus !== 'rented',
    ).length,
    partiallyOccupied: units.filter((l) => l.seats > 0 && l.seats < l.capacity)
      .length,
  })
  return {
    rooms: summary(listings.filter((l) => l.rentalKind !== 'apartment')),
    apartments: summary(listings.filter((l) => l.rentalKind === 'apartment')),
    availableSeats: listings
      .filter((l) => l.rentalKind !== 'apartment')
      .reduce((n, l) => n + l.seats, 0),
  }
}
