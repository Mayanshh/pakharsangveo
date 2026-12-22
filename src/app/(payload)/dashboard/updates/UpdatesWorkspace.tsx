'use client'

import React, { useMemo, useState } from 'react'
import { Film, GripVertical, Newspaper, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { deleteCollectionDoc, saveCollectionDoc, slugify } from '../_lib/api'
import { MediaPickerField } from '../_components/MediaPickerField'
import { DynamicMediaField } from '../_components/DynamicMediaField'
import { StringListEditor } from '../_components/RepeaterFields'
import { Button } from '../_components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../_components/ui/card'
import { Badge } from '../_components/ui/badge'
import { Input } from '../_components/ui/input'
import { Label } from '../_components/ui/label'
import { Textarea } from '../_components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../_components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../_components/ui/dialog'

const UPDATE_CATEGORIES = [
  'Frontend & Motion',
  'AI & Tooling',
  'Systems & Cloud',
  'Design & Culture',
] as const

export interface UpdateDoc {
  id: string
  updateId: string
  slug: string
  sortOrder: number
  year: string
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4'
  month: string
  date: string
  category: (typeof UPDATE_CATEGORIES)[number]
  source: string
  readTime: string
  title: string
  headlineNote: string
  excerpt: string
  details: string[]
  keyTakeaways: string[]
  media: {
    type: 'image' | 'video' | 'youtube'
    src: string
    poster?: string
    allowYoutubeRedirect?: boolean
    alt: string
    caption: string
  }
  externalUrl?: string
}

const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4'] as const
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const EMPTY_UPDATE = (): Omit<UpdateDoc, 'id'> => ({
  updateId: '',
  slug: '',
  sortOrder: 0,
  year: '2026',
  quarter: 'Q4',
  month: 'November',
  date: new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
  category: 'AI & Tooling',
  source: 'Studio Brief',
  readTime: '4 min read',
  title: '',
  headlineNote: '',
  excerpt: '',
  details: [''],
  keyTakeaways: [''],
  media: {
    type: 'image',
    src: '/images/img5.jpg',
    poster: '',
    allowYoutubeRedirect: true,
    alt: '',
    caption: '',
  },
  externalUrl: '',
})

export function UpdatesWorkspace({
  initialDocs,
  openNewOnMount = false,
}: {
  initialDocs: UpdateDoc[]
  openNewOnMount?: boolean
}) {
  const [docs, setDocs] = useState<UpdateDoc[]>(() =>
    [...initialDocs].sort((a, b) => a.sortOrder - b.sortOrder),
  )
  const [dragId, setDragId] = useState<string | null>(null)
  const [dragOverId, setDragOverId] = useState<string | null>(null)
  const [catFilter, setCatFilter] = useState<string>('All')
  const [quarterFilter, setQuarterFilter] = useState<string>('All')
  const [monthFilter, setMonthFilter] = useState<string>('All')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(openNewOnMount)
  const [form, setForm] = useState(EMPTY_UPDATE)
  const [saving, setSaving] = useState(false)

  const filtered = useMemo(
    () =>
      docs.filter((d) => {
        if (catFilter !== 'All' && d.category !== catFilter) return false
        if (quarterFilter !== 'All' && d.quarter !== quarterFilter) return false
        if (monthFilter !== 'All' && d.month !== monthFilter) return false
        return true
      }),
    [docs, catFilter, quarterFilter, monthFilter],
  )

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
        withOrder.map((d) => saveCollectionDoc('industry-updates', d.id, { sortOrder: d.sortOrder })),
      )
      toast.success('Update order saved')
    } catch {
      toast.error('Failed to save update order')
    }
  }

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_UPDATE())
    setDialogOpen(true)
  }

  const openEdit = (doc: UpdateDoc) => {
    setEditingId(doc.id)
    setForm({ ...doc })
    setDialogOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const slug = form.slug.trim() || slugify(form.title)
      const payload = {
        ...form,
        slug,
        updateId: form.updateId.trim() || `ind-${slug.slice(0, 24)}`,
        details: form.details.filter(Boolean).map((text) => ({ text })),
        keyTakeaways: form.keyTakeaways.filter(Boolean).map((text) => ({ text })),
      }
      const saved = await saveCollectionDoc<Record<string, unknown>>('industry-updates', editingId, payload)
      const normalized: UpdateDoc = {
        ...form,
        id: String(saved.id),
        slug: String(saved.slug),
        updateId: String(saved.updateId),
      }
      setDocs((prev) =>
        editingId ? prev.map((d) => (d.id === editingId ? normalized : d)) : [normalized, ...prev],
      )
      setDialogOpen(false)
      toast.success(editingId ? 'Update saved' : 'Update published')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save update')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteCollectionDoc('industry-updates', id)
      setDocs((prev) => prev.filter((d) => d.id !== id))
      toast.success('Update deleted')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed')
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {['All', ...QUARTERS].map((q) => (
              <Button
                key={q}
                type="button"
                size="sm"
                variant={quarterFilter === q ? 'brand' : 'outline'}
                onClick={() => setQuarterFilter(q)}
              >
                {q === 'All' ? 'All Quarters' : q}
              </Button>
            ))}
            <Select value={monthFilter} onValueChange={setMonthFilter}>
              <SelectTrigger className="w-36 h-9">
                <SelectValue placeholder="All Months" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Months</SelectItem>
                {MONTHS.map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button type="button" variant="brand" size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New Dispatch
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          {['All', ...UPDATE_CATEGORIES].map((cat) => (
            <Button
              key={cat}
              type="button"
              size="sm"
              variant={catFilter === cat ? 'default' : 'outline'}
              onClick={() => setCatFilter(cat)}
            >
              {cat}
            </Button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <Newspaper className="h-10 w-10 text-zinc-300" />
            <p className="mt-3 text-sm font-medium text-zinc-900">No industry updates yet</p>
            <Button type="button" variant="brand" size="sm" className="mt-4" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Create First Dispatch
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((doc) => (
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
              className={`overflow-hidden flex flex-col justify-between transition-all cursor-grab active:cursor-grabbing select-none ${
                dragId === doc.id ? 'opacity-50 scale-[0.98]' : ''
              } ${
                dragOverId === doc.id && dragId !== doc.id
                  ? 'ring-2 ring-[#FF6A13] border-[#FF6A13] bg-orange-50/50 scale-[1.01] shadow-md'
                  : ''
              }`}
            >
              <div>
                <div className="relative h-44 w-full bg-zinc-100 flex items-center justify-center overflow-hidden">
                  {doc.media.type === 'video' ? (
                    <div className="flex flex-col items-center gap-1 text-xs text-zinc-600">
                      <Film className="h-8 w-8 text-[#FF6A13]" />
                      <span>Video Dispatch</span>
                    </div>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={doc.media.src} alt={doc.media.alt} className="h-full w-full object-cover" />
                  )}
                  <Badge className="absolute left-3 top-3">{doc.category}</Badge>
                  <div className="absolute right-3 top-3 flex items-center gap-1.5">
                    <Badge variant="secondary">
                      {doc.quarter} · {doc.month}
                    </Badge>
                    <span
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-white/90 text-zinc-600 shadow-sm cursor-grab active:cursor-grabbing"
                      title="Drag to reorder"
                    >
                      <GripVertical className="h-4 w-4" />
                    </span>
                  </div>
                </div>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{doc.title}</CardTitle>
                  <CardDescription className="text-xs">
                    {doc.date} · {doc.source} · {doc.readTime}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pb-4">
                  <p className="line-clamp-2 text-xs text-zinc-600">{doc.excerpt}</p>
                </CardContent>
              </div>
              <CardContent className="pt-0">
                <div className="flex items-center justify-between border-t border-zinc-100 pt-3">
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
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>{editingId ? `Edit Dispatch: ${form.title}` : 'New Industry Update'}</DialogTitle>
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
                <Label>Year</Label>
                <Input required value={form.year} onChange={(e) => setForm((p) => ({ ...p, year: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Quarter</Label>
                <Select
                  value={form.quarter}
                  onValueChange={(quarter: UpdateDoc['quarter']) => setForm((p) => ({ ...p, quarter }))}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {QUARTERS.map((q) => <SelectItem key={q} value={q}>{q}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Month</Label>
                <Select
                  value={form.month}
                  onValueChange={(month) => setForm((p) => ({ ...p, month }))}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {MONTHS.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select
                  value={form.category}
                  onValueChange={(category: UpdateDoc['category']) => setForm((p) => ({ ...p, category }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {UPDATE_CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Date Label</Label>
                <Input required value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Source</Label>
                <Input required value={form.source} onChange={(e) => setForm((p) => ({ ...p, source: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Read Time</Label>
                <Input required value={form.readTime} onChange={(e) => setForm((p) => ({ ...p, readTime: e.target.value }))} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Headline Note</Label>
                <Input required value={form.headlineNote} onChange={(e) => setForm((p) => ({ ...p, headlineNote: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Related Resource URL (optional)</Label>
                <Input value={form.externalUrl || ''} placeholder="/learn" onChange={(e) => setForm((p) => ({ ...p, externalUrl: e.target.value }))} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Excerpt</Label>
              <Textarea required rows={2} value={form.excerpt} onChange={(e) => setForm((p) => ({ ...p, excerpt: e.target.value }))} />
            </div>

            <div className="space-y-3 rounded-xl border border-zinc-200 p-4">
              <DynamicMediaField
                label="Featured Media (Image / Video / YouTube)"
                mediaType={form.media.type}
                url={form.media.src}
                allowYoutubeRedirect={form.media.allowYoutubeRedirect !== false}
                onMediaTypeChange={(type) => setForm((p) => ({ ...p, media: { ...p.media, type } }))}
                onUrlChange={(src) => setForm((p) => ({ ...p, media: { ...p.media, src } }))}
                onAllowRedirectChange={(allowYoutubeRedirect) =>
                  setForm((p) => ({ ...p, media: { ...p.media, allowYoutubeRedirect } }))
                }
              />
              {(form.media.type === 'video' || form.media.type === 'youtube') && (
                <MediaPickerField
                  label="Poster Image (optional)"
                  accept="image"
                  value={form.media.poster || ''}
                  onChange={(poster) => setForm((p) => ({ ...p, media: { ...p.media, poster } }))}
                />
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  required
                  placeholder="Media alt text"
                  value={form.media.alt}
                  onChange={(e) => setForm((p) => ({ ...p, media: { ...p.media, alt: e.target.value } }))}
                />
                <Input
                  required
                  placeholder="Caption"
                  value={form.media.caption}
                  onChange={(e) => setForm((p) => ({ ...p, media: { ...p.media, caption: e.target.value } }))}
                />
              </div>
            </div>

            <StringListEditor
              label="Key Takeaways"
              items={form.keyTakeaways}
              onChange={(keyTakeaways) => setForm((p) => ({ ...p, keyTakeaways }))}
            />
            <StringListEditor
              label="Detailed Paragraphs"
              items={form.details}
              onChange={(details) => setForm((p) => ({ ...p, details }))}
            />

            <div className="flex justify-end gap-2 border-t border-zinc-200 pt-4">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="brand" disabled={saving}>
                {saving ? 'Saving…' : editingId ? 'Save Changes' : 'Publish Update'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
