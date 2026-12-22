import { requireDashboardSession } from '../_lib/auth'
import { DashboardShell } from '../_components/DashboardShell'
import { CaseStudiesWorkspace, type CaseStudyDoc } from './CaseStudiesWorkspace'

export const dynamic = 'force-dynamic'

export default async function DashboardCaseStudiesPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>
}) {
  const session = await requireDashboardSession()
  const params = await searchParams
  const res = await session.payload.find({ collection: 'case-studies', limit: 100, sort: 'sortOrder' })

  const docs: CaseStudyDoc[] = res.docs.map((doc) => ({
    id: String(doc.id),
    slug: doc.slug,
    template: doc.template,
    title: doc.title,
    client: doc.client,
    category: doc.category,
    relatedServiceSlug: doc.relatedServiceSlug ?? '',
    year: doc.year,
    timeline: doc.timeline,
    tagline: doc.tagline,
    summary: doc.summary,
    challenge: doc.challenge,
    solution: doc.solution,
    heroImage: doc.heroImage,
    heroVideo: doc.heroVideo ?? '',
    heroMediaType: doc.heroMediaType ?? 'image',
    allowYoutubeRedirect: doc.allowYoutubeRedirect !== false,
    featured: Boolean(doc.featured),
    sortOrder: doc.sortOrder ?? 0,
    accentColor: doc.accentColor ?? '#171717',
    metrics: (doc.metrics ?? []).map((m) => ({ label: m.label, value: m.value })),
    deliverables: (doc.deliverables ?? []).map((d) => ({ title: d.title, description: d.description })),
    process: (doc.process ?? []).map((p) => ({ number: p.number, title: p.title, description: p.description })),
    gallery: (doc.gallery ?? []).map((g) => ({
      src: g.src,
      alt: g.alt,
      caption: g.caption ?? '',
      type: g.type ?? 'image',
    })),
    quote: {
      text: doc.quote?.text ?? '',
      author: doc.quote?.author ?? '',
      role: doc.quote?.role ?? '',
    },
    faqs: (doc.faqs ?? []).map((f) => ({ question: f.question, answer: f.answer })),
    seo: {
      title: doc.seo?.title ?? '',
      description: doc.seo?.description ?? '',
      socialImage: doc.seo?.socialImage ?? '',
    },
    cta: doc.cta,
  }))

  return (
    <DashboardShell
      user={session.user}
      title="Case Studies"
      subtitle="Manage client stories, visual templates, metrics, and media galleries"
    >
      <CaseStudiesWorkspace initialDocs={docs} openNewOnMount={params.new === '1'} />
    </DashboardShell>
  )
}
