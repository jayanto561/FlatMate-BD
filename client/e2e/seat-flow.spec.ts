import { test, expect } from '@playwright/test'
import {
  LISTING_ID,
  OWNER,
  STUDENT,
  TEST_PASSWORD,
  readDoc,
} from './support/emulator'

const OWNER_APP = 'http://localhost:5174'

async function signInWithTestAccount(
  page: import('@playwright/test').Page,
  email: string,
) {
  const form = page.getByRole('form', { name: 'Emulator test sign-in' })
  await form.getByLabel('Email').fill(email)
  await form.getByLabel('Password').fill(TEST_PASSWORD)
  await form.getByRole('button', { name: 'Sign in with test account' }).click()
}

test('student requests a seat and messages the poster; owner accepts; student sees the decision', async ({
  browser,
}) => {
  const studentCtx = await browser.newContext()
  const ownerCtx = await browser.newContext()
  const student = await studentCtx.newPage()
  const owner = await ownerCtx.newPage()

  // Student signs in on the client app.
  await student.goto('/login')
  await signInWithTestAccount(student, STUDENT.email)
  await expect(student).toHaveURL('http://localhost:4173/')

  // Student opens the seeded room, asks for a seat, then messages the poster.
  await student.goto(`/rooms/${LISTING_ID}`)
  await expect(
    student.getByRole('heading', { name: 'Bright room near the bus stop' }),
  ).toBeVisible()
  await student.getByRole('button', { name: 'Request a seat' }).click()
  await expect(student.getByRole('status')).toContainText('Seat request sent')

  await student.getByRole('button', { name: 'Message the poster' }).click()
  await expect(student).toHaveURL(/\/messages\//)
  await student
    .getByRole('textbox', { name: 'Message', exact: true })
    .fill('Is it free in May?')
  await student.getByRole('button', { name: 'Send' }).click()
  await expect(
    student
      .getByRole('list', { name: 'Messages in this conversation' })
      .getByText('Is it free in May?'),
  ).toBeVisible()

  // Owner signs in, opens Messages, and accepts the seat request.
  await owner.goto(OWNER_APP)
  await signInWithTestAccount(owner, OWNER.email)
  await owner.getByRole('button', { name: 'Messages' }).click()
  const seatSection = owner.getByRole('region', { name: 'Seat requests' })
  await expect(seatSection.getByText(/wants 1 seat/)).toBeVisible()
  await seatSection.getByRole('button', { name: 'Accept' }).click()
  await expect(seatSection.getByText('accepted')).toBeVisible()

  // Seat count dropped on the listing (server transaction).
  const listing = await readDoc(`listings/${LISTING_ID}`)
  expect(listing.seats?.integerValue).toBe('1')

  // Student sees the decision and a notification.
  await student.goto('/messages')
  const mine = student.getByRole('region', { name: 'My seat requests' })
  await expect(mine.getByText('accepted')).toBeVisible()
  await student.goto('/notifications')
  await expect(student.getByText('Seat request accepted')).toBeVisible()

  await studentCtx.close()
  await ownerCtx.close()
})
