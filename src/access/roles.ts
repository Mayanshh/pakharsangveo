import type { Access } from 'payload'

function getRole(user: unknown): string | null {
  if (typeof user !== 'object' || user === null || !('role' in user)) return null

  return typeof user.role === 'string' ? user.role : null
}

export const isAdminUser = (user: unknown): boolean => {
  if (getRole(user) === 'admin') return true

  return typeof user === 'object' && user !== null && !('role' in user)
}

export const canManageContent = (user: unknown): boolean =>
  isAdminUser(user) || getRole(user) === 'manager'

export const contentAccess: {
  read: Access
  create: Access
  update: Access
  delete: Access
} = {
  read: () => true,
  create: ({ req }) => canManageContent(req.user),
  update: ({ req }) => canManageContent(req.user),
  delete: ({ req }) => canManageContent(req.user),
}
