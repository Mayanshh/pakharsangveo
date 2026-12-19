import config from '@payload-config'
import { getPayload } from 'payload'
import type { OneOnOneSession } from '../../../../payload-types'

export interface RazorpayCredentials {
  keyId: string
  keySecret: string
  authorization: string
}

export function getRazorpayCredentials(): RazorpayCredentials | null {
  const keyId = process.env.RAZORPAY_KEY_ID
  const keySecret = process.env.RAZORPAY_KEY_SECRET
  if (!keyId || !keySecret) return null

  return {
    keyId,
    keySecret,
    authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`,
  }
}

export async function findActiveSession(slug: string): Promise<OneOnOneSession | null> {
  const payload = await getPayload({ config })
  const result = await payload.find({
    collection: 'one-on-one-sessions',
    where: { slug: { equals: slug }, active: { equals: true } },
    limit: 1,
  })

  return result.docs[0] ?? null
}

export function isValidCalendarUrl(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 2048) return false
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

export async function requestRazorpay<T>(
  credentials: RazorpayCredentials,
  path: string,
  init?: RequestInit,
): Promise<{ ok: boolean; data: T | null; status: number }> {
  const response = await fetch(`https://api.razorpay.com/v1/${path}`, {
    ...init,
    headers: {
      Authorization: credentials.authorization,
      'Content-Type': 'application/json',
      ...init?.headers,
    },
    cache: 'no-store',
  })
  const data = (await response.json().catch(() => null)) as T | null
  return { ok: response.ok, data, status: response.status }
}
