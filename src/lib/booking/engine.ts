import type {
  BookingTrack,
  DayOfWeekKey,
  NormalizedBookingSettings,
} from './defaults'

export interface ExistingBookingSlot {
  id?: string
  scheduledDate?: string | null
  startTime?: string | null
  endTime?: string | null
  durationMinutes?: number | null
  status?: string | null
  holdExpiresAt?: string | null
}

export interface ComputedTimeSlot {
  startTime: string // HH:mm
  endTime: string // HH:mm
  available: boolean
  reason?: 'booked' | 'blocked' | 'break' | 'notice' | 'capacity'
}

export interface DayAvailabilitySummary {
  date: string // YYYY-MM-DD
  available: boolean
  slotCount: number
  reason?: 'weekend' | 'closed' | 'blackout' | 'past' | 'beyond_window' | 'capacity' | 'no_slots'
}

const DAY_KEYS: DayOfWeekKey[] = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
]

export function parseTimeToMinutes(timeStr: string): number {
  const [hStr, mStr] = timeStr.split(':')
  const h = Number(hStr)
  const m = Number(mStr)
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return -1
  }
  return h * 60 + m
}

export function formatMinutesToTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.floor(totalMinutes)))
  const h = Math.floor(clamped / 60)
  const m = clamped % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export function getZonedDateTimeParts(
  date: Date,
  timeZone: string,
): { dateStr: string; minutesFromMidnight: number } {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
    const parts = formatter.formatToParts(date)
    const map = Object.fromEntries(parts.map((p) => [p.type, p.value]))
    const hour = Number(map.hour === '24' ? '0' : map.hour)
    const minute = Number(map.minute)
    return {
      dateStr: `${map.year}-${map.month}-${map.day}`,
      minutesFromMidnight: hour * 60 + minute,
    }
  } catch {
    return {
      dateStr: date.toISOString().slice(0, 10),
      minutesFromMidnight: date.getUTCHours() * 60 + date.getUTCMinutes(),
    }
  }
}

export function addDaysToDateStr(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + days))
  return dt.toISOString().slice(0, 10)
}

export function getDayOfWeekKey(dateStr: string): DayOfWeekKey {
  const [y, m, d] = dateStr.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return DAY_KEYS[dt.getUTCDay()]
}

export function isBookingOccupyingSlot(
  booking: ExistingBookingSlot,
  now: Date = new Date(),
): boolean {
  if (!booking.scheduledDate || !booking.startTime) return false
  const status = booking.status ?? ''
  if (status === 'cancelled' || status === 'no_show') return false
  if (status === 'pending_hold') {
    if (!booking.holdExpiresAt) return false
    const exp = Date.parse(booking.holdExpiresAt)
    return Number.isFinite(exp) && exp > now.getTime()
  }
  return ['confirmed', 'scheduled', 'paid', 'rescheduled', 'completed'].includes(status)
}

export function calculateSessionPricing(
  settings: NormalizedBookingSettings,
  track: BookingTrack,
  requestedDurationMinutes?: number,
): { valid: true; durationMinutes: number; priceInRupees: number; label: string } | { valid: false; error: string } {
  if (track === 'business') {
    if (!settings.tracks.business.enabled) {
      return { valid: false, error: 'Business Strategy sessions are currently paused.' }
    }
    return {
      valid: true,
      durationMinutes: settings.tracks.business.durationMinutes,
      priceInRupees: settings.tracks.business.priceInRupees,
      label: settings.tracks.business.label,
    }
  }

  if (!settings.tracks.individual.enabled) {
    return { valid: false, error: '1:1 Individual sessions are currently paused.' }
  }

  const enabledTiers = settings.tracks.individual.durations.filter((d) => d.enabled !== false)
  if (enabledTiers.length === 0) {
    return { valid: false, error: 'No individual session durations are enabled.' }
  }

  const chosen = requestedDurationMinutes
    ? enabledTiers.find((d) => d.minutes === requestedDurationMinutes)
    : enabledTiers.find((d) => d.popular) ?? enabledTiers[0]

  if (!chosen) {
    return { valid: false, error: 'The selected session duration is not available.' }
  }

  return {
    valid: true,
    durationMinutes: chosen.minutes,
    priceInRupees: chosen.priceInRupees,
    label: chosen.label,
  }
}

function intervalsOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd
}

export function computeAvailableSlots(
  settings: NormalizedBookingSettings,
  existingBookings: ExistingBookingSlot[],
  dateStr: string,
  durationMinutes: number,
  now: Date = new Date(),
  excludeBookingId?: string,
  track: BookingTrack = 'individual',
): {
  daySummary: DayAvailabilitySummary
  slots: ComputedTimeSlot[]
} {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return {
      daySummary: { date: dateStr, available: false, slotCount: 0, reason: 'closed' },
      slots: [],
    }
  }

  const { availability, blackouts } = settings
  const nowParts = getZonedDateTimeParts(now, availability.timezone)
  const maxDateStr = addDaysToDateStr(nowParts.dateStr, availability.maxAdvanceDays)

  if (dateStr < nowParts.dateStr) {
    return {
      daySummary: { date: dateStr, available: false, slotCount: 0, reason: 'past' },
      slots: [],
    }
  }
  if (dateStr > maxDateStr) {
    return {
      daySummary: { date: dateStr, available: false, slotCount: 0, reason: 'beyond_window' },
      slots: [],
    }
  }

  const dayKey = getDayOfWeekKey(dateStr)
  if (availability.blockWeekends && (dayKey === 'saturday' || dayKey === 'sunday')) {
    return {
      daySummary: { date: dateStr, available: false, slotCount: 0, reason: 'weekend' },
      slots: [],
    }
  }

  const bizTrack = settings.tracks.business
  if (
    track === 'business' &&
    bizTrack.restrictHours &&
    bizTrack.businessWeekdaysOnly &&
    (dayKey === 'saturday' || dayKey === 'sunday')
  ) {
    return {
      daySummary: { date: dateStr, available: false, slotCount: 0, reason: 'weekend' },
      slots: [],
    }
  }

  const schedule = availability.weeklyHours[dayKey]
  if (!schedule?.enabled) {
    return {
      daySummary: { date: dateStr, available: false, slotCount: 0, reason: 'closed' },
      slots: [],
    }
  }

  // Check full-day and date-range blackouts
  const activeBlackouts = blackouts.filter((b) => b.active !== false)
  for (const b of activeBlackouts) {
    if (b.type === 'full_day' && b.startDate === dateStr) {
      return {
        daySummary: { date: dateStr, available: false, slotCount: 0, reason: 'blackout' },
        slots: [],
      }
    }
    if (b.type === 'date_range') {
      const end = b.endDate || b.startDate
      if (dateStr >= b.startDate && dateStr <= end) {
        return {
          daySummary: { date: dateStr, available: false, slotCount: 0, reason: 'blackout' },
          slots: [],
        }
      }
    }
  }

  let dayStart = parseTimeToMinutes(schedule.startTime)
  let dayEnd = parseTimeToMinutes(schedule.endTime)
  if (track === 'business' && bizTrack.restrictHours) {
    const bizStart = parseTimeToMinutes(bizTrack.businessStartTime)
    const bizEnd = parseTimeToMinutes(bizTrack.businessEndTime)
    if (bizStart >= 0) dayStart = Math.max(dayStart, bizStart)
    if (bizEnd > 0) dayEnd = Math.min(dayEnd, bizEnd)
  }
  if (dayStart < 0 || dayEnd <= dayStart) {
    return {
      daySummary: { date: dateStr, available: false, slotCount: 0, reason: 'closed' },
      slots: [],
    }
  }

  const occupyingOnDay = existingBookings.filter(
    (b) =>
      b.id !== excludeBookingId &&
      b.scheduledDate === dateStr &&
      isBookingOccupyingSlot(b, now),
  )

  if (occupyingOnDay.length >= availability.maxBookingsPerDay) {
    return {
      daySummary: { date: dateStr, available: false, slotCount: 0, reason: 'capacity' },
      slots: [],
    }
  }

  const breakStart = schedule.breakStart ? parseTimeToMinutes(schedule.breakStart) : -1
  const breakEnd = schedule.breakEnd ? parseTimeToMinutes(schedule.breakEnd) : -1
  const hasBreak = breakStart >= 0 && breakEnd > breakStart

  const timeRangeBlackouts = activeBlackouts
    .filter((b) => b.type === 'time_range' && b.startDate === dateStr && b.startTime && b.endTime)
    .map((b) => ({
      start: parseTimeToMinutes(b.startTime!),
      end: parseTimeToMinutes(b.endTime!),
    }))
    .filter((r) => r.start >= 0 && r.end > r.start)

  const bookingIntervals = occupyingOnDay
    .map((b) => {
      const start = parseTimeToMinutes(b.startTime!)
      const end = b.endTime
        ? parseTimeToMinutes(b.endTime)
        : start + (Number(b.durationMinutes) || 30)
      return {
        start: start - availability.bufferBeforeMinutes,
        end: end + availability.bufferAfterMinutes,
      }
    })
    .filter((r) => r.start >= 0 || r.end > 0)

  const step = Math.max(15, availability.slotStepMinutes)
  const minNoticeMinutes = availability.minNoticeHours * 60
  const daysFromToday =
    (Date.UTC(
      Number(dateStr.slice(0, 4)),
      Number(dateStr.slice(5, 7)) - 1,
      Number(dateStr.slice(8, 10)),
    ) -
      Date.UTC(
        Number(nowParts.dateStr.slice(0, 4)),
        Number(nowParts.dateStr.slice(5, 7)) - 1,
        Number(nowParts.dateStr.slice(8, 10)),
      )) /
    (24 * 60 * 60 * 1000)

  const slots: ComputedTimeSlot[] = []
  for (let start = dayStart; start + durationMinutes <= dayEnd; start += step) {
    const end = start + durationMinutes
    const startTime = formatMinutesToTime(start)
    const endTime = formatMinutesToTime(end)

    const minutesAhead = daysFromToday * 1440 + (start - nowParts.minutesFromMidnight)
    if (minutesAhead < minNoticeMinutes) {
      slots.push({ startTime, endTime, available: false, reason: 'notice' })
      continue
    }

    if (hasBreak && intervalsOverlap(start, end, breakStart, breakEnd)) {
      slots.push({ startTime, endTime, available: false, reason: 'break' })
      continue
    }

    if (timeRangeBlackouts.some((b) => intervalsOverlap(start, end, b.start, b.end))) {
      slots.push({ startTime, endTime, available: false, reason: 'blocked' })
      continue
    }

    if (bookingIntervals.some((b) => intervalsOverlap(start, end, b.start, b.end))) {
      slots.push({ startTime, endTime, available: false, reason: 'booked' })
      continue
    }

    slots.push({ startTime, endTime, available: true })
  }

  const availableCount = slots.filter((s) => s.available).length
  return {
    daySummary: {
      date: dateStr,
      available: availableCount > 0,
      slotCount: availableCount,
      reason: availableCount > 0 ? undefined : 'no_slots',
    },
    slots,
  }
}

export function isSlotAvailable(
  settings: NormalizedBookingSettings,
  existingBookings: ExistingBookingSlot[],
  dateStr: string,
  startTime: string,
  durationMinutes: number,
  now: Date = new Date(),
  excludeBookingId?: string,
  track: BookingTrack = 'individual',
): boolean {
  const { slots } = computeAvailableSlots(
    settings,
    existingBookings,
    dateStr,
    durationMinutes,
    now,
    excludeBookingId,
    track,
  )
  return slots.some((s) => s.startTime === startTime && s.available)
}
