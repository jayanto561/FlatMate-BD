import test from 'node:test'
import assert from 'node:assert/strict'
import {
  validateReport,
  isOwnIdPath,
  takeDailySlot,
  ModerationError,
  DAILY_REPORT_LIMIT,
} from '../src/moderation/logic.ts'

test('reports need a known target type, a safe id and a known reason', () => {
  const ok = validateReport({
    targetType: 'listing',
    targetId: 'room-1',
    reason: 'scam',
    details: 'asks deposit first',
  })
  assert.equal(ok.reason, 'scam')
  assert.throws(
    () =>
      validateReport({
        targetType: 'message',
        targetId: 'x',
        reason: 'spam',
        details: '',
      }),
    ModerationError,
  )
  assert.throws(
    () =>
      validateReport({
        targetType: 'listing',
        targetId: '../etc',
        reason: 'spam',
        details: '',
      }),
    ModerationError,
  )
  assert.throws(
    () =>
      validateReport({
        targetType: 'listing',
        targetId: 'x',
        reason: 'rude',
        details: '',
      }),
    ModerationError,
  )
})

test('report details are capped at 500 characters', () => {
  const r = validateReport({
    targetType: 'user',
    targetId: 'bob',
    reason: 'other',
    details: 'x'.repeat(900),
  })
  assert.equal(r.details.length, 500)
  const none = validateReport({
    targetType: 'user',
    targetId: 'bob',
    reason: 'other',
    details: 42,
  })
  assert.equal(none.details, '')
})

test('ID uploads only count when they sit in the caller folder', () => {
  assert.equal(isOwnIdPath('idVerifications/alice/abc.jpg', 'alice'), true)
  assert.equal(isOwnIdPath('idVerifications/bob/abc.jpg', 'alice'), false)
  assert.equal(
    isOwnIdPath('idVerifications/alice/../bob/x.jpg', 'alice'),
    false,
  )
  assert.equal(isOwnIdPath('idVerifications/alice/sub/x.jpg', 'alice'), false)
})

test('daily limits allow up to the cap and then refuse', () => {
  assert.deepEqual(takeDailySlot(undefined, 3), { allowed: true, next: 1 })
  assert.deepEqual(takeDailySlot(2, 3), { allowed: true, next: 3 })
  assert.deepEqual(takeDailySlot(3, 3), { allowed: false, next: 3 })
  assert.equal(DAILY_REPORT_LIMIT, 20)
})
