import { randomBytes } from 'node:crypto'
import config from '@payload-config'
import { getPayload, type Payload } from 'payload'
import { normalizeBookingSettings, type NormalizedBookingSettings } from './defaults'
import type { ExistingBookingSlot } from './engine'

export async function getBookingEngineSettings(
  existingPayload?: Payload,
): Promise<{ payload: Payload; settings: NormalizedBookingSettings }> {
  const payload = existingPayload ?? (await getPayload({ config }))
  const raw = await payload.findGlobal({ slug: 'booking-settings' }).catch(() => null)
  return { payload, settings: normalizeBookingSettings(raw) }
}

export async function listBookingsForRange(
  payload: Payload,
  startDate: string,
  endDate: string,
): Promise<ExistingBookingSlot[]> {
  const result = await payload.find({
    collection: 'one-on-one-bookings',
    overrideAccess: true,
    limit: 500,
    where: {
      and: [
        { scheduledDate: { greater_than_equal: startDate } },
        { scheduledDate: { less_than_equal: endDate } },
      ],
    },
  })

  return result.docs.map((doc) => ({
    id: String(doc.id),
    scheduledDate: doc.scheduledDate ?? null,
    startTime: doc.startTime ?? null,
    endTime: doc.endTime ?? null,
    durationMinutes: doc.durationMinutes,
    status: doc.status,
    holdExpiresAt: doc.holdExpiresAt ?? null,
  }))
}

export function generateBookingReference(): string {
  const year = new Date().getFullYear()
  const suffix = randomBytes(3).toString('hex').toUpperCase()
  return `PS-${year}-${suffix}`
}

export function generateManageToken(): string {
  return randomBytes(24).toString('hex')
}

export function isBookingBypassPaymentEnabled(): boolean {
  return process.env.NODE_ENV !== 'production' && process.env.BOOKING_BYPASS_PAYMENT === 'true'
}
