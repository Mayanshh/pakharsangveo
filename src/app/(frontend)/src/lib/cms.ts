import { getPayload } from 'payload'
import type { Metadata } from 'next'
import config from '../../../../payload.config'
import { BLOG_POSTS, type BlogPost, type BlogBlock } from '@/data/Blogs'
import { SERVICES, type ServiceData } from '@/data/Services'
import { PRODUCTS, type DigitalProduct } from '@/data/Products'
import { CASE_STUDIES, type CaseStudy } from '@/data/CaseStudies'
import { FREE_RESOURCES, type FreeResourceItem } from '@/data/FreeResources'
import { TESTIMONIALS, type Testimonial } from '@/data/Testimonials'
import { INDUSTRY_UPDATES, type IndustryUpdateItem } from '@/data/Updates'
import { ONE_ON_ONE_SESSIONS, type OneOnOneSession } from '@/data/OneOnOneSessions'
import type {
  Blog,
  Service,
  Product,
  CaseStudy as CmsCaseStudy,
  FreeResource,
  Testimonial as CmsTestimonial,
  IndustryUpdate,
  SiteSetting,
  OneOnOneSession as CmsOneOnOneSession,
} from '../../../../payload-types'

async function payloadFind<T>(collection: 'blogs' | 'services' | 'products' | 'case-studies' | 'free-resources' | 'testimonials' | 'industry-updates' | 'one-on-one-sessions', options: { limit?: number; where?: Record<string, unknown>; sort?: string } = {}): Promise<{ docs: T[] } | null> {
  try {
    const payload = await getPayload({ config })
    return await payload.find({
      collection,
      limit: options.limit ?? 100,
      where: options.where as never,
      sort: options.sort,
    }) as unknown as { docs: T[] }
  } catch (error) {
    console.error(`[CMS] Unable to read "${collection}" collection:`, error)
    return null
  }
}

export async function getBlogs(): Promise<BlogPost[]> {
  const result = await payloadFind<Blog>('blogs', { sort: 'sortOrder' })
  if (!result || result.docs.length === 0) return BLOG_POSTS
  return result.docs.map((doc) => ({
    slug: doc.slug,
    template: (doc.template as 1 | 2 | 3) ?? 1,
    sortOrder: doc.sortOrder ?? 0,
    title: doc.title,
    excerpt: doc.excerpt,
    category: doc.category,
    date: doc.date,
    readTime: doc.readTime,
    author: doc.author,
    image: doc.image,
    seo: doc.seo
      ? {
          title: doc.seo.title ?? undefined,
          description: doc.seo.description ?? undefined,
          socialImage: doc.seo.socialImage ?? undefined,
        }
      : undefined,
    content: (doc.content ?? []).map((block): BlogBlock => {
      if (block.blockType === 'paragraph') return { type: 'p', text: block.text }
      if (block.blockType === 'heading') return { type: 'h2', text: block.text }
      if (block.blockType === 'quote') return { type: 'quote', text: block.text }
      return { type: 'list', items: (block.items ?? []).map((item) => item.text) }
    }),
  }))
}

export async function getBlogBySlug(slug: string): Promise<BlogPost | undefined> {
  const result = await payloadFind<Blog>('blogs', { where: { slug: { equals: slug } }, limit: 1 })
  if (result && result.docs[0]) {
    return (await getBlogs()).find((post) => post.slug === slug)
  }
  return BLOG_POSTS.find((post) => post.slug === slug)
}

