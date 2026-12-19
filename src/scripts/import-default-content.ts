import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../payload.config'
import { BLOG_POSTS } from '../app/(frontend)/src/data/Blogs'
import { CASE_STUDIES } from '../app/(frontend)/src/data/CaseStudies'
import { DEFAULT_FAQ_ITEMS } from '../app/(frontend)/src/data/FAQs'
import { FREE_RESOURCES } from '../app/(frontend)/src/data/FreeResources'
import { PRODUCTS } from '../app/(frontend)/src/data/Products'
import { SERVICES } from '../app/(frontend)/src/data/Services'
import { TESTIMONIALS } from '../app/(frontend)/src/data/Testimonials'
import { INDUSTRY_UPDATES } from '../app/(frontend)/src/data/Updates'
import { ONE_ON_ONE_SESSIONS } from '../app/(frontend)/src/data/OneOnOneSessions'
import type {
  Blog,
  CaseStudy,
  Faq,
  FreeResource,
  IndustryUpdate,
  Product,
  OneOnOneSession as CmsOneOnOneSession,
  Service,
  SiteSetting,
  Testimonial,
} from '../payload-types'

type CollectionData<T> = Omit<T, 'id' | 'createdAt' | 'updatedAt'>
type BlogContentBlock = NonNullable<Blog['content']>[number]

