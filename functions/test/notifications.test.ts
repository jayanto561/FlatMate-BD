import test from 'node:test'
import assert from 'node:assert/strict'
import { notificationFor, staleTokens } from '../src/notifications/logic.ts'

test('message notifications never include the message body', () => {
  const n = notificationFor('message', { conversationId: 'room__bob' })
  assert.equal(n.link, '/messages/room__bob')
  assert.doesNotMatch(n.body, /hello|deposit/i)
})

test('seat decision text matches the outcome', () => {
  assert.match(
    notificationFor('seat-decision', {
      decision: 'accepted',
      listingTitle: 'Room A',
    }).body,
    /accepted/,
  )
  assert.match(
    notificationFor('seat-decision', {
      decision: 'declined',
      listingTitle: 'Room A',
    }).body,
    /declined/,
  )
})

test('listing titles are capped in notification text', () => {
  const n = notificationFor('seat-request', {
    listingTitle: 'x'.repeat(300),
    seats: 2,
  })
  assert.ok(n.body.length < 200)
})

test('only tokens FCM reports as gone are forgotten', () => {
  assert.deepEqual(
    staleTokens(
      ['a', 'b', 'c', 'd'],
      [
        undefined,
        'messaging/registration-token-not-registered',
        'messaging/internal-error',
        'messaging/invalid-registration-token',
      ],
    ),
    ['b', 'd'],
  )
  assert.deepEqual(staleTokens([], []), [])
})