export async function getServices(): Promise<ServiceData[]> {
  const result = await payloadFind<Service>('services', { sort: 'sortOrder' })
  if (!result || result.docs.length === 0) return Object.values(SERVICES)
  const items = result.docs.map((doc) => ({
    slug: doc.slug,
    title: doc.title,
    tagline: doc.tagline,
    description: doc.description,
    subItems: (doc.subItems ?? []).map((item) => item.item),
    heroImage: doc.heroImage,
    heroMediaType: doc.heroMediaType ?? 'image',
    allowYoutubeRedirect: doc.allowYoutubeRedirect !== false,
    featured: Boolean(doc.featured),
    sortOrder: doc.sortOrder ?? 0,
    seo: doc.seo
      ? {
          title: doc.seo.title ?? undefined,
          description: doc.seo.description ?? undefined,
          socialImage: doc.seo.socialImage ?? undefined,
        }
      : undefined,
    accentColor: doc.accentColor,
    metrics: (doc.metrics ?? []).map((item) => ({ label: item.label, value: item.value })),
    deliverables: (doc.deliverables ?? []).map((item) => ({ title: item.title, description: item.description })),
    process: (doc.process ?? []).map((item) => ({ number: item.number, title: item.title, description: item.description })),
    faqs: (doc.faqs ?? []).map((item) => ({ question: item.question, answer: item.answer })),
  }))
  return items.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)))
}

export async function getProducts(): Promise<DigitalProduct[]> {
  const result = await payloadFind<Product>('products', { sort: 'sortOrder' })
  if (!result || result.docs.length === 0) return PRODUCTS
  return result.docs.map((doc) => ({
    slug: doc.slug,
    category: doc.category,
    badge: doc.badge ?? undefined,
    featured: doc.featured ?? undefined,
    sortOrder: doc.sortOrder ?? 0,
    title: doc.title,
    subtitle: doc.subtitle,
    summary: doc.summary,
    price: doc.price,
    originalPrice: doc.originalPrice ?? undefined,
    billingNote: doc.billingNote,
    deliveryFormat: doc.deliveryFormat,
    level: doc.level,
    durationOrSize: doc.durationOrSize,
    lastUpdated: doc.lastUpdated,
    heroImage: doc.heroImage,
    checkoutUrl: doc.checkoutUrl,
    secondaryCta: doc.secondaryCta?.label ? { label: doc.secondaryCta.label, href: doc.secondaryCta.href ?? '' } : undefined,
    highlights: (doc.highlights ?? []).map((item) => item.text),
    outcomes: (doc.outcomes ?? []).map((item) => item.text),
    deliverables: (doc.deliverables ?? []).map((item) => ({ title: item.title, detail: item.detail })),
    curriculum: (doc.curriculum ?? []).map((item) => ({
      number: item.number,
      title: item.title,
      durationOrScope: item.durationOrScope,
      description: item.description,
      topics: (item.topics ?? []).map((topic) => topic.text),
    })),
    previews: (doc.previews ?? []).map((item) => ({ src: item.src, alt: item.alt, caption: item.caption })),
    testimonial: doc.testimonial?.quote ? { quote: doc.testimonial.quote, author: doc.testimonial.author ?? '', role: doc.testimonial.role ?? '' } : undefined,
    faqs: (doc.faqs ?? []).map((item) => ({ question: item.question, answer: item.answer })),
    seo: doc.seo
      ? {
          title: doc.seo.title ?? undefined,
          description: doc.seo.description ?? undefined,
          socialImage: doc.seo.socialImage ?? undefined,
        }
      : undefined,
  }))
}

export async function getProductBySlug(slug: string): Promise<DigitalProduct | undefined> {
  const result = await payloadFind<Product>('products', { where: { slug: { equals: slug } }, limit: 1 })
  if (result && result.docs[0]) return (await getProducts()).find((product) => product.slug === slug)
  return PRODUCTS.find((product) => product.slug === slug)
}

