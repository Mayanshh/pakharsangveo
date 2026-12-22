import { describe, expect, it } from 'vitest'
import { DEFAULT_BOOKING_SETTINGS } from '../../src/lib/booking/defaults'
import {
  calculateSessionPricing,
  computeAvailableSlots,
  isSlotAvailable,
  type ExistingBookingSlot,
} from '../../src/lib/booking/engine'
import {
  buildGoogleCalendarUrl,
  buildWhatsAppMessage,
  generateIcsContent,
} from '../../src/lib/booking/notifications'

describe('In-House Booking Engine (Phase 1)', () => {
  const monday = '2026-12-28' // Monday
  const saturday = '2026-12-26' // Saturday
  const sunday = '2026-12-27' // Sunday
  const nowMorning = new Date('2026-12-25T04:00:00.000Z') // Well before Dec 26-28

  it('computes dynamic duration pricing for Individual and fixed duration for Business', () => {
    const ind15 = calculateSessionPricing(DEFAULT_BOOKING_SETTINGS, 'individual', 15)
    expect(ind15).toEqual({
      valid: true,
      durationMinutes: 15,
      priceInRupees: 299,
      label: '15 min · Quick Clarity',
    })

    const ind60 = calculateSessionPricing(DEFAULT_BOOKING_SETTINGS, 'individual', 60)
    expect(ind60).toEqual({
      valid: true,
      durationMinutes: 60,
      priceInRupees: 1199,
      label: '60 min · Full Strategy',
    })

    const biz = calculateSessionPricing(DEFAULT_BOOKING_SETTINGS, 'business')
    expect(biz).toEqual({
      valid: true,
      durationMinutes: 30,
      priceInRupees: 499,
      label: 'Business Strategy Session',
    })

    const invalidDur = calculateSessionPricing(DEFAULT_BOOKING_SETTINGS, 'individual', 77)
    expect(invalidDur.valid).toBe(false)
  })

  it('respects breaks, buffers, and existing confirmed or active-hold bookings', () => {
    const existing: ExistingBookingSlot[] = [
      {
        id: 'b1',
        scheduledDate: monday,
        startTime: '11:00',
        endTime: '12:00',
        durationMinutes: 60,
        status: 'confirmed',
      },
      {
        id: 'b2',
        scheduledDate: monday,
        startTime: '15:00',
        endTime: '15:30',
        durationMinutes: 30,
        status: 'pending_hold',
        holdExpiresAt: new Date(nowMorning.getTime() + 5 * 60_000).toISOString(),
      },
      {
        id: 'b3-expired',
        scheduledDate: monday,
        startTime: '16:30',
        endTime: '17:00',
        durationMinutes: 30,
        status: 'pending_hold',
        holdExpiresAt: new Date(nowMorning.getTime() - 60_000).toISOString(),
      },
    ]

    const { slots } = computeAvailableSlots(
      DEFAULT_BOOKING_SETTINGS,
      existing,
      monday,
      30,
      nowMorning,
    )

    const byTime = Object.fromEntries(slots.map((s) => [s.startTime, s]))
    // 10:00-10:30 clear (bufferBefore 10m before 11:00 = 10:50)
    expect(byTime['10:00']?.available).toBe(true)
    // 10:30-11:00 overlaps 10:50 bufferBefore of 11:00 booking
    expect(byTime['10:30']?.available).toBe(false)
    // 13:30-14:30 is lunch break
    expect(byTime['13:30']?.reason).toBe('break')
    expect(byTime['14:00']?.reason).toBe('break')
    // Active hold at 15:00 blocks 15:00
    expect(byTime['15:00']?.available).toBe(false)
    expect(byTime['15:00']?.reason).toBe('booked')
    // Expired hold at 16:30 is released automatically
    expect(byTime['16:30']?.available).toBe(true)
  })

  it('enforces weekend blocking, full-day blackouts, time-range blackouts, and 2-hour business slots', () => {
    // Default has Sunday closed, Saturday open
    expect(isSlotAvailable(DEFAULT_BOOKING_SETTINGS, [], sunday, '11:00', 30, nowMorning)).toBe(false)
    expect(isSlotAvailable(DEFAULT_BOOKING_SETTINGS, [], saturday, '11:00', 30, nowMorning)).toBe(true)

    const withBlackouts = {
      ...DEFAULT_BOOKING_SETTINGS,
      availability: { ...DEFAULT_BOOKING_SETTINGS.availability, blockWeekends: true },
      blackouts: [
        {
          title: 'Afternoon Block',
          type: 'time_range' as const,
          startDate: monday,
          startTime: '15:00',
          endTime: '17:00',
          active: true,
        },
      ],
    }

    // Weekend toggle blocks Saturday too
    expect(isSlotAvailable(withBlackouts, [], saturday, '11:00', 30, nowMorning)).toBe(false)
    // 2-hour business slot at 10:00 (10:00-12:00) works; 12:00-14:00 overlaps break 13:30-14:30
    expect(isSlotAvailable(withBlackouts, [], monday, '10:00', 120, nowMorning)).toBe(true)
    expect(isSlotAvailable(withBlackouts, [], monday, '12:00', 120, nowMorning)).toBe(false)
    // Time-range blackout blocks 15:00
    expect(isSlotAvailable(withBlackouts, [], monday, '15:00', 30, nowMorning)).toBe(false)

    // Business track enforces Mon-Fri and 10:00-17:00 IST by default
    expect(isSlotAvailable(DEFAULT_BOOKING_SETTINGS, [], saturday, '11:00', 30, nowMorning, undefined, 'business')).toBe(false)
    expect(isSlotAvailable(DEFAULT_BOOKING_SETTINGS, [], monday, '10:00', 30, nowMorning, undefined, 'business')).toBe(true)
    expect(isSlotAvailable(DEFAULT_BOOKING_SETTINGS, [], monday, '17:00', 30, nowMorning, undefined, 'business')).toBe(false)
  })

  it('generates RFC-5545 .ics calendar invites, Google Calendar links, and WhatsApp messages', () => {
    const sample = {
      bookingReference: 'PS-2026-AB12CD',
      track: 'business' as const,
      sessionTitle: 'Business Strategy Deep-Dive',
      scheduledDate: '2026-12-28',
      startTime: '10:00',
      endTime: '12:00',
      timezone: 'Asia/Kolkata',
      durationMinutes: 120,
      priceInRupees: 4999,
      customerName: 'Aarav Mehta',
      customerEmail: 'aarav@brand.com',
      customerPhone: '+91 9876543210',
      companyName: 'Brand Co',
      meetingLink: 'https://meet.google.com/abc-defg-hij',
    }

    const ics = generateIcsContent(sample, DEFAULT_BOOKING_SETTINGS)
    expect(ics).toContain('BEGIN:VCALENDAR')
    expect(ics).toContain('UID:PS-2026-AB12CD@pakharsangve.com')
    expect(ics).toContain('DTSTART;TZID=Asia/Kolkata:20261228T100000')
    expect(ics).toContain('DTEND;TZID=Asia/Kolkata:20261228T120000')

    const gcal = buildGoogleCalendarUrl(sample)
    expect(gcal).toContain('https://calendar.google.com/calendar/render?')
    expect(gcal).toContain('20261228T100000%2F20261228T120000')

    const wa = buildWhatsAppMessage(sample, DEFAULT_BOOKING_SETTINGS, 'confirmed')
    expect(wa).toContain('Aarav Mehta')
    expect(wa).toContain('PS-2026-AB12CD')
    expect(wa).toContain('120 min')
  })
})
