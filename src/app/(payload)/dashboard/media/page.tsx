import { requireDashboardSession } from '../_lib/auth'
import { DashboardShell } from '../_components/DashboardShell'
import { MediaWorkspace, type MediaAsset } from './MediaWorkspace'

export const dynamic = 'force-dynamic'

export default async function DashboardMediaPage() {
  const session = await requireDashboardSession()
  const res = await session.payload.find({
    collection: 'media',
    limit: 100,
    sort: '-createdAt',
  })

  const items: MediaAsset[] = res.docs.map((doc) => ({
    id: String(doc.id),
    alt: doc.alt,
    url: doc.url ?? null,
    filename: doc.filename ?? null,
    mimeType: doc.mimeType ?? null,
    filesize: doc.filesize ?? null,
    width: doc.width ?? null,
    height: doc.height ?? null,
    updatedAt: doc.updatedAt,
  }))

  return (
    <DashboardShell
      user={session.user}
      title="Media Library"
      subtitle="Upload, organize, and reuse images and videos across your website"
    >
      <MediaWorkspace initialItems={items} />
    </DashboardShell>
  )
}
