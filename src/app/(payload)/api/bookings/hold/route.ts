import { randomUUID } from 'node:crypto'
import { getRazorpayCredentials, requestRazorpay } from '../../razorpay/shared'
import {
  calculateSessionPricing,
  formatMinutesToTime,
  isSlotAvailable,
  parseTimeToMinutes,
} from '../../../../../lib/booking/engine'
import {
  buildGoogleCalendarUrl,
  buildWhatsAppClickUrl,
  buildWhatsAppMessage,
  dispatchBookingNotifications,
} from '../../../../../lib/booking/notifications'
import {
  generateBookingReference,
  generateManageToken,
  getBookingEngineSettings,
  isBookingBypassPaymentEnabled,
  listBookingsForRange,
} from '../../../../../lib/booking/server'
import type { BookingTrack } from '../../../../../lib/booking/defaults'

export const runtime = 'nodejs'

interface HoldRequestBody {
  track?: BookingTrack
  durationMinutes?: number
  scheduledDate?: string
  startTime?: string
  visitorTimezone?: string
  customerName?: string
  customerEmail?: string
  customerPhone?: string
  companyName?: string
  websiteUrl?: string
  intakeData?: Record<string, unknown>
}

interface RazorpayOrderResponse {
  id?: unknown
  amount?: unknown
  currency?: unknown
}

