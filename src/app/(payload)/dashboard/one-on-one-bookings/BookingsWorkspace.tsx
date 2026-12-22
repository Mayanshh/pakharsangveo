'use client'

import React, { useMemo, useState } from 'react'
import {
  Ban,
  BarChart3,
  BriefcaseBusiness,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  IndianRupee,
  Mail,
  MessageCircle,
  Plus,
  ReceiptIndianRupee,
  Save,
  Search,
  Send,
  Settings2,
  Trash2,
  User,
} from 'lucide-react'
import { toast } from 'sonner'
import { saveCollectionDoc, saveGlobalDoc } from '../_lib/api'
import type {
  BlackoutRule,
  CustomQuestion,
  DayOfWeekKey,
  NormalizedBookingSettings,
} from '../../../../lib/booking/defaults'
import { Button } from '../_components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../_components/ui/card'
import { Badge } from '../_components/ui/badge'
import { Input } from '../_components/ui/input'
import { Label } from '../_components/ui/label'
import { Textarea } from '../_components/ui/textarea'
import { Switch } from '../_components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../_components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../_components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../_components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../_components/ui/table'

export interface BookingDoc {
  id: string
  bookingReference: string
  track: 'individual' | 'business'
  sessionSlug: string
  sessionTitle: string
  priceInRupees: number
  durationMinutes: number
  scheduledDate: string
  startTime: string
  endTime: string
  timezone: string
  visitorTimezone: string
  customerName: string
  customerEmail: string
  customerPhone: string
  companyName: string
  websiteUrl: string
  intakeData: Record<string, unknown>
  razorpayOrderId: string
  razorpayPaymentId: string
  calendarUrl?: string
  meetingLink: string
  managerNotes: string
  notificationLog: Array<{
    channel: 'email' | 'whatsapp'
    status: 'sent' | 'queued' | 'failed'
    sentAt: string
    detail: string
  }>
  status: string
  createdAt: string
}

const DAY_LABELS: Array<{ key: DayOfWeekKey; label: string }> = [
  { key: 'monday', label: 'Monday' },
  { key: 'tuesday', label: 'Tuesday' },
  { key: 'wednesday', label: 'Wednesday' },
  { key: 'thursday', label: 'Thursday' },
  { key: 'friday', label: 'Friday' },
  { key: 'saturday', label: 'Saturday' },
  { key: 'sunday', label: 'Sunday' },
]

function formatRupees(n: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n)
}

function shiftMonth(ym: string, delta: number): string {
  const [y, m] = ym.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1 + delta, 1)).toISOString().slice(0, 7)
}

function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}

function getWeekDates(anchorDate: string): string[] {
  const [y, m, d] = anchorDate.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  const sunday = new Date(Date.UTC(y, m - 1, d - dt.getUTCDay()))
  return Array.from({ length: 7 }, (_, i) =>
    new Date(sunday.getTime() + i * 86400_000).toISOString().slice(0, 10),
  )
}

const WEEK_HOURS = Array.from({ length: 14 }, (_, i) => i + 8) // 08:00 to 21:00
const WEEKDAY_KEYS: DayOfWeekKey[] = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
]
const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function statusBadgeVariant(status: string): 'success' | 'warning' | 'destructive' | 'secondary' {
  if (status === 'confirmed' || status === 'completed' || status === 'scheduled') return 'success'
  if (status === 'paid' || status === 'rescheduled' || status === 'pending_hold') return 'warning'
  if (status === 'cancelled' || status === 'no_show') return 'destructive'
  return 'secondary'
}