const siteSettingsDefaults = {
  navigation: {
    items: [
      {
        label: 'Learn',
        href: '/learn-performance-marketing',
        enabled: true,
        subItems: [
          { label: 'Courses & Playbooks', href: '/learn' },
          { label: 'Free Resources', href: '/learn/free-resources' },
          { label: '1:1 Sessions', href: '/one-on-one-session' },
          { label: 'Month in a Nutshell', href: '/updates' },
          { label: 'Blog', href: '/blog' },
        ],
        featured: PRODUCTS.slice(0, 2).map((product, index) => ({
          title:
            index === 0
              ? 'How A Catchy Line Started A Cultural Conversation'
              : 'Sharpest Moment Marketing Breakdown & Strategy',
          image: product.previews[0]?.src ?? product.heroImage,
          href: `/learn/${product.slug}`,
        })),
      },
      { label: 'Testimonials', href: '/testimonials', enabled: true },
      {
        label: 'Services',
        href: '/#services',
        enabled: true,
        subItems: Object.values(SERVICES).map((service) => ({
          label: service.title,
          href: `/#${service.slug}`,
        })),
        featured: Object.values(SERVICES)
          .slice(0, 2)
          .map((service) => ({
            title: service.title,
            image: service.heroImage,
            href: `/services/${service.slug}`,
          })),
      },
      {
        label: 'Work',
        href: '/case-studies',
        enabled: true,
        subItems: [{ label: 'Case Studies', href: '/case-studies' }],
        featured: CASE_STUDIES.slice(0, 2).map((study) => ({
          title: study.title,
          image: study.heroImage,
          href: `/case-studies/${study.slug}`,
        })),
      },
    ],
    contactLabel: 'Book a call',
    contactHref: '/#contact',
  },
  homepageSections: [
    { section: 'hero', enabled: true },
    { section: 'portraitHero', enabled: true },
    { section: 'floatingVideo', enabled: true },
    { section: 'about', enabled: true },
    { section: 'learning', enabled: true },
    { section: 'services', enabled: true },
    { section: 'marquee', enabled: true },
    { section: 'updates', enabled: true },
    { section: 'results', enabled: true },
    { section: 'faqs', enabled: true },
  ],
  floatingMedia: [
    { item: 'float-1', enabled: true, videoUrl: '/videos/p.mp4' },
    { item: 'float-2', enabled: true, text: 'Decades of experience' },
    { item: 'float-3', enabled: true, videoUrl: '/videos/p2.mp4' },
    { item: 'float-4', enabled: true, text: 'Clients in 30 countries' },
    { item: 'float-5', enabled: true, videoUrl: '/videos/p3.mp4' },
  ],
  homepageHero: {
    brandName: 'Pakharsangave',
    headlineStart: 'I run ',
    headlineAfterVideo: ' your Ads like I own ',
    ownershipPercent: '50%',
    headlineAfterMetric: ' of your ',
    headlineEnd: ' business.',
    firstVideo: '/videos/p.mp4',
    secondVideo: '/videos/p2.mp4',
    introEmphasis: 'Indian-born, globally trusted',
    introBetween: ' – we’ve generated ',
    revenueClaim: '£100M+ in client revenue',
    introAfterRevenue: ' and manage ',
    adSpendClaim: '£250K in monthly ad spend',
    introEnd: ', backed by a world-class team built to improve the bottom line.',
    bottomVideo: '/videos/p3.mp4',
    floatingVideoTitle: 'Watch our story',
    floatingVideoPoster: '/images/img1.jpg',
    firstStat: '100M+ Client Revenue',
    secondStat: 'World Class Team',
    email: 'hello@pakharsangave.com',
    phone: '+91 9876678901',
  },
  portraitHero: {
    portraitImage: '/images/portrait.jpg',
    headlineStart: 'I run your ads like i own ',
    ownershipPercent: '50%',
    headlineEnd: ' of your business.',
    description:
      'Indian born, globally trusted built with a world class team focused on measurable revenue and bottom line profit.',
    email: 'hello@pakharsangave.com',
    ctaLabel: 'View Editorial Hero',
    ctaHref: '/#contact',
    clientLogos: [
      { name: 'Leonardo Hotels' },
      { name: 'Hitachi' },
      { name: 'Haines Watts' },
      { name: 'Vislink' },
      { name: 'Applied Nutrition' },
      { name: 'Global' },
    ],
  },
  about: {
    introSegments: [
      { text: 'Our team is made up of ', highlighted: false },
      { text: 'bold creatives', highlighted: true },
      { text: ', ', highlighted: false },
      { text: 'sharp strategists', highlighted: true },
      { text: ', and ', highlighted: false },
      { text: 'technical pros', highlighted: true },
      {
        text: ' who care deeply about what they do. No egos, no fluff – just hard work, smart thinking, and a ',
        highlighted: false,
      },
      { text: 'genuine commitment', highlighted: true },
      {
        text: ' to our clients’ success. We treat every brand and budget like it’s our own, ',
        highlighted: false,
      },
      { text: 'always deliver on promises', highlighted: true },
      { text: ', and never lock clients into contracts.', highlighted: false },
    ],
    buttonLabel: 'About us',
    buttonHref: '/about',
    workHeading: 'Our latest work',
    workDescription: 'Selected projects and measurable outcomes from our client partnerships.',
    workLinkLabel: 'View all work',
  },
  aboutPage: {
    eyebrow: 'About Anand',
    title: 'Performance marketing, built around the business.',
    lead: 'I help ambitious teams make sharper marketing decisions, connect spend to outcomes, and build growth that holds up beyond the next campaign.',
    storyHeading: 'A practical point of view',
    story: 'Good marketing starts with understanding the business behind the numbers. My work brings together customer insight, unit economics, creative testing, and disciplined measurement so every decision has a clear reason.',
    pointOfViewHeading: 'Clarity over complexity.',
    pointOfView: 'No vanity metrics or copy-paste playbooks. Just honest analysis, focused experiments, and useful next steps for the stage your business is at.',
    principles: [
      { title: 'Start with the numbers', description: 'Understand margins, payback, and the customer journey before scaling spend.' },
      { title: 'Make learning compound', description: 'Turn every campaign into a clearer signal about what customers value.' },
      { title: 'Keep it practical', description: 'Prioritise the next useful action over another complicated framework.' },
    ],
    stats: [
      { value: '01', label: 'Clear point of view' },
      { value: '02', label: 'Business-first decisions' },
      { value: '03', label: 'Useful next steps' },
    ],
    portraitImage: '/images/portrait.jpg',
    ctaLabel: 'Explore 1:1 sessions',
    ctaHref: '/one-on-one-session',
  },
  booking: {
    brandCallUrl: '',
  },
  pageCopy: {
    homepage: {
      updatesHeading: 'Updates',
      updatesLinkLabel: 'View all updates',
      updatesLinkHref: '/updates',
      readUpdateLabel: 'Read update',
    },
    services: {
      heading: 'Our Services',
      moreInfoLabel: 'More Info',
    },
    blogIndex: {
      homeLinkLabel: 'Home',
      heading: 'Journal',
      description: 'Ideas, insights, and updates from our team.',
      filterLabel: 'Filter posts by category',
      allCategoryLabel: 'All',
      emptyMessage: 'No posts in this category yet.',
      readArticleLabel: 'Read article',
    },
    caseStudiesIndex: {
      backLinkLabel: 'Back to Home',
      heading: 'Selected Case Studies',
      description:
        'Fourteen commercial transformations across commerce, spatial design, enterprise platforms, and brand systems—each engineered for clarity and measurable growth.',
      cardLinkLabel: 'Explore Case Study',
    },
    productsIndex: {
      heading: 'Courses & Playbooks',
      description:
        'Build practical performance marketing skills with structured courses and focused Pro Playbooks.',
      backLinkLabel: 'Back to Home',
      allCategoryLabel: 'All',
      allProductsLabel: 'All Products',
      featuredCtaLabel: 'Inspect Resource',
      detailsCtaLabel: 'View Details',
      bannerEyebrow: 'Tailored Guidance',
      bannerHeading: 'Need a more tailored approach?',
      bannerDescription: 'Get direct guidance and a plan built around your goals.',
      bannerButtonLabel: 'Request Custom Session',
      bannerButtonHref: '/#contact',
    },
    freeResourcesIndex: {
      eyebrow: 'Open Access Library',
      heading: 'Free Resources',
      description:
        'Starter repos, launch checklists, wireframes, and studio notes you can open and use right away.',
      backLinkLabel: 'Back to Learn & Resources',
      paidResourcesLinkLabel: 'Paid Courses & Kits',
      allCategoryLabel: 'All',
      featuredCtaLabel: 'Inspect Resource',
      detailsCtaLabel: 'View Details',
      browseButtonLabel: 'Explore All Resources',
      bannerEyebrow: 'Full Systems & Coaching',
      bannerHeading: 'Ready to go further?',
      bannerDescription: 'Explore full courses, systems, and coaching built to help you grow.',
      bannerButtonLabel: 'Explore All Resources',
      bannerButtonHref: '/learn',
    },
    testimonials: {
      backLinkLabel: 'Back to Home',
      heading: 'Proof in Practice',
      growthDescription:
        'Measurable outcomes from founders and teams we partnered with to scale conversion, speed, and organic demand.',
      mentorshipDescription:
        'Results from designers, developers, and independent builders sharpening their craft, pricing, and client systems.',
      growthLabel: 'Growth',
      mentorshipLabel: 'Mentorship',
      growthCtaEyebrow: 'Partner With Us',
      mentorshipCtaEyebrow: 'Learn With Us',
      growthCtaHeading: 'Ready to build your next growth chapter?',
      mentorshipCtaHeading: 'Want direct feedback on your craft or agency?',
      growthCtaButton: 'Start a Project',
      mentorshipCtaButton: 'Explore Playbooks',
      growthCtaHref: '/#contact',
      mentorshipCtaHref: '/learn',
      allTagLabel: 'All',
      showScopeLabel: 'Scope & Timeline',
      hideScopeLabel: 'Hide Scope',
    },
    updates: {
      eyebrow: 'Industry Pulse • November 2026',
      heading: 'Updates',
      description:
        'Key shifts across frontend engineering, AI workflows, cloud delivery, and visual craft this month—with motion reels, stills, and notes.',
      filterLabel: 'Filter November 2026 industry updates',
      allCategoryLabel: 'All',
      navigationHomeLabel: 'Home',
      freeResourcesLabel: 'Free Resources',
      learnLabel: 'Learn',
      playVideoLabel: 'Play',
      pauseVideoLabel: 'Pause',
      mutedVideoLabel: 'Muted',
      soundVideoLabel: 'Sound',
      videoBriefLabel: 'Video Brief',
      visualNoteLabel: 'Visual Note',
      singleDispatchLabel: 'Dispatch',
      multipleDispatchesLabel: 'Dispatches',
      editionLabel: 'November 2026 Edition',
      readDetailsLabel: 'Read Details',
      hideDetailsLabel: 'Hide Details',
      relatedResourceLabel: 'Related Resource',
    },
    details: {
      backToServicesLabel: 'Back to Services',
      backToCaseStudiesLabel: 'Back to Case Studies',
      backToResourcesLabel: 'Back to Free Resources',
      backToProductsLabel: 'Back to Learn & Products',
      backToJournalLabel: 'Back to Journal',
      blogAuthorLabel: 'Written by',
      blogPublishedLabel: 'Published',
      blogReadingTimeLabel: 'Reading time',
      blogRelatedHeading: 'Keep reading',
      blogCtaHeading: 'Want results like these?',
      blogCtaDescription:
        'Tell us what you are building and let us help you find the right next step.',
      blogCtaButtonLabel: 'Book a Discovery Call',
      blogCtaButtonHref: '/#contact',
      productIncludedHeading: 'Included With Purchase',
      productCheckoutMentorshipLabel: 'Reserve Mentorship Spot',
      productCheckoutCourseLabel: 'Enroll Now',
      productCheckoutLabel: 'Get Instant Access',
      resourceIncludedHeading: 'Included in This Resource',
      freeResourceActionLabel: 'Get Free Resource',
      openAccessLabel: 'Open Access',
      paidResourcesLinkLabel: 'Paid Courses & Kits',
      productRelatedHeading: 'More Resources',
      resourceRelatedHeading: 'More Free Resources',
      exploreLinkLabel: 'Explore',
      browseAllResourcesLabel: 'Browse All Courses & Kits',
      servicesRelatedHeading: 'Explore other services',
    },
  },
  marqueeText: 'Decade of experience • Global impact • Trusted scale •',
  resultsHeading: 'Pakharsangve: The results driven agency',
  faqSection: {
    heading: 'Frequently asked questions',
    description:
      'An independent agency in Manchester, founded in 2015, building brands, websites, and marketing that improve the bottom line.',
  },
  footer: {
    introPrefix: 'Pakharsangve is a Indian based digital marketing agency helping brands grow with',
    introMiddle: 'smart, results-focused',
    displayHeading: 'Book a call',
    email: 'hello@pakharsangve.com',
    phone: '0161 660 6263',
    address: "1 St Peter's Sq, Manchester, M2 3DE",
    ctaLabel: 'Book a call',
    ctaHref: '#contact',
    buttonLabel: 'Book a call',
    buttonHref: '#contact',
    brandMarkText: 'PAKHARSANGVE',
    brandLogoUrl: '',
    legalMeta: 'Reg No. 11701108. Vat No. 371580590.',
    serviceLinks: [
      { label: 'Branding', href: '#services-branding' },
      { label: 'Web Design', href: '#services-web-design' },
      { label: 'SEO', href: '#services-seo' },
      { label: 'PPC', href: '#services-ppc' },
      { label: 'Video', href: '#services-video' },
    ],
    columns: [
      {
        links: [
          { label: 'Services', href: '#services' },
          { label: 'Work', href: '#work' },
        ],
      },
      {
        links: [
          { label: 'About', href: '/about' },
          { label: 'Culture', href: '#culture' },
        ],
      },
      {
        links: [
          { label: 'Blog', href: '#blog' },
          { label: 'Testimonials', href: '#testimonials' },
        ],
      },
      {
        links: [
          { label: 'Privacy Policy', href: '#privacy-policy' },
          { label: 'Terms & Conditions', href: '#terms-and-conditions' },
        ],
      },
    ],
  },
  seo: {
    siteTitle: 'Pakharsangave — Creative Studio',
    siteDescription:
      'A creative studio helping ambitious brands grow through strategy, design, and performance.',
    socialImage: '/images/portrait.jpg',
    pages: [],
  },
} satisfies Omit<SiteSetting, 'id' | 'createdAt' | 'updatedAt'>

