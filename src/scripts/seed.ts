import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../payload.config'
import type {
  Blog,
  CaseStudy,
  Faq,
  FreeResource,
  IndustryUpdate,
  Product,
  Service,
  SiteSetting,
  Testimonial,
} from '../payload-types'

type SeedData<T> = Omit<T, 'id' | 'createdAt' | 'updatedAt'>
type ExistingDocument = { id: string } | null

const blog: SeedData<Blog> = {
  slug: 'payload-cms-seed-blog',
  title: 'CMS Test: Content from Payload',
  excerpt: 'A sample article used to confirm that the frontend reads content from Payload.',
  category: 'CMS Testing',
  date: '2026-01-15',
  readTime: '3 min read',
  author: 'CMS Test User',
  image: '/images/img2.jpg',
  content: [
    { blockType: 'paragraph', text: 'This sample article is stored in Payload and rendered by the frontend.' },
    { blockType: 'heading', text: 'A live CMS record' },
    { blockType: 'list', items: [{ text: 'Edit this entry in the Payload admin.' }] },
  ],
}

const service: SeedData<Service> = {
  slug: 'payload-cms-seed-service',
  title: 'CMS Test Service',
  tagline: 'A sample service managed in Payload.',
  description: 'Use this record to verify the service listing and detail page read CMS content.',
  subItems: [{ item: 'CMS content integration' }],
  heroImage: '/images/img2.jpg',
  accentColor: '#7c3aed',
  metrics: [{ label: 'CMS records', value: '01' }],
  deliverables: [{ title: 'Content', description: 'A sample deliverable from the CMS.' }],
  process: [{ number: '01', title: 'Publish', description: 'Publish this record from Payload.' }],
  faqs: [{ question: 'Where is this content stored?', answer: 'This entry is stored in the Payload services collection.' }],
}

const product: SeedData<Product> = {
  slug: 'payload-cms-seed-product',
  category: 'Guides',
  badge: 'CMS test',
  featured: true,
  title: 'CMS Test Product',
  subtitle: 'A sample digital product managed in Payload.',
  summary: 'Use this product to verify CMS-backed product listings and detail pages.',
  price: 'Free',
  billingNote: 'One-time access',
  deliveryFormat: 'Digital guide',
  level: 'All Levels',
  durationOrSize: 'Sample',
  lastUpdated: '2026-01',
  heroImage: '/images/img2.jpg',
  checkoutUrl: '#',
  highlights: [{ text: 'Loaded from Payload' }],
  outcomes: [{ text: 'Verify the CMS product integration' }],
  deliverables: [{ title: 'Sample guide', detail: 'A test deliverable.' }],
  curriculum: [{
    number: '01',
    title: 'CMS test',
    durationOrScope: 'Sample',
    description: 'A sample curriculum item.',
    topics: [{ text: 'Payload content' }],
  }],
  previews: [{ src: '/images/img2.jpg', alt: 'CMS test preview', caption: 'Sample product preview' }],
  testimonial: { quote: 'This record is being served from Payload.', author: 'CMS Test User', role: 'Tester' },
  faqs: [{ question: 'Is this a real product?', answer: 'No. It is sample content for CMS integration testing.' }],
}

const caseStudy: SeedData<CaseStudy> = {
  slug: 'payload-cms-seed-case-study',
  template: 2,
  title: 'CMS Test Case Study',
  client: 'CMS Test Client',
  category: 'CMS Testing',
  year: '2026',
  timeline: '1 week',
  tagline: 'A sample case study managed in Payload.',
  summary: 'Use this record to verify the CMS-backed case study listing and detail page.',
  challenge: 'Confirm that the frontend renders content stored in Payload.',
  solution: 'Publish a sample record in the Payload case studies collection.',
  heroImage: '/images/img2.jpg',
  metrics: [{ label: 'CMS source', value: 'Payload' }],
  deliverables: [{ title: 'CMS record', description: 'A test case study deliverable.' }],
  process: [{ number: '01', title: 'Seed', description: 'Add a stable test record.' }],
  gallery: [{ src: '/images/img2.jpg', alt: 'CMS test case study image', caption: 'Sample image', type: 'image' }],
  quote: { text: 'This sample is rendered from Payload.', author: 'CMS Test User', role: 'Tester' },
  faqs: [{ question: 'Why is this record here?', answer: 'It is used to test the Payload integration.' }],
  cta: {
    heading: 'CMS test CTA',
    description: 'Sample CTA content for the case study page.',
    buttonText: 'Back to case studies',
    href: '/case-studies',
  },
}

