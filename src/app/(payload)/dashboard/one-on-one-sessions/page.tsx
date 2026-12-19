import { requireDashboardSession } from '../_lib/auth'
import { DashboardShell } from '../_components/DashboardShell'
import { SessionsWorkspace, type SessionDoc } from './SessionsWorkspace'

export const dynamic = 'force-dynamic'

export default async function DashboardSessionsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>
}) {
  const session = await requireDashboardSession()
  const params = await searchParams
  const res = await session.payload.find({
    collection: 'one-on-one-sessions',
    limit: 100,
    sort: 'sortOrder',
  })

  const docs: SessionDoc[] = res.docs.map((doc) => ({
    id: String(doc.id),
    slug: doc.slug,
    title: doc.title,
    eyebrow: doc.eyebrow ?? '',
    description: doc.description,
    priceInRupees: doc.priceInRupees,
    durationMinutes: doc.durationMinutes,
    bestFor: doc.bestFor,
    popular: Boolean(doc.popular),
    active: doc.active !== false,
    sortOrder: doc.sortOrder ?? 0,
    includes: (doc.includes ?? []).map((i) => i.text),
    calendarUrl: doc.calendarUrl ?? '',
  }))

  return (
    <DashboardShell
      user={session.user}
      title="1:1 Sessions"
      subtitle="Configure paid consultation tiers, pricing, and Cal.com calendar links"
    >
      <SessionsWorkspace
        initialDocs={docs}
        fallbackCalendarConfigured={Boolean(process.env.CALCOM_SESSION_URL)}
        openNewOnMount={params.new === '1'}
      />
    </DashboardShell>
  )
}
