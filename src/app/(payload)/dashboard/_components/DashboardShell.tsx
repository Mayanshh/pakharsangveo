'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  BookOpen,
  BriefcaseBusiness,
  CalendarClock,
  CircleHelp,
  ExternalLink,
  FileCode2,
  FileText,
  FolderDown,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  Newspaper,
  Package,
  ReceiptIndianRupee,
  Search,
  Settings,
  Sparkles,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '../_lib/utils'
import { Button } from './ui/button'
import { Badge } from './ui/badge'
import { Input } from './ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from './ui/sheet'
import type { DashboardUser } from '../_lib/auth'

interface NavItem {
  label: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  adminOnly?: boolean
}

interface NavGroup {
  title: string
  items: NavItem[]
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Workspace',
    items: [
      { label: 'Overview & Metrics', href: '/dashboard', icon: LayoutDashboard },
      { label: 'Pages & AI Builder', href: '/dashboard/pages', icon: FileCode2 },
      { label: 'Site Settings', href: '/dashboard/site-settings', icon: Settings },
      { label: 'Media Library', href: '/dashboard/media', icon: ImageIcon },
    ],
  },
  {
    title: 'Website Content',
    items: [
      { label: 'Blog Posts', href: '/dashboard/blogs', icon: BookOpen },
      { label: 'Services', href: '/dashboard/services', icon: BriefcaseBusiness },
      { label: 'Case Studies', href: '/dashboard/case-studies', icon: Sparkles },
      { label: 'Testimonials', href: '/dashboard/testimonials', icon: MessageSquareQuote },
      { label: 'Industry Updates', href: '/dashboard/updates', icon: Newspaper },
      { label: 'FAQs', href: '/dashboard/faqs', icon: CircleHelp },
    ],
  },
  {
    title: 'Learning & Bookings',
    items: [
      { label: 'Courses & Playbooks', href: '/dashboard/products', icon: Package },
      { label: 'Free Resources', href: '/dashboard/free-resources', icon: FolderDown },
      { label: '1:1 Sessions', href: '/dashboard/one-on-one-sessions', icon: CalendarClock },
      { label: 'Booking Engine', href: '/dashboard/one-on-one-bookings', icon: ReceiptIndianRupee },
    ],
  },
  {
    title: 'Administration',
    items: [{ label: 'Team & Users', href: '/dashboard/users', icon: Users, adminOnly: true }],
  },
]

function SidebarNav({
  isAdmin,
  pathname,
  onNavigate,
}: {
  isAdmin: boolean
  pathname: string
  onNavigate?: () => void
}) {
  return (
    <nav className="flex flex-col gap-6 px-3 py-4" aria-label="Dashboard navigation">
      {NAV_GROUPS.map((group) => {
        const visibleItems = group.items.filter((item) => !item.adminOnly || isAdmin)
        if (!visibleItems.length) return null

        return (
          <div key={group.title} className="flex flex-col gap-1">
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              {group.title}
            </p>
            {visibleItems.map((item) => {
              const active =
                item.href === '/dashboard'
                  ? pathname === '/dashboard'
                  : pathname === item.href || pathname.startsWith(`${item.href}/`)

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    active
                      ? 'bg-zinc-900 text-white shadow-xs'
                      : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950',
                  )}
                >
                  <item.icon className={cn('h-4 w-4 shrink-0', active ? 'text-[#FF6A13]' : 'text-zinc-400')} />
                  <span className="truncate">{item.label}</span>
                </Link>
              )
            })}
          </div>
        )
      })}
    </nav>
  )
}

