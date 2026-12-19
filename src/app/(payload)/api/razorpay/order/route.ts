import { randomUUID } from 'node:crypto'
import {
  findActiveSession,
  getRazorpayCredentials,
  isValidCalendarUrl,
  requestRazorpay,
} from '../shared'

export const runtime = 'nodejs'

interface RazorpayOrderResponse {
  id?: unknown
  amount?: unknown
  currency?: unknown
}

export async function POST(request: Request) {
  const credentials = getRazorpayCredentials()
  if (!credentials) {
    return Response.json(
      { error: 'Secure checkout is not configured yet. Please contact us to book a session.' },
      { status: 503 },
    )
  }

  let body: { sessionSlug?: unknown }
  try {
    body = (await request.json()) as { sessionSlug?: unknown }
  } catch {
    return Response.json({ error: 'A valid session is required.' }, { status: 400 })
  }

  if (typeof body.sessionSlug !== 'string' || body.sessionSlug.length > 120) {
    return Response.json({ error: 'A valid session is required.' }, { status: 400 })
  }

  try {
    const session = await findActiveSession(body.sessionSlug)
    if (!session || !Number.isInteger(session.priceInRupees) || session.priceInRupees < 200 || session.priceInRupees > 2000) {
      return Response.json({ error: 'This session is not available for checkout.' }, { status: 404 })
    }
    if (!isValidCalendarUrl(session.calendarUrl || process.env.CALCOM_SESSION_URL)) {
      return Response.json(
        { error: 'This session is not accepting payment until its calendar is configured.' },
        { status: 503 },
      )
    }

    const amount = session.priceInRupees * 100
    const providerResponse = await requestRazorpay<RazorpayOrderResponse>(credentials, 'orders', {
      method: 'POST',
      body: JSON.stringify({
        amount,
        currency: 'INR',
        receipt: `session_${randomUUID().replace(/-/g, '')}`,
        notes: { sessionSlug: session.slug },
      }),
    })

    if (
      !providerResponse.ok ||
      typeof providerResponse.data?.id !== 'string' ||
      providerResponse.data.amount !== amount ||
      providerResponse.data.currency !== 'INR'
    ) {
      console.error('[Payments] Razorpay could not create a session order:', providerResponse.status)
      return Response.json({ error: 'Secure checkout could not be started. Please try again.' }, { status: 502 })
    }

    return Response.json({
      id: providerResponse.data.id,
      amount,
      currency: 'INR',
      keyId: credentials.keyId,
    })
  } catch (error) {
    console.error('[Payments] Unable to create a Razorpay order:', error)
    return Response.json({ error: 'Secure checkout could not be started. Please try again.' }, { status: 502 })
  }
}
