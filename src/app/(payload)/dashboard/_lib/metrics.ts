import type { Payload } from 'payload'

export const MANAGED_COLLECTIONS = [
  { slug: 'blogs', href: '/dashboard/blogs', label: 'Blog Posts', description: 'Articles, insights, and stories' },
  { slug: 'services', href: '/dashboard/services', label: 'Services', description: 'Core agency offerings & deliverables' },
  { slug: 'case-studies', href: '/dashboard/case-studies', label: 'Case Studies', description: 'Client transformations & metrics' },
  { slug: 'products', href: '/dashboard/products', label: 'Courses & Playbooks', description: 'Paid courses, playbooks & kits' },
  { slug: 'free-resources', href: '/dashboard/free-resources', label: 'Free Resources', description: 'Open access guides & checklists' },
  { slug: 'testimonials', href: '/dashboard/testimonials', label: 'Testimonials', description: 'Growth & mentorship proof' },
  { slug: 'industry-updates', href: '/dashboard/updates', label: 'Industry Updates', description: 'Month in a Nutshell dispatches' },
  { slug: 'faqs', href: '/dashboard/faqs', label: 'FAQs', description: 'Questions & active toggles' },
  { slug: 'one-on-one-sessions', href: '/dashboard/one-on-one-sessions', label: '1:1 Sessions', description: 'Paid consultation tiers (₹200–₹2,000)' },
  { slug: 'one-on-one-bookings', href: '/dashboard/one-on-one-bookings', label: '1:1 Bookings', description: 'Verified Razorpay session bookings' },
  { slug: 'media', href: '/dashboard/media', label: 'Media Library', description: 'Uploaded images & videos' },
] as const

export type ManagedCollectionSlug = (typeof MANAGED_COLLECTIONS)[number]['slug']

export interface CollectionMetric {
  slug: ManagedCollectionSlug
  href: string
  label: string
  description: string
  count: number
  latestTitle: string | null
  updatedAt: string | null
}

export interface BookingSummary {
  id: string
  sessionTitle: string
  priceInRupees: number
  durationMinutes: number
  status: 'paid' | 'scheduled' | 'cancelled'
  createdAt: string
}

export interface DashboardMetrics {
  collections: CollectionMetric[]
  totalContentItems: number
  populatedCollections: number
  totalCollections: number
  activeFaqs: number
  activeSessions: number
  sessionsMissingCalendar: number
  bookings: {
    total: number
    paid: number
    scheduled: number
    cancelled: number
    revenueInRupees: number
    recent: BookingSummary[]
  }
  readiness: {
    razorpayConfigured: boolean
    brandCallConfigured: boolean
    emptyFallbackCollections: string[]
  }
  recentUpdates: Array<{
    slug: ManagedCollectionSlug
    href: string
    label: string
    title: string
    updatedAt: string
  }>
}

function extractTitle(doc: unknown): string | null {
  if (typeof doc !== 'object' || doc === null) return null
  const rec = doc as Record<string, unknown>
  for (const key of ['title', 'name', 'question', 'sessionTitle', 'alt', 'filename']) {
    if (typeof rec[key] === 'string' && rec[key].trim()) return rec[key].trim()
  }
  return null
}

export async function getDashboardMetrics(payload: Payload): Promise<DashboardMetrics> {
  const [collectionResults, faqsActive, sessionsAll, bookingsAll, siteSettings] = await Promise.all([
    Promise.all(
      MANAGED_COLLECTIONS.map(async (col): Promise<CollectionMetric> => {
        const res = await payload.find({
          collection: col.slug,
          depth: 0,
          limit: 1,
          sort: '-updatedAt',
        })
        const latest = res.docs[0]
        return {
          ...col,
          count: res.totalDocs,
          latestTitle: extractTitle(latest),
          updatedAt: typeof latest?.updatedAt === 'string' ? latest.updatedAt : null,
        }
      }),
    ),
    payload.count({ collection: 'faqs', where: { active: { equals: true } } }),
    payload.find({ collection: 'one-on-one-sessions', depth: 0, limit: 100 }),
    payload.find({ collection: 'one-on-one-bookings', depth: 0, limit: 100, sort: '-createdAt' }),
    payload.findGlobal({ slug: 'site-settings' }).catch(() => null),
  ])

  const totalContentItems = collectionResults.reduce((sum, item) => sum + item.count, 0)
  const populatedCollections = collectionResults.filter((item) => item.count > 0).length

  const fallbackCalendar = process.env.CALCOM_SESSION_URL?.trim() || ''
  const activeSessions = sessionsAll.docs.filter((s) => s.active !== false).length
  const sessionsMissingCalendar = sessionsAll.docs.filter(
    (s) => s.active !== false && !s.calendarUrl && !fallbackCalendar,
  ).length

  let paid = 0
  let scheduled = 0
  let cancelled = 0
  let revenueInRupees = 0
  for (const b of bookingsAll.docs) {
    if (b.status === 'scheduled') scheduled += 1
    else if (b.status === 'cancelled') cancelled += 1
    else paid += 1

    if (b.status !== 'cancelled' && typeof b.priceInRupees === 'number') {
      revenueInRupees += b.priceInRupees
    }
  }

  const recentBookings: BookingSummary[] = bookingsAll.docs.slice(0, 5).map((b) => ({
    id: String(b.id),
    sessionTitle: b.sessionTitle,
    priceInRupees: b.priceInRupees,
    durationMinutes: b.durationMinutes,
    status: b.status,
    createdAt: b.createdAt,
  }))

  const emptyFallbackCollections = collectionResults
    .filter((c) => c.slug !== 'one-on-one-bookings' && c.slug !== 'media' && c.count === 0)
    .map((c) => c.label)

  const recentUpdates = collectionResults
    .filter((c): c is CollectionMetric & { updatedAt: string } => c.updatedAt !== null)
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .slice(0, 6)
    .map((c) => ({
      slug: c.slug,
      href: c.href,
      label: c.label,
      title: c.latestTitle ?? c.label,
      updatedAt: c.updatedAt,
    }))

  return {
    collections: collectionResults,
    totalContentItems,
    populatedCollections,
    totalCollections: MANAGED_COLLECTIONS.length,
    activeFaqs: faqsActive.totalDocs,
    activeSessions,
    sessionsMissingCalendar,
    bookings: {
      total: bookingsAll.totalDocs,
      paid,
      scheduled,
      cancelled,
      revenueInRupees,
      recent: recentBookings,
    },
    readiness: {
      razorpayConfigured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
      brandCallConfigured: Boolean(
        siteSettings?.booking?.brandCallUrl || process.env.NEXT_PUBLIC_CALCOM_BRAND_CALL_URL,
      ),
      emptyFallbackCollections,
    },
    recentUpdates,
  }
}