const freeResource: SeedData<FreeResource> = {
  slug: 'payload-cms-seed-resource',
  category: 'Guides',
  badge: 'CMS test',
  featured: true,
  title: 'CMS Test Resource',
  subtitle: 'A sample free resource managed in Payload.',
  summary: 'Use this resource to verify CMS-backed free resource listings and detail pages.',
  accessLabel: 'Free',
  accessNote: 'Sample content for integration testing.',
  deliveryFormat: 'Digital guide',
  level: 'Beginner',
  durationOrSize: 'Sample',
  lastUpdated: '2026-01',
  heroImage: '/images/img2.jpg',
  resourceUrl: '#',
  highlights: [{ text: 'Loaded from Payload' }],
  outcomes: [{ text: 'Verify CMS resource integration' }],
  deliverables: [{ title: 'Sample guide', detail: 'A test resource deliverable.' }],
  sections: [{
    number: '01',
    title: 'CMS test',
    durationOrScope: 'Sample',
    description: 'A sample resource section.',
    topics: [{ text: 'Payload content' }],
  }],
  previews: [{ src: '/images/img2.jpg', alt: 'CMS test resource preview', caption: 'Sample resource preview' }],
  faqs: [{ question: 'Is this a real resource?', answer: 'No. It is sample content for CMS integration testing.' }],
}

const testimonial: SeedData<Testimonial> = {
  testimonialId: 'payload-cms-seed-testimonial',
  track: 'growth',
  name: 'CMS Test User',
  role: 'Integration Tester',
  company: 'Sample Company',
  location: 'Remote',
  avatar: '/images/img2.jpg',
  showcaseImage: '/images/img2.jpg',
  metricValue: '100%',
  metricLabel: 'CMS test content',
  quote: 'This sample testimonial is loaded directly from Payload.',
  outcomeSummary: 'Confirms CMS-backed testimonial rendering.',
  tag: 'CMS Test',
  timeframe: 'Sample',
  featured: true,
}

const industryUpdate: SeedData<IndustryUpdate> = {
  updateId: 'payload-cms-seed-update',
  slug: 'payload-cms-seed-update',
  date: '2026-01-15',
  category: 'AI & Tooling',
  source: 'CMS Test Source',
  readTime: '2 min read',
  title: 'CMS Test Industry Update',
  headlineNote: 'Sample update from Payload',
  excerpt: 'Use this entry to verify that industry updates are loaded from Payload.',
  details: [{ text: 'This is sample detail content for integration testing.' }],
  keyTakeaways: [{ text: 'The update is stored in the Payload CMS.' }],
  media: {
    type: 'image',
    src: '/images/img2.jpg',
    alt: 'CMS test update image',
    caption: 'Sample industry update media',
  },
}

const faq: SeedData<Faq> = {
  question: 'CMS test: is this FAQ served from Payload?',
  answer: 'Yes. This sample FAQ is stored in the Payload FAQs collection.',
  order: 999,
  active: true,
}

const homepageHeroSeed: NonNullable<SiteSetting['homepageHero']> = {
  brandName: 'Payload CMS Test',
  headlineStart: 'I build',
  headlineAfterVideo: ' measurable growth with ',
  ownershipPercent: '100%',
  headlineAfterMetric: ' content from ',
  headlineEnd: ' Payload.',
  firstVideo: '/videos/p.mp4',
  secondVideo: '/videos/p2.mp4',
  introEmphasis: 'CMS-connected',
  introBetween: ' - this homepage reads ',
  revenueClaim: 'live Payload content',
  introAfterRevenue: ' and uses ',
  adSpendClaim: 'safe test records',
  introEnd: ' to confirm the hero fields are wired.',
  bottomVideo: '/videos/p3.mp4',
  floatingVideoTitle: 'Payload CMS hero test',
  floatingVideoPoster: '/images/img2.jpg',
  firstStat: 'Payload CMS test hero',
  secondStat: 'Seeded content is live',
  email: 'cms-test@example.com',
  phone: '+1 555 0100',
}

