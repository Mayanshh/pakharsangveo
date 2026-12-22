import { requireDashboardSession } from '../_lib/auth'
import { DashboardShell } from '../_components/DashboardShell'
import { TestimonialsWorkspace, type TestimonialDoc } from './TestimonialsWorkspace'

export const dynamic = 'force-dynamic'

export default async function DashboardTestimonialsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>
}) {
  const session = await requireDashboardSession()
  const params = await searchParams
  const res = await session.payload.find({ collection: 'testimonials', limit: 100, sort: 'sortOrder' })

  const docs: TestimonialDoc[] = res.docs.map((doc) => ({
    id: String(doc.id),
    testimonialId: doc.testimonialId,
    template: doc.template ?? 1,
    track: doc.track,
    name: doc.name,
    role: doc.role,
    company: doc.company,
    location: doc.location,
    avatar: doc.avatar,
    showcaseImage: doc.showcaseImage,
    metricValue: doc.metricValue,
    metricLabel: doc.metricLabel,
    quote: doc.quote,
    outcomeSummary: doc.outcomeSummary,
    tag: doc.tag,
    timeframe: doc.timeframe,
    featured: Boolean(doc.featured),
    sortOrder: doc.sortOrder ?? 0,
  }))

  return (
    <DashboardShell
      user={session.user}
      title="Testimonials"
      subtitle="Manage Growth & Mentorship client stories and featured spotlights"
    >
      <TestimonialsWorkspace initialDocs={docs} openNewOnMount={params.new === '1'} />
    </DashboardShell>
  )
}
