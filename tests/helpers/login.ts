import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'

export interface LoginOptions {
  page: Page
  serverURL?: string
  user: {
    email: string
    password: string
  }
}

/**
 * Logs the user into the custom dashboard via /dashboard/login.
 */
export async function login({
  page,
  serverURL = 'http://localhost:3000',
  user,
}: LoginOptions): Promise<void> {
  await page.goto(`${serverURL}/dashboard/login`)

  await page.fill('#login-email', user.email)
  await page.fill('#login-password', user.password)
  await page.click('button[type="submit"]')

  await page.waitForURL(`${serverURL}/dashboard`)
  await expect(page.getByRole('heading', { name: 'Overview & Metrics' })).toBeVisible()
}
