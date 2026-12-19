import Link from 'next/link'
import {
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  CircleHelp,
  FileImage,
  Image,
  MessageSquareQuote,
  Newspaper,
  Package,
  Plus,
  Sparkles,
  UsersRound,
} from 'lucide-react'
import type { AdminViewServerProps } from 'payload'
import { isAdminUser } from '../../../access/roles'
import styles from './ManagerDashboard.module.css'

const contentCollections = [
  { slug: 'blogs', label: 'Blog posts', description: 'Articles, insights, and stories', icon: BookOpen },
  { slug: 'services', label: 'Services', description: 'What you offer and how you work', icon: BriefcaseBusiness },
  { slug: 'products', label: 'Products & programs', description: 'Offers, products, and learning', icon: Package },
  { slug: 'case-studies', label: 'Case studies', description: 'Client work and outcomes', icon: Sparkles },
  { slug: 'free-resources', label: 'Free resources', description: 'Guides, templates, and downloads', icon: FileImage },
  { slug: 'testimonials', label: 'Testimonials', description: 'Customer stories and feedback', icon: MessageSquareQuote },
  { slug: 'industry-updates', label: 'Industry updates', description: 'News and useful insights', icon: Newspaper },
  { slug: 'faqs', label: 'FAQs', description: 'Answers to common questions', icon: CircleHelp },
  { slug: 'media', label: 'Media library', description: 'Images and uploaded files', icon: Image },
] as const

type CollectionSummary = (typeof contentCollections)[number] & {
  count: number
  latestTitle: string | null
  updatedAt: string | null
}

function getTitle(value: unknown): string | null {
  if (typeof value !== 'object' || value === null) return null

  const record = value as Record<string, unknown>
  for (const key of ['title', 'name', 'question', 'alt']) {
    if (typeof record[key] === 'string' && record[key].trim()) return record[key]
  }

  return null
}

function getUpdatedAt(value: unknown): string | null {
  if (typeof value !== 'object' || value === null) return null

  const updatedAt = (value as Record<string, unknown>).updatedAt
  return typeof updatedAt === 'string' ? updatedAt : null
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(value))
}

