import { createHmac, timingSafeEqual } from 'node:crypto'
import { getRazorpayCredentials, requestRazorpay } from '../../razorpay/shared'
import {
  buildGoogleCalendarUrl,
  buildWhatsAppClickUrl,
  buildWhatsAppMessage,
  dispatchBookingNotifications,
} from '../../../../../lib/booking/notifications'
import { getBookingEngineSettings } from '../../../../../lib/booking/server'

export const runtime = 'nodejs'

interface ConfirmBody {
  orderId?: unknown
  paymentId?: unknown
  signature?: unknown
}

interface RazorpayOrderResponse {
  amount?: unknown
  currency?: unknown
}

interface RazorpayPaymentResponse {
  order_id?: unknown
  amount?: unknown
  currency?: unknown
  status?: unknown
}

export async function POST(request: Request) {
  const credentials = getRazorpayCredentials()
  if (!credentials) {
    return Response.json({ error: 'Payment verification is not configured.' }, { status: 503 })
  }

  let body: ConfirmBody
  try {
    body = (await request.json()) as ConfirmBody
  } catch {
    return Response.json({ error: 'Invalid verification payload.' }, { status: 400 })
  }

  const { orderId, paymentId, signature } = body
  if (
    typeof orderId !== 'string' ||
    typeof paymentId !== 'string' ||
    typeof signature !== 'string' ||
    !/^order_[a-z0-9]+$/i.test(orderId) ||
    !/^pay_[a-z0-9]+$/i.test(paymentId) ||
    !/^[a-f0-9]{64}$/i.test(signature)
  ) {
    return Response.json({ error: 'Payment details are invalid.' }, { status: 400 })
  }

  const expectedSignature = createHmac('sha256', credentials.keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex')
  const expectedBuf = Buffer.from(expectedSignature, 'hex')
  const receivedBuf = Buffer.from(signature, 'hex')
  if (expectedBuf.length !== receivedBuf.length || !timingSafeEqual(expectedBuf, receivedBuf)) {
    return Response.json({ error: 'Payment signature could not be verified.' }, { status: 400 })
  }

  try {
    const { payload, settings } = await getBookingEngineSettings()
    const existingRes = await payload.find({
      collection: 'one-on-one-bookings',
      overrideAccess: true,
      where: { razorpayOrderId: { equals: orderId } },
      limit: 1,
    })

    const booking = existingRes.docs[0]
    if (!booking) {
      return Response.json({ error: 'Booking hold was not found.' }, { status: 404 })
    }

    const expectedAmount = booking.priceInRupees * 100
    const [orderResult, paymentResult] = await Promise.all([
      requestRazorpay<RazorpayOrderResponse>(credentials, `orders/${encodeURIComponent(orderId)}`),
      requestRazorpay<RazorpayPaymentResponse>(credentials, `payments/${encodeURIComponent(paymentId)}`),
    ])

    if (
      !orderResult.ok ||
      orderResult.data?.amount !== expectedAmount ||
      orderResult.data.currency !== 'INR' ||
      !paymentResult.ok ||
      paymentResult.data?.order_id !== orderId ||
      paymentResult.data.amount !== expectedAmount ||
      paymentResult.data.currency !== 'INR'
    ) {
      return Response.json({ error: 'The payment could not be confirmed.' }, { status: 409 })
    }

    let verifiedPayment = paymentResult.data
    if (verifiedPayment.status === 'authorized') {
      const captureResult = await requestRazorpay<RazorpayPaymentResponse>(
        credentials,
        `payments/${encodeURIComponent(paymentId)}/capture`,
        {
          method: 'POST',
          body: JSON.stringify({ amount: expectedAmount, currency: 'INR' }),
        },
      )
      if (!captureResult.ok || !captureResult.data) {
        return Response.json({ error: 'The authorized payment could not be captured.' }, { status: 409 })
      }
      verifiedPayment = captureResult.data
    }

    if (verifiedPayment.status !== 'captured') {
      return Response.json({ error: 'The payment has not been captured yet.' }, { status: 409 })
    }

    const meetingLink = booking.meetingLink || settings.notifications.defaultMeetingLink || ''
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
      meetingLink,
      manageToken: booking.manageToken || undefined,
    }

    const alreadyConfirmed = booking.status === 'confirmed'
    const newLogs = alreadyConfirmed
      ? []
      : await dispatchBookingNotifications(notifPayload, settings, 'confirmed')

    if (!alreadyConfirmed) {
      await payload.update({
        collection: 'one-on-one-bookings',
        id: booking.id,
        overrideAccess: true,
        data: {
          razorpayPaymentId: paymentId,
          status: 'confirmed',
          meetingLink,
          holdExpiresAt: '',
          notificationLog: [...(booking.notificationLog ?? []), ...newLogs],
        },
      })
    }

    const waMessage = buildWhatsAppMessage(notifPayload, settings, 'confirmed')
    const whatsappUrl = buildWhatsAppClickUrl(settings.notifications.adminWhatsapp || booking.customerPhone || undefined, waMessage)
    const googleCalendarUrl = buildGoogleCalendarUrl(notifPayload)
    const icsUrl = `/api/bookings/ics?ref=${encodeURIComponent(notifPayload.bookingReference)}&token=${encodeURIComponent(booking.manageToken || '')}`

    return Response.json({
      verified: true,
      bookingReference: notifPayload.bookingReference,
      track: notifPayload.track,
      sessionTitle: notifPayload.sessionTitle,
      scheduledDate: notifPayload.scheduledDate,
      startTime: notifPayload.startTime,
      endTime: notifPayload.endTime,
      timezone: notifPayload.timezone,
      durationMinutes: notifPayload.durationMinutes,
      priceInRupees: notifPayload.priceInRupees,
      meetingLink,
      manageToken: booking.manageToken,
      googleCalendarUrl,
      whatsappUrl,
      icsUrl,
    })
  } catch (error) {
    console.error('[Bookings] Confirm error:', error)
    return Response.json({ error: 'Unable to confirm booking right now.' }, { status: 500 })
  }
}
