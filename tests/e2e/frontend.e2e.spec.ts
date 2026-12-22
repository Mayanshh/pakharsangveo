import { test, expect } from '@playwright/test'

const PUBLIC_ROUTES = [
  '/',
  '/about',
  '/blog',
  '/case-studies',
  '/learn',
  '/learn/free-resources',
  '/learn-performance-marketing',
  '/one-on-one-session',
  '/marketing-calculators',
  '/testimonials',
  '/updates',
  '/updates/q4',
  '/updates/q4/november',
  '/services/branding',
]

test.describe('Public Frontend Regression', () => {
  for (const route of PUBLIC_ROUTES) {
    test(`loads ${route} cleanly without runtime errors`, async ({ page }) => {
      const pageErrors: string[] = []
      page.on('pageerror', (err) => pageErrors.push(err.message))

      const response = await page.goto(`http://localhost:3000${route}`)
      expect(response?.status()).toBe(200)
      await expect(page.locator('body')).toBeVisible()
      expect(pageErrors).toEqual([])
    })
  }
})
