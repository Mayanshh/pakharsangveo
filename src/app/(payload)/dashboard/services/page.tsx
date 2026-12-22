import { requireDashboardSession } from '../_lib/auth'
import { DashboardShell } from '../_components/DashboardShell'
import { ServicesWorkspace, type ServiceDoc } from './ServicesWorkspace'

export const dynamic = 'force-dynamic'

export default async function DashboardServicesPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>
}) {
  const session = await requireDashboardSession()
  const params = await searchParams
  const res = await session.payload.find({ collection: 'services', limit: 100, sort: 'sortOrder' })

  const docs: ServiceDoc[] = res.docs.map((doc) => ({
    id: String(doc.id),
    slug: doc.slug,
    title: doc.title,
    tagline: doc.tagline,
    description: doc.description,
    subItems: (doc.subItems ?? []).map((s) => s.item),
    heroImage: doc.heroImage,
    heroMediaType: doc.heroMediaType ?? 'image',
    allowYoutubeRedirect: doc.allowYoutubeRedirect !== false,
    featured: Boolean(doc.featured),
    sortOrder: doc.sortOrder ?? 0,
    accentColor: doc.accentColor,
    metrics: (doc.metrics ?? []).map((m) => ({ label: m.label, value: m.value })),
    deliverables: (doc.deliverables ?? []).map((d) => ({ title: d.title, description: d.description })),
    process: (doc.process ?? []).map((p) => ({ number: p.number, title: p.title, description: p.description })),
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
      title="Services"
      subtitle="Manage agency service pages, metrics, deliverables, and process steps"
    >
      <ServicesWorkspace initialDocs={docs} openNewOnMount={params.new === '1'} />
    </DashboardShell>
  )
}
