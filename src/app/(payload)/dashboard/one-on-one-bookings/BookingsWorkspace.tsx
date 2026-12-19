'use client'

import React, { useMemo, useState } from 'react'
import { ReceiptIndianRupee, Search } from 'lucide-react'
import { toast } from 'sonner'
import { saveCollectionDoc } from '../_lib/api'
import { Button } from '../_components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../_components/ui/card'
import { Badge } from '../_components/ui/badge'
import { Input } from '../_components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '../_components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../_components/ui/table'

export interface BookingDoc {
  id: string
  sessionSlug: string
  sessionTitle: string
  priceInRupees: number
  durationMinutes: number
  razorpayOrderId: string
  razorpayPaymentId: string
  calendarUrl?: string
  status: 'paid' | 'scheduled' | 'cancelled'
  createdAt: string
}

function formatRupees(n: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n)
}

export function BookingsWorkspace({ initialDocs }: { initialDocs: BookingDoc[] }) {
  const [docs, setDocs] = useState<BookingDoc[]>(initialDocs)
  const [statusFilter, setStatusFilter] = useState<'all' | BookingDoc['status']>('all')
  const [search, setSearch] = useState('')

  const stats = useMemo(() => {
    let paid = 0
    let scheduled = 0
    let cancelled = 0
    let revenue = 0
    for (const d of docs) {
      if (d.status === 'scheduled') scheduled += 1
      else if (d.status === 'cancelled') cancelled += 1
      else paid += 1
      if (d.status !== 'cancelled') revenue += d.priceInRupees
    }
    return { paid, scheduled, cancelled, revenue }
  }, [docs])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return docs.filter((d) => {
      if (statusFilter !== 'all' && d.status !== statusFilter) return false
      if (!q) return true
      return (
        d.sessionTitle.toLowerCase().includes(q) ||
        d.razorpayOrderId.toLowerCase().includes(q) ||
        d.razorpayPaymentId.toLowerCase().includes(q)
      )
    })
  }, [docs, statusFilter, search])

  const updateStatus = async (doc: BookingDoc, nextStatus: BookingDoc['status']) => {
    const prev = doc.status
    setDocs((list) => list.map((item) => (item.id === doc.id ? { ...item, status: nextStatus } : item)))
    try {
      await saveCollectionDoc('one-on-one-bookings', doc.id, { status: nextStatus })
      toast.success(`Booking marked as ${nextStatus}`)
    } catch {
      setDocs((list) => list.map((item) => (item.id === doc.id ? { ...item, status: prev } : item)))
      toast.error('Failed to update booking status')
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Verified Revenue</CardDescription>
            <CardTitle className="text-2xl">{formatRupees(stats.revenue)}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Paid (Awaiting Schedule)</CardDescription>
            <CardTitle className="text-2xl">{stats.paid}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Scheduled in Calendar</CardDescription>
            <CardTitle className="text-2xl">{stats.scheduled}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Cancelled</CardDescription>
            <CardTitle className="text-2xl">{stats.cancelled}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={statusFilter} onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}>
          <TabsList>
            <TabsTrigger value="all">All ({docs.length})</TabsTrigger>
            <TabsTrigger value="paid">Paid ({stats.paid})</TabsTrigger>
            <TabsTrigger value="scheduled">Scheduled ({stats.scheduled})</TabsTrigger>
            <TabsTrigger value="cancelled">Cancelled ({stats.cancelled})</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
          <Input
            placeholder="Search session or Razorpay ID…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <ReceiptIndianRupee className="h-10 w-10 text-zinc-300" />
            <p className="mt-3 text-sm font-medium text-zinc-900">No bookings match this filter</p>
            <p className="text-xs text-zinc-500">
              Verified Razorpay session payments are recorded here automatically.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Session</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Razorpay IDs</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Quick Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((doc) => (
                <TableRow key={doc.id}>
                  <TableCell>
                    <p className="font-medium text-zinc-950">{doc.sessionTitle}</p>
                    <p className="text-xs text-zinc-500">
                      {doc.durationMinutes} min · {new Date(doc.createdAt).toLocaleDateString('en-IN')}
                    </p>
                  </TableCell>
                  <TableCell className="font-semibold">{formatRupees(doc.priceInRupees)}</TableCell>
                  <TableCell className="font-mono text-[11px] text-zinc-500">
                    <div>{doc.razorpayOrderId}</div>
                    <div>{doc.razorpayPaymentId}</div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        doc.status === 'scheduled'
                          ? 'success'
                          : doc.status === 'cancelled'
                            ? 'destructive'
                            : 'warning'
                      }
                    >
                      {doc.status === 'paid'
                        ? 'Paid — awaiting time'
                        : doc.status === 'scheduled'
                          ? 'Scheduled'
                          : 'Cancelled'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right space-x-1.5">
                    {doc.status !== 'scheduled' && (
                      <Button type="button" size="sm" variant="outline" onClick={() => void updateStatus(doc, 'scheduled')}>
                        Mark Scheduled
                      </Button>
                    )}
                    {doc.status !== 'paid' && (
                      <Button type="button" size="sm" variant="ghost" onClick={() => void updateStatus(doc, 'paid')}>
                        Set Paid
                      </Button>
                    )}
                    {doc.status !== 'cancelled' && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="text-red-600"
                        onClick={() => void updateStatus(doc, 'cancelled')}
                      >
                        Cancel
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  )
}
