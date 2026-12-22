'use client'

import React, { useState } from 'react'
import { CalendarClock, CheckCircle2, GripVertical, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { deleteCollectionDoc, saveCollectionDoc, slugify } from '../_lib/api'
import { StringListEditor } from '../_components/RepeaterFields'
import { Button } from '../_components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../_components/ui/card'
import { Badge } from '../_components/ui/badge'
import { Input } from '../_components/ui/input'
import { Label } from '../_components/ui/label'
import { Textarea } from '../_components/ui/textarea'
import { Switch } from '../_components/ui/switch'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../_components/ui/dialog'

export interface SessionDoc {
  id: string
  slug: string
  title: string
  eyebrow: string
  description: string
  priceInRupees: number
  durationMinutes: number
  bestFor: string
  popular: boolean
  active: boolean
  sortOrder: number
  includes: string[]
  calendarUrl: string
}

const EMPTY_SESSION = (): Omit<SessionDoc, 'id'> => ({
  slug: '',
  title: '',
  eyebrow: 'Focused session',
  description: '',
  priceInRupees: 999,
  durationMinutes: 30,
  bestFor: '',
  popular: false,
  active: true,
  sortOrder: 0,
  includes: ['Live 1:1 discussion', 'Actionable next steps'],
  calendarUrl: '',
})

export function SessionsWorkspace({
  initialDocs,
  fallbackCalendarConfigured,
  openNewOnMount = false,
}: {
  initialDocs: SessionDoc[]
  fallbackCalendarConfigured: boolean
  openNewOnMount?: boolean
}) {
  const [docs, setDocs] = useState<SessionDoc[]>(() => [...initialDocs].sort((a, b) => a.sortOrder - b.sortOrder))
  const [dragId, setDragId] = useState<string | null>(null)
  const [dragOverId, setDragOverId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(openNewOnMount)
  const [form, setForm] = useState(EMPTY_SESSION)
  const [saving, setSaving] = useState(false)

  const handleDropReorder = async (targetId: string) => {
    setDragOverId(null)
    if (!dragId || dragId === targetId) {
      setDragId(null)
      return
    }
    const fromIdx = docs.findIndex((d) => d.id === dragId)
    const toIdx = docs.findIndex((d) => d.id === targetId)
    if (fromIdx === -1 || toIdx === -1) return

    const reordered = [...docs]
    const [moved] = reordered.splice(fromIdx, 1)
    reordered.splice(toIdx, 0, moved)
    const withOrder = reordered.map((d, i) => ({ ...d, sortOrder: i + 1 }))
    setDocs(withOrder)
    setDragId(null)

    try {
      await Promise.all(
        withOrder.map((d) => saveCollectionDoc('one-on-one-sessions', d.id, { sortOrder: d.sortOrder })),
      )
      toast.success('Session order saved')
    } catch {
      toast.error('Failed to save session order')
    }
  }

  const openCreate = () => {
    setEditingId(null)
    setForm({ ...EMPTY_SESSION(), sortOrder: docs.length + 1 })
    setDialogOpen(true)
  }

  const openEdit = (doc: SessionDoc) => {
    setEditingId(doc.id)
    setForm({ ...doc })
    setDialogOpen(true)
  }

  const toggleField = async (doc: SessionDoc, field: 'active' | 'popular', next: boolean) => {
    setDocs((prev) => prev.map((d) => (d.id === doc.id ? { ...d, [field]: next } : d)))
    try {
      await saveCollectionDoc('one-on-one-sessions', doc.id, { [field]: next })
      toast.success(`Updated ${doc.title}`)
    } catch {
      setDocs((prev) => prev.map((d) => (d.id === doc.id ? { ...d, [field]: !next } : d)))
      toast.error('Unable to update session')
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        ...form,
        slug: form.slug.trim() || slugify(form.title),
        includes: form.includes.filter(Boolean).map((text) => ({ text })),
      }
      const saved = await saveCollectionDoc<Record<string, unknown>>('one-on-one-sessions', editingId, payload)
      const normalized: SessionDoc = { ...form, id: String(saved.id), slug: String(saved.slug) }
      setDocs((prev) => {
        const next = editingId ? prev.map((d) => (d.id === editingId ? normalized : d)) : [...prev, normalized]
        return next.sort((a, b) => a.sortOrder - b.sortOrder)
      })
      setDialogOpen(false)
      toast.success(editingId ? 'Session tier updated' : 'Session tier created')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save session')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteCollectionDoc('one-on-one-sessions', id)
      setDocs((prev) => prev.filter((d) => d.id !== id))
      toast.success('Session tier deleted')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-zinc-500">
          {docs.filter((d) => d.active).length} active tiers · Prices enforced between ₹200 and ₹2,000
        </p>
        <Button type="button" variant="brand" size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Session Tier
        </Button>
      </div>

      {docs.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <CalendarClock className="h-10 w-10 text-zinc-300" />
            <p className="mt-3 text-sm font-medium text-zinc-900">No 1:1 sessions configured</p>
            <Button type="button" variant="brand" size="sm" className="mt-4" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Create Session Tier
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {docs.map((doc) => {
            return (
              <Card
                key={doc.id}
                draggable
                onDragStart={() => setDragId(doc.id)}
                onDragEnd={() => {
                  setDragId(null)
                  setDragOverId(null)
                }}
                onDragOver={(e) => {
                  e.preventDefault()
                  if (dragId && dragId !== doc.id) setDragOverId(doc.id)
                }}
                onDrop={() => void handleDropReorder(doc.id)}
                className={`flex flex-col justify-between transition-all cursor-grab active:cursor-grabbing select-none ${
                  !doc.active ? 'opacity-65' : ''
                } ${dragId === doc.id ? 'opacity-50 scale-[0.98]' : ''} ${
                  dragOverId === doc.id && dragId !== doc.id
                    ? 'ring-2 ring-[#FF6A13] border-[#FF6A13] bg-orange-50/50 scale-[1.01] shadow-md'
                    : ''
                }`}
              >
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-zinc-400">
                      <GripVertical className="h-3.5 w-3.5 text-zinc-400" />
                      #{doc.sortOrder} · {doc.durationMinutes} min
                    </span>
                    <div className="flex items-center gap-1.5">
                      {doc.popular && <Badge variant="brand">Most Booked</Badge>}
                      <Badge variant={doc.active ? 'success' : 'secondary'}>
                        {doc.active ? 'Active' : 'Hidden'}
                      </Badge>
                    </div>
                  </div>
                  <CardTitle className="pt-2 text-xl">{doc.title}</CardTitle>
                  <p className="text-2xl font-bold text-zinc-950">₹{doc.priceInRupees.toLocaleString('en-IN')}</p>
                  <CardDescription>{doc.description}</CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="flex items-center gap-2 rounded-lg bg-zinc-50 px-3 py-2 text-xs">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span className="text-zinc-700 truncate">
                      Connected to In-House Booking Engine
                    </span>
                  </div>

                  <div className="flex items-center justify-between border-t border-zinc-100 pt-3">
                    <div className="flex items-center gap-4">
                      <label className="flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                        <Switch checked={doc.active} onCheckedChange={(v) => void toggleField(doc, 'active', v)} />
                        Active
                      </label>
                      <label className="flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                        <Switch checked={doc.popular} onCheckedChange={(v) => void toggleField(doc, 'popular', v)} />
                        Popular
                      </label>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button type="button" variant="outline" size="sm" onClick={() => openEdit(doc)}>
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-red-600"
                        onClick={() => void handleDelete(doc.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingId ? `Edit Session: ${form.title}` : 'Create 1:1 Session Tier'}</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Title</Label>
                <Input
                  required
                  value={form.title}
                  onChange={(e) => {
                    const title = e.target.value
                    setForm((p) => ({ ...p, title, slug: editingId ? p.slug : slugify(title) }))
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Slug</Label>
                <Input
                  required
                  className="font-mono text-xs"
                  value={form.slug}
                  onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Price (₹200 – ₹2,000)</Label>
                <Input
                  type="number"
                  min={200}
                  max={2000}
                  step={1}
                  required
                  value={form.priceInRupees}
                  onChange={(e) => setForm((p) => ({ ...p, priceInRupees: Number(e.target.value) || 200 }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Duration (15 – 120 min)</Label>
                <Input
                  type="number"
                  min={15}
                  max={120}
                  step={5}
                  required
                  value={form.durationMinutes}
                  onChange={(e) => setForm((p) => ({ ...p, durationMinutes: Number(e.target.value) || 15 }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Sort Order</Label>
                <Input
                  type="number"
                  value={form.sortOrder}
                  onChange={(e) => setForm((p) => ({ ...p, sortOrder: Number(e.target.value) || 0 }))}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Eyebrow</Label>
                <Input value={form.eyebrow} onChange={(e) => setForm((p) => ({ ...p, eyebrow: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Best For</Label>
                <Input required value={form.bestFor} onChange={(e) => setForm((p) => ({ ...p, bestFor: e.target.value }))} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea required rows={2} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
            </div>

            <div className="space-y-1.5">
              <Label>Optional Custom Session Link</Label>
              <Input
                placeholder="/one-on-one-session"
                value={form.calendarUrl}
                onChange={(e) => setForm((p) => ({ ...p, calendarUrl: e.target.value }))}
              />
            </div>

            <StringListEditor
              label="What's Included"
              items={form.includes}
              onChange={(includes) => setForm((p) => ({ ...p, includes }))}
            />

            <div className="flex items-center justify-between border-t border-zinc-200 pt-4">
              <div className="flex items-center gap-5">
                <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                  <Switch checked={form.active} onCheckedChange={(active) => setForm((p) => ({ ...p, active }))} />
                  Active
                </label>
                <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                  <Switch checked={form.popular} onCheckedChange={(popular) => setForm((p) => ({ ...p, popular }))} />
                  Most booked
                </label>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="brand" disabled={saving}>
                  {saving ? 'Saving…' : 'Save Session'}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
