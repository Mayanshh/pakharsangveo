import { generateIcsContent } from '../../../../../lib/booking/notifications'
import { getBookingEngineSettings } from '../../../../../lib/booking/server'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const ref = url.searchParams.get('ref')?.trim()
  const token = url.searchParams.get('token')?.trim()

  if (!ref || !token) {
    return Response.json({ error: 'Missing booking reference or token.' }, { status: 400 })
  }

  const { payload, settings } = await getBookingEngineSettings()
  const res = await payload.find({
    collection: 'one-on-one-bookings',
    overrideAccess: true,
    where: {
      and: [
        { bookingReference: { equals: ref } },
        { manageToken: { equals: token } },
      ],
    },
    limit: 1,
  })

  const booking = res.docs[0]
  if (!booking || !booking.scheduledDate || !booking.startTime || !booking.endTime) {
    return Response.json({ error: 'Booking not found.' }, { status: 404 })
  }

  const ics = generateIcsContent(
    {
      bookingReference: booking.bookingReference || ref,
      track: booking.track === 'business' ? 'business' : 'individual',
      sessionTitle: booking.sessionTitle,
      scheduledDate: booking.scheduledDate,
      startTime: booking.startTime,
      endTime: booking.endTime,
      timezone: booking.timezone || settings.availability.timezone,
      durationMinutes: booking.durationMinutes,
      priceInRupees: booking.priceInRupees,
      customerName: booking.customerName || 'Guest',
      customerEmail: booking.customerEmail || '',
      companyName: booking.companyName || undefined,
      meetingLink: booking.meetingLink || undefined,
    },
    settings,
  )

  return new Response(ics, {
    status: 200,
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="${ref}.ics"`,
    },
  })
}
