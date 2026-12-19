import { describe, expect, it, vi } from 'vitest'
import type { Payload } from 'payload'
import { getDashboardMetrics } from '../../src/app/(payload)/dashboard/_lib/metrics'

function createMockPayload() {
  const find = vi.fn(async ({ collection }: { collection: string }) => {
    if (collection === 'blogs') {
      return {
        totalDocs: 3,
        docs: [{ id: 'b1', title: 'Scaling Meta Ads', updatedAt: '2026-12-10T10:00:00.000Z' }],
      }
    }
    if (collection === 'one-on-one-sessions') {
      return {
        totalDocs: 2,
        docs: [
          { id: 's1', title: 'Quick Clarity', active: true, calendarUrl: 'https://cal.com/a/15', updatedAt: '2026-12-09T10:00:00.000Z' },
          { id: 's2', title: 'Deep Dive', active: true, calendarUrl: '', updatedAt: '2026-12-08T10:00:00.000Z' },
        ],
      }
    }
    if (collection === 'one-on-one-bookings') {
      return {
        totalDocs: 3,
        docs: [
          { id: 'bk1', sessionTitle: 'Quick Clarity', priceInRupees: 200, durationMinutes: 15, status: 'paid', createdAt: '2026-12-11T10:00:00.000Z', updatedAt: '2026-12-11T10:00:00.000Z' },
          { id: 'bk2', sessionTitle: 'Deep Dive', priceInRupees: 2000, durationMinutes: 60, status: 'scheduled', createdAt: '2026-12-12T10:00:00.000Z', updatedAt: '2026-12-12T10:00:00.000Z' },
          { id: 'bk3', sessionTitle: 'Growth Strategy', priceInRupees: 999, durationMinutes: 30, status: 'cancelled', createdAt: '2026-12-13T10:00:00.000Z', updatedAt: '2026-12-13T10:00:00.000Z' },
        ],
      }
    }
    return { totalDocs: 0, docs: [] }
  })

  const count = vi.fn(async () => ({ totalDocs: 4 }))
  const findGlobal = vi.fn(async () => ({ booking: { brandCallUrl: 'https://cal.com/brand' } }))

  return { find, count, findGlobal } as unknown as Payload
}

describe('getDashboardMetrics', () => {
  it('aggregates collection counts, 1:1 revenue excluding cancelled bookings, and recent updates', async () => {
    const payload = createMockPayload()
    const metrics = await getDashboardMetrics(payload)

    expect(metrics.totalContentItems).toBe(8)
    expect(metrics.populatedCollections).toBe(3)
    expect(metrics.activeFaqs).toBe(4)
    expect(metrics.activeSessions).toBe(2)
    expect(metrics.bookings.total).toBe(3)
    expect(metrics.bookings.paid).toBe(1)
    expect(metrics.bookings.scheduled).toBe(1)
    expect(metrics.bookings.cancelled).toBe(1)
    expect(metrics.bookings.revenueInRupees).toBe(2200)
    expect(metrics.readiness.brandCallConfigured).toBe(true)
    expect(metrics.recentUpdates[0]?.slug).toBe('one-on-one-bookings')
    expect(metrics.recentUpdates[1]?.slug).toBe('blogs')
  })
})
