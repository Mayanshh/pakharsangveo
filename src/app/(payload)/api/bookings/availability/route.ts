import { getRazorpayCredentials } from '../../razorpay/shared'
import {
  addDaysToDateStr,
  calculateSessionPricing,
  computeAvailableSlots,
  getZonedDateTimeParts,
  type DayAvailabilitySummary,
} from '../../../../../lib/booking/engine'
import {
  getBookingEngineSettings,
  isBookingBypassPaymentEnabled,
  listBookingsForRange,
} from '../../../../../lib/booking/server'
import type { BookingTrack } from '../../../../../lib/booking/defaults'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const trackParam = url.searchParams.get('track')
    const track: BookingTrack = trackParam === 'business' ? 'business' : 'individual'
    const durationParam = Number(url.searchParams.get('duration'))
    const requestedDate = url.searchParams.get('date')
    const monthParam = url.searchParams.get('month') // YYYY-MM

    const { payload, settings } = await getBookingEngineSettings()
    const pricing = calculateSessionPricing(
      settings,
      track,
      Number.isFinite(durationParam) && durationParam > 0 ? durationParam : undefined,
    )

    if (!pricing.valid) {
      return Response.json({ error: pricing.error }, { status: 400 })
    }

    const now = new Date()
    const nowParts = getZonedDateTimeParts(now, settings.availability.timezone)
    const targetMonth =
      monthParam && /^\d{4}-\d{2}$/.test(monthParam)
        ? monthParam
        : nowParts.dateStr.slice(0, 7)

    const [year, month] = targetMonth.split('-').map(Number)
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
    const monthStart = `${targetMonth}-01`
    const monthEnd = `${targetMonth}-${String(daysInMonth).padStart(2, '0')}`

    const existingBookings = await listBookingsForRange(
      payload,
      monthStart < nowParts.dateStr ? nowParts.dateStr : monthStart,
      monthEnd,
    )

    const days: DayAvailabilitySummary[] = []
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${targetMonth}-${String(day).padStart(2, '0')}`
      const { daySummary } = computeAvailableSlots(
        settings,
        existingBookings,
        dateStr,
        pricing.durationMinutes,
        now,
        undefined,
        track,
      )
      days.push(daySummary)
    }

    const selectedDate =
      requestedDate && /^\d{4}-\d{2}-\d{2}$/.test(requestedDate)
        ? requestedDate
        : days.find((d) => d.available)?.date ?? addDaysToDateStr(nowParts.dateStr, 1)

    const selectedDayBookings =
      selectedDate >= monthStart && selectedDate <= monthEnd
        ? existingBookings
        : await listBookingsForRange(payload, selectedDate, selectedDate)

    const { slots } = computeAvailableSlots(
      settings,
      selectedDayBookings,
      selectedDate,
      pricing.durationMinutes,
      now,
      undefined,
      track,
    )

    const bypassPayment = isBookingBypassPaymentEnabled()
    return Response.json({
      track,
      durationMinutes: pricing.durationMinutes,
      priceInRupees: pricing.priceInRupees,
      sessionLabel: pricing.label,
      timezone: settings.availability.timezone,
      holdDurationMinutes: settings.availability.holdDurationMinutes,
      bypassPayment,
      checkoutEnabled: Boolean(getRazorpayCredentials()) || bypassPayment,
      tracks: settings.tracks,
      selectedDate,
      days,
      slots,
    })
  } catch (error) {
    console.error('[Bookings] Availability error:', error)
    return Response.json({ error: 'Unable to load availability right now.' }, { status: 500 })
  }
}
