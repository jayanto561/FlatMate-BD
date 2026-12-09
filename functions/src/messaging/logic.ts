/** Pure rules for messages and seat requests written by callables. No Firestore here. */

export const MESSAGE_MAX_CHARS = 1000
export const MAX_SEATS_PER_REQUEST = 5
export const DAILY_MESSAGE_LIMIT = 200
export const DAILY_SEAT_REQUEST_LIMIT = 20
export const DAILY_THREAD_LIMIT = 30

export class MessagingError extends Error {
  readonly code:
    | 'invalid-argument'
    | 'not-found'
    | 'permission-denied'
    | 'failed-precondition'
  constructor(code: MessagingError['code'], message: string) {
    super(message)
    this.code = code
  }
}

/** Trims, strips NUL characters and enforces the 1–1000 character range. */
export function cleanMessageText(raw: unknown): string {
  if (typeof raw !== 'string')
    throw new MessagingError('invalid-argument', 'Write a message first.')
  const text = raw.replace(/\u0000/g, '').trim()
  if (!text)
    throw new MessagingError('invalid-argument', 'Write a message first.')
  if (text.length > MESSAGE_MAX_CHARS)
    throw new MessagingError(
      'invalid-argument',
      `Keep messages under ${MESSAGE_MAX_CHARS} characters.`,
    )
  return text
}

export function validateSeatCount(raw: unknown): number {
  if (
    typeof raw !== 'number' ||
    !Number.isInteger(raw) ||
    raw < 1 ||
    raw > MAX_SEATS_PER_REQUEST
  )
    throw new MessagingError(
      'invalid-argument',
      `Ask for 1 to ${MAX_SEATS_PER_REQUEST} seats.`,
    )
  return raw
}

/** Conversation ids are `${listingId}__${requesterUid}`; both parts are Firestore-safe ids. */
export function validConversationId(raw: unknown): raw is string {
  return typeof raw === 'string' && /^[\w-]{1,200}__[\w-]{1,200}$/.test(raw)
}

export function validListingId(raw: unknown): raw is string {
  return typeof raw === 'string' && /^[\w-]{1,200}$/.test(raw)
}

/** A seat request can be placed only on an approved listing, not your own, with enough seats left. */
export function checkSeatRequest(input: {
  listingStatus: string
  authorUid: string
  requesterUid: string
  seats: number
  available: number
}): void {
  if (input.listingStatus !== 'approved')
    throw new MessagingError(
      'failed-precondition',
      'This listing is not open yet.',
    )
  if (input.authorUid === input.requesterUid)
    throw new MessagingError('failed-precondition', 'This is your own listing.')
  if (input.seats > input.available)
    throw new MessagingError(
      'failed-precondition',
      'Not enough seats are left for that request.',
    )
}

/** Starting a thread needs an approved listing that is not your own. */
export function checkThreadStart(input: {
  listingStatus: string
  authorUid: string
  requesterUid: string
}): void {
  if (input.authorUid === input.requesterUid)
    throw new MessagingError('failed-precondition', 'This is your own listing.')
  if (input.listingStatus !== 'approved')
    throw new MessagingError(
      'failed-precondition',
      'This listing is not open yet.',
    )
}
