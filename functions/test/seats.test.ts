import test from 'node:test'
import assert from 'node:assert/strict'
import { applySeatDecision, SeatError } from '../src/seats/logic.ts'

const room = { status: 'approved', rentalKind: 'room', seats: 3, capacity: 4 }

test('accepting takes seats from the listing', () => {
  const out = applySeatDecision(
    { status: 'pending', seats: 2 },
    room,
    'accepted',
  )
  assert.equal(out.status, 'accepted')
  assert.equal(out.listing?.seats, 1)
})

test('accepting more seats than remain is refused and changes nothing', () => {
  assert.throws(
    () => applySeatDecision({ status: 'pending', seats: 4 }, room, 'accepted'),
    (e: unknown) => e instanceof SeatError && e.code === 'failed-precondition',
  )
})

test('only pending requests can be accepted or declined', () => {
  assert.throws(
    () => applySeatDecision({ status: 'accepted', seats: 1 }, room, 'accepted'),
    SeatError,
  )
  assert.throws(
    () =>
      applySeatDecision({ status: 'cancelled', seats: 1 }, room, 'declined'),
    SeatError,
  )
  const declined = applySeatDecision(
    { status: 'pending', seats: 1 },
    room,
    'declined',
  )
  assert.equal(declined.status, 'declined')
  assert.equal(declined.listing, null)
})

test('releasing an accepted request restores seats but never above capacity', () => {
  const out = applySeatDecision(
    { status: 'accepted', seats: 2 },
    { ...room, seats: 3 },
    'released',
  )
  assert.equal(out.listing?.seats, 4)
  assert.throws(
    () => applySeatDecision({ status: 'pending', seats: 1 }, room, 'released'),
    SeatError,
  )
})

test('unapproved listings cannot accept seats', () => {
  assert.throws(
    () =>
      applySeatDecision(
        { status: 'pending', seats: 1 },
        { ...room, status: 'pending' },
        'accepted',
      ),
    SeatError,
  )
})

test('apartment occupancy follows the single unit', () => {
  const apt = {
    status: 'approved',
    rentalKind: 'apartment',
    seats: 1,
    capacity: 1,
    occupancyStatus: 'available',
  }
  const taken = applySeatDecision(
    { status: 'pending', seats: 1 },
    apt,
    'accepted',
  )
  assert.equal(taken.listing?.seats, 0)
  assert.equal(taken.listing?.occupancyStatus, 'rented')
  const back = applySeatDecision(
    { status: 'accepted', seats: 1 },
    { ...apt, seats: 0, occupancyStatus: 'rented' },
    'released',
  )
  assert.equal(back.listing?.seats, 1)
  assert.equal(back.listing?.occupancyStatus, 'available')
})
