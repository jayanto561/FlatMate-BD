import { test, expect } from '@playwright/test'

test('the rooms page loads with the main navigation', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('navigation').first()).toBeVisible()
  await expect(page.getByRole('link', { name: 'Messages' })).toBeVisible()
})

test('switching to Bangla updates the page language and Bangla labels', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('combobox', { name: 'Language' }).selectOption('bn')
  await expect(page.locator('html')).toHaveAttribute('lang', 'bn')
  await expect(page.getByRole('link', { name: 'বার্তা' })).toBeVisible()
})

test('messages ask signed-out visitors to sign in', async ({ page }) => {
  await page.goto('/messages')
  await expect(page.getByText('Sign in to see your messages')).toBeVisible()
})

test('an unknown room shows the unavailable message', async ({ page }) => {
  await page.goto('/rooms/does-not-exist')
  await expect(
    page.getByRole('heading', { name: 'Room unavailable' }),
  ).toBeVisible()
})