export async function getCaseStudies(): Promise<CaseStudy[]> {
  const result = await payloadFind<CmsCaseStudy>('case-studies', { sort: 'sortOrder' })
  if (!result || result.docs.length === 0) return CASE_STUDIES
  const items = result.docs.map((doc) => ({
    slug: doc.slug,
    template: doc.template as 1 | 2 | 3,
    title: doc.title,
    client: doc.client,
    category: doc.category,
    relatedServiceSlug: doc.relatedServiceSlug ?? undefined,
    year: doc.year,
    timeline: doc.timeline,
    tagline: doc.tagline,
    summary: doc.summary,
    challenge: doc.challenge,
    solution: doc.solution,
    heroImage: doc.heroImage,
    heroVideo: doc.heroVideo ?? undefined,
    heroMediaType: doc.heroMediaType ?? 'image',
    allowYoutubeRedirect: doc.allowYoutubeRedirect !== false,
    featured: Boolean(doc.featured),
    sortOrder: doc.sortOrder ?? 0,
    seo: doc.seo
      ? {
          title: doc.seo.title ?? undefined,
          description: doc.seo.description ?? undefined,
          socialImage: doc.seo.socialImage ?? undefined,
        }
      : undefined,
    accentColor: doc.accentColor ?? undefined,
    metrics: (doc.metrics ?? []).map((item) => ({ label: item.label, value: item.value })),
    deliverables: (doc.deliverables ?? []).map((item) => ({ title: item.title, description: item.description })),
    process: (doc.process ?? []).map((item) => ({ number: item.number, title: item.title, description: item.description })),
    gallery: (doc.gallery ?? []).map((item) => ({ src: item.src, alt: item.alt, caption: item.caption ?? undefined, type: item.type ?? 'image' })),
    quote: doc.quote?.text ? { text: doc.quote.text, author: doc.quote.author ?? '', role: doc.quote.role ?? '' } : undefined,
    faqs: (doc.faqs ?? []).map((item) => ({ question: item.question, answer: item.answer })),
    cta: doc.cta,
  }))
  return items.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)))
}

export async function getCaseStudyBySlug(slug: string): Promise<CaseStudy | undefined> {
  return (await getCaseStudies()).find((study) => study.slug === slug)
}

export async function getFreeResources(): Promise<FreeResourceItem[]> {
  const result = await payloadFind<FreeResource>('free-resources', { sort: 'sortOrder' })
  if (!result || result.docs.length === 0) return FREE_RESOURCES
  return result.docs.map((doc) => ({
    slug: doc.slug,
    category: doc.category,
    badge: doc.badge ?? undefined,
    featured: doc.featured ?? undefined,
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
    secondaryCta: doc.secondaryCta?.label ? { label: doc.secondaryCta.label, href: doc.secondaryCta.href ?? '' } : undefined,
    highlights: (doc.highlights ?? []).map((item) => item.text),
    outcomes: (doc.outcomes ?? []).map((item) => item.text),
    deliverables: (doc.deliverables ?? []).map((item) => ({ title: item.title, detail: item.detail })),
    sections: (doc.sections ?? []).map((item) => ({
      number: item.number,
      title: item.title,
      durationOrScope: item.durationOrScope,
      description: item.description,
      topics: (item.topics ?? []).map((topic) => topic.text),
    })),
    previews: (doc.previews ?? []).map((item) => ({ src: item.src, alt: item.alt, caption: item.caption })),
    faqs: (doc.faqs ?? []).map((item) => ({ question: item.question, answer: item.answer })),
    seo: doc.seo
      ? {
          title: doc.seo.title ?? undefined,
          description: doc.seo.description ?? undefined,
          socialImage: doc.seo.socialImage ?? undefined,
        }
      : undefined,
  }))
}

export async function getFreeResourceBySlug(slug: string): Promise<FreeResourceItem | undefined> {
  return (await getFreeResources()).find((resource) => resource.slug === slug)
}

export async function getOneOnOneSessions(): Promise<OneOnOneSession[]> {
  const result = await payloadFind<CmsOneOnOneSession>('one-on-one-sessions', {
    where: { active: { equals: true } },
    sort: 'sortOrder',
  })
  if (!result || result.docs.length === 0) {
    return ONE_ON_ONE_SESSIONS.map((session) => ({
      ...session,
    }))
  }
  return result.docs.map((session) => ({
    slug: session.slug,
    title: session.title,
    eyebrow: session.eyebrow ?? '',
    description: session.description,
    priceInRupees: session.priceInRupees,
    durationMinutes: session.durationMinutes,
    bestFor: session.bestFor,
    active: session.active ?? true,
    popular: session.popular ?? false,
    sortOrder: session.sortOrder ?? 0,
    includes: (session.includes ?? []).map((item) => item.text),
    calendarUrl: session.calendarUrl ?? undefined,
  }))
}