async function upsert(
  label: string,
  findExisting: () => Promise<ExistingDocument>,
  create: () => Promise<unknown>,
  update: (id: string) => Promise<unknown>,
) {
  const existing = await findExisting()

  if (existing) {
    await update(existing.id)
    console.info(`Updated ${label}`)
    return
  }

  await create()
  console.info(`Created ${label}`)
}

async function seedHomepageHero(payload: Awaited<ReturnType<typeof getPayload>>) {
  const settings = await payload.findGlobal({ slug: 'site-settings' })
  const currentHero = settings.homepageHero ?? {}
  const homepageHero: NonNullable<SiteSetting['homepageHero']> = { ...currentHero }
  let seededFields = 0

  for (const key of Object.keys(homepageHeroSeed) as (keyof typeof homepageHeroSeed)[]) {
    const currentValue = currentHero[key]
    if (currentValue == null || currentValue === '') {
      Object.assign(homepageHero, { [key]: homepageHeroSeed[key] })
      seededFields += 1
    }
  }

  if (seededFields === 0) {
    console.info('Skipped homepage hero seed; all fields already have values')
    return
  }

  await payload.updateGlobal({ slug: 'site-settings', data: { homepageHero } })
  console.info(`Seeded ${seededFields} unset homepage hero fields`)
}

async function clearSeedRecord(
  label: string,
  findExisting: () => Promise<ExistingDocument>,
  remove: (id: string) => Promise<unknown>,
) {
  const existing = await findExisting()

  if (!existing) {
    console.info(`No ${label} seed record found`)
    return
  }

  await remove(existing.id)
  console.info(`Removed ${label} seed record`)
}

async function clearHomepageHero(payload: Awaited<ReturnType<typeof getPayload>>) {
  const settings = await payload.findGlobal({ slug: 'site-settings' })
  const currentHero = settings.homepageHero ?? {}
  const homepageHero: NonNullable<SiteSetting['homepageHero']> = { ...currentHero }
  let clearedFields = 0

  for (const key of Object.keys(homepageHeroSeed) as (keyof typeof homepageHeroSeed)[]) {
    if (currentHero[key] === homepageHeroSeed[key]) {
      Object.assign(homepageHero, { [key]: null })
      clearedFields += 1
    }
  }

  if (clearedFields === 0) {
    console.info('No unchanged homepage hero seed fields found')
    return
  }

  await payload.updateGlobal({ slug: 'site-settings', data: { homepageHero } })
  console.info(`Cleared ${clearedFields} homepage hero seed fields`)
}

async function clearSeed(payload: Awaited<ReturnType<typeof getPayload>>) {
  await clearSeedRecord(
    'blog',
    async () => (await payload.find({ collection: 'blogs', where: { slug: { equals: blog.slug } }, limit: 1 })).docs[0] ?? null,
    (id) => payload.delete({ collection: 'blogs', id }),
  )
  await clearSeedRecord(
    'service',
    async () => (await payload.find({ collection: 'services', where: { slug: { equals: service.slug } }, limit: 1 })).docs[0] ?? null,
    (id) => payload.delete({ collection: 'services', id }),
  )
  await clearSeedRecord(
    'product',
    async () => (await payload.find({ collection: 'products', where: { slug: { equals: product.slug } }, limit: 1 })).docs[0] ?? null,
    (id) => payload.delete({ collection: 'products', id }),
  )
  await clearSeedRecord(
    'case study',
    async () => (await payload.find({ collection: 'case-studies', where: { slug: { equals: caseStudy.slug } }, limit: 1 })).docs[0] ?? null,
    (id) => payload.delete({ collection: 'case-studies', id }),
  )
  await clearSeedRecord(
    'free resource',
    async () => (await payload.find({ collection: 'free-resources', where: { slug: { equals: freeResource.slug } }, limit: 1 })).docs[0] ?? null,
    (id) => payload.delete({ collection: 'free-resources', id }),
  )
  await clearSeedRecord(
    'testimonial',
    async () => (await payload.find({ collection: 'testimonials', where: { testimonialId: { equals: testimonial.testimonialId } }, limit: 1 })).docs[0] ?? null,
    (id) => payload.delete({ collection: 'testimonials', id }),
  )
  await clearSeedRecord(
    'industry update',
    async () => (await payload.find({ collection: 'industry-updates', where: { updateId: { equals: industryUpdate.updateId } }, limit: 1 })).docs[0] ?? null,
    (id) => payload.delete({ collection: 'industry-updates', id }),
  )
  await clearSeedRecord(
    'FAQ',
    async () => (await payload.find({
      collection: 'faqs',
      where: { and: [{ question: { equals: faq.question } }, { answer: { equals: faq.answer } }] },
      limit: 1,
    })).docs[0] ?? null,
    (id) => payload.delete({ collection: 'faqs', id }),
  )
  await clearHomepageHero(payload)
}

