import { requireDashboardSession } from '../_lib/auth'
import { DashboardShell } from '../_components/DashboardShell'
import { FAQsWorkspace, type FaqDoc } from './FAQsWorkspace'

export const dynamic = 'force-dynamic'

export default async function DashboardFaqsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>
}) {
  const session = await requireDashboardSession()
  const params = await searchParams
  const res = await session.payload.find({ collection: 'faqs', limit: 100, sort: 'order' })

  const docs: FaqDoc[] = res.docs.map((doc) => ({
    id: String(doc.id),
    question: doc.question,
    answer: doc.answer,
    order: doc.order,
    active: doc.active !== false,
  }))

  return (
    <DashboardShell
      user={session.user}
      title="FAQs"
      subtitle="Reorder questions and toggle visibility with a single switch"
    >
      <FAQsWorkspace initialDocs={docs} openNewOnMount={params.new === '1'} />
    </DashboardShell>
  )
}
