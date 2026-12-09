/**
 * Visible text for the shared inbox and seat-request components. English is the default; an app
 * that has translations (the client, through react-i18next) passes its own values in `labels`.
 */
export interface InboxLabels {
  region: string
  conversations: string
  empty: string
  fallbackName: string
  choose: string
  threadMessages: string
  message: string
  send: string
  sending: string
  notSent: string
  block: string
  unblock: string
}

export const INBOX_LABELS: InboxLabels = {
  region: 'Messages',
  conversations: 'Conversations',
  empty: 'No conversations yet.',
  fallbackName: 'Conversation',
  choose: 'Choose a conversation.',
  threadMessages: 'Messages in this conversation',
  message: 'Message',
  send: 'Send',
  sending: 'Sending…',
  notSent: 'Message not sent.',
  block: 'Block this person',
  unblock: 'Unblock this person',
}

export interface SeatLabels {
  ownerTitle: string
  myTitle: string
  empty: string
  accept: string
  decline: string
  release: string
  cancel: string
  updateFailed: string
  /** Text after the requester's name, e.g. "wants 2 seats on Sunny room". */
  ownerLine: (seats: number, listingTitle: string) => string
  /** One of the requester's own requests, e.g. "Sunny room — 2 seats". */
  myLine: (listingTitle: string, seats: number) => string
  /** Request status shown to people; unknown values are shown as stored. */
  status: Record<string, string>
}

const seatWord = (n: number) => (n === 1 ? 'seat' : 'seats')

export const SEAT_LABELS: SeatLabels = {
  ownerTitle: 'Seat requests',
  myTitle: 'My seat requests',
  empty: 'No seat requests yet.',
  accept: 'Accept',
  decline: 'Decline',
  release: 'Release seats',
  cancel: 'Cancel',
  updateFailed: 'Could not update this request.',
  ownerLine: (seats, title) => `wants ${seats} ${seatWord(seats)} on ${title}`,
  myLine: (title, seats) => `${title} — ${seats} ${seatWord(seats)}`,
  status: {
    pending: 'pending',
    accepted: 'accepted',
    declined: 'declined',
    cancelled: 'cancelled',
    released: 'released',
  },
}
