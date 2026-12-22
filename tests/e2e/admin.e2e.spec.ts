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

test.describe('Custom CMS Dashboard', () => {
  let page: Page
  let managerPage: Page
  let managerContext: BrowserContext

  test.beforeAll(async ({ browser }) => {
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

  test('redirects /admin to /dashboard and renders KPI metrics', async () => {
    await page.goto('http://localhost:3000/admin')
    await expect(page).toHaveURL('http://localhost:3000/dashboard')
    await expect(page.getByRole('heading', { name: 'Overview & Metrics' })).toBeVisible()
    await expect(page.getByText('Administrator Workspace')).toBeVisible()
    await expect(page.getByText('Total Records')).toBeVisible()
    await expect(page.getByText('1:1 Revenue')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Team & Users' })).toBeVisible()
  })

  test('manager sees content workspace and is blocked from Team & Users', async () => {
    await managerPage.goto('http://localhost:3000/dashboard')
    await expect(managerPage.getByText('Content Manager Workspace')).toBeVisible()
    await expect(managerPage.getByRole('link', { name: 'Team & Users' })).toHaveCount(0)

    await managerPage.goto('http://localhost:3000/dashboard/users')
    await expect(managerPage).toHaveURL('http://localhost:3000/dashboard')
  })

  test('all custom dashboard routes render cleanly for admin', async () => {
    const routes = [
      { path: '/dashboard/pages', title: 'Pages & AI Builder' },
      { path: '/dashboard/blogs', title: 'Blog Posts' },
      { path: '/dashboard/services', title: 'Services' },
      { path: '/dashboard/case-studies', title: 'Case Studies' },
      { path: '/dashboard/products', title: 'Courses & Playbooks' },
      { path: '/dashboard/free-resources', title: 'Free Resources' },
      { path: '/dashboard/testimonials', title: 'Testimonials' },
      { path: '/dashboard/updates', title: 'Industry Updates' },
      { path: '/dashboard/faqs', title: 'FAQs' },
      { path: '/dashboard/one-on-one-sessions', title: '1:1 Sessions' },
      { path: '/dashboard/one-on-one-bookings', title: '1:1 Bookings' },
      { path: '/dashboard/media', title: 'Media Library' },
      { path: '/dashboard/site-settings', title: 'Site Settings' },
      { path: '/dashboard/users', title: 'Team & Users' },
    ]

    for (const route of routes) {
      await page.goto(`http://localhost:3000${route.path}`)
      await expect(page.getByRole('heading', { name: route.title, exact: true })).toBeVisible()
    }
  })

  test('legacy Payload URLs redirect to custom workspaces', async () => {
    await page.goto('http://localhost:3000/dashboard/collections/blogs')
    await expect(page).toHaveURL('http://localhost:3000/dashboard/blogs')

    await page.goto('http://localhost:3000/dashboard/globals/site-settings')
    await expect(page).toHaveURL('http://localhost:3000/dashboard/site-settings')
  })
})
