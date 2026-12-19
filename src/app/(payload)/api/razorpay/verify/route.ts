import { createHmac, timingSafeEqual } from 'node:crypto'
import config from '@payload-config'
import { getPayload } from 'payload'
import {
  findActiveSession,
  getRazorpayCredentials,
  isValidCalendarUrl,
  requestRazorpay,
} from '../shared'

export const runtime = 'nodejs'

interface RazorpayOrderResponse {
  amount?: unknown
  currency?: unknown
  notes?: { sessionSlug?: unknown }
}

interface RazorpayPaymentResponse {
  order_id?: unknown
  amount?: unknown
  currency?: unknown
  status?: unknown
}

interface VerificationRequest {
  sessionSlug?: unknown
  orderId?: unknown
  paymentId?: unknown
  signature?: unknown
}

export async function POST(request: Request) {
  const credentials = getRazorpayCredentials()
  if (!credentials) {
    return Response.json({ error: 'Payment verification is not configured.' }, { status: 503 })
  }

  let body: VerificationRequest
  try {
    body = (await request.json()) as VerificationRequest
  } catch {
    return Response.json({ error: 'Payment details are invalid.' }, { status: 400 })
  }

  const { sessionSlug, orderId, paymentId, signature } = body
  if (
    typeof sessionSlug !== 'string' ||
    typeof orderId !== 'string' ||
    typeof paymentId !== 'string' ||
    typeof signature !== 'string' ||
    !/^order_[a-z0-9]+$/i.test(orderId) ||
    !/^pay_[a-z0-9]+$/i.test(paymentId) ||
    !/^[a-f0-9]{64}$/i.test(signature)
  ) {
    return Response.json({ error: 'Payment details are invalid.' }, { status: 400 })
  }

  try {
    const session = await findActiveSession(sessionSlug)
    if (!session || !Number.isInteger(session.priceInRupees) || session.priceInRupees < 200 || session.priceInRupees > 2000) {
      return Response.json({ error: 'This session is no longer available.' }, { status: 404 })
    }

    const expectedSignature = createHmac('sha256', credentials.keySecret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex')
    const expectedBuffer = Buffer.from(expectedSignature, 'hex')
    const receivedBuffer = Buffer.from(signature, 'hex')
    if (expectedBuffer.length !== receivedBuffer.length || !timingSafeEqual(expectedBuffer, receivedBuffer)) {
      return Response.json({ error: 'The payment signature could not be verified.' }, { status: 400 })
    }

    const [orderResult, paymentResult] = await Promise.all([
      requestRazorpay<RazorpayOrderResponse>(credentials, `orders/${encodeURIComponent(orderId)}`),
      requestRazorpay<RazorpayPaymentResponse>(credentials, `payments/${encodeURIComponent(paymentId)}`),
    ])
    const expectedAmount = session.priceInRupees * 100

    if (
      !orderResult.ok ||
      orderResult.data?.amount !== expectedAmount ||
      orderResult.data.currency !== 'INR' ||
      orderResult.data.notes?.sessionSlug !== session.slug ||
      !paymentResult.ok ||
      paymentResult.data?.order_id !== orderId ||
      paymentResult.data.amount !== expectedAmount ||
      paymentResult.data.currency !== 'INR'
    ) {
      return Response.json({ error: 'The payment could not be confirmed as complete.' }, { status: 409 })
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
      if (captureResult.ok && captureResult.data?.status === 'captured') {
        verifiedPayment = captureResult.data
      }
    }
    if (verifiedPayment.status !== 'captured') {
      return Response.json({ error: 'The payment has not been captured yet.' }, { status: 409 })
    }

    const calendarUrl = isValidCalendarUrl(session.calendarUrl)
      ? session.calendarUrl
      : isValidCalendarUrl(process.env.CALCOM_SESSION_URL)
        ? process.env.CALCOM_SESSION_URL
        : null
    const payload = await getPayload({ config })
    const existing = await payload.find({
      collection: 'one-on-one-bookings',
      where: { razorpayOrderId: { equals: orderId } },
      limit: 1,
      overrideAccess: true,
    })

    if (existing.docs[0]) {
      const booking = existing.docs[0]
      if (booking.razorpayPaymentId !== paymentId || booking.sessionSlug !== session.slug) {
        return Response.json({ error: 'This payment is already linked to a different booking.' }, { status: 409 })
      }
      return Response.json({ verified: true, bookingUrl: booking.calendarUrl || calendarUrl })
    }

    try {
      await payload.create({
        collection: 'one-on-one-bookings',
        overrideAccess: true,
        data: {
          sessionSlug: session.slug,
          sessionTitle: session.title,
          priceInRupees: session.priceInRupees,
          durationMinutes: session.durationMinutes,
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentId,
          calendarUrl: calendarUrl || undefined,
          status: 'paid',
        },
      })
    } catch (error) {
      const duplicate = await payload.find({
        collection: 'one-on-one-bookings',
        where: { razorpayOrderId: { equals: orderId } },
        limit: 1,
        overrideAccess: true,
      })
      const booking = duplicate.docs[0]
      if (booking?.razorpayPaymentId === paymentId && booking.sessionSlug === session.slug) {
        return Response.json({ verified: true, bookingUrl: booking.calendarUrl || calendarUrl })
      }
      throw error
    }

    return Response.json({ verified: true, bookingUrl: calendarUrl })
  } catch (error) {
    console.error('[Payments] Unable to verify and record a session payment:', error)
    return Response.json(
      { error: 'We could not finish recording this payment. Please contact us before trying again.' },
      { status: 500 },
    )
  }
}
