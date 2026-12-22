import Link from 'next/link'
import { redirect } from 'next/navigation'
import { requireDashboardSession } from '../_lib/auth'
import { DashboardShell } from '../_components/DashboardShell'
import { Button } from '../_components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '../_components/ui/card'

export const dynamic = 'force-dynamic'

const LEGACY_COLLECTION_REDIRECTS: Record<string, string> = {
  pages: '/dashboard/pages',
  blogs: '/dashboard/blogs',
  services: '/dashboard/services',
  products: '/dashboard/products',
  'case-studies': '/dashboard/case-studies',
  'free-resources': '/dashboard/free-resources',
  testimonials: '/dashboard/testimonials',
  'industry-updates': '/dashboard/updates',
  faqs: '/dashboard/faqs',
  'one-on-one-sessions': '/dashboard/one-on-one-sessions',
  'one-on-one-bookings': '/dashboard/one-on-one-bookings',
  media: '/dashboard/media',
  users: '/dashboard/users',
}

export default async function DashboardFallbackPage({
  params,
}: {
  params: Promise<{ slug: string[] }>
}) {
  const { slug } = await params

  if (slug[0] === 'collections' && slug[1] && LEGACY_COLLECTION_REDIRECTS[slug[1]]) {
    redirect(LEGACY_COLLECTION_REDIRECTS[slug[1]])
  }

  if (slug[0] === 'globals' && slug[1] === 'site-settings') {
    redirect('/dashboard/site-settings')
  }

  const session = await requireDashboardSession()

  return (
    <DashboardShell user={session.user} title="Page Not Found">
      <Card className="max-w-lg">
        <CardHeader>
          <CardTitle>This dashboard section does not exist</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-zinc-600">
            The route <code>/dashboard/{slug.join('/')}</code> could not be found.
          </p>
          <Button asChild>
            <Link href="/dashboard">Back to Overview</Link>
          </Button>
        </CardContent>
      </Card>
    </DashboardShell>
  )
}
