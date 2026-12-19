import { createHmac } from 'node:crypto'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockFind = vi.fn()
const mockCreate = vi.fn()

vi.mock('payload', () => ({
  getPayload: vi.fn(async () => ({
    find: mockFind,
    create: mockCreate,
  })),
}))

vi.mock('@payload-config', () => ({ default: {} }))

import { POST as createOrder } from '../../src/app/(payload)/api/razorpay/order/route'
import { POST as verifyPayment } from '../../src/app/(payload)/api/razorpay/verify/route'

describe('Razorpay 1:1 checkout routes', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    mockFind.mockReset()
    mockCreate.mockReset()
    process.env.RAZORPAY_KEY_ID = 'rzp_test_123'
    process.env.RAZORPAY_KEY_SECRET = 'secret_test_key'
    process.env.CALCOM_SESSION_URL = 'https://cal.com/anand/30min'
  })

  it('rejects invalid sessionSlug on order creation', async () => {
    const req = new Request('http://localhost/api/razorpay/order', {
      method: 'POST',
      body: JSON.stringify({ sessionSlug: 123 }),
    })
    const res = await createOrder(req)
    expect(res.status).toBe(400)
  })

  it('creates an INR order using server-side session price', async () => {
    mockFind.mockResolvedValueOnce({
      docs: [{ slug: 'growth-strategy', title: 'Growth Strategy', priceInRupees: 999, durationMinutes: 30, active: true }],
    })
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ id: 'order_ABC123', amount: 99900, currency: 'INR' }),
      }),
    )

    const req = new Request('http://localhost/api/razorpay/order', {
      method: 'POST',
      body: JSON.stringify({ sessionSlug: 'growth-strategy' }),
    })
    const res = await createOrder(req)
    expect(res.status).toBe(200)
    const json = (await res.json()) as { id: string; amount: number; currency: string }
    expect(json.id).toBe('order_ABC123')
    expect(json.amount).toBe(99900)
    expect(json.currency).toBe('INR')
  })

  it('verifies HMAC signature, captures/confirms payment, and records booking', async () => {
    const orderId = 'order_ABC123'
    const paymentId = 'pay_XYZ789'
    const signature = createHmac('sha256', 'secret_test_key')
      .update(`${orderId}|${paymentId}`)
      .digest('hex')

    mockFind
      .mockResolvedValueOnce({
        docs: [{ slug: 'growth-strategy', title: 'Growth Strategy', priceInRupees: 999, durationMinutes: 30, active: true }],
      })
      .mockResolvedValueOnce({ docs: [] })

    vi.stubGlobal(
      'fetch',
      vi.fn()
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => ({ amount: 99900, currency: 'INR', notes: { sessionSlug: 'growth-strategy' } }),
        })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => ({ order_id: orderId, amount: 99900, currency: 'INR', status: 'captured' }),
        }),
    )

    const req = new Request('http://localhost/api/razorpay/verify', {
      method: 'POST',
      body: JSON.stringify({ sessionSlug: 'growth-strategy', orderId, paymentId, signature }),
    })
    const res = await verifyPayment(req)
    expect(res.status).toBe(200)
    expect(mockCreate).toHaveBeenCalledTimes(1)
  })
})
