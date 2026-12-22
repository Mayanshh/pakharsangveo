import { canManageContent } from '../../../../../access/roles'
import { dispatchBookingNotifications } from '../../../../../lib/booking/notifications'
import { getBookingEngineSettings } from '../../../../../lib/booking/server'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  const { payload, settings } = await getBookingEngineSettings()
  const authResult = await payload.auth({ headers: request.headers }).catch(() => ({ user: null }))
  if (!canManageContent(authResult.user)) {
    return Response.json({ error: 'Unauthorized.' }, { status: 401 })
  }

  let body: { bookingId?: string }
  try {
    body = (await request.json()) as { bookingId?: string }
  } catch {
    return Response.json({ error: 'Invalid request.' }, { status: 400 })
  }

  if (!body.bookingId) {
    return Response.json({ error: 'bookingId is required.' }, { status: 400 })
  }

  const booking = await payload.findByID({
    collection: 'one-on-one-bookings',
    id: body.bookingId,
    overrideAccess: true,
  }).catch(() => null)

  if (!booking) {
    return Response.json({ error: 'Booking not found.' }, { status: 404 })
  }

  const logs = await dispatchBookingNotifications(
    {
      bookingReference: booking.bookingReference || String(booking.id),
      track: booking.track === 'business' ? 'business' : 'individual',
      sessionTitle: booking.sessionTitle,
      scheduledDate: booking.scheduledDate || '',
      startTime: booking.startTime || '',
      endTime: booking.endTime || '',
      timezone: booking.timezone || settings.availability.timezone,
      durationMinutes: booking.durationMinutes,
      priceInRupees: booking.priceInRupees,
      customerName: booking.customerName || 'Guest',
      customerEmail: booking.customerEmail || '',
      customerPhone: booking.customerPhone || undefined,
      companyName: booking.companyName || undefined,
      meetingLink: booking.meetingLink || settings.notifications.defaultMeetingLink || undefined,
    },
    settings,
    booking.status === 'rescheduled'
      ? 'rescheduled'
      : booking.status === 'cancelled'
        ? 'cancelled'
        : 'confirmed',
  )

  const mergedLog = [...(booking.notificationLog ?? []), ...logs]
  await payload.update({
    collection: 'one-on-one-bookings',
    id: booking.id,
    overrideAccess: true,
    data: { notificationLog: mergedLog },
  })

  return Response.json({ ok: true, logs })
}