export function BookingsWorkspace({
  initialDocs,
  initialSettings,
}: {
  initialDocs: BookingDoc[]
  initialSettings: NormalizedBookingSettings
}) {
  const [docs, setDocs] = useState<BookingDoc[]>(initialDocs)
  const [settings, setSettings] = useState<NormalizedBookingSettings>(initialSettings)
  const [savingSettings, setSavingSettings] = useState(false)

  // Bookings list filters & detail dialog
  const [statusFilter, setStatusFilter] = useState('All')
  const [trackFilter, setTrackFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [selectedBooking, setSelectedBooking] = useState<BookingDoc | null>(null)
  const [rescheduleDate, setRescheduleDate] = useState('')
  const [rescheduleTime, setRescheduleTime] = useState('')
  const [actionBusy, setActionBusy] = useState(false)

  // Calendar view state
  const [calView, setCalView] = useState<'week' | 'month'>('week')
  const [calMonth, setCalMonth] = useState(() => new Date().toISOString().slice(0, 7))
  const [calSelectedDate, setCalSelectedDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [quickBlockTitle, setQuickBlockTitle] = useState('Unavailable')
  const [quickBlockStart, setQuickBlockStart] = useState('14:00')
  const [quickBlockEnd, setQuickBlockEnd] = useState('16:00')

  const weekDates = useMemo(() => getWeekDates(calSelectedDate), [calSelectedDate])

  const handleToggleRecurringDayOff = async (dayKey: DayOfWeekKey) => {
    const current = settings.availability.weeklyHours[dayKey]
    const nextEnabled = !current.enabled
    const nextSettings: NormalizedBookingSettings = {
      ...settings,
      availability: {
        ...settings.availability,
        weeklyHours: {
          ...settings.availability.weeklyHours,
          [dayKey]: { ...current, enabled: nextEnabled },
        },
      },
    }
    await persistSettings(
      nextSettings,
      nextEnabled ? `Opened ${dayKey} every week` : `Blocked ${dayKey} every week`,
    )
  }

  // Analytics calculations
  const analytics = useMemo(() => {
    const paidBookings = docs.filter(
      (d) => d.status !== 'cancelled' && d.status !== 'pending_hold' && d.status !== 'no_show',
    )
    const totalRevenue = paidBookings.reduce((sum, d) => sum + d.priceInRupees, 0)
    const indBookings = paidBookings.filter((d) => d.track !== 'business')
    const bizBookings = paidBookings.filter((d) => d.track === 'business')
    const indRevenue = indBookings.reduce((s, d) => s + d.priceInRupees, 0)
    const bizRevenue = bizBookings.reduce((s, d) => s + d.priceInRupees, 0)

    const todayStr = new Date().toISOString().slice(0, 10)
    const upcomingCount = paidBookings.filter(
      (d) => d.scheduledDate && d.scheduledDate >= todayStr && d.status !== 'completed',
    ).length

    const byDuration = new Map<number, { count: number; revenue: number }>()
    for (const b of paidBookings) {
      const cur = byDuration.get(b.durationMinutes) ?? { count: 0, revenue: 0 }
      byDuration.set(b.durationMinutes, {
        count: cur.count + 1,
        revenue: cur.revenue + b.priceInRupees,
      })
    }

    return {
      totalRevenue,
      totalCount: paidBookings.length,
      avgValue: paidBookings.length ? Math.round(totalRevenue / paidBookings.length) : 0,
      upcomingCount,
      indCount: indBookings.length,
      indRevenue,
      bizCount: bizBookings.length,
      bizRevenue,
      durationBreakdown: Array.from(byDuration.entries()).sort((a, b) => a[0] - b[0]),
    }
  }, [docs])

  const filteredBookings = useMemo(() => {
    const q = search.trim().toLowerCase()
    return docs.filter((d) => {
      if (statusFilter !== 'All' && d.status !== statusFilter) return false
      if (trackFilter !== 'All' && d.track !== trackFilter) return false
      if (!q) return true
      return (
        d.bookingReference.toLowerCase().includes(q) ||
        d.customerName.toLowerCase().includes(q) ||
        d.customerEmail.toLowerCase().includes(q) ||
        d.companyName.toLowerCase().includes(q) ||
        d.sessionTitle.toLowerCase().includes(q) ||
        d.razorpayOrderId.toLowerCase().includes(q)
      )
    })
  }, [docs, statusFilter, trackFilter, search])

  const persistSettings = async (nextSettings: NormalizedBookingSettings, message = 'Booking settings saved') => {
    setSavingSettings(true)
    try {
      await saveGlobalDoc('booking-settings', nextSettings as unknown as Record<string, unknown>)
      setSettings(nextSettings)
      toast.success(message)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save booking settings')
    } finally {
      setSavingSettings(false)
    }
  }

  const handleQuickBlock = async (type: 'full_day' | 'time_range') => {
    const newRule: BlackoutRule =
      type === 'full_day'
        ? {
            title: quickBlockTitle.trim() || 'Day Blocked',
            type: 'full_day',
            startDate: calSelectedDate,
            active: true,
          }
        : {
            title: quickBlockTitle.trim() || 'Time Range Blocked',
            type: 'time_range',
            startDate: calSelectedDate,
            startTime: quickBlockStart,
            endTime: quickBlockEnd,
            active: true,
          }

    const nextSettings: NormalizedBookingSettings = {
      ...settings,
      blackouts: [newRule, ...settings.blackouts],
    }
    await persistSettings(
      nextSettings,
      type === 'full_day'
        ? `Blocked full day ${calSelectedDate}`
        : `Blocked ${calSelectedDate} (${quickBlockStart}–${quickBlockEnd})`,
    )
  }

  const handleUpdateBookingFields = async (patch: Partial<BookingDoc>) => {
    if (!selectedBooking) return
    setActionBusy(true)
    try {
      await saveCollectionDoc('one-on-one-bookings', selectedBooking.id, patch as Record<string, unknown>)
      const updated = { ...selectedBooking, ...patch }
      setSelectedBooking(updated)
      setDocs((prev) => prev.map((d) => (d.id === updated.id ? updated : d)))
      toast.success('Booking updated')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update booking')
    } finally {
      setActionBusy(false)
    }
  }

  const handleRescheduleOrCancel = async (action: 'reschedule' | 'cancel') => {
    if (!selectedBooking) return
    setActionBusy(true)
    try {
      const res = await fetch('/api/bookings/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          bookingId: selectedBooking.id,
          scheduledDate: rescheduleDate,
          startTime: rescheduleTime,
        }),
      })
      const json = (await res.json()) as { error?: string; booking?: Partial<BookingDoc> }
      if (!res.ok) throw new Error(json.error || 'Action failed')

      const nextDoc: BookingDoc = {
        ...selectedBooking,
        status: action === 'cancel' ? 'cancelled' : 'rescheduled',
        scheduledDate: action === 'reschedule' ? rescheduleDate : selectedBooking.scheduledDate,
        startTime: action === 'reschedule' ? rescheduleTime : selectedBooking.startTime,
      }
      setSelectedBooking(nextDoc)
      setDocs((prev) => prev.map((d) => (d.id === nextDoc.id ? nextDoc : d)))
      toast.success(action === 'cancel' ? 'Booking cancelled & client notified' : 'Session rescheduled & client notified')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed')
    } finally {
      setActionBusy(false)
    }
  }

  const handleResendNotifications = async (bookingId: string) => {
    setActionBusy(true)
    try {
      const res = await fetch('/api/bookings/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId }),
      })
      const json = (await res.json()) as {
        logs?: BookingDoc['notificationLog']
        error?: string
      }
      if (!res.ok) throw new Error(json.error || 'Failed to dispatch notifications')
      if (json.logs && selectedBooking && selectedBooking.id === bookingId) {
        const nextLog = [...selectedBooking.notificationLog, ...json.logs]
        const updated = { ...selectedBooking, notificationLog: nextLog }
        setSelectedBooking(updated)
        setDocs((prev) => prev.map((d) => (d.id === bookingId ? updated : d)))
      }
      toast.success('Email & WhatsApp notifications dispatched')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Notification dispatch failed')
    } finally {
      setActionBusy(false)
    }
  }

  const monthDays = useMemo(() => {
    const [y, m] = calMonth.split('-').map(Number)
    const count = new Date(Date.UTC(y, m, 0)).getUTCDate()
    const startWeekday = new Date(Date.UTC(y, m - 1, 1)).getUTCDay()
    const blanks: Array<null> = Array.from({ length: startWeekday }, () => null)
    const dates = Array.from({ length: count }, (_, i) => `${calMonth}-${String(i + 1).padStart(2, '0')}`)
    return [...blanks, ...dates]
  }, [calMonth])

  const selectedDayBookings = useMemo(
    () =>
      docs
        .filter((d) => d.scheduledDate === calSelectedDate && d.status !== 'cancelled')
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [docs, calSelectedDate],
  )

  const selectedDayBlackouts = useMemo(
    () =>
      settings.blackouts.filter((b) => {
        if (b.active === false) return false
        if (b.type === 'date_range') {
          return calSelectedDate >= b.startDate && calSelectedDate <= (b.endDate || b.startDate)
        }
        return b.startDate === calSelectedDate
      }),
    [settings.blackouts, calSelectedDate],
  )

  return (
    <div className="space-y-6">
      <Tabs defaultValue="analytics">
        <TabsList className="w-full justify-start flex-wrap h-auto gap-1">
          <TabsTrigger value="analytics">
            <BarChart3 className="h-3.5 w-3.5 mr-1.5" />
            Analytics & Earnings
          </TabsTrigger>
          <TabsTrigger value="calendar">
            <CalendarIcon className="h-3.5 w-3.5 mr-1.5" />
            Calendar & Blockouts
          </TabsTrigger>
          <TabsTrigger value="bookings">
            <ReceiptIndianRupee className="h-3.5 w-3.5 mr-1.5" />
            Bookings ({docs.length})
          </TabsTrigger>
          <TabsTrigger value="rules">
            <Settings2 className="h-3.5 w-3.5 mr-1.5" />
            Availability & Pricing
          </TabsTrigger>
          <TabsTrigger value="notifications">
            <Mail className="h-3.5 w-3.5 mr-1.5" />
            Forms & Notifications
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: ANALYTICS & EARNINGS */}
        <TabsContent value="analytics" className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Total Session Revenue</CardDescription>
                <CardTitle className="text-3xl">{formatRupees(analytics.totalRevenue)}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-zinc-500">
                Across {analytics.totalCount} paid & confirmed bookings
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>1:1 Individual Revenue</CardDescription>
                <CardTitle className="text-3xl">{formatRupees(analytics.indRevenue)}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-zinc-500">
                {analytics.indCount} individual sessions
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Business Strategy Revenue</CardDescription>
                <CardTitle className="text-3xl">{formatRupees(analytics.bizRevenue)}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-zinc-500">
                {analytics.bizCount} business deep-dives
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Upcoming Sessions</CardDescription>
                <CardTitle className="text-3xl">{analytics.upcomingCount}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-zinc-500">
                Avg value: {formatRupees(analytics.avgValue)}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Earnings by Session Duration</CardTitle>
              <CardDescription>See which session lengths drive the most bookings and revenue.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {analytics.durationBreakdown.length === 0 ? (
                <p className="text-sm text-zinc-500 py-4">No paid sessions recorded yet.</p>
              ) : (
                analytics.durationBreakdown.map(([mins, stats]) => {
                  const pct = analytics.totalRevenue
                    ? Math.round((stats.revenue / analytics.totalRevenue) * 100)
                    : 0
                  return (
                    <div key={mins} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-medium">
                        <span>{mins} minutes ({stats.count} bookings)</span>
                        <span>{formatRupees(stats.revenue)} ({pct}%)</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-zinc-100 overflow-hidden">
                        <div className="h-full rounded-full bg-[#FF6A13]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  )
                })
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: VISUAL CALENDAR & QUICK BLOCKOUTS */}
        <TabsContent value="calendar" className="space-y-4">
          {/* Recurring Weekly Off-Days Selector */}
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
              <div>
                <p className="text-sm font-semibold text-zinc-950">
                  Recurring Weekly Full-Day Blocks (Every Week)
                </p>
                <p className="text-xs text-zinc-500">
                  Click any weekday to block or open that entire day every week (e.g. Sundays off).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {WEEKDAY_KEYS.map((dayKey, i) => {
                  const isOpen = settings.availability.weeklyHours[dayKey]?.enabled !== false
                  return (
                    <Button
                      key={dayKey}
                      type="button"
                      size="sm"
                      disabled={savingSettings}
                      variant={isOpen ? 'outline' : 'destructive'}
                      onClick={() => void handleToggleRecurringDayOff(dayKey)}
                      title={isOpen ? `Click to block every ${dayKey}` : `${dayKey} blocked weekly — click to open`}
                    >
                      {WEEKDAY_SHORT[i]} {!isOpen && '· Off'}
                    </Button>
                  )
                })}
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-12 items-start">
            <Card className="lg:col-span-8">
              <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">
                    {calView === 'week'
                      ? `Week Schedule (${weekDates[0]} → ${weekDates[6]})`
                      : `Month Schedule (${calMonth})`}
                  </CardTitle>
                  <CardDescription>
                    Click any time cell or date to inspect bookings or quick-block hours.
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setCalView((v) => (v === 'week' ? 'month' : 'week'))}
                  >
                    {calView === 'week' ? 'View Full Month' : 'View Current Week'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const today = new Date().toISOString().slice(0, 10)
                      setCalSelectedDate(today)
                      setCalMonth(today.slice(0, 7))
                    }}
                  >
                    Today
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => {
                      if (calView === 'month') {
                        setCalMonth((m) => shiftMonth(m, -1))
                      } else {
                        const prev = addDays(calSelectedDate, -7)
                        setCalSelectedDate(prev)
                        setCalMonth(prev.slice(0, 7))
                      }
                    }}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => {
                      if (calView === 'month') {
                        setCalMonth((m) => shiftMonth(m, 1))
                      } else {
                        const next = addDays(calSelectedDate, 7)
                        setCalSelectedDate(next)
                        setCalMonth(next.slice(0, 7))
                      }
                    }}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="space-y-2">
                {calView === 'week' ? (
                  <div className="overflow-x-auto">
                    <div className="min-w-[680px]">
                      {/* Day Headers */}
                      <div className="grid grid-cols-8 border-b border-zinc-200 pb-2 text-center">
                        <div className="text-[11px] font-mono text-zinc-400 self-end">Time</div>
                        {weekDates.map((dateStr, idx) => {
                          const dayKey = WEEKDAY_KEYS[idx]
                          const isClosedWeekly =
                            settings.availability.weeklyHours[dayKey]?.enabled === false ||
                            (settings.availability.blockWeekends && (idx === 0 || idx === 6))
                          const selected = dateStr === calSelectedDate
                          return (
                            <button
                              key={dateStr}
                              type="button"
                              onClick={() => setCalSelectedDate(dateStr)}
                              className={`mx-0.5 rounded-xl py-1.5 text-center transition-all cursor-pointer ${
                                selected
                                  ? 'bg-[#121212] text-lime-300'
                                  : isClosedWeekly
                                    ? 'bg-red-50/70 text-red-700'
                                    : 'hover:bg-zinc-100 text-zinc-900'
                              }`}
                            >
                              <div className="text-[10px] font-mono uppercase">{WEEKDAY_SHORT[idx]}</div>
                              <div className="text-sm font-bold">{Number(dateStr.slice(8, 10))}</div>
                            </button>
                          )
                        })}
                      </div>

                      {/* Hourly Time Grid */}
                      <div className="divide-y divide-zinc-100">
                        {WEEK_HOURS.map((hour) => {
                          const hourLabel = `${String(hour).padStart(2, '0')}:00`
                          const nextHourLabel = `${String(hour + 1).padStart(2, '0')}:00`
                          return (
                            <div key={hour} className="grid grid-cols-8 min-h-12">
                              <div className="pr-2 py-2 text-right text-[11px] font-mono text-zinc-400">
                                {hourLabel}
                              </div>
                              {weekDates.map((dateStr, idx) => {
                                const dayKey = WEEKDAY_KEYS[idx]
                                const isClosedWeekly =
                                  settings.availability.weeklyHours[dayKey]?.enabled === false ||
                                  (settings.availability.blockWeekends && (idx === 0 || idx === 6))
                                const hourBookings = docs.filter(
                                  (d) =>
                                    d.scheduledDate === dateStr &&
                                    d.status !== 'cancelled' &&
                                    d.startTime.startsWith(`${String(hour).padStart(2, '0')}:`),
                                )
                                const isBlocked = settings.blackouts.some((b) => {
                                  if (b.active === false) return false
                                  if (b.type === 'full_day') return b.startDate === dateStr
                                  if (b.type === 'date_range') {
                                    return dateStr >= b.startDate && dateStr <= (b.endDate || b.startDate)
                                  }
                                  if (b.type === 'time_range' && b.startDate === dateStr) {
                                    return hourLabel >= (b.startTime || '') && hourLabel < (b.endTime || '')
                                  }
                                  return false
                                })

                                return (
                                  <div
                                    key={`${dateStr}-${hour}`}
                                    onClick={() => {
                                      setCalSelectedDate(dateStr)
                                      setQuickBlockStart(hourLabel)
                                      setQuickBlockEnd(nextHourLabel)
                                    }}
                                    className={`border-l border-zinc-100 p-1 transition-colors cursor-pointer ${
                                      isBlocked || isClosedWeekly
                                        ? 'bg-red-50/50 hover:bg-red-50'
                                        : 'hover:bg-orange-50/40'
                                    }`}
                                  >
                                    {hourBookings.map((b) => (
                                      <button
                                        key={b.id}
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation()
                                          setSelectedBooking(b)
                                          setRescheduleDate(b.scheduledDate)
                                          setRescheduleTime(b.startTime)
                                        }}
                                        className={`w-full rounded-lg px-1.5 py-1 text-left text-[10px] font-semibold leading-tight shadow-xs cursor-pointer ${
                                          b.track === 'business'
                                            ? 'bg-[#FF6A13] text-white'
                                            : 'bg-zinc-900 text-lime-300'
                                        }`}
                                      >
                                        <div className="truncate">{b.customerName || b.sessionTitle}</div>
                                        <div className="opacity-80">{b.startTime} · {b.durationMinutes}m</div>
                                      </button>
                                    ))}
                                  </div>
                                )
                              })}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-mono text-zinc-400">
                      {WEEKDAY_SHORT.map((d) => (
                        <div key={d}>{d}</div>
                      ))}
                    </div>
                    <div className="grid grid-cols-7 gap-1.5">
                      {monthDays.map((dateStr, idx) => {
                        if (!dateStr) return <div key={`b-${idx}`} />
                        const dayBookings = docs.filter(
                          (d) => d.scheduledDate === dateStr && d.status !== 'cancelled',
                        )
                        const hasBlock = settings.blackouts.some(
                          (b) =>
                            b.active !== false &&
                            (b.type === 'date_range'
                              ? dateStr >= b.startDate && dateStr <= (b.endDate || b.startDate)
                              : b.startDate === dateStr),
                        )
                        const selected = dateStr === calSelectedDate
                        return (
                          <button
                            key={dateStr}
                            type="button"
                            onClick={() => setCalSelectedDate(dateStr)}
                            className={`flex h-16 flex-col items-start justify-between rounded-xl border p-1.5 text-left transition-all cursor-pointer ${
                              selected
                                ? 'border-[#FF6A13] bg-orange-50/70 ring-2 ring-[#FF6A13]/20'
                                : 'border-zinc-200 bg-white hover:border-zinc-400'
                            }`}
                          >
                            <span className="text-xs font-semibold text-zinc-900">{Number(dateStr.slice(8, 10))}</span>
                            <div className="flex flex-wrap gap-1">
                              {dayBookings.length > 0 && (
                                <span className="rounded bg-zinc-900 px-1.5 py-0.5 text-[10px] font-semibold text-lime-300">
                                  {dayBookings.length}
                                </span>
                              )}
                              {hasBlock && (
                                <span className="rounded bg-red-100 px-1 py-0.5 text-[10px] font-semibold text-red-700">
                                  Blk
                                </span>
                              )}
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            <div className="lg:col-span-4 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{calSelectedDate}</CardTitle>
                <CardDescription>
                  {selectedDayBookings.length} sessions · {selectedDayBlackouts.length} active blocks
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {selectedDayBookings.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between rounded-xl border border-zinc-200 p-3"
                  >
                    <div>
                      <p className="text-xs font-mono font-semibold text-[#FF6A13]">
                        {b.startTime || '—'} – {b.endTime || '—'}
                      </p>
                      <p className="text-sm font-medium text-zinc-950">
                        {b.customerName || b.sessionTitle}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {b.track === 'business' ? `Business (${b.companyName})` : '1:1 Individual'} · {b.durationMinutes}m
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedBooking(b)
                        setRescheduleDate(b.scheduledDate)
                        setRescheduleTime(b.startTime)
                      }}
                    >
                      Manage
                    </Button>
                  </div>
                ))}

                {selectedDayBlackouts.map((blk, idx) => (
                  <div
                    key={`${blk.startDate}-${idx}`}
                    className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50/70 p-3 text-xs text-red-800"
                  >
                    <div>
                      <p className="font-semibold">{blk.title}</p>
                      <p>{blk.type === 'time_range' ? `${blk.startTime} – ${blk.endTime}` : 'Full day blocked'}</p>
                    </div>
                    <Ban className="h-4 w-4" />
                  </div>
                ))}

                <div className="space-y-3 border-t border-zinc-200 pt-3">
                  <Label className="text-xs font-semibold">Quick Block {calSelectedDate}</Label>
                  <Input
                    placeholder="Reason (e.g. Travel / Studio Shoot)"
                    value={quickBlockTitle}
                    onChange={(e) => setQuickBlockTitle(e.target.value)}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Input type="time" value={quickBlockStart} onChange={(e) => setQuickBlockStart(e.target.value)} />
                    <Input type="time" value={quickBlockEnd} onChange={(e) => setQuickBlockEnd(e.target.value)} />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      disabled={savingSettings}
                      onClick={() => void handleQuickBlock('full_day')}
                    >
                      Block Full Day
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={savingSettings}
                      onClick={() => void handleQuickBlock('time_range')}
                    >
                      Block Time Range
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          </div>
        </TabsContent>

        {/* TAB 3: BOOKINGS LIST & INTAKE INSPECTOR */}
        <TabsContent value="bookings" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {['All', 'individual', 'business'].map((t) => (
                <Button
                  key={t}
                  type="button"
                  size="sm"
                  variant={trackFilter === t ? 'brand' : 'outline'}
                  onClick={() => setTrackFilter(t)}
                >
                  {t === 'All' ? 'All Tracks' : t === 'business' ? 'Business' : '1:1 Individual'}
                </Button>
              ))}
              {['All', 'confirmed', 'rescheduled', 'completed', 'cancelled', 'pending_hold'].map((st) => (
                <Button
                  key={st}
                  type="button"
                  size="sm"
                  variant={statusFilter === st ? 'default' : 'outline'}
                  onClick={() => setStatusFilter(st)}
                >
                  {st}
                </Button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
              <Input
                placeholder="Search client, ref, company…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ref & Client</TableHead>
                  <TableHead>Track</TableHead>
                  <TableHead>Slot</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredBookings.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center text-sm text-zinc-500">
                      No matching bookings found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredBookings.map((doc) => (
                    <TableRow key={doc.id}>
                      <TableCell>
                        <p className="font-mono text-xs font-semibold text-[#FF6A13]">
                          {doc.bookingReference || doc.razorpayOrderId}
                        </p>
                        <p className="font-medium text-zinc-950">{doc.customerName || doc.sessionTitle}</p>
                        <p className="text-xs text-zinc-500">
                          {doc.customerEmail} {doc.companyName ? `· ${doc.companyName}` : ''}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {doc.track === 'business' ? 'Business' : 'Individual'} · {doc.durationMinutes}m
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs">
                        {doc.scheduledDate ? `${doc.scheduledDate} ${doc.startTime}` : 'Unscheduled'}
                      </TableCell>
                      <TableCell className="font-semibold">{formatRupees(doc.priceInRupees)}</TableCell>
                      <TableCell>
                        <Badge variant={statusBadgeVariant(doc.status)}>{doc.status}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedBooking(doc)
                            setRescheduleDate(doc.scheduledDate)
                            setRescheduleTime(doc.startTime)
                          }}
                        >
                          Inspect
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        {/* TAB 4: AVAILABILITY, PRICING & BLACKOUTS */}
        <TabsContent value="rules" className="space-y-6">
          <div className="flex justify-end">
            <Button type="button" variant="brand" disabled={savingSettings} onClick={() => void persistSettings(settings)}>
              <Save className="h-4 w-4" />
              {savingSettings ? 'Saving…' : 'Save Availability & Pricing'}
            </Button>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Individual Durations & Pricing */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <User className="h-4 w-4" /> 1:1 Individual Durations & Pricing
                  </CardTitle>
                  <CardDescription>Visitors can choose any enabled duration and pay accordingly.</CardDescription>
                </div>
                <Switch
                  checked={settings.tracks.individual.enabled}
                  onCheckedChange={(enabled) =>
                    setSettings((s) => ({
                      ...s,
                      tracks: { ...s.tracks, individual: { ...s.tracks.individual, enabled } },
                    }))
                  }
                />
              </CardHeader>
              <CardContent className="space-y-3">
                {settings.tracks.individual.durations.map((tier, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center rounded-xl border border-zinc-200 p-2.5">
                    <Input
                      type="number"
                      className="col-span-2"
                      value={tier.minutes}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          tracks: {
                            ...s.tracks,
                            individual: {
                              ...s.tracks.individual,
                              durations: s.tracks.individual.durations.map((d, i) =>
                                i === idx ? { ...d, minutes: Number(e.target.value) || 15 } : d,
                              ),
                            },
                          },
                        }))
                      }
                    />
                    <Input
                      className="col-span-5"
                      value={tier.label}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          tracks: {
                            ...s.tracks,
                            individual: {
                              ...s.tracks.individual,
                              durations: s.tracks.individual.durations.map((d, i) =>
                                i === idx ? { ...d, label: e.target.value } : d,
                              ),
                            },
                          },
                        }))
                      }
                    />
                    <Input
                      type="number"
                      className="col-span-3"
                      value={tier.priceInRupees}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          tracks: {
                            ...s.tracks,
                            individual: {
                              ...s.tracks.individual,
                              durations: s.tracks.individual.durations.map((d, i) =>
                                i === idx ? { ...d, priceInRupees: Number(e.target.value) || 100 } : d,
                              ),
                            },
                          },
                        }))
                      }
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="col-span-2 text-red-600"
                      onClick={() =>
                        setSettings((s) => ({
                          ...s,
                          tracks: {
                            ...s.tracks,
                            individual: {
                              ...s.tracks.individual,
                              durations: s.tracks.individual.durations.filter((_, i) => i !== idx),
                            },
                          },
                        }))
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setSettings((s) => ({
                      ...s,
                      tracks: {
                        ...s.tracks,
                        individual: {
                          ...s.tracks.individual,
                          durations: [
                            ...s.tracks.individual.durations,
                            { minutes: 45, label: '45 min · Custom', priceInRupees: 899, enabled: true },
                          ],
                        },
                      },
                    }))
                  }
                >
                  <Plus className="h-3.5 w-3.5" /> Add Duration Tier
                </Button>
              </CardContent>
            </Card>

            {/* Business Track Settings */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <BriefcaseBusiness className="h-4 w-4" /> Business Strategy Track
                  </CardTitle>
                  <CardDescription>Fixed slot length (default 120 min / 2 hours) & business fee.</CardDescription>
                </div>
                <Switch
                  checked={settings.tracks.business.enabled}
                  onCheckedChange={(enabled) =>
                    setSettings((s) => ({
                      ...s,
                      tracks: { ...s.tracks, business: { ...s.tracks.business, enabled } },
                    }))
                  }
                />
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> Fixed Duration (minutes)</Label>
                    <Input
                      type="number"
                      value={settings.tracks.business.durationMinutes}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          tracks: {
                            ...s.tracks,
                            business: { ...s.tracks.business, durationMinutes: Number(e.target.value) || 120 },
                          },
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="flex items-center gap-1.5"><IndianRupee className="h-3.5 w-3.5" /> Business Price (₹)</Label>
                    <Input
                      type="number"
                      value={settings.tracks.business.priceInRupees}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          tracks: {
                            ...s.tracks,
                            business: { ...s.tracks.business, priceInRupees: Number(e.target.value) || 0 },
                          },
                        }))
                      }
                    />
                  </div>
                </div>
                <div className="space-y-2.5 rounded-xl border border-zinc-200 bg-zinc-50/70 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <Switch
                        checked={settings.tracks.business.restrictHours}
                        onCheckedChange={(restrictHours) =>
                          setSettings((s) => ({
                            ...s,
                            tracks: { ...s.tracks, business: { ...s.tracks.business, restrictHours } },
                          }))
                        }
                      />
                      Dedicated Business Hours
                    </label>
                    <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <Switch
                        checked={settings.tracks.business.businessWeekdaysOnly}
                        onCheckedChange={(businessWeekdaysOnly) =>
                          setSettings((s) => ({
                            ...s,
                            tracks: {
                              ...s.tracks,
                              business: { ...s.tracks.business, businessWeekdaysOnly },
                            },
                          }))
                        }
                      />
                      Mon–Fri Only
                    </label>
                  </div>
                  {settings.tracks.business.restrictHours && (
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        type="time"
                        value={settings.tracks.business.businessStartTime}
                        onChange={(e) =>
                          setSettings((s) => ({
                            ...s,
                            tracks: {
                              ...s.tracks,
                              business: { ...s.tracks.business, businessStartTime: e.target.value },
                            },
                          }))
                        }
                      />
                      <Input
                        type="time"
                        value={settings.tracks.business.businessEndTime}
                        onChange={(e) =>
                          setSettings((s) => ({
                            ...s,
                            tracks: {
                              ...s.tracks,
                              business: { ...s.tracks.business, businessEndTime: e.target.value },
                            },
                          }))
                        }
                      />
                    </div>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label>Track Title</Label>
                  <Input
                    value={settings.tracks.business.label}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        tracks: { ...s.tracks, business: { ...s.tracks.business, label: e.target.value } },
                      }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Description</Label>
                  <Textarea
                    rows={2}
                    value={settings.tracks.business.description}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        tracks: { ...s.tracks, business: { ...s.tracks.business, description: e.target.value } },
                      }))
                    }
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Weekly Hours & Engine Guardrails */}
          <Card>
            <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">Weekly Schedule, Buffers & Weekend Lock</CardTitle>
                <CardDescription>Configure working hours, breaks, buffers, notice hours, and weekends.</CardDescription>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <Switch
                  checked={settings.availability.blockWeekends}
                  onCheckedChange={(blockWeekends) =>
                    setSettings((s) => ({
                      ...s,
                      availability: { ...s.availability, blockWeekends },
                    }))
                  }
                />
                Block All Weekends (Sat & Sun)
              </label>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-5">
                <div className="space-y-1">
                  <Label className="text-xs">Buffer Before (min)</Label>
                  <Input
                    type="number"
                    value={settings.availability.bufferBeforeMinutes}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        availability: { ...s.availability, bufferBeforeMinutes: Number(e.target.value) || 0 },
                      }))
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Buffer After (min)</Label>
                  <Input
                    type="number"
                    value={settings.availability.bufferAfterMinutes}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        availability: { ...s.availability, bufferAfterMinutes: Number(e.target.value) || 0 },
                      }))
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Min Notice (hours)</Label>
                  <Input
                    type="number"
                    value={settings.availability.minNoticeHours}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        availability: { ...s.availability, minNoticeHours: Number(e.target.value) || 0 },
                      }))
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Max Advance (days)</Label>
                  <Input
                    type="number"
                    value={settings.availability.maxAdvanceDays}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        availability: { ...s.availability, maxAdvanceDays: Number(e.target.value) || 30 },
                      }))
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Max Bookings / Day</Label>
                  <Input
                    type="number"
                    value={settings.availability.maxBookingsPerDay}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        availability: { ...s.availability, maxBookingsPerDay: Number(e.target.value) || 6 },
                      }))
                    }
                  />
                </div>
              </div>

              <div className="space-y-2">
                {DAY_LABELS.map(({ key, label }) => {
                  const day = settings.availability.weeklyHours[key]
                  return (
                    <div key={key} className="grid grid-cols-12 items-center gap-2 rounded-xl border border-zinc-200 p-2.5">
                      <label className="col-span-3 flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <Switch
                          checked={day.enabled}
                          onCheckedChange={(enabled) =>
                            setSettings((s) => ({
                              ...s,
                              availability: {
                                ...s.availability,
                                weeklyHours: { ...s.availability.weeklyHours, [key]: { ...day, enabled } },
                              },
                            }))
                          }
                        />
                        {label}
                      </label>
                      <Input
                        type="time"
                        className="col-span-2"
                        value={day.startTime}
                        onChange={(e) =>
                          setSettings((s) => ({
                            ...s,
                            availability: {
                              ...s.availability,
                              weeklyHours: { ...s.availability.weeklyHours, [key]: { ...day, startTime: e.target.value } },
                            },
                          }))
                        }
                      />
                      <Input
                        type="time"
                        className="col-span-2"
                        value={day.endTime}
                        onChange={(e) =>
                          setSettings((s) => ({
                            ...s,
                            availability: {
                              ...s.availability,
                              weeklyHours: { ...s.availability.weeklyHours, [key]: { ...day, endTime: e.target.value } },
                            },
                          }))
                        }
                      />
                      <Input
                        type="time"
                        className="col-span-2"
                        title="Break Start"
                        value={day.breakStart ?? ''}
                        onChange={(e) =>
                          setSettings((s) => ({
                            ...s,
                            availability: {
                              ...s.availability,
                              weeklyHours: { ...s.availability.weeklyHours, [key]: { ...day, breakStart: e.target.value } },
                            },
                          }))
                        }
                      />
                      <Input
                        type="time"
                        className="col-span-3"
                        title="Break End"
                        value={day.breakEnd ?? ''}
                        onChange={(e) =>
                          setSettings((s) => ({
                            ...s,
                            availability: {
                              ...s.availability,
                              weeklyHours: { ...s.availability.weeklyHours, [key]: { ...day, breakEnd: e.target.value } },
                            },
                          }))
                        }
                      />
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>

          {/* Blackouts List */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">Blocked Dates & Time Ranges ({settings.blackouts.length})</CardTitle>
                <CardDescription>Block specific days, vacations, or time windows.</CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setSettings((s) => ({
                    ...s,
                    blackouts: [
                      {
                        title: 'Blocked Window',
                        type: 'full_day',
                        startDate: new Date().toISOString().slice(0, 10),
                        active: true,
                      },
                      ...s.blackouts,
                    ],
                  }))
                }
              >
                <Plus className="h-3.5 w-3.5" /> Add Blackout
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {settings.blackouts.map((b, idx) => (
                <div key={idx} className="grid gap-2 sm:grid-cols-12 items-center rounded-xl border border-zinc-200 p-3">
                  <Input
                    className="sm:col-span-3"
                    value={b.title}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        blackouts: s.blackouts.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)),
                      }))
                    }
                  />
                  <Select
                    value={b.type}
                    onValueChange={(type: BlackoutRule['type']) =>
                      setSettings((s) => ({
                        ...s,
                        blackouts: s.blackouts.map((x, i) => (i === idx ? { ...x, type } : x)),
                      }))
                    }
                  >
                    <SelectTrigger className="sm:col-span-2"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="full_day">Full Day</SelectItem>
                      <SelectItem value="time_range">Time Range</SelectItem>
                      <SelectItem value="date_range">Date Range</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    type="date"
                    className="sm:col-span-2"
                    value={b.startDate}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        blackouts: s.blackouts.map((x, i) => (i === idx ? { ...x, startDate: e.target.value } : x)),
                      }))
                    }
                  />
                  {b.type === 'date_range' ? (
                    <Input
                      type="date"
                      className="sm:col-span-3"
                      value={b.endDate ?? b.startDate}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          blackouts: s.blackouts.map((x, i) => (i === idx ? { ...x, endDate: e.target.value } : x)),
                        }))
                      }
                    />
                  ) : b.type === 'time_range' ? (
                    <div className="sm:col-span-3 grid grid-cols-2 gap-1.5">
                      <Input
                        type="time"
                        value={b.startTime ?? '14:00'}
                        onChange={(e) =>
                          setSettings((s) => ({
                            ...s,
                            blackouts: s.blackouts.map((x, i) => (i === idx ? { ...x, startTime: e.target.value } : x)),
                          }))
                        }
                      />
                      <Input
                        type="time"
                        value={b.endTime ?? '16:00'}
                        onChange={(e) =>
                          setSettings((s) => ({
                            ...s,
                            blackouts: s.blackouts.map((x, i) => (i === idx ? { ...x, endTime: e.target.value } : x)),
                          }))
                        }
                      />
                    </div>
                  ) : (
                    <div className="sm:col-span-3 text-xs text-zinc-400">Entire day blocked</div>
                  )}
                  <div className="sm:col-span-2 flex items-center justify-end gap-2">
                    <Switch
                      checked={b.active !== false}
                      onCheckedChange={(active) =>
                        setSettings((s) => ({
                          ...s,
                          blackouts: s.blackouts.map((x, i) => (i === idx ? { ...x, active } : x)),
                        }))
                      }
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-red-600"
                      onClick={() =>
                        setSettings((s) => ({
                          ...s,
                          blackouts: s.blackouts.filter((_, i) => i !== idx),
                        }))
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 5: FORMS & NOTIFICATIONS */}
        <TabsContent value="notifications" className="space-y-6">
          <div className="flex justify-end">
            <Button type="button" variant="brand" disabled={savingSettings} onClick={() => void persistSettings(settings)}>
              <Save className="h-4 w-4" />
              {savingSettings ? 'Saving…' : 'Save Forms & Notifications'}
            </Button>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Email & Meeting Link Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <label className="flex items-center justify-between text-xs font-semibold cursor-pointer">
                  <span>Enable Email Confirmations</span>
                  <Switch
                    checked={settings.notifications.emailEnabled}
                    onCheckedChange={(emailEnabled) =>
                      setSettings((s) => ({
                        ...s,
                        notifications: { ...s.notifications, emailEnabled },
                      }))
                    }
                  />
                </label>
                <div className="space-y-1">
                  <Label className="text-xs">Default Meeting Link (Google Meet / Zoom)</Label>
                  <Input
                    value={settings.notifications.defaultMeetingLink}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        notifications: { ...s.notifications, defaultMeetingLink: e.target.value },
                      }))
                    }
                  />
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Admin Notification Email</Label>
                    <Input
                      value={settings.notifications.adminEmail}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          notifications: { ...s.notifications, adminEmail: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Reply-To Email</Label>
                    <Input
                      value={settings.notifications.replyTo}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          notifications: { ...s.notifications, replyTo: e.target.value },
                        }))
                      }
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Email Subject Template</Label>
                  <Input
                    value={settings.notifications.emailSubjectTemplate}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        notifications: { ...s.notifications, emailSubjectTemplate: e.target.value },
                      }))
                    }
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <MessageCircle className="h-4 w-4" /> WhatsApp Notification Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <label className="flex items-center justify-between text-xs font-semibold cursor-pointer">
                  <span>Enable WhatsApp Notifications</span>
                  <Switch
                    checked={settings.notifications.whatsappEnabled}
                    onCheckedChange={(whatsappEnabled) =>
                      setSettings((s) => ({
                        ...s,
                        notifications: { ...s.notifications, whatsappEnabled },
                      }))
                    }
                  />
                </label>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Host WhatsApp Number</Label>
                    <Input
                      placeholder="+91 9876543210"
                      value={settings.notifications.adminWhatsapp}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          notifications: { ...s.notifications, adminWhatsapp: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">WhatsApp Webhook URL (optional)</Label>
                    <Input
                      placeholder="https://..."
                      value={settings.notifications.whatsappWebhookUrl}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          notifications: { ...s.notifications, whatsappWebhookUrl: e.target.value },
                        }))
                      }
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">WhatsApp Message Template</Label>
                  <Textarea
                    rows={3}
                    value={settings.notifications.whatsappTemplate}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        notifications: { ...s.notifications, whatsappTemplate: e.target.value },
                      }))
                    }
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Custom Form Questions for Individual & Business */}
          {(['individual', 'business'] as const).map((trk) => {
            const cfg = settings.tracks[trk]
            return (
              <Card key={trk}>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-base">
                      {trk === 'business' ? 'Business' : '1:1 Individual'} Custom Intake Questions ({cfg.customQuestions.length})
                    </CardTitle>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const nextQ: CustomQuestion = {
                        key: `q_${Date.now().toString(36)}`,
                        label: 'Additional Question',
                        type: 'text',
                        required: false,
                        placeholder: '',
                      }
                      setSettings((s) => ({
                        ...s,
                        tracks: {
                          ...s.tracks,
                          [trk]: { ...cfg, customQuestions: [...cfg.customQuestions, nextQ] },
                        },
                      }))
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Question
                  </Button>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {cfg.customQuestions.map((q, idx) => (
                    <div key={q.key} className="grid gap-2 sm:grid-cols-12 items-center rounded-xl border border-zinc-200 p-2.5">
                      <Input
                        className="sm:col-span-5"
                        placeholder="Question label"
                        value={q.label}
                        onChange={(e) =>
                          setSettings((s) => ({
                            ...s,
                            tracks: {
                              ...s.tracks,
                              [trk]: {
                                ...cfg,
                                customQuestions: cfg.customQuestions.map((x, i) =>
                                  i === idx ? { ...x, label: e.target.value } : x,
                                ),
                              },
                            },
                          }))
                        }
                      />
                      <Select
                        value={q.type}
                        onValueChange={(type: CustomQuestion['type']) =>
                          setSettings((s) => ({
                            ...s,
                            tracks: {
                              ...s.tracks,
                              [trk]: {
                                ...cfg,
                                customQuestions: cfg.customQuestions.map((x, i) =>
                                  i === idx ? { ...x, type } : x,
                                ),
                              },
                            },
                          }))
                        }
                      >
                        <SelectTrigger className="sm:col-span-3"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="text">Short Text</SelectItem>
                          <SelectItem value="textarea">Long Text</SelectItem>
                          <SelectItem value="url">URL</SelectItem>
                        </SelectContent>
                      </Select>
                      <label className="sm:col-span-2 flex items-center gap-1.5 text-xs">
                        <Switch
                          checked={q.required}
                          onCheckedChange={(required) =>
                            setSettings((s) => ({
                              ...s,
                              tracks: {
                                ...s.tracks,
                                [trk]: {
                                  ...cfg,
                                  customQuestions: cfg.customQuestions.map((x, i) =>
                                    i === idx ? { ...x, required } : x,
                                  ),
                                },
                              },
                            }))
                          }
                        />
                        Req
                      </label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="sm:col-span-2 text-red-600"
                        onClick={() =>
                          setSettings((s) => ({
                            ...s,
                            tracks: {
                              ...s.tracks,
                              [trk]: {
                                ...cfg,
                                customQuestions: cfg.customQuestions.filter((_, i) => i !== idx),
                              },
                            },
                          }))
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )
          })}
        </TabsContent>
      </Tabs>

      {/* Booking Inspector & Manager Modal */}
      <Dialog open={Boolean(selectedBooking)} onOpenChange={(o) => !o && setSelectedBooking(null)}>
        <DialogContent className="max-w-2xl">
          {selectedBooking && (
            <>
              <DialogHeader>
                <DialogTitle>
                  {selectedBooking.bookingReference || selectedBooking.sessionTitle} ·{' '}
                  {selectedBooking.customerName || 'Guest'}
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-5 text-sm">
                <div className="grid gap-3 rounded-xl bg-zinc-50 p-4 sm:grid-cols-2 border border-zinc-200">
                  <div>
                    <p className="text-xs text-zinc-500">Client Contact</p>
                    <p className="font-semibold">{selectedBooking.customerName || '—'}</p>
                    <p className="text-xs">{selectedBooking.customerEmail}</p>
                    <p className="text-xs">{selectedBooking.customerPhone}</p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500">Session & Payment</p>
                    <p className="font-semibold">
                      {selectedBooking.track === 'business' ? 'Business Strategy' : '1:1 Individual'} ·{' '}
                      {selectedBooking.durationMinutes} min · {formatRupees(selectedBooking.priceInRupees)}
                    </p>
                    <p className="text-xs font-mono text-zinc-500">
                      {selectedBooking.scheduledDate} {selectedBooking.startTime}–{selectedBooking.endTime}
                    </p>
                  </div>
                  {selectedBooking.companyName && (
                    <div className="sm:col-span-2 border-t border-zinc-200 pt-2">
                      <p className="text-xs text-zinc-500">Company</p>
                      <p className="font-medium">
                        {selectedBooking.companyName}{' '}
                        {selectedBooking.websiteUrl && (
                          <a href={selectedBooking.websiteUrl} target="_blank" rel="noreferrer" className="text-[#FF6A13] underline ml-1 inline-flex items-center gap-1">
                            Website <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </p>
                    </div>
                  )}
                </div>

                {Object.keys(selectedBooking.intakeData).length > 0 && (
                  <div className="space-y-1.5 rounded-xl border border-zinc-200 p-3.5">
                    <Label className="text-xs font-semibold">Intake Form Answers</Label>
                    <pre className="whitespace-pre-wrap text-xs text-zinc-700 font-sans">
                      {JSON.stringify(selectedBooking.intakeData, null, 2)}
                    </pre>
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Meeting Link</Label>
                    <Input
                      value={selectedBooking.meetingLink}
                      onChange={(e) =>
                        setSelectedBooking((b) => (b ? { ...b, meetingLink: e.target.value } : null))
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Status</Label>
                    <Select
                      value={selectedBooking.status}
                      onValueChange={(status) =>
                        void handleUpdateBookingFields({ status })
                      }
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="confirmed">Confirmed</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                        <SelectItem value="rescheduled">Rescheduled</SelectItem>
                        <SelectItem value="cancelled">Cancelled</SelectItem>
                        <SelectItem value="no_show">No Show</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">Manager Notes</Label>
                  <Textarea
                    rows={2}
                    value={selectedBooking.managerNotes}
                    onChange={(e) =>
                      setSelectedBooking((b) => (b ? { ...b, managerNotes: e.target.value } : null))
                    }
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="brand"
                    size="sm"
                    disabled={actionBusy}
                    onClick={() =>
                      void handleUpdateBookingFields({
                        meetingLink: selectedBooking.meetingLink,
                        managerNotes: selectedBooking.managerNotes,
                      })
                    }
                  >
                    Save Notes & Link
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={actionBusy}
                    onClick={() => void handleResendNotifications(selectedBooking.id)}
                  >
                    <Send className="h-3.5 w-3.5" /> Resend Email & WhatsApp
                  </Button>
                </div>

                <div className="border-t border-zinc-200 pt-3 space-y-2">
                  <Label className="text-xs font-semibold">Reschedule / Cancel</Label>
                  <div className="flex flex-wrap items-center gap-2">
                    <Input type="date" className="w-40" value={rescheduleDate} onChange={(e) => setRescheduleDate(e.target.value)} />
                    <Input type="time" className="w-32" value={rescheduleTime} onChange={(e) => setRescheduleTime(e.target.value)} />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={actionBusy}
                      onClick={() => void handleRescheduleOrCancel('reschedule')}
                    >
                      Reschedule
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      disabled={actionBusy}
                      onClick={() => void handleRescheduleOrCancel('cancel')}
                    >
                      Cancel Booking
                    </Button>
                  </div>
                </div>

                {selectedBooking.notificationLog.length > 0 && (
                  <div className="border-t border-zinc-200 pt-3 space-y-1.5">
                    <Label className="text-xs font-semibold">Notification Log</Label>
                    <div className="max-h-32 overflow-y-auto space-y-1 text-xs">
                      {selectedBooking.notificationLog.map((entry, idx) => (
                        <div key={idx} className="flex items-center justify-between rounded bg-zinc-50 px-2.5 py-1.5">
                          <span className="font-mono uppercase">{entry.channel} · {entry.status}</span>
                          <span className="truncate max-w-xs text-zinc-500">{entry.detail}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
