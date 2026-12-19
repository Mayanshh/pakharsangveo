import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload, type Payload } from 'payload'
import config from '@payload-config'
import { canManageContent, isAdminUser } from '../../../../access/roles'

export interface DashboardUser {
  id: string
  email: string
  role: 'admin' | 'manager'
}

export interface DashboardSession {
  payload: Payload
  user: DashboardUser
  isAdmin: boolean
}

export async function getDashboardSession(): Promise<DashboardSession | null> {
  const payload = await getPayload({ config })
  const requestHeaders = await headers()
  const { user } = await payload.auth({ headers: requestHeaders })

  if (!user || !canManageContent(user)) {
    return null
  }

  const admin = isAdminUser(user)
  return {
    payload,
    user: {
      id: String(user.id),
      email: typeof user.email === 'string' ? user.email : 'user@pakharsangve.com',
      role: admin ? 'admin' : 'manager',
    },
    isAdmin: admin,
  }
}

export async function requireDashboardSession(): Promise<DashboardSession> {
  const session = await getDashboardSession()
  if (!session) {
    redirect('/dashboard/login')
  }
  return session
}

export async function requireAdminSession(): Promise<DashboardSession> {
  const session = await requireDashboardSession()
  if (!session.isAdmin) {
    redirect('/dashboard')
  }
  return session
}