async function upsertDefaultContent(
  label: string,
  findExisting: () => Promise<{ id: string } | null>,
  create: () => Promise<unknown>,
  update: (id: string) => Promise<unknown>,
) {
  const existing = await findExisting()

  if (existing) {
    await update(existing.id)
    updated += 1
    console.info(`Updated ${label}`)
    return
  }

  await create()
  created += 1
  console.info(`Imported ${label}`)
}

let created = 0
let updated = 0

async function importContent() {
  if (!process.env.DATABASE_URL) {
    throw new Error(
      'DATABASE_URL is not set. Add it to integrated-cms/.env before running the import.',
    )
  }

  const payload = await getPayload({ config })

  try {
    for (const post of BLOG_POSTS) {
      const content = post.content.map((block): BlogContentBlock => {
        if (block.type === 'list') {
          return { blockType: 'list', items: block.items.map((text) => ({ text })) }
        }
        if (block.type === 'h2') return { blockType: 'heading', text: block.text }
        if (block.type === 'quote') return { blockType: 'quote', text: block.text }
        return { blockType: 'paragraph', text: block.text }
      })
      const data: CollectionData<Blog> = { ...post, content }

      await upsertDefaultContent(
        `blog "${post.title}"`,
        async () =>
          (
            await payload.find({
              collection: 'blogs',
              where: { slug: { equals: post.slug } },
              limit: 1,
            })
          ).docs[0] ?? null,
        () => payload.create({ collection: 'blogs', data }),
        (id) => payload.update({ collection: 'blogs', id, data }),
      )
    }

    for (const service of Object.values(SERVICES)) {
      const data: CollectionData<Service> = {
        ...service,
        subItems: service.subItems.map((item) => ({ item })),
      }

      await upsertDefaultContent(
        `service "${service.title}"`,
        async () =>
          (
            await payload.find({
              collection: 'services',
              where: { slug: { equals: service.slug } },
              limit: 1,
            })
          ).docs[0] ?? null,
        () => payload.create({ collection: 'services', data }),
        (id) => payload.update({ collection: 'services', id, data }),
      )
    }

    for (const product of PRODUCTS) {
      const data: CollectionData<Product> = {
        ...product,
        highlights: product.highlights.map((text) => ({ text })),
        outcomes: product.outcomes.map((text) => ({ text })),
        curriculum: product.curriculum.map((section) => ({
          ...section,
          topics: section.topics.map((text) => ({ text })),
        })),
      }

      await upsertDefaultContent(
        `product "${product.title}"`,
        async () =>
          (
            await payload.find({
              collection: 'products',
              where: { slug: { equals: product.slug } },
              limit: 1,
            })
          ).docs[0] ?? null,
        () => payload.create({ collection: 'products', data }),
        (id) => payload.update({ collection: 'products', id, data }),
      )
    }

    for (const session of ONE_ON_ONE_SESSIONS) {
      const data: CollectionData<CmsOneOnOneSession> = {
        ...session,
        includes: session.includes.map((text) => ({ text })),
      }

      await upsertDefaultContent(
        `1:1 session "${session.title}"`,
        async () =>
          (
            await payload.find({
              collection: 'one-on-one-sessions',
              where: { slug: { equals: session.slug } },
              limit: 1,
            })
          ).docs[0] ?? null,
        () => payload.create({ collection: 'one-on-one-sessions', data }),
        (id) => payload.update({ collection: 'one-on-one-sessions', id, data }),
      )
    }

    for (const study of CASE_STUDIES) {
      const data: CollectionData<CaseStudy> = { ...study }

      await upsertDefaultContent(
        `case study "${study.title}"`,
        async () =>
          (
            await payload.find({
              collection: 'case-studies',
              where: { slug: { equals: study.slug } },
              limit: 1,
            })
          ).docs[0] ?? null,
        () => payload.create({ collection: 'case-studies', data }),
        (id) => payload.update({ collection: 'case-studies', id, data }),
      )
    }

    for (const resource of FREE_RESOURCES) {
      const data: CollectionData<FreeResource> = {
        ...resource,
        highlights: resource.highlights.map((text) => ({ text })),
        outcomes: resource.outcomes.map((text) => ({ text })),
        sections: resource.sections.map((section) => ({
          ...section,
          topics: section.topics.map((text) => ({ text })),
        })),
      }

      await upsertDefaultContent(
        `free resource "${resource.title}"`,
        async () =>
          (
            await payload.find({
              collection: 'free-resources',
              where: { slug: { equals: resource.slug } },
              limit: 1,
            })
          ).docs[0] ?? null,
        () => payload.create({ collection: 'free-resources', data }),
        (id) => payload.update({ collection: 'free-resources', id, data }),
      )
    }

    for (const testimonial of TESTIMONIALS) {
      const { id, ...fields } = testimonial
      const data: CollectionData<Testimonial> = { ...fields, testimonialId: id }

      await upsertDefaultContent(
        `testimonial "${testimonial.name}"`,
        async () =>
          (
            await payload.find({
              collection: 'testimonials',
              where: { testimonialId: { equals: id } },
              limit: 1,
            })
          ).docs[0] ?? null,
        () => payload.create({ collection: 'testimonials', data }),
        (documentId) => payload.update({ collection: 'testimonials', id: documentId, data }),
      )
    }

    for (const update of INDUSTRY_UPDATES) {
      const { id, details, keyTakeaways, ...fields } = update
      const data: CollectionData<IndustryUpdate> = {
        ...fields,
        updateId: id,
        details: details.map((text) => ({ text })),
        keyTakeaways: keyTakeaways.map((text) => ({ text })),
      }

      await upsertDefaultContent(
        `industry update "${update.title}"`,
        async () =>
          (
            await payload.find({
              collection: 'industry-updates',
              where: { updateId: { equals: id } },
              limit: 1,
            })
          ).docs[0] ?? null,
        () => payload.create({ collection: 'industry-updates', data }),
        (documentId) => payload.update({ collection: 'industry-updates', id: documentId, data }),
      )
    }

    for (const [index, item] of DEFAULT_FAQ_ITEMS.entries()) {
      const order = index + 1
      const data: CollectionData<Faq> = {
        question: item.question,
        answer: item.answer,
        order,
        active: true,
      }

      await upsertDefaultContent(
        `FAQ ${order}`,
        async () =>
          (
            await payload.find({
              collection: 'faqs',
              where: { order: { equals: order } },
              limit: 1,
            })
          ).docs[0] ?? null,
        () => payload.create({ collection: 'faqs', data }),
        (id) => payload.update({ collection: 'faqs', id, data }),
      )
    }

    await payload.updateGlobal({ slug: 'site-settings', data: siteSettingsDefaults })
    console.info('Replaced Site Settings with the complete bundled defaults')
  } finally {
    await payload.destroy()
  }

  console.info(
    `Content sync complete: ${created} records created, ${updated} existing records refreshed.`,
  )
}

importContent().catch((error: unknown) => {
  console.error('Default content import failed:', error)
  process.exitCode = 1
})