export function DashboardShell({
  user,
  title,
  subtitle,
  actions,
  children,
}: {
  user: DashboardUser
  title: string
  subtitle?: string
  actions?: React.ReactNode
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const isAdmin = user.role === 'admin'

  const allItems = useMemo(
    () =>
      NAV_GROUPS.flatMap((g) =>
        g.items
          .filter((item) => !item.adminOnly || isAdmin)
          .map((item) => ({ ...item, group: g.title })),
      ),
    [isAdmin],
  )

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return allItems
    return allItems.filter(
      (item) => item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q),
    )
  }, [allItems, query])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const handleLogout = async () => {
    try {
      const response = await fetch('/api/users/logout', { method: 'POST' })
      if (!response.ok) throw new Error('Logout failed')
      toast.success('Signed out')
      router.push('/dashboard/login')
      router.refresh()
    } catch {
      toast.error('Unable to sign out. Please try again.')
    }
  }

  return (
    <div className="flex min-h-screen bg-[#f8f9fb]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-zinc-200/90 bg-white">
        <div className="flex h-16 items-center justify-between border-b border-zinc-100 px-5">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 text-sm font-bold text-[#FF6A13]">
              P.
            </span>
            <div className="leading-tight">
              <p className="text-sm font-semibold tracking-tight text-zinc-950">Pakharsangave</p>
              <p className="text-[11px] text-zinc-400">Studio CMS</p>
            </div>
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto">
          <SidebarNav isAdmin={isAdmin} pathname={pathname} />
        </div>

        <div className="border-t border-zinc-100 p-3">
          <Link
            href="/"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50/70 px-3 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950"
          >
            <span>Open Live Website</span>
            <ExternalLink className="h-3.5 w-3.5 text-zinc-400" />
          </Link>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-zinc-200/90 bg-white/90 px-4 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon" className="lg:hidden" aria-label="Open menu">
                  <Menu className="h-4 w-4" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="p-0">
                <SheetHeader className="border-b border-zinc-100 px-5 py-4">
                  <SheetTitle className="flex items-center gap-2 text-base">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900 text-xs font-bold text-[#FF6A13]">
                      P.
                    </span>
                    Pakharsangave CMS
                  </SheetTitle>
                </SheetHeader>
                <SidebarNav isAdmin={isAdmin} pathname={pathname} onNavigate={() => setMobileOpen(false)} />
              </SheetContent>
            </Sheet>

            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold tracking-tight text-zinc-950 sm:text-lg">
                {title}
              </h1>
              {subtitle && <p className="hidden truncate text-xs text-zinc-500 sm:block">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSearchOpen(true)}
              className="hidden sm:inline-flex text-zinc-500 gap-2 px-3"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Quick jump…</span>
              <kbd className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-mono text-zinc-500">
                Ctrl K
              </kbd>
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-zinc-900 text-[10px] font-semibold uppercase text-white">
                    {user.email.charAt(0)}
                  </span>
                  <span className="hidden max-w-[140px] truncate text-xs sm:inline">{user.email}</span>
                  <Badge variant={isAdmin ? 'brand' : 'secondary'} className="text-[10px] px-2 py-0">
                    {isAdmin ? 'Admin' : 'Manager'}
                  </Badge>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <div className="px-2.5 py-1.5">
                  <p className="text-xs font-medium text-zinc-950 truncate">{user.email}</p>
                  <p className="text-[11px] text-zinc-500">
                    {isAdmin ? 'Administrator access' : 'Content Manager access'}
                  </p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/" target="_blank" rel="noreferrer">
                    <ExternalLink className="h-4 w-4" />
                    View live site
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/dashboard/site-settings">
                    <FileText className="h-4 w-4" />
                    Site settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-red-600 focus:text-red-700">
                  <LogOut className="h-4 w-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Optional Page Action Strip */}
        {actions && (
          <div className="border-b border-zinc-200/70 bg-white px-4 py-3 sm:px-8">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
              {actions}
            </div>
          </div>
        )}

        {/* Page Body */}
        <main className="flex-1 px-4 py-6 sm:px-8 sm:py-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>

      {/* Quick Jump Modal */}
      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="max-w-lg p-4">
          <DialogHeader>
            <DialogTitle className="text-sm font-medium text-zinc-500">Jump to section</DialogTitle>
          </DialogHeader>
          <Input
            autoFocus
            placeholder="Search blogs, case studies, 1:1 bookings, settings…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="max-h-72 overflow-y-auto space-y-1">
            {filteredItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  setSearchOpen(false)
                  setQuery('')
                }}
                className="flex items-center justify-between rounded-lg px-3 py-2 text-sm hover:bg-zinc-100"
              >
                <span className="flex items-center gap-2.5 font-medium text-zinc-900">
                  <item.icon className="h-4 w-4 text-zinc-400" />
                  {item.label}
                </span>
                <span className="text-xs text-zinc-400">{item.group}</span>
              </Link>
            ))}
            {filteredItems.length === 0 && (
              <p className="py-6 text-center text-sm text-zinc-500">No matching sections.</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
