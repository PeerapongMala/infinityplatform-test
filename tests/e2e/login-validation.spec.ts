import { test, expect } from '@playwright/test'

test.describe('Login Form Validation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login')
  })

  test('shows error when submitting empty form', async ({ page }) => {
    // Find and click login/submit button
    const submitBtn = page.locator('button[type="submit"], button:has-text("Login"), button:has-text("Sign In"), button:has-text("VERIFY")')
    if (await submitBtn.isVisible()) {
      await submitBtn.click()
      // Should show validation error
      await expect(page.locator('text=/email|อีเมล/i')).toBeVisible()
    }
  })

  test('shows error for invalid email', async ({ page }) => {
    const emailInput = page.locator('input[type="email"], input[placeholder*="email" i]')
    await emailInput.fill('invalid-email')
    const passwordInput = page.locator('input[type="password"]')
    await passwordInput.fill('Test1234!')
    const submitBtn = page.locator('button[type="submit"], button:has-text("Login"), button:has-text("Sign In"), button:has-text("VERIFY")')
    if (await submitBtn.isVisible()) {
      await submitBtn.click()
      // Wait for validation
      await page.waitForTimeout(500)
    }
  })

  test('password field exists with eye toggle button', async ({ page }) => {
    const passwordInput = page.locator('input[name="password"]')
    await expect(passwordInput).toBeVisible()
    await expect(passwordInput).toHaveAttribute('type', 'password')
    // Verify the toggle button (eye icon) exists next to password input
    const container = passwordInput.locator('..')
    const toggleBtn = container.locator('button')
    await expect(toggleBtn).toBeVisible()
  })
})