export async function getOneOnOneSession(slug: string): Promise<OneOnOneSession | undefined> {
  return (await getOneOnOneSessions()).find((session) => session.slug === slug)
}

export async function getTestimonials(): Promise<Testimonial[]> {
  const result = await payloadFind<CmsTestimonial>('testimonials', { sort: 'sortOrder' })
  if (!result || result.docs.length === 0) return TESTIMONIALS
  return result.docs.map((doc) => ({
    id: doc.testimonialId,
    template: (doc.template as 1 | 2 | 3) ?? 1,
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
    featured: doc.featured ?? undefined,
  }))
}

export async function getIndustryUpdates(): Promise<IndustryUpdateItem[]> {
  const result = await payloadFind<IndustryUpdate>('industry-updates', { sort: 'sortOrder' })
  if (!result || result.docs.length === 0) return INDUSTRY_UPDATES
  return result.docs.map((doc) => ({
    id: doc.updateId,
    slug: doc.slug,
    sortOrder: doc.sortOrder ?? 0,
    year: doc.year ?? undefined,
    quarter: doc.quarter ?? undefined,
    month: doc.month ?? undefined,
    date: doc.date,
    category: doc.category,
    source: doc.source,
    readTime: doc.readTime,
    title: doc.title,
    headlineNote: doc.headlineNote,
    excerpt: doc.excerpt,
    details: (doc.details ?? []).map((item) => item.text),
    keyTakeaways: (doc.keyTakeaways ?? []).map((item) => item.text),
    media: {
      type: doc.media.type,
      src: doc.media.src,
      poster: doc.media.poster ?? undefined,
      allowYoutubeRedirect: doc.media.allowYoutubeRedirect !== false,
      alt: doc.media.alt,
      caption: doc.media.caption,
    },
    externalUrl: doc.externalUrl ?? undefined,
  }))
}

export async function getSiteSettings(): Promise<SiteSetting | null> {
  try {
    const payload = await getPayload({ config })
    return await payload.findGlobal({ slug: 'site-settings' })
  } catch (error) {
    console.error('[CMS] Unable to read site settings:', error)
    return null
  }
}

export type SeoPageKey = NonNullable<
  NonNullable<SiteSetting['seo']>['pages']
>[number]['page']

export interface ItemSeoOverride {
  title?: string | null
  description?: string | null
  socialImage?: string | null
}

export async function getPageMetadata(
  pageKey: SeoPageKey,
  fallbackTitle: string,
  fallbackDescription: string,
  fallbackImage?: string,
  itemSeo?: ItemSeoOverride | null,
): Promise<Metadata> {
  const settings = await getSiteSettings()
  const seo = settings?.seo
  const pageSettings = seo?.pages?.find((item) => item.page === pageKey)
  const siteTitle = seo?.siteTitle?.trim() || 'Pakharsangave — Creative Studio'
  const title =
    itemSeo?.title?.trim() ||
    pageSettings?.title?.trim() ||
    (pageKey === 'home'
      ? siteTitle
      : `${fallbackTitle.split('|')[0].trim()} | ${siteTitle}`)
  const description =
    itemSeo?.description?.trim() ||
    pageSettings?.description?.trim() ||
    (pageKey === 'home' ? seo?.siteDescription?.trim() : undefined) ||
    fallbackDescription ||
    seo?.siteDescription ||
    ''
  const image =
    itemSeo?.socialImage?.trim() ||
    pageSettings?.socialImage?.trim() ||
    fallbackImage ||
    seo?.socialImage?.trim()

  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.PAYLOAD_PUBLIC_SERVER_URL ||
    'http://localhost:3000'

  let metadataBase: URL | undefined
  try {
    metadataBase = new URL(baseUrl)
  } catch {
    metadataBase = undefined
  }

  return {
    metadataBase,
    title,
    description,
    openGraph: {
      title,
      description,
      images: image ? [image] : undefined,
    },
    twitter: {
      card: image ? 'summary_large_image' : 'summary',
      title,
      description,
      images: image ? [image] : undefined,
    },
  }
}
