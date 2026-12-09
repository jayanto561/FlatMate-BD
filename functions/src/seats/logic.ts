/** Pure seat accounting. Runs inside the seatDecision transaction; no Firestore here. */

export type SeatStatus =
  'pending' | 'accepted' | 'declined' | 'released' | 'cancelled'
export type OwnerDecision = 'accepted' | 'declined' | 'released'

export interface RequestState {
  status: SeatStatus
  seats: number
}

export interface ListingState {
  status: string
  rentalKind: string
  seats: number
  capacity: number
  occupancyStatus?: string
}

export class SeatError extends Error {
  readonly code: 'failed-precondition' | 'invalid-argument'
  constructor(
    code: 'failed-precondition' | 'invalid-argument',
    message: string,
  ) {
    super(message)
    this.code = code
  }
}

export interface SeatOutcome {
  status: SeatStatus
  listing: { seats: number; occupancyStatus?: string } | null
}

/**
 * Accept takes seats, release gives them back, decline changes nothing on the listing.
 * Apartments are a single unit: 0 seats means rented, so occupancy follows the seat count.
 */
export function applySeatDecision(
  req: RequestState,
  listing: ListingState,
  decision: OwnerDecision,
): SeatOutcome {
  if (listing.status !== 'approved' && decision === 'accepted')
    throw new SeatError(
      'failed-precondition',
      'Only approved listings can accept seat requests.',
    )

  if (decision === 'declined') {
    if (req.status !== 'pending')
      throw new SeatError(
        'failed-precondition',
        'Only pending requests can be declined.',
      )
    return { status: 'declined', listing: null }
  }

  if (decision === 'accepted') {
    if (req.status !== 'pending')
      throw new SeatError(
        'failed-precondition',
        'Only pending requests can be accepted.',
      )
    if (listing.seats < req.seats)
      throw new SeatError('failed-precondition', 'Not enough seats are left.')
    return withSeats('accepted', listing, listing.seats - req.seats)
  }

  if (req.status !== 'accepted')
    throw new SeatError(
      'failed-precondition',
      'Only accepted requests can be released.',
    )
  return withSeats(
    'released',
    listing,
    Math.min(listing.capacity, listing.seats + req.seats),
  )
}

function withSeats(
  status: SeatStatus,
  listing: ListingState,
  seats: number,
): SeatOutcome {
  let occupancyStatus = listing.occupancyStatus
  if (listing.rentalKind === 'apartment') {
    if (seats === 0 && occupancyStatus === 'available')
      occupancyStatus = 'rented'
    if (
      seats > 0 &&
      (occupancyStatus === 'rented' || occupancyStatus === 'unavailable')
    )
      occupancyStatus = 'available'
  }
  return { status, listing: { seats, occupancyStatus } }
}
