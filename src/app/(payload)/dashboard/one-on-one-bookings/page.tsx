import { requireDashboardSession } from '../_lib/auth'
import { DashboardShell } from '../_components/DashboardShell'
import { normalizeBookingSettings } from '../../../../lib/booking/defaults'
import { BookingsWorkspace, type BookingDoc } from './BookingsWorkspace'

export const dynamic = 'force-dynamic'

export default async function DashboardBookingsPage() {
  const session = await requireDashboardSession()
  const [bookingsRes, rawSettings] = await Promise.all([
    session.payload.find({
      collection: 'one-on-one-bookings',
      limit: 500,
      sort: '-createdAt',
    }),
    session.payload.findGlobal({ slug: 'booking-settings' }).catch(() => null),
  ])

  const docs: BookingDoc[] = bookingsRes.docs.map((doc) => ({
    id: String(doc.id),
    bookingReference: doc.bookingReference ?? '',
    track: doc.track === 'business' ? 'business' : 'individual',
    sessionSlug: doc.sessionSlug,
    sessionTitle: doc.sessionTitle,
    priceInRupees: doc.priceInRupees,
    durationMinutes: doc.durationMinutes,
    scheduledDate: doc.scheduledDate ?? '',
    startTime: doc.startTime ?? '',
    endTime: doc.endTime ?? '',
    timezone: doc.timezone ?? 'Asia/Kolkata',
    visitorTimezone: doc.visitorTimezone ?? '',
    customerName: doc.customerName ?? '',
    customerEmail: doc.customerEmail ?? '',
    customerPhone: doc.customerPhone ?? '',
    companyName: doc.companyName ?? '',
    websiteUrl: doc.websiteUrl ?? '',
    intakeData:
      doc.intakeData && typeof doc.intakeData === 'object' && !Array.isArray(doc.intakeData)
        ? (doc.intakeData as Record<string, unknown>)
        : {},
    razorpayOrderId: doc.razorpayOrderId,
    razorpayPaymentId: doc.razorpayPaymentId ?? '',
    calendarUrl: doc.calendarUrl ?? undefined,
    meetingLink: doc.meetingLink ?? '',
    managerNotes: doc.managerNotes ?? '',
    notificationLog: (doc.notificationLog ?? []).map((n) => ({
      channel: n.channel,
      status: n.status,
      sentAt: n.sentAt,
      detail: n.detail ?? '',
    })),
    status: doc.status,
    createdAt: doc.createdAt,
  }))

  const initialSettings = normalizeBookingSettings(rawSettings)

  return (
    <DashboardShell
      user={session.user}
      title="Booking Engine & Schedule"
      subtitle="Manage 1:1 & Business sessions, calendar blockouts, intake forms, notifications, and earnings"
    >
      <BookingsWorkspace initialDocs={docs} initialSettings={initialSettings} />
    </DashboardShell>
  )
}
