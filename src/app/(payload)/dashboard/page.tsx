import Link from 'next/link'
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  CircleHelp,
  ExternalLink,
  Image as ImageIcon,
  Layers,
  Plus,
  ReceiptIndianRupee,
  Settings,
  Sparkles,
  Users,
} from 'lucide-react'
import { requireDashboardSession } from './_lib/auth'
import { getDashboardMetrics } from './_lib/metrics'
import { DashboardShell } from './_components/DashboardShell'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './_components/ui/card'
import { Badge } from './_components/ui/badge'
import { Button } from './_components/ui/button'

export const dynamic = 'force-dynamic'

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(iso))
}

export default async function CustomDashboardOverviewPage() {
  const session = await requireDashboardSession()
  const metrics = await getDashboardMetrics(session.payload)
  const displayName = session.user.email.split('@')[0]

  return (
    <DashboardShell
      user={session.user}
      title="Overview & Metrics"
      subtitle={`Signed in as ${session.user.email}`}
      actions={
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="brand" size="sm">
              <Link href="/dashboard/blogs?new=1">
                <Plus className="h-4 w-4" />
                New Blog Post
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/case-studies?new=1">
                <Plus className="h-4 w-4" />
                Add Case Study
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/media">
                <ImageIcon className="h-4 w-4" />
                Upload Media
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/site-settings">
                <Settings className="h-4 w-4" />
                Site Settings
              </Link>
            </Button>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href="/" target="_blank" rel="noreferrer">
              View Live Site
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </>
      }
    >
      <div className="space-y-8">
        {/* Welcome Banner */}
        <Card className="border-zinc-200/90 bg-gradient-to-br from-white via-white to-orange-50/40">
          <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Badge variant="brand">
                  {session.isAdmin ? 'Administrator Workspace' : 'Content Manager Workspace'}
                </Badge>
                <span className="text-xs text-zinc-500">Changes publish immediately on save</span>
              </div>
              <h2 className="text-2xl font-semibold tracking-tight text-zinc-950">
                Welcome back, {displayName}
              </h2>
              <p className="max-w-2xl text-sm text-zinc-600">
                Manage website sections, articles, case studies, learning products, and verified 1:1
                session bookings from one structured workspace.
              </p>
            </div>
            {session.isAdmin && (
              <Button asChild variant="outline" className="shrink-0">
                <Link href="/dashboard/users">
                  <Users className="h-4 w-4" />
                  Manage Team & Users
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>

        {/* KPI Metric Cards */}
        <section aria-label="Key metrics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center justify-between text-xs font-medium">
                <span>Total Records</span>
                <Layers className="h-4 w-4 text-zinc-400" />
              </CardDescription>
              <CardTitle className="text-2xl font-bold tabular-nums">
                {metrics.totalContentItems.toLocaleString()}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-zinc-500">
                Across {metrics.populatedCollections} of {metrics.totalCollections} sections
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center justify-between text-xs font-medium">
                <span>1:1 Revenue</span>
                <ReceiptIndianRupee className="h-4 w-4 text-emerald-600" />
              </CardDescription>
              <CardTitle className="text-2xl font-bold tabular-nums">
                {formatCurrency(metrics.bookings.revenueInRupees)}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-zinc-500">
                From {metrics.bookings.total} verified {metrics.bookings.total === 1 ? 'booking' : 'bookings'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center justify-between text-xs font-medium">
                <span>1:1 Bookings</span>
                <CalendarClock className="h-4 w-4 text-[#FF6A13]" />
              </CardDescription>
              <CardTitle className="text-2xl font-bold tabular-nums">
                {metrics.bookings.paid + metrics.bookings.scheduled}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-zinc-500">
                {metrics.bookings.paid} awaiting schedule · {metrics.bookings.scheduled} scheduled
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center justify-between text-xs font-medium">
                <span>Active 1:1 Tiers</span>
                <Sparkles className="h-4 w-4 text-zinc-400" />
              </CardDescription>
              <CardTitle className="text-2xl font-bold tabular-nums">
                {metrics.activeSessions}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-zinc-500">
                {metrics.sessionsMissingCalendar > 0
                  ? `${metrics.sessionsMissingCalendar} missing calendar URL`
                  : 'All active tiers ready'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center justify-between text-xs font-medium">
                <span>Active FAQs</span>
                <CircleHelp className="h-4 w-4 text-zinc-400" />
              </CardDescription>
              <CardTitle className="text-2xl font-bold tabular-nums">{metrics.activeFaqs}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-zinc-500">Visible on public FAQ accordion</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center justify-between text-xs font-medium">
                <span>Media Assets</span>
                <ImageIcon className="h-4 w-4 text-zinc-400" />
              </CardDescription>
              <CardTitle className="text-2xl font-bold tabular-nums">
                {metrics.collections.find((c) => c.slug === 'media')?.count ?? 0}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-zinc-500">Uploaded files in library</p>
            </CardContent>
          </Card>
        </section>

        {/* System Readiness & Health */}
        <section aria-label="Workspace readiness" className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardContent className="flex items-start gap-3 p-4">
              {metrics.readiness.razorpayConfigured ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              ) : (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              )}
              <div className="space-y-1">
                <p className="text-sm font-medium text-zinc-950">Razorpay Checkout</p>
                <p className="text-xs text-zinc-500">
                  {metrics.readiness.razorpayConfigured
                    ? 'Credentials configured. 1:1 checkout enabled.'
                    : 'RAZORPAY_KEY_ID / SECRET missing in .env.'}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-start gap-3 p-4">
              {metrics.readiness.brandCallConfigured ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              ) : (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              )}
              <div className="space-y-1">
                <p className="text-sm font-medium text-zinc-950">Brand Discovery Calendar</p>
                <p className="text-xs text-zinc-500">
                  {metrics.readiness.brandCallConfigured
                    ? 'Cal.com brand call link is active.'
                    : 'Set brandCallUrl in Site Settings → Page Copy & Booking.'}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-start gap-3 p-4">
              {metrics.readiness.emptyFallbackCollections.length === 0 ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              ) : (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              )}
              <div className="space-y-1">
                <p className="text-sm font-medium text-zinc-950">CMS Data Coverage</p>
                <p className="text-xs text-zinc-500">
                  {metrics.readiness.emptyFallbackCollections.length === 0
                    ? 'All content collections have live CMS records.'
                    : `${metrics.readiness.emptyFallbackCollections.length} sections using bundled fallback (${metrics.readiness.emptyFallbackCollections.slice(0, 3).join(', ')}).`}
                </p>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Content Sections Grid */}
        <section aria-labelledby="sections-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 id="sections-heading" className="text-lg font-semibold tracking-tight text-zinc-950">
                Content & Operations Sections
              </h2>
              <p className="text-sm text-zinc-500">
                Choose any section below to manage records with cards, toggles, and visual editors.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {metrics.collections.map((item) => (
              <Card key={item.slug} className="flex flex-col justify-between transition-shadow hover:shadow-md">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base">{item.label}</CardTitle>
                    <Badge variant={item.count > 0 ? 'secondary' : 'outline'}>
                      {item.count} {item.count === 1 ? 'item' : 'items'}
                    </Badge>
                  </div>
                  <CardDescription>{item.description}</CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="flex items-center justify-between border-t border-zinc-100 pt-3">
                    <Link
                      href={item.href}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900 hover:text-[#FF6A13]"
                    >
                      Open workspace
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    {item.slug !== 'one-on-one-bookings' && (
                      <Button asChild variant="ghost" size="icon" className="h-7 w-7" aria-label={`Add ${item.label}`}>
                        <Link href={`${item.href}?new=1`}>
                          <Plus className="h-4 w-4" />
                        </Link>
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Recent Activity & Recent Bookings */}
        <section className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recently Updated</CardTitle>
              <CardDescription>Latest saved items across your CMS collections</CardDescription>
            </CardHeader>
            <CardContent>
              {metrics.recentUpdates.length > 0 ? (
                <ul className="divide-y divide-zinc-100">
                  {metrics.recentUpdates.map((item) => (
                    <li key={item.slug} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="min-w-0">
                        <Link
                          href={item.href}
                          className="block truncate text-sm font-medium text-zinc-950 hover:text-[#FF6A13]"
                        >
                          {item.title}
                        </Link>
                        <p className="text-xs text-zinc-500">{item.label}</p>
                      </div>
                      <span className="shrink-0 text-xs text-zinc-400">{formatDate(item.updatedAt)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <BookOpen className="h-8 w-8 text-zinc-300" />
                  <p className="mt-2 text-sm font-medium text-zinc-900">No CMS records saved yet</p>
                  <p className="text-xs text-zinc-500">
                    Run <code>pnpm seed</code> or create your first item from any section above.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="text-base">Latest 1:1 Bookings</CardTitle>
                <CardDescription>Verified Razorpay payments & calendar status</CardDescription>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href="/dashboard/one-on-one-bookings">View all</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {metrics.bookings.recent.length > 0 ? (
                <ul className="divide-y divide-zinc-100">
                  {metrics.bookings.recent.map((b) => (
                    <li key={b.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-zinc-950">{b.sessionTitle}</p>
                        <p className="text-xs text-zinc-500">
                          {formatCurrency(b.priceInRupees)} · {b.durationMinutes} min · {formatDate(b.createdAt)}
                        </p>
                      </div>
                      <Badge
                        variant={
                          b.status === 'scheduled'
                            ? 'success'
                            : b.status === 'cancelled'
                              ? 'destructive'
                              : 'warning'
                        }
                      >
                        {b.status === 'paid'
                          ? 'Paid'
                          : b.status === 'scheduled'
                            ? 'Scheduled'
                            : 'Cancelled'}
                      </Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <CalendarClock className="h-8 w-8 text-zinc-300" />
                  <p className="mt-2 text-sm font-medium text-zinc-900">No 1:1 bookings yet</p>
                  <p className="text-xs text-zinc-500">
                    Confirmed Razorpay payments from <code>/one-on-one-session</code> will appear here.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </section>
      </div>
    </DashboardShell>
  )
}