async function seed() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not set. Add it to integrated-cms/.env before running the seed command.')
  }

  const payload = await getPayload({ config })

  try {
    if (process.argv.includes('--clear')) {
      await clearSeed(payload)
      return
    }

    await upsert(
      'CMS test blog',
      async () => (await payload.find({ collection: 'blogs', where: { slug: { equals: blog.slug } }, limit: 1 })).docs[0] ?? null,
      () => payload.create({ collection: 'blogs', data: blog }),
      (id) => payload.update({ collection: 'blogs', id, data: blog }),
    )
    await upsert(
      'CMS test service',
      async () => (await payload.find({ collection: 'services', where: { slug: { equals: service.slug } }, limit: 1 })).docs[0] ?? null,
      () => payload.create({ collection: 'services', data: service }),
      (id) => payload.update({ collection: 'services', id, data: service }),
    )
    await upsert(
      'CMS test product',
      async () => (await payload.find({ collection: 'products', where: { slug: { equals: product.slug } }, limit: 1 })).docs[0] ?? null,
      () => payload.create({ collection: 'products', data: product }),
      (id) => payload.update({ collection: 'products', id, data: product }),
    )
    await upsert(
      'CMS test case study',
      async () => (await payload.find({ collection: 'case-studies', where: { slug: { equals: caseStudy.slug } }, limit: 1 })).docs[0] ?? null,
      () => payload.create({ collection: 'case-studies', data: caseStudy }),
      (id) => payload.update({ collection: 'case-studies', id, data: caseStudy }),
    )
    await upsert(
      'CMS test free resource',
      async () => (await payload.find({ collection: 'free-resources', where: { slug: { equals: freeResource.slug } }, limit: 1 })).docs[0] ?? null,
      () => payload.create({ collection: 'free-resources', data: freeResource }),
      (id) => payload.update({ collection: 'free-resources', id, data: freeResource }),
    )
    await upsert(
      'CMS test testimonial',
      async () => (await payload.find({ collection: 'testimonials', where: { testimonialId: { equals: testimonial.testimonialId } }, limit: 1 })).docs[0] ?? null,
      () => payload.create({ collection: 'testimonials', data: testimonial }),
      (id) => payload.update({ collection: 'testimonials', id, data: testimonial }),
    )
    await upsert(
      'CMS test industry update',
      async () => (await payload.find({ collection: 'industry-updates', where: { updateId: { equals: industryUpdate.updateId } }, limit: 1 })).docs[0] ?? null,
      () => payload.create({ collection: 'industry-updates', data: industryUpdate }),
      (id) => payload.update({ collection: 'industry-updates', id, data: industryUpdate }),
    )
    await upsert(
      'CMS test FAQ',
      async () => (await payload.find({ collection: 'faqs', where: { question: { equals: faq.question } }, limit: 1 })).docs[0] ?? null,
      () => payload.create({ collection: 'faqs', data: faq }),
      (id) => payload.update({ collection: 'faqs', id, data: faq }),
    )
    await seedHomepageHero(payload)
  } finally {
    await payload.destroy()
  }
}

seed().catch((error: unknown) => {
  console.error('CMS seed operation failed:', error)
  process.exitCode = 1
})
