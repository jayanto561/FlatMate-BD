/** Pure notification text. Messages never include the message body, so push or email cannot leak it. */

export type NotificationKind = 'message' | 'seat-request' | 'seat-decision'

export interface NotificationDraft {
  kind: NotificationKind
  title: string
  body: string
  link: string
}

export function notificationFor(
  kind: NotificationKind,
  detail: {
    listingTitle?: string
    conversationId?: string
    decision?: string
    seats?: number
  },
): NotificationDraft {
  const title = (detail.listingTitle ?? 'your listing').slice(0, 120)
  switch (kind) {
    case 'message':
      return {
        kind,
        title: 'New message',
        body: 'You have a new message. Open FlatMate BD to read it.',
        link: `/messages/${detail.conversationId ?? ''}`,
      }
    case 'seat-request':
      return {
        kind,
        title: 'New seat request',
        body: `Someone asked for ${detail.seats ?? 1} seat(s) on ${title}.`,
        link: '/messages',
      }
    case 'seat-decision':
      return {
        kind,
        title:
          detail.decision === 'accepted'
            ? 'Seat request accepted'
            : 'Seat request declined',
        body: `Your seat request for ${title} was ${detail.decision === 'accepted' ? 'accepted' : 'declined'}.`,
        link: '/messages',
      }
  }
}

/** FCM error codes that mean the browser will never accept this token again. */
const GONE_CODES = [
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
  'messaging/invalid-argument',
]

/** Tokens to delete after a send, given the error code (or none) FCM returned for each. */
export function staleTokens(
  tokens: string[],
  errorCodes: (string | undefined)[],
): string[] {
  return tokens.filter((_, i) => GONE_CODES.includes(errorCodes[i] ?? ''))
}
