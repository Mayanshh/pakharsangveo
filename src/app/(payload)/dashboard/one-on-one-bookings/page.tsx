import { requireDashboardSession } from '../_lib/auth'
import { DashboardShell } from '../_components/DashboardShell'
import { BookingsWorkspace, type BookingDoc } from './BookingsWorkspace'

export const dynamic = 'force-dynamic'

export default async function DashboardBookingsPage() {
  const session = await requireDashboardSession()
  const res = await session.payload.find({
    collection: 'one-on-one-bookings',
    limit: 200,
    sort: '-createdAt',
  })

  const docs: BookingDoc[] = res.docs.map((doc) => ({
    id: String(doc.id),
    sessionSlug: doc.sessionSlug,
    sessionTitle: doc.sessionTitle,
    priceInRupees: doc.priceInRupees,
    durationMinutes: doc.durationMinutes,
    razorpayOrderId: doc.razorpayOrderId,
    razorpayPaymentId: doc.razorpayPaymentId,
    calendarUrl: doc.calendarUrl ?? undefined,
    status: doc.status,
    createdAt: doc.createdAt,
  }))

  return (
    <DashboardShell
      user={session.user}
      title="1:1 Bookings"
      subtitle="Private ledger of payment-confirmed 1:1 sessions"
    >
      <BookingsWorkspace initialDocs={docs} />
    </DashboardShell>
  )
}
