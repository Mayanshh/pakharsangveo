import { requireDashboardSession } from '../_lib/auth'
import { DashboardShell } from '../_components/DashboardShell'
import { UpdatesWorkspace, type UpdateDoc } from './UpdatesWorkspace'

export const dynamic = 'force-dynamic'

export default async function DashboardUpdatesPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>
}) {
  const session = await requireDashboardSession()
  const params = await searchParams
  const res = await session.payload.find({ collection: 'industry-updates', limit: 100, sort: '-updatedAt' })

  const docs: UpdateDoc[] = res.docs.map((doc) => ({
    id: String(doc.id),
    updateId: doc.updateId,
    slug: doc.slug,
    date: doc.date,
    category: doc.category,
    source: doc.source,
    readTime: doc.readTime,
    title: doc.title,
    headlineNote: doc.headlineNote,
    excerpt: doc.excerpt,
    details: (doc.details ?? []).map((d) => d.text),
    keyTakeaways: (doc.keyTakeaways ?? []).map((k) => k.text),
    media: {
      type: doc.media.type,
      src: doc.media.src,
      poster: doc.media.poster ?? '',
      alt: doc.media.alt,
      caption: doc.media.caption,
    },
    externalUrl: doc.externalUrl ?? '',
  }))

  return (
    <DashboardShell
      user={session.user}
      title="Industry Updates"
      subtitle="Curate Month in a Nutshell dispatches, reels, and takeaways"
    >
      <UpdatesWorkspace initialDocs={docs} openNewOnMount={params.new === '1'} />
    </DashboardShell>
  )
}
