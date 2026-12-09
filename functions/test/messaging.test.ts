import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MESSAGE_MAX_CHARS,
  MessagingError,
  checkSeatRequest,
  checkThreadStart,
  cleanMessageText,
  validConversationId,
  validateSeatCount,
} from '../src/messaging/logic.ts'

test('messages are trimmed and kept between 1 and 1000 characters', () => {
  assert.equal(cleanMessageText('  hi there \n'), 'hi there')
  assert.throws(() => cleanMessageText('   '), MessagingError)
  assert.throws(() => cleanMessageText(42), MessagingError)
  assert.throws(
    () => cleanMessageText('x'.repeat(MESSAGE_MAX_CHARS + 1)),
    MessagingError,
  )
  assert.equal(
    cleanMessageText('x'.repeat(MESSAGE_MAX_CHARS)).length,
    MESSAGE_MAX_CHARS,
  )
})

test('seat counts are whole numbers from 1 to 5', () => {
  assert.equal(validateSeatCount(1), 1)
  assert.equal(validateSeatCount(5), 5)
  for (const bad of [0, 6, 1.5, '2', null])
    assert.throws(() => validateSeatCount(bad), MessagingError)
})

test('conversation ids must look like listing__uid', () => {
  assert.equal(validConversationId('abc123__uid_9'), true)
  assert.equal(validConversationId('no-separator'), false)
  assert.equal(validConversationId('a__b__c/../x'), false)
})

test('a seat request needs an approved listing, another poster and enough seats', () => {
  const base = {
    listingStatus: 'approved',
    authorUid: 'owner',
    requesterUid: 'student',
    seats: 1,
    available: 2,
  }
  assert.doesNotThrow(() => checkSeatRequest(base))
  assert.throws(
    () => checkSeatRequest({ ...base, listingStatus: 'pending' }),
    MessagingError,
  )
  assert.throws(
    () => checkSeatRequest({ ...base, requesterUid: 'owner' }),
    MessagingError,
  )
  assert.throws(() => checkSeatRequest({ ...base, seats: 3 }), MessagingError)
})

test('a thread needs an approved listing that is not your own', () => {
  const base = {
    listingStatus: 'approved',
    authorUid: 'owner',
    requesterUid: 'student',
  }
  assert.doesNotThrow(() => checkThreadStart(base))
  assert.throws(
    () => checkThreadStart({ ...base, listingStatus: 'pending' }),
    MessagingError,
  )
  assert.throws(
    () => checkThreadStart({ ...base, requesterUid: 'owner' }),
    MessagingError,
  )
})
