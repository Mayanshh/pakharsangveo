import { test, expect, Page, BrowserContext } from '@playwright/test'
import { login } from '../helpers/login'
import {
  seedTestUser,
  cleanupTestUser,
  testUser,
  seedTestManager,
  cleanupTestManager,
  testManager,
} from '../helpers/seedUser'

test.describe('Admin Panel', () => {
  let page: Page
  let managerPage: Page
  let managerContext: BrowserContext

  test.beforeAll(async ({ browser }, testInfo) => {
    await seedTestUser()
    await seedTestManager()

    const context = await browser.newContext()
    page = await context.newPage()
    await login({ page, user: testUser })

    managerContext = await browser.newContext()
    managerPage = await managerContext.newPage()
    await login({ page: managerPage, user: testManager })
  })

  test.afterAll(async () => {
    await cleanupTestUser()
    await cleanupTestManager()
    await managerContext?.close()
  })

  test('can navigate to dashboard', async () => {
    await page.goto('http://localhost:3000/admin')
    await expect(page).toHaveURL('http://localhost:3000/dashboard')
    await expect(page.getByRole('heading', { name: 'Choose what to update' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Create manager account' })).toBeVisible()
  })

  test('manager sees content tasks without account administration actions', async () => {
    await managerPage.goto('http://localhost:3000/dashboard')
    await expect(managerPage.getByText('CONTENT MANAGER WORKSPACE')).toBeVisible()
    await expect(managerPage.getByRole('heading', { name: 'Choose what to update' })).toBeVisible()
    await expect(managerPage.getByRole('link', { name: 'Create manager account' })).toHaveCount(0)
  })

  test('can navigate to list view', async () => {
    await page.goto('http://localhost:3000/dashboard/collections/users')
    await expect(page).toHaveURL('http://localhost:3000/dashboard/collections/users')
    const listViewArtifact = page.locator('h1', { hasText: 'Users' }).first()
    await expect(listViewArtifact).toBeVisible()
  })

  test('can navigate to edit view', async () => {
    await page.goto('http://localhost:3000/dashboard/collections/users/create')
    await expect(page).toHaveURL(/\/dashboard\/collections\/users\/[a-zA-Z0-9-_]+/)
    const editViewArtifact = page.locator('input[name="email"]')
    await expect(editViewArtifact).toBeVisible()
  })
})
