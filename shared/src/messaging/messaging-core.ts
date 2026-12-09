/** Pure helpers for conversations and seat requests. No Firebase imports, so tests can load this file directly. */

export const MAX_MESSAGE_CHARS = 1000
export const MAX_SEATS_PER_REQUEST = 5

/** One conversation per listing and requester: a deterministic id makes starting a chat idempotent. */
export function conversationIdFor(
  listingId: string,
  requesterUid: string,
): string {
  return `${listingId}__${requesterUid}`
}

/** Seat requests may repeat after a decline, so the timestamp keeps ids unique. */
export function seatRequestIdFor(
  listingId: string,
  requesterUid: string,
  nowMs: number,
): string {
  return `${listingId}__${requesterUid}__${nowMs}`
}

/** Trims, strips NUL characters and enforces the message length cap. */
export function cleanMessage(raw: unknown): string {
  if (typeof raw !== 'string') throw new Error('Write a message first.')
  const text = raw.replace(/\u0000/g, '').trim()
  if (!text) throw new Error('Write a message first.')
  if (text.length > MAX_MESSAGE_CHARS)
    throw new Error(`Keep messages under ${MAX_MESSAGE_CHARS} characters.`)
  return text
}

export function otherParticipant(
  participants: readonly string[],
  uid: string,
): string | undefined {
  return participants.find((p) => p !== uid)
}

export function validateSeatCount(seats: number, available: number): void {
  if (!Number.isInteger(seats) || seats < 1 || seats > MAX_SEATS_PER_REQUEST)
    throw new Error(`Request between 1 and ${MAX_SEATS_PER_REQUEST} seats.`)
  if (available < seats)
    throw new Error('Not enough seats are left on this listing.')
}

export function canRequestSeat(input: {
  listingStatus: string
  authorUid: string
  requesterUid: string
  seats: number
  available: number
}): void {
  if (input.listingStatus !== 'approved')
    throw new Error('This listing is not open yet.')
  if (input.authorUid === input.requesterUid)
    throw new Error('You cannot request your own listing.')
  validateSeatCount(input.seats, input.available)
}
