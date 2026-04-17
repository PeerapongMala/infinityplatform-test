import { test, expect } from '@playwright/test'

test.describe('Navigation & Error Pages', () => {
  test('404 page shows custom error', async ({ page }) => {
    await page.goto('/this-page-does-not-exist')
    await expect(page.locator('text=404')).toBeVisible()
  })

  test('home page redirects guest to login', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveURL(/\/login/)
  })

  test('language selector is visible on login', async ({ page }) => {
    await page.goto('/login')
    // Language selector should be on auth pages
    await expect(page.locator('text=English').or(page.locator('text=ไทย'))).toBeVisible()
  })
})
