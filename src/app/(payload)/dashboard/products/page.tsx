import { requireDashboardSession } from '../_lib/auth'
import { DashboardShell } from '../_components/DashboardShell'
import { ProductsWorkspace, type ProductDoc } from './ProductsWorkspace'

export const dynamic = 'force-dynamic'

export default async function DashboardProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>
}) {
  const session = await requireDashboardSession()
  const params = await searchParams
  const res = await session.payload.find({ collection: 'products', limit: 100, sort: 'sortOrder' })

  const docs: ProductDoc[] = res.docs.map((doc) => ({
    id: String(doc.id),
    slug: doc.slug,
    category: doc.category,
    badge: doc.badge ?? '',
    featured: Boolean(doc.featured),
    sortOrder: doc.sortOrder ?? 0,
    title: doc.title,
    subtitle: doc.subtitle,
    summary: doc.summary,
    price: doc.price,
    originalPrice: doc.originalPrice ?? '',
    billingNote: doc.billingNote,
    deliveryFormat: doc.deliveryFormat,
    level: doc.level,
    durationOrSize: doc.durationOrSize,
    lastUpdated: doc.lastUpdated,
    heroImage: doc.heroImage,
    checkoutUrl: doc.checkoutUrl,
    secondaryCta: {
      label: doc.secondaryCta?.label ?? '',
      href: doc.secondaryCta?.href ?? '',
    },
    highlights: (doc.highlights ?? []).map((h) => h.text),
    outcomes: (doc.outcomes ?? []).map((o) => o.text),
    deliverables: (doc.deliverables ?? []).map((d) => ({ title: d.title, detail: d.detail })),
    curriculum: (doc.curriculum ?? []).map((c) => ({
      number: c.number,
      title: c.title,
      durationOrScope: c.durationOrScope,
      description: c.description,
      topics: (c.topics ?? []).map((t) => t.text),
    })),
    previews: (doc.previews ?? []).map((p) => ({ src: p.src, alt: p.alt, caption: p.caption })),
    testimonial: {
      quote: doc.testimonial?.quote ?? '',
      author: doc.testimonial?.author ?? '',
      role: doc.testimonial?.role ?? '',
    },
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
      title="Courses & Playbooks"
      subtitle="Manage paid courses, Pro Playbooks, templates, and mentorship programs"
    >
      <ProductsWorkspace initialDocs={docs} openNewOnMount={params.new === '1'} />
    </DashboardShell>
  )
}
