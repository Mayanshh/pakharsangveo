import { requireDashboardSession } from '../_lib/auth'
import { DashboardShell } from '../_components/DashboardShell'
import { PagesWorkspace, type PageDoc } from './PagesWorkspace'

export const dynamic = 'force-dynamic'

export default async function DashboardPagesPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>
}) {
  const session = await requireDashboardSession()
  const params = await searchParams
  const res = await session.payload.find({ collection: 'pages', limit: 100, sort: 'sortOrder' })

  const docs: PageDoc[] = res.docs.map((doc) => ({
    id: String(doc.id),
    slug: doc.slug,
    title: doc.title,
    routePath: doc.routePath,
    enabled: doc.enabled !== false,
    template: doc.template ?? 1,
    sortOrder: doc.sortOrder ?? 0,
    hero: {
      eyebrow: doc.hero?.eyebrow ?? '',
      heading: doc.hero?.heading ?? '',
      subheading: doc.hero?.subheading ?? '',
      ctaLabel: doc.hero?.ctaLabel ?? '',
      ctaHref: doc.hero?.ctaHref ?? '',
    },
    sections: (doc.sections ?? []).map((s) => ({
      sectionKey: s.sectionKey,
      heading: s.heading,
      body: s.body ?? '',
      layout: s.layout ?? 'default',
      enabled: s.enabled !== false,
    })),
    faqEnabled: doc.faqEnabled !== false,
    faqHeading: doc.faqHeading ?? 'Frequently Asked Questions',
    faqs: (doc.faqs ?? []).map((f) => ({ question: f.question, answer: f.answer })),
    customCodeEnabled: Boolean(doc.customCodeEnabled),
    customCode: doc.customCode ?? '',
    seo: {
      title: doc.seo?.title ?? '',
      description: doc.seo?.description ?? '',
      socialImage: doc.seo?.socialImage ?? '',
    },
  }))

  return (
    <DashboardShell
      user={session.user}
      title="Pages & AI Builder"
      subtitle="Customize page sections, per-page FAQs, and AI-assisted custom layouts"
    >
      <PagesWorkspace initialDocs={docs} openNewOnMount={params.new === '1'} />
    </DashboardShell>
  )
}
