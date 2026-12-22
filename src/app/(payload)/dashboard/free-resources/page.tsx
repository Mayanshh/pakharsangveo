import { requireDashboardSession } from '../_lib/auth'
import { DashboardShell } from '../_components/DashboardShell'
import { FreeResourcesWorkspace, type FreeResourceDoc } from './FreeResourcesWorkspace'

export const dynamic = 'force-dynamic'

export default async function DashboardFreeResourcesPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>
}) {
  const session = await requireDashboardSession()
  const params = await searchParams
  const res = await session.payload.find({ collection: 'free-resources', limit: 100, sort: 'sortOrder' })

  const docs: FreeResourceDoc[] = res.docs.map((doc) => ({
    id: String(doc.id),
    slug: doc.slug,
    category: doc.category,
    badge: doc.badge ?? '',
    featured: Boolean(doc.featured),
    sortOrder: doc.sortOrder ?? 0,
    title: doc.title,
    subtitle: doc.subtitle,
    summary: doc.summary,
    accessLabel: doc.accessLabel,
    accessNote: doc.accessNote,
    deliveryFormat: doc.deliveryFormat,
    level: doc.level,
    durationOrSize: doc.durationOrSize,
    lastUpdated: doc.lastUpdated,
    heroImage: doc.heroImage,
    resourceUrl: doc.resourceUrl,
    highlights: (doc.highlights ?? []).map((h) => h.text),
    outcomes: (doc.outcomes ?? []).map((o) => o.text),
    deliverables: (doc.deliverables ?? []).map((d) => ({ title: d.title, detail: d.detail })),
    sections: (doc.sections ?? []).map((s) => ({
      number: s.number,
      title: s.title,
      durationOrScope: s.durationOrScope,
      description: s.description,
      topics: (s.topics ?? []).map((t) => t.text),
    })),
    faqs: (doc.faqs ?? []).map((f) => ({ question: f.question, answer: f.answer })),
    seo: {
      title: doc.seo?.title ?? '',
      description: doc.seo?.description ?? '',
      socialImage: doc.seo?.socialImage ?? '',
    },
  }))

  return (
    <DashboardShell
      user={session.user}
      title="Free Resources"
      subtitle="Manage Open Vault starter kits, checklists, guides, and templates"
    >
      <FreeResourcesWorkspace initialDocs={docs} openNewOnMount={params.new === '1'} />
    </DashboardShell>
  )
}
