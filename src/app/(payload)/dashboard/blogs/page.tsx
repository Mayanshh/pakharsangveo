import { requireDashboardSession } from '../_lib/auth'
import { DashboardShell } from '../_components/DashboardShell'
import { BlogsWorkspace, type BlogBlockItem, type BlogDoc } from './BlogsWorkspace'

export const dynamic = 'force-dynamic'

export default async function DashboardBlogsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>
}) {
  const session = await requireDashboardSession()
  const params = await searchParams
  const res = await session.payload.find({
    collection: 'blogs',
    limit: 100,
    sort: 'sortOrder',
  })

  const docs: BlogDoc[] = res.docs.map((doc) => ({
    id: String(doc.id),
    slug: doc.slug,
    template: doc.template ?? 1,
    sortOrder: doc.sortOrder ?? 0,
    title: doc.title,
    excerpt: doc.excerpt,
    category: doc.category,
    date: doc.date,
    readTime: doc.readTime,
    author: doc.author,
    image: doc.image,
    seo: {
      title: doc.seo?.title ?? '',
      description: doc.seo?.description ?? '',
      socialImage: doc.seo?.socialImage ?? '',
    },
    content: (doc.content ?? []).map((b): BlogBlockItem => {
      if (b.blockType === 'list') {
        return { blockType: 'list', items: (b.items ?? []).map((i) => i.text) }
      }
      if (b.blockType === 'heading') return { blockType: 'heading', text: b.text }
      if (b.blockType === 'quote') return { blockType: 'quote', text: b.text }
      return { blockType: 'paragraph', text: b.text }
    }),
    updatedAt: doc.updatedAt,
  }))

  return (
    <DashboardShell
      user={session.user}
      title="Blog Posts"
      subtitle="Write and organize articles with the visual block editor"
    >
      <BlogsWorkspace initialDocs={docs} openNewOnMount={params.new === '1'} />
    </DashboardShell>
  )
}
