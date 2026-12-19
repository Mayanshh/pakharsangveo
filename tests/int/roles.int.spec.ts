import { describe, expect, it } from 'vitest'
import { canManageContent, isAdminUser } from '../../src/access/roles'

describe('content role permissions', () => {
  it('lets managers edit content without granting administrator access', () => {
    const manager = { role: 'manager' }

    expect(canManageContent(manager)).toBe(true)
    expect(isAdminUser(manager)).toBe(false)
  })

  it('lets administrators manage content and users', () => {
    const administrator = { role: 'admin' }

    expect(canManageContent(administrator)).toBe(true)
    expect(isAdminUser(administrator)).toBe(true)
  })

  it('denies anonymous and unsupported roles', () => {
    expect(canManageContent(null)).toBe(false)
    expect(canManageContent({ role: 'visitor' })).toBe(false)
    expect(canManageContent({ role: null })).toBe(false)
    expect(isAdminUser(undefined)).toBe(false)
    expect(isAdminUser({ role: null })).toBe(false)
  })

  it('keeps existing authenticated accounts as administrators until they are assigned a role', () => {
    const existingAccount = { collection: 'users', id: 'legacy-user' }

    expect(isAdminUser(existingAccount)).toBe(true)
    expect(canManageContent(existingAccount)).toBe(true)
  })
})
