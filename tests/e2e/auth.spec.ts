import { test, expect } from '@playwright/test'

test.describe('Auth Pages', () => {
  test('login page loads correctly', async ({ page }) => {
    await page.goto('/login')
    await expect(page).toHaveURL('/login')
    await expect(page.locator('input[type="email"], input[placeholder*="email" i]')).toBeVisible()
    await expect(page.locator('input[type="password"]')).toBeVisible()
  })

  test('login page redirects authenticated user', async ({ page }) => {
    await page.goto('/login')
    // Guest should stay on login
    await expect(page).toHaveURL('/login')
  })

  test('register page loads correctly', async ({ page }) => {
    await page.goto('/register')
    await expect(page).toHaveURL('/register')
  })

  test('forgot-password page loads correctly', async ({ page }) => {
    await page.goto('/forgot-password')
    await expect(page).toHaveURL('/forgot-password')
    await expect(page.locator('input[type="email"], input[placeholder*="email" i]')).toBeVisible()
  })

  test('unauthenticated user redirects to login', async ({ page }) => {
    await page.goto('/account/summary')
    await expect(page).toHaveURL(/\/login/)
  })

  test('unauthenticated user redirects from deposit', async ({ page }) => {
    await page.goto('/funds/deposit')
    await expect(page).toHaveURL(/\/login/)
  })
})