export async function ManagerDashboard({ initPageResult }: AdminViewServerProps) {
  const { payload } = initPageResult.req
  const isAdministrator = isAdminUser(initPageResult.req.user)
  const email = initPageResult.req.user?.email
  const displayName = email?.split('@')[0]

  const summaries = await Promise.all(
    contentCollections.map(async (collection): Promise<CollectionSummary> => {
      const result = await payload.find({
        collection: collection.slug,
        depth: 0,
        limit: 1,
        overrideAccess: false,
        req: initPageResult.req,
        sort: '-updatedAt',
      })
      const latest = result.docs[0]

      return {
        ...collection,
        count: result.totalDocs,
        latestTitle: getTitle(latest),
        updatedAt: getUpdatedAt(latest),
      }
    }),
  )

  const totalItems = summaries.reduce((total, item) => total + item.count, 0)
  const sectionsWithContent = summaries.filter((item) => item.count > 0).length
  const recentUpdates = summaries
    .filter((item): item is CollectionSummary & { updatedAt: string } => item.updatedAt !== null)
    .sort((left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt))
    .slice(0, 5)

  return (
    <main className={styles.dashboard}>
      <header className={styles.hero}>
        <div className={styles.heroMain}>
          <p className={styles.eyebrow}>
            <span className={styles.statusDot} />
            {isAdministrator ? 'ADMINISTRATOR WORKSPACE' : 'CONTENT MANAGER WORKSPACE'}
          </p>
          <h1>{displayName ? `Welcome back, ${displayName}` : 'Your content workspace'}</h1>
          <p className={styles.intro}>
            Keep the website up to date from one place. Add a story, refresh a service, or update
            important site details.
          </p>
          <div className={styles.heroActions}>
            <a className={styles.primaryButton} href="#content">
              Manage content <ArrowRight aria-hidden="true" size={17} />
            </a>
            <Link className={styles.secondaryButton} href="/dashboard/globals/site-settings">
              Edit site details
            </Link>
          </div>
        </div>
        <aside className={styles.tipCard}>
          <span className={styles.tipIcon}><Sparkles aria-hidden="true" size={18} /></span>
          <p className={styles.tipLabel}>A QUICK TIP</p>
          <h2>Save once. Your change is ready.</h2>
          <p>There is no separate publish step. Save your edit, then check the public page.</p>
          <Link href="/" target="_blank" rel="noreferrer">
            Open the website <ArrowRight aria-hidden="true" size={15} />
          </Link>
        </aside>
      </header>

      <section aria-label="Content metrics" className={styles.metrics}>
        <article className={styles.metric}>
          <span className={styles.metricLabel}>Content items</span>
          <strong>{totalItems.toLocaleString()}</strong>
          <span className={styles.metricNote}>Across all managed sections</span>
        </article>
        <article className={styles.metric}>
          <span className={styles.metricLabel}>Content sections</span>
          <strong>{contentCollections.length}</strong>
          <span className={styles.metricNote}>Available for editing</span>
        </article>
        <article className={styles.metric}>
          <span className={styles.metricLabel}>Sections with content</span>
          <strong>{sectionsWithContent}</strong>
          <span className={styles.metricNote}>Sections with at least one item</span>
        </article>
      </section>

      {isAdministrator && (
        <section className={styles.teamCard} aria-labelledby="team-heading">
          <div className={styles.teamIcon}><UsersRound aria-hidden="true" size={22} /></div>
          <div className={styles.teamCopy}>
            <p className={styles.eyebrow}>ADMINISTRATOR ONLY</p>
            <h2 id="team-heading">Give a teammate content access</h2>
            <p>
              There is no public sign-up or automatic email invitation. Create their account here,
              then share the sign-in details privately.
            </p>
            <ol>
              <li>Enter their work email and a temporary password.</li>
              <li>Keep the role set to <strong>Manager</strong>.</li>
              <li>They can then sign in at <code>/dashboard/login</code>.</li>
            </ol>
          </div>
          <div className={styles.teamActions}>
            <Link className={styles.primaryButton} href="/dashboard/collections/users/create">
              <Plus aria-hidden="true" size={17} /> Create manager account
            </Link>
            <Link className={styles.teamManageLink} href="/dashboard/collections/users">
              Manage user accounts
            </Link>
          </div>
        </section>
      )}

      <section className={styles.section} id="content" aria-labelledby="sections-heading">
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.eyebrow}>YOUR WEBSITE</p>
            <h2 id="sections-heading">Choose what to update</h2>
            <p>Open a section to review existing items or add something new.</p>
          </div>
        </div>
        <div className={styles.collectionGrid}>
          {summaries.map((item) => (
            <article className={styles.collectionCard} key={item.slug}>
              <div className={styles.cardTop}>
                <div className={styles.cardIcon}>
                  <item.icon aria-hidden="true" size={20} strokeWidth={1.8} />
                </div>
                <span className={styles.count}>
                  {item.count.toLocaleString()} {item.count === 1 ? 'item' : 'items'}
                </span>
              </div>
              <div className={styles.cardContent}>
                <h3>{item.label}</h3>
                <p>{item.description}</p>
              </div>
              <div className={styles.cardActions}>
                <Link href={`/dashboard/collections/${item.slug}`}>
                  Open section <ArrowRight aria-hidden="true" size={15} />
                </Link>
                <Link
                  aria-label={`Add new ${item.label.toLowerCase()} item`}
                  className={styles.addButton}
                  href={`/dashboard/collections/${item.slug}/create`}
                >
                  <Plus aria-hidden="true" size={17} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.section} aria-labelledby="activity-heading">
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.eyebrow}>WHAT CHANGED</p>
            <h2 id="activity-heading">Recently updated</h2>
            <p>The latest saved items from your website sections.</p>
          </div>
        </div>
        {recentUpdates.length ? (
          <ul className={styles.activityList}>
            {recentUpdates.map((item) => (
              <li key={item.slug}>
                <span className={styles.activityIcon}><item.icon aria-hidden="true" size={18} /></span>
                <Link href={`/dashboard/collections/${item.slug}`}>
                  <span className={styles.activityTitle}>{item.latestTitle ?? item.label}</span>
                  <span className={styles.activityType}>{item.label}</span>
                </Link>
                <time dateTime={item.updatedAt}>
                  <span>Last saved</span>
                  {formatDate(item.updatedAt)}
                </time>
              </li>
            ))}
          </ul>
        ) : (
          <div className={styles.emptyState}>
            <span className={styles.emptyIcon}><BookOpen aria-hidden="true" size={22} /></span>
            <div>
              <h3>Your recent changes will appear here</h3>
              <p>Once you save your first content item, you can quickly find it in this list.</p>
            </div>
            <Link className={styles.secondaryButton} href="/dashboard/collections/blogs/create">
              Add your first blog post
            </Link>
          </div>
        )}
      </section>
    </main>
  )
}