export async function POST(request: Request) {
  const bypassPayment = isBookingBypassPaymentEnabled()
  const credentials = getRazorpayCredentials()
  if (!credentials && !bypassPayment) {
    return Response.json(
      { error: 'Online checkout is not configured yet. Please contact us to arrange a session.' },
      { status: 503 },
    )
  }

  let body: HoldRequestBody
  try {
    body = (await request.json()) as HoldRequestBody
  } catch {
    return Response.json({ error: 'Invalid booking request.' }, { status: 400 })
  }

  const track: BookingTrack = body.track === 'business' ? 'business' : 'individual'
  const scheduledDate = typeof body.scheduledDate === 'string' ? body.scheduledDate.trim() : ''
  const startTime = typeof body.startTime === 'string' ? body.startTime.trim() : ''
  const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : ''
  const customerEmail = typeof body.customerEmail === 'string' ? body.customerEmail.trim() : ''
  const customerPhone = typeof body.customerPhone === 'string' ? body.customerPhone.trim() : ''
  const companyName = typeof body.companyName === 'string' ? body.companyName.trim() : ''
  const websiteUrl = typeof body.websiteUrl === 'string' ? body.websiteUrl.trim() : ''

  if (!/^\d{4}-\d{2}-\d{2}$/.test(scheduledDate) || parseTimeToMinutes(startTime) < 0) {
    return Response.json({ error: 'Please select a valid date and time slot.' }, { status: 400 })
  }
  if (!customerName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail) || !customerPhone) {
    return Response.json(
      { error: 'Please enter your name, valid email address, and WhatsApp phone number.' },
      { status: 400 },
    )
  }
  if (track === 'business' && !companyName) {
    return Response.json({ error: 'Please enter your company or brand name.' }, { status: 400 })
  }

  try {
    const { payload, settings } = await getBookingEngineSettings()
    const pricing = calculateSessionPricing(settings, track, body.durationMinutes)
    if (!pricing.valid) {
      return Response.json({ error: pricing.error }, { status: 400 })
    }

    const now = new Date()
    const existing = await listBookingsForRange(payload, scheduledDate, scheduledDate)
    if (!isSlotAvailable(settings, existing, scheduledDate, startTime, pricing.durationMinutes, now, undefined, track)) {
      return Response.json(
        { error: 'That time slot was just taken. Please pick another available slot.' },
        { status: 409 },
      )
    }

    const endTime = formatMinutesToTime(parseTimeToMinutes(startTime) + pricing.durationMinutes)
    const bookingReference = generateBookingReference()
    const manageToken = generateManageToken()

    if (bypassPayment) {
      const meetingLink = settings.notifications.defaultMeetingLink || ''
      const notifPayload = {
        bookingReference,
        track,
        sessionTitle: pricing.label,
        scheduledDate,
        startTime,
        endTime,
        timezone: settings.availability.timezone,
        durationMinutes: pricing.durationMinutes,
        priceInRupees: pricing.priceInRupees,
        customerName,
        customerEmail,
        customerPhone,
        companyName: companyName || undefined,
        meetingLink,
        manageToken,
      }
      const logs = await dispatchBookingNotifications(notifPayload, settings, 'confirmed')
      await payload.create({
        collection: 'one-on-one-bookings',
        overrideAccess: true,
        data: {
          bookingReference,
          track,
          sessionSlug: `${track}-${pricing.durationMinutes}m`,
          sessionTitle: pricing.label,
          priceInRupees: pricing.priceInRupees,
          durationMinutes: pricing.durationMinutes,
          scheduledDate,
          startTime,
          endTime,
          timezone: settings.availability.timezone,
          visitorTimezone:
            typeof body.visitorTimezone === 'string' ? body.visitorTimezone.slice(0, 80) : undefined,
          customerName,
          customerEmail,
          customerPhone,
          companyName: companyName || undefined,
          websiteUrl: websiteUrl || undefined,
          intakeData: body.intakeData ?? {},
          razorpayOrderId: `dev_bypass_${randomUUID().replace(/-/g, '').slice(0, 18)}`,
          razorpayPaymentId: `dev_pay_${randomUUID().replace(/-/g, '').slice(0, 18)}`,
          meetingLink,
          manageToken,
          notificationLog: logs,
          status: 'confirmed',
        },
      })

      const waMessage = buildWhatsAppMessage(notifPayload, settings, 'confirmed')
      return Response.json({
        bypassPayment: true,
        confirmed: {
          verified: true,
          bookingReference,
          track,
          sessionTitle: pricing.label,
          scheduledDate,
          startTime,
          endTime,
          timezone: settings.availability.timezone,
          durationMinutes: pricing.durationMinutes,
          priceInRupees: pricing.priceInRupees,
          meetingLink,
          manageToken,
          googleCalendarUrl: buildGoogleCalendarUrl(notifPayload),
          whatsappUrl: buildWhatsAppClickUrl(
            settings.notifications.adminWhatsapp || customerPhone,
            waMessage,
          ),
          icsUrl: `/api/bookings/ics?ref=${encodeURIComponent(bookingReference)}&token=${encodeURIComponent(manageToken)}`,
        },
      })
    }

    if (!credentials) {
      return Response.json({ error: 'Payment credentials missing.' }, { status: 503 })
    }

    const holdExpiresAt = new Date(
      now.getTime() + settings.availability.holdDurationMinutes * 60_000,
    ).toISOString()

    const amount = pricing.priceInRupees * 100
    const providerResponse = await requestRazorpay<RazorpayOrderResponse>(credentials, 'orders', {
      method: 'POST',
      body: JSON.stringify({
        amount,
        currency: 'INR',
        receipt: `bk_${randomUUID().replace(/-/g, '').slice(0, 28)}`,
        notes: {
          bookingReference,
          track,
          scheduledDate,
          startTime,
          durationMinutes: String(pricing.durationMinutes),
        },
      }),
    })

    if (
      !providerResponse.ok ||
      typeof providerResponse.data?.id !== 'string' ||
      providerResponse.data.amount !== amount ||
      providerResponse.data.currency !== 'INR'
    ) {
      console.error('[Bookings] Razorpay order creation failed:', providerResponse.status)
      return Response.json({ error: 'Unable to start payment checkout. Please try again.' }, { status: 502 })
    }

    await payload.create({
      collection: 'one-on-one-bookings',
      overrideAccess: true,
      data: {
        bookingReference,
        track,
        sessionSlug: `${track}-${pricing.durationMinutes}m`,
        sessionTitle: pricing.label,
        priceInRupees: pricing.priceInRupees,
        durationMinutes: pricing.durationMinutes,
        scheduledDate,
        startTime,
        endTime,
        timezone: settings.availability.timezone,
        visitorTimezone:
          typeof body.visitorTimezone === 'string' ? body.visitorTimezone.slice(0, 80) : undefined,
        customerName,
        customerEmail,
        customerPhone,
        companyName: companyName || undefined,
        websiteUrl: websiteUrl || undefined,
        intakeData: body.intakeData ?? {},
        razorpayOrderId: providerResponse.data.id,
        holdExpiresAt,
        manageToken,
        status: 'pending_hold',
      },
    })

    return Response.json({
      bookingReference,
      orderId: providerResponse.data.id,
      amount,
      currency: 'INR',
      keyId: credentials.keyId,
      holdExpiresAt,
      durationMinutes: pricing.durationMinutes,
      priceInRupees: pricing.priceInRupees,
    })
  } catch (error) {
    console.error('[Bookings] Hold creation error:', error)
    return Response.json({ error: 'Could not reserve your time slot. Please try again.' }, { status: 500 })
  }
}
