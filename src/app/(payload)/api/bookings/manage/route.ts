import { canManageContent } from '../../../../../access/roles'
import { formatMinutesToTime, isSlotAvailable, parseTimeToMinutes } from '../../../../../lib/booking/engine'
import { dispatchBookingNotifications } from '../../../../../lib/booking/notifications'
import { getBookingEngineSettings, listBookingsForRange } from '../../../../../lib/booking/server'

export const runtime = 'nodejs'

interface ManageBody {
  action?: 'reschedule' | 'cancel'
  bookingId?: string
  ref?: string
  token?: string
  scheduledDate?: string
  startTime?: string
}

export async function POST(request: Request) {
  let body: ManageBody
  try {
    body = (await request.json()) as ManageBody
  } catch {
    return Response.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const { payload, settings } = await getBookingEngineSettings()
  const authResult = await payload.auth({ headers: request.headers }).catch(() => ({ user: null }))
  const isManager = canManageContent(authResult.user)

  let booking = null
  if (isManager && body.bookingId) {
    booking = await payload.findByID({
      collection: 'one-on-one-bookings',
      id: body.bookingId,
      overrideAccess: true,
    }).catch(() => null)
  } else if (body.ref && body.token) {
    const res = await payload.find({
      collection: 'one-on-one-bookings',
      overrideAccess: true,
      where: {
        and: [
          { bookingReference: { equals: body.ref } },
          { manageToken: { equals: body.token } },
        ],
      },
      limit: 1,
    })
    booking = res.docs[0] ?? null
  }

  if (!booking) {
    return Response.json({ error: 'Booking not found or unauthorized.' }, { status: 404 })
  }

  if (body.action === 'cancel') {
    const notifPayload = {
      bookingReference: booking.bookingReference || String(booking.id),
      track: (booking.track === 'business' ? 'business' : 'individual') as 'individual' | 'business',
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
      meetingLink: booking.meetingLink || undefined,
    }
    const logs = await dispatchBookingNotifications(notifPayload, settings, 'cancelled')
    const updated = await payload.update({
      collection: 'one-on-one-bookings',
      id: booking.id,
      overrideAccess: true,
      data: {
        status: 'cancelled',
        notificationLog: [...(booking.notificationLog ?? []), ...logs],
      },
    })
    return Response.json({ ok: true, booking: updated })
  }

  if (body.action === 'reschedule') {
    const newDate = body.scheduledDate?.trim() || ''
    const newTime = body.startTime?.trim() || ''
    if (!/^\d{4}-\d{2}-\d{2}$/.test(newDate) || parseTimeToMinutes(newTime) < 0) {
      return Response.json({ error: 'Valid new date and time are required.' }, { status: 400 })
    }

    const existing = await listBookingsForRange(payload, newDate, newDate)
    if (!isSlotAvailable(settings, existing, newDate, newTime, booking.durationMinutes, new Date(), String(booking.id))) {
      return Response.json({ error: 'Selected reschedule time slot is not available.' }, { status: 409 })
    }

    const endTime = formatMinutesToTime(parseTimeToMinutes(newTime) + booking.durationMinutes)
    const notifPayload = {
      bookingReference: booking.bookingReference || String(booking.id),
      track: (booking.track === 'business' ? 'business' : 'individual') as 'individual' | 'business',
      sessionTitle: booking.sessionTitle,
      scheduledDate: newDate,
      startTime: newTime,
      endTime,
      timezone: booking.timezone || settings.availability.timezone,
      durationMinutes: booking.durationMinutes,
      priceInRupees: booking.priceInRupees,
      customerName: booking.customerName || 'Guest',
      customerEmail: booking.customerEmail || '',
      customerPhone: booking.customerPhone || undefined,
      companyName: booking.companyName || undefined,
      meetingLink: booking.meetingLink || settings.notifications.defaultMeetingLink || undefined,
    }
    const logs = await dispatchBookingNotifications(notifPayload, settings, 'rescheduled')

    const updated = await payload.update({
      collection: 'one-on-one-bookings',
      id: booking.id,
      overrideAccess: true,
      data: {
        scheduledDate: newDate,
        startTime: newTime,
        endTime,
        status: 'rescheduled',
        notificationLog: [...(booking.notificationLog ?? []), ...logs],
      },
    })
    return Response.json({ ok: true, booking: updated })
  }

  return Response.json({ error: 'Unsupported action.' }, { status: 400 })
}
