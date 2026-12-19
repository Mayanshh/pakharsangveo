'use client'

import React, { useMemo, useState } from 'react'
import { MessageSquareQuote, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { deleteCollectionDoc, saveCollectionDoc, slugify } from '../_lib/api'
import { MediaPickerField } from '../_components/MediaPickerField'
import { Button } from '../_components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../_components/ui/card'
import { Badge } from '../_components/ui/badge'
import { Input } from '../_components/ui/input'
import { Label } from '../_components/ui/label'
import { Textarea } from '../_components/ui/textarea'
import { Switch } from '../_components/ui/switch'
import { Tabs, TabsList, TabsTrigger } from '../_components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../_components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../_components/ui/dialog'

export interface TestimonialDoc {
  id: string
  testimonialId: string
  track: 'growth' | 'mentorship'
  name: string
  role: string
  company: string
  location: string
  avatar: string
  showcaseImage: string
  metricValue: string
  metricLabel: string
  quote: string
  outcomeSummary: string
  tag: string
  timeframe: string
  featured: boolean
}

const EMPTY_TESTIMONIAL = (): Omit<TestimonialDoc, 'id'> => ({
  testimonialId: '',
  track: 'growth',
  name: '',
  role: '',
  company: '',
  location: 'India',
  avatar: '/images/img2.jpg',
  showcaseImage: '/images/img1.jpg',
  metricValue: '+100%',
  metricLabel: 'Growth Outcome',
  quote: '',
  outcomeSummary: '',
  tag: 'Performance & PPC',
  timeframe: '90-Day Sprint',
  featured: false,
})

export function TestimonialsWorkspace({
  initialDocs,
  openNewOnMount = false,
}: {
  initialDocs: TestimonialDoc[]
  openNewOnMount?: boolean
}) {
  const [docs, setDocs] = useState<TestimonialDoc[]>(initialDocs)
  const [track, setTrack] = useState<'all' | 'growth' | 'mentorship'>('all')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(openNewOnMount)
  const [form, setForm] = useState(EMPTY_TESTIMONIAL)
  const [saving, setSaving] = useState(false)

  const filtered = useMemo(
    () => (track === 'all' ? docs : docs.filter((d) => d.track === track)),
    [docs, track],
  )

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_TESTIMONIAL())
    setDialogOpen(true)
  }

  const openEdit = (doc: TestimonialDoc) => {
    setEditingId(doc.id)
    setForm({ ...doc })
    setDialogOpen(true)
  }

  const toggleFeatured = async (doc: TestimonialDoc, next: boolean) => {
    setDocs((prev) => prev.map((d) => (d.id === doc.id ? { ...d, featured: next } : d)))
    try {
      await saveCollectionDoc('testimonials', doc.id, { featured: next })
      toast.success(next ? 'Marked as featured' : 'Removed from featured')
    } catch {
      setDocs((prev) => prev.map((d) => (d.id === doc.id ? { ...d, featured: !next } : d)))
      toast.error('Unable to update featured status')
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        ...form,
        testimonialId: form.testimonialId.trim() || `${form.track[0]}-${slugify(form.name)}-${Date.now().toString().slice(-4)}`,
      }
      const saved = await saveCollectionDoc<Record<string, unknown>>('testimonials', editingId, payload)
      const normalized: TestimonialDoc = {
        ...form,
        id: String(saved.id),
        testimonialId: String(saved.testimonialId),
      }
      setDocs((prev) =>
        editingId ? prev.map((d) => (d.id === editingId ? normalized : d)) : [normalized, ...prev],
      )
      setDialogOpen(false)
      toast.success(editingId ? 'Testimonial updated' : 'Testimonial created')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save testimonial')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteCollectionDoc('testimonials', id)
      setDocs((prev) => prev.filter((d) => d.id !== id))
      toast.success('Testimonial deleted')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={track} onValueChange={(v) => setTrack(v as typeof track)}>
          <TabsList>
            <TabsTrigger value="all">All ({docs.length})</TabsTrigger>
            <TabsTrigger value="growth">
              Growth ({docs.filter((d) => d.track === 'growth').length})
            </TabsTrigger>
            <TabsTrigger value="mentorship">
              Mentorship ({docs.filter((d) => d.track === 'mentorship').length})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <Button type="button" variant="brand" size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Testimonial
        </Button>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <MessageSquareQuote className="h-10 w-10 text-zinc-300" />
            <p className="mt-3 text-sm font-medium text-zinc-900">No testimonials yet</p>
            <Button type="button" variant="brand" size="sm" className="mt-4" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Add Testimonial
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((doc) => (
            <Card key={doc.id} className="flex flex-col justify-between">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={doc.avatar} alt={doc.name} className="h-10 w-10 rounded-full object-cover shrink-0" />
                    <div className="min-w-0">
                      <CardTitle className="truncate text-sm">{doc.name}</CardTitle>
                      <CardDescription className="truncate text-xs">
                        {doc.role} · {doc.company}
                      </CardDescription>
                    </div>
                  </div>
                  <Badge variant={doc.track === 'growth' ? 'brand' : 'secondary'} className="capitalize shrink-0">
                    {doc.track}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-3 flex-1 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-baseline gap-2 rounded-lg bg-zinc-50 px-3 py-2">
                    <span className="text-lg font-bold text-zinc-950">{doc.metricValue}</span>
                    <span className="text-xs text-zinc-500 truncate">{doc.metricLabel}</span>
                  </div>
                  <p className="line-clamp-3 text-xs text-zinc-600 italic">“{doc.quote}”</p>
                </div>

                <div className="flex items-center justify-between border-t border-zinc-100 pt-3">
                  <label className="flex items-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer">
                    <Switch checked={doc.featured} onCheckedChange={(v) => void toggleFeatured(doc, v)} />
                    Featured
                  </label>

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
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{editingId ? `Edit Testimonial: ${form.name}` : 'Add Testimonial'}</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Track</Label>
                <Select
                  value={form.track}
                  onValueChange={(track: 'growth' | 'mentorship') => setForm((p) => ({ ...p, track }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="growth">Growth</SelectItem>
                    <SelectItem value="mentorship">Mentorship</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Category Tag</Label>
                <Input required value={form.tag} onChange={(e) => setForm((p) => ({ ...p, tag: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Timeframe</Label>
                <Input required value={form.timeframe} onChange={(e) => setForm((p) => ({ ...p, timeframe: e.target.value }))} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Person Name</Label>
                <Input required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Role / Title</Label>
                <Input required value={form.role} onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Company / Brand</Label>
                <Input required value={form.company} onChange={(e) => setForm((p) => ({ ...p, company: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Location</Label>
                <Input required value={form.location} onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Metric Value</Label>
                <Input required value={form.metricValue} onChange={(e) => setForm((p) => ({ ...p, metricValue: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Metric Label</Label>
                <Input required value={form.metricLabel} onChange={(e) => setForm((p) => ({ ...p, metricLabel: e.target.value }))} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Quote</Label>
              <Textarea required rows={3} value={form.quote} onChange={(e) => setForm((p) => ({ ...p, quote: e.target.value }))} />
            </div>

            <div className="space-y-1.5">
              <Label>Outcome Summary</Label>
              <Textarea required rows={2} value={form.outcomeSummary} onChange={(e) => setForm((p) => ({ ...p, outcomeSummary: e.target.value }))} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <MediaPickerField
                label="Avatar Image"
                accept="image"
                value={form.avatar}
                onChange={(avatar) => setForm((p) => ({ ...p, avatar }))}
              />
              <MediaPickerField
                label="Showcase Image"
                accept="image"
                value={form.showcaseImage}
                onChange={(showcaseImage) => setForm((p) => ({ ...p, showcaseImage }))}
              />
            </div>

            <div className="flex items-center justify-between border-t border-zinc-200 pt-4">
              <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                <Switch checked={form.featured} onCheckedChange={(featured) => setForm((p) => ({ ...p, featured }))} />
                Feature in spotlight
              </label>

              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="brand" disabled={saving}>
                  {saving ? 'Saving…' : editingId ? 'Save Changes' : 'Create Testimonial'}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
