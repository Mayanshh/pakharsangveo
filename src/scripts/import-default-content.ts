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
import { DEFAULT_BOOKING_SETTINGS } from '../lib/booking/defaults'
import type {
  Blog,
  CaseStudy,
  Faq,
  FreeResource,
  IndustryUpdate,
  Page,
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
        label: 'Resources',
        href: '/learn-performance-marketing',
        enabled: true,
        subItems: [
          { label: 'Courses & Playbooks', href: '/learn' },
          { label: 'Free Resources', href: '/learn/free-resources' },
          { label: '1:1 Sessions', href: '/one-on-one-session' },
          { label: 'Marketing Calculators', href: '/marketing-calculators' },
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
          href: `/services/${service.slug}`,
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
    contactLabel: 'Book a session',
    contactHref: '/#contact',
  },
  homepageSections: [
    { section: 'hero', enabled: true },
    { section: 'portraitHero', enabled: true },
    { section: 'clientLogosMarquee', enabled: true },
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
    brandName: 'Pakharsangve',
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
    disciplinesMarquee: [
      { label: 'Performance Marketing' },
      { label: 'D2C & E-Commerce' },
      { label: 'Brand Strategy & Identity' },
      { label: 'Web Design & CRO' },
      { label: 'B2B SaaS Growth' },
      { label: 'Paid Social & Search' },
      { label: 'Technical SEO' },
      { label: 'Creative Systems' },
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
      learnEyebrow: 'Learn',
      learnHeading: 'Make your next marketing decision a sharper one.',
      learnButtonLabel: 'Start here',
      learnButtonHref: '/learn-performance-marketing',
    },
    learnLanding: {
      eyebrow: 'The learning hub',
      heading: 'Learn performance marketing',
      description:
        'Learn the fundamentals, sharpen a specific skill, or get direct help with your next growth decision. Choose the format that fits where you are now.',
    },
    oneOnOneSessions: {
      eyebrow: 'Personalised learning',
      heading: 'One-on-one sessions',
      description:
        'Bring your real questions, campaigns, and numbers. Choose a session, pay securely with Razorpay, then pick an available time in Anand’s calendar.',
    },
    marketingCalculators: {
      eyebrow: 'Useful tools · Free to use',
      heading: 'Marketing calculators',
      description:
        'A quick way to put your budget and unit economics in context. Use the numbers as a starting point, then factor in your business’s real costs.',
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
      blogCtaButtonLabel: 'Book a session',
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
  secondaryMarqueeText:
    'Performance Marketing • Brand Strategy • Web Design • CRO & Growth • E-Commerce • SaaS • D2C •',
  resultsHeading: 'Pakharsangve: The results driven agency',
  faqSection: {
    heading: 'Frequently asked questions',
    description:
      'An independent agency in Manchester, founded in 2015, building brands, websites, and marketing that improve the bottom line.',
  },
  footer: {
    introPrefix: 'Pakharsangve is a Indian based digital marketing agency helping brands grow with',
    introMiddle: 'smart, results-focused',
    displayHeading: 'Book a session',
    email: 'hello@pakharsangve.com',
    phone: '0161 660 6263',
    address: "1 St Peter's Sq, Manchester, M2 3DE",
    ctaLabel: 'Book a session',
    ctaHref: '#contact',
    buttonLabel: 'Book a session',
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
    pages: [
      {
        page: 'home',
        title: 'Pakharsangave — Creative Studio',
        description:
          'A creative studio helping ambitious brands grow through strategy, design, and performance marketing.',
        socialImage: '/images/portrait.jpg',
      },
      {
        page: 'about',
        title: 'About | Pakharsangave',
        description:
          'Learn how Pakharsangave partners with ambitious brands to build enduring digital products and measurable growth.',
        socialImage: '/images/portrait.jpg',
      },
      {
        page: 'blogIndex',
        title: 'Journal & Insights | Pakharsangave',
        description:
          'Practical essays on performance marketing, paid acquisition, CRO, SEO, and brand systems.',
        socialImage: '/images/img4.jpg',
      },
      {
        page: 'blogDetail',
        title: 'Article | Pakharsangave Journal',
        description:
          'Deep-dive insights and frameworks from the Pakharsangave studio team.',
        socialImage: '/images/img4.jpg',
      },
      {
        page: 'caseStudies',
        title: 'Selected Case Studies | Pakharsangave',
        description:
          'Explore how we help brands scale revenue, conversion rates, and market authority.',
        socialImage: '/images/img1.jpg',
      },
      {
        page: 'caseStudyDetail',
        title: 'Case Study | Pakharsangave',
        description:
          'Detailed breakdown of strategy, execution, and measurable commercial outcomes.',
        socialImage: '/images/img1.jpg',
      },
      {
        page: 'serviceDetail',
        title: 'Services | Pakharsangave',
        description:
          'Branding, web design, SEO, and performance marketing engineered for measurable growth.',
        socialImage: '/images/img2.jpg',
      },
      {
        page: 'learnLanding',
        title: 'Learn Performance Marketing | Pakharsangave',
        description:
          'Courses, playbooks, 1:1 sessions, and free resources to help you make sharper marketing decisions.',
        socialImage: '/images/img1.jpg',
      },
      {
        page: 'products',
        title: 'Courses & Playbooks | Pakharsangave',
        description:
          'Structured courses and actionable playbooks built from real campaign data.',
        socialImage: '/images/img1.jpg',
      },
      {
        page: 'productDetail',
        title: 'Course & Playbook | Pakharsangave',
        description:
          'Practical curriculum, templates, and frameworks ready to apply to your campaigns.',
        socialImage: '/images/img1.jpg',
      },
      {
        page: 'oneOnOneSessions',
        title: '1:1 Performance Marketing Sessions | Pakharsangave',
        description:
          'Book a focused one-on-one session to audit your campaigns, unit economics, and growth strategy.',
        socialImage: '/images/portrait.jpg',
      },
      {
        page: 'freeResources',
        title: 'Free Resources & Open Vault | Pakharsangave',
        description:
          'Free starter kits, launch checklists, and marketing guides from the Pakharsangave team.',
        socialImage: '/images/img1.jpg',
      },
      {
        page: 'freeResourceDetail',
        title: 'Free Resource | Pakharsangave',
        description:
          'Downloadable checklists, starter kits, and practical marketing guides.',
        socialImage: '/images/img1.jpg',
      },
      {
        page: 'marketingCalculators',
        title: 'Marketing Calculators | Pakharsangave',
        description:
          'Estimate daily ad budgets, break-even ROAS, and customer acquisition costs with practical calculators.',
        socialImage: '/images/img3.jpg',
      },
      {
        page: 'testimonials',
        title: 'Client Testimonials | Pakharsangave',
        description:
          'What founders and marketing leaders say about partnering with Pakharsangave.',
        socialImage: '/images/img2.jpg',
      },
      {
        page: 'updates',
        title: 'Month in a Nutshell | Pakharsangave',
        description:
          'Quarterly and monthly dispatches covering performance marketing, AI tooling, and web craft.',
        socialImage: '/images/img5.jpg',
      },
      {
        page: 'updatesQuarter',
        title: 'Quarterly Updates | Pakharsangave',
        description:
          'Explore monthly dispatches and key takeaways organized by quarter.',
        socialImage: '/images/img5.jpg',
      },
      {
        page: 'updatesMonth',
        title: 'Monthly Dispatch | Pakharsangave',
        description:
          'Detailed performance marketing, design, and systems dispatches for the month.',
        socialImage: '/images/img5.jpg',
      },
    ],
  },
} satisfies Omit<SiteSetting, 'id' | 'createdAt' | 'updatedAt'>

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function mergeMissingDefaults<T>(existing: unknown, defaults: T): T {
  if (!isPlainObject(defaults)) {
    return (existing !== undefined && existing !== null && existing !== '' ? existing : defaults) as T
  }

  const base: Record<string, unknown> = isPlainObject(existing) ? { ...existing } : {}
  for (const [key, defaultVal] of Object.entries(defaults)) {
    const currentVal = base[key]
    if (currentVal === undefined || currentVal === null || currentVal === '') {
      base[key] = defaultVal
    } else if (Array.isArray(defaultVal)) {
      if (!Array.isArray(currentVal) || currentVal.length === 0) {
        base[key] = defaultVal
      }
    } else if (isPlainObject(defaultVal)) {
      base[key] = mergeMissingDefaults(currentVal, defaultVal)
    }
  }
  return base as T
}

async function upsertDefaultContent<T extends { id: string }>(
  label: string,
  findExisting: () => Promise<T | null>,
  create: () => Promise<unknown>,
  update: (id: string, existing: T) => Promise<unknown>,
) {
  const existing = await findExisting()

  if (existing) {
    await update(existing.id, existing)
    updated += 1
    console.info(`Merged new fields into ${label} (preserved existing data)`)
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
    for (const [index, post] of BLOG_POSTS.entries()) {
      const content = post.content.map((block): BlogContentBlock => {
        if (block.type === 'list') {
          return { blockType: 'list', items: block.items.map((text) => ({ text })) }
        }
        if (block.type === 'h2') return { blockType: 'heading', text: block.text }
        if (block.type === 'quote') return { blockType: 'quote', text: block.text }
        return { blockType: 'paragraph', text: block.text }
      })
      const data: CollectionData<Blog> = {
        ...post,
        sortOrder: index + 1,
        seo: { title: post.title, description: post.excerpt, socialImage: post.image },
        content,
      }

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
        (id, existing) => payload.update({ collection: 'blogs', id, data: mergeMissingDefaults(existing, data) }),
      )
    }

    for (const [index, service] of Object.values(SERVICES).entries()) {
      const data: CollectionData<Service> = {
        ...service,
        sortOrder: service.sortOrder ?? index + 1,
        seo: {
          title: service.title,
          description: service.tagline || service.description,
          socialImage: service.heroImage,
        },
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
        (id, existing) => payload.update({ collection: 'services', id, data: mergeMissingDefaults(existing, data) }),
      )
    }

    for (const [index, product] of PRODUCTS.entries()) {
      const data: CollectionData<Product> = {
        ...product,
        sortOrder: product.sortOrder ?? index + 1,
        seo: {
          title: product.title,
          description: product.subtitle,
          socialImage: product.heroImage,
        },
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
        (id, existing) => payload.update({ collection: 'products', id, data: mergeMissingDefaults(existing, data) }),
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
        (id, existing) =>
          payload.update({ collection: 'one-on-one-sessions', id, data: mergeMissingDefaults(existing, data) }),
      )
    }

    for (const [index, study] of CASE_STUDIES.entries()) {
      const data: CollectionData<CaseStudy> = {
        ...study,
        sortOrder: study.sortOrder ?? index + 1,
        seo: {
          title: study.title,
          description: study.summary,
          socialImage: study.heroImage,
        },
      }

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
        (id, existing) =>
          payload.update({ collection: 'case-studies', id, data: mergeMissingDefaults(existing, data) }),
      )
    }

    for (const [index, resource] of FREE_RESOURCES.entries()) {
      const data: CollectionData<FreeResource> = {
        ...resource,
        sortOrder: resource.sortOrder ?? index + 1,
        seo: {
          title: resource.title,
          description: resource.subtitle,
          socialImage: resource.heroImage,
        },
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
        (id, existing) =>
          payload.update({ collection: 'free-resources', id, data: mergeMissingDefaults(existing, data) }),
      )
    }

    for (const [index, testimonial] of TESTIMONIALS.entries()) {
      const { id, ...fields } = testimonial
      const data: CollectionData<Testimonial> = {
        ...fields,
        testimonialId: id,
        sortOrder: index + 1,
      }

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
        (documentId, existing) =>
          payload.update({ collection: 'testimonials', id: documentId, data: mergeMissingDefaults(existing, data) }),
      )
    }

    for (const [index, update] of INDUSTRY_UPDATES.entries()) {
      const { id, details, keyTakeaways, ...fields } = update
      const data: CollectionData<IndustryUpdate> = {
        ...fields,
        updateId: id,
        sortOrder: fields.sortOrder ?? index + 1,
        year: fields.year ?? '2026',
        quarter: fields.quarter ?? 'Q4',
        month: fields.month ?? 'November',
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
        (documentId, existing) =>
          payload.update({
            collection: 'industry-updates',
            id: documentId,
            data: mergeMissingDefaults(existing, data),
          }),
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
        (id, existing) => payload.update({ collection: 'faqs', id, data: mergeMissingDefaults(existing, data) }),
      )
    }

    const STANDARD_PAGES: Array<{
      slug: string
      title: string
      routePath: string
      seoTitle: string
      seoDescription: string
    }> = [
      {
        slug: 'home',
        title: 'Homepage',
        routePath: '/',
        seoTitle: 'Pakharsangave — Creative Studio',
        seoDescription:
          'A creative studio helping ambitious brands grow through strategy, design, and performance.',
      },
      {
        slug: 'about',
        title: 'About',
        routePath: '/about',
        seoTitle: 'About | Pakharsangave',
        seoDescription:
          'Learn how Pakharsangave helps brands grow with clear strategy, design, and measurable performance.',
      },
      {
        slug: 'blog',
        title: 'Journal / Blog',
        routePath: '/blog',
        seoTitle: 'Journal & Insights | Pakharsangave',
        seoDescription:
          'Practical essays on performance marketing, paid acquisition, CRO, SEO, and brand systems.',
      },
      {
        slug: 'case-studies',
        title: 'Case Studies',
        routePath: '/case-studies',
        seoTitle: 'Selected Case Studies | Pakharsangave',
        seoDescription:
          'Explore how we help brands scale revenue, conversion rates, and market authority.',
      },
      {
        slug: 'resources',
        title: 'Resources Hub',
        routePath: '/learn-performance-marketing',
        seoTitle: 'Learn Performance Marketing | Pakharsangave',
        seoDescription:
          'Courses, playbooks, 1:1 sessions, and free resources to sharpen your marketing decisions.',
      },
      {
        slug: 'courses-playbooks',
        title: 'Courses & Playbooks',
        routePath: '/learn',
        seoTitle: 'Courses & Playbooks | Pakharsangave',
        seoDescription:
          'Structured courses and actionable playbooks built from real campaign data.',
      },
      {
        slug: 'free-resources',
        title: 'Free Resources',
        routePath: '/learn/free-resources',
        seoTitle: 'Free Resources & Open Vault | Pakharsangave',
        seoDescription:
          'Free starter kits, launch checklists, and marketing guides from the Pakharsangave team.',
      },
      {
        slug: 'one-on-one-session',
        title: '1:1 Sessions',
        routePath: '/one-on-one-session',
        seoTitle: '1:1 Performance Marketing Sessions | Pakharsangave',
        seoDescription:
          'Book a focused one-on-one session to audit your campaigns, unit economics, and growth strategy.',
      },
      {
        slug: 'marketing-calculators',
        title: 'Marketing Calculators',
        routePath: '/marketing-calculators',
        seoTitle: 'Marketing Calculators | Pakharsangave',
        seoDescription:
          'Estimate daily ad budgets, break-even ROAS, and customer acquisition costs.',
      },
      {
        slug: 'testimonials',
        title: 'Testimonials',
        routePath: '/testimonials',
        seoTitle: 'Client Testimonials | Pakharsangave',
        seoDescription:
          'What founders and marketing leaders say about partnering with Pakharsangave.',
      },
      {
        slug: 'updates',
        title: 'Month in a Nutshell (Updates)',
        routePath: '/updates',
        seoTitle: 'Month in a Nutshell | Pakharsangave',
        seoDescription:
          'Quarterly and monthly dispatches covering performance marketing, AI tooling, and web craft.',
      },
    ]

    for (const [index, pageDef] of STANDARD_PAGES.entries()) {
      const data: CollectionData<Page> = {
        slug: pageDef.slug,
        title: pageDef.title,
        routePath: pageDef.routePath,
        enabled: true,
        template: 1,
        sortOrder: index + 1,
        faqEnabled: true,
        faqHeading: 'Frequently Asked Questions',
        seo: {
          title: pageDef.seoTitle,
          description: pageDef.seoDescription,
          socialImage: '/images/portrait.jpg',
        },
      }

      await upsertDefaultContent(
        `page "${pageDef.title}"`,
        async () =>
          (
            await payload.find({
              collection: 'pages',
              where: { slug: { equals: pageDef.slug } },
              limit: 1,
            })
          ).docs[0] ?? null,
        () => payload.create({ collection: 'pages', data }),
        (id, existing) => payload.update({ collection: 'pages', id, data: mergeMissingDefaults(existing, data) }),
      )
    }

    const existingSettings = await payload.findGlobal({ slug: 'site-settings' }).catch(() => null)
    const cleanExistingSettings = existingSettings
      ? (({ id: _id, createdAt: _c, updatedAt: _u, globalType: _g, ...rest }) => rest)(
          existingSettings as unknown as Record<string, unknown>,
        )
      : {}
    const mergedSettings = mergeMissingDefaults(cleanExistingSettings, siteSettingsDefaults)
    // Merge seo.pages by `page` key so existing user SEO overrides stay intact while missing pages are added
    const existingSeoPages = Array.isArray((cleanExistingSettings.seo as Record<string, unknown> | undefined)?.pages)
      ? ((cleanExistingSettings.seo as { pages: Array<{ page?: string }> }).pages ?? [])
      : []
    const existingPageKeys = new Set(existingSeoPages.map((item) => item.page).filter(Boolean))
    const missingSeoPages = siteSettingsDefaults.seo.pages.filter((item) => !existingPageKeys.has(item.page))
    mergedSettings.seo = {
      ...mergedSettings.seo,
      pages: [...existingSeoPages, ...missingSeoPages] as typeof siteSettingsDefaults.seo.pages,
    }
    await payload.updateGlobal({ slug: 'site-settings', data: mergedSettings })
    console.info('Merged new Site Settings fields while preserving existing configuration')

    const existingBookingSettings = await payload
      .findGlobal({ slug: 'booking-settings' })
      .catch(() => null)
    const cleanExistingBookingSettings = existingBookingSettings
      ? (({ id: _id, createdAt: _c, updatedAt: _u, globalType: _g, ...rest }) => rest)(
          existingBookingSettings as unknown as Record<string, unknown>,
        )
      : {}
    const mergedBookingSettings = mergeMissingDefaults(
      cleanExistingBookingSettings,
      DEFAULT_BOOKING_SETTINGS,
    )
    await payload.updateGlobal({ slug: 'booking-settings', data: mergedBookingSettings })
    console.info('Merged Booking Engine Settings defaults while preserving existing configuration')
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
