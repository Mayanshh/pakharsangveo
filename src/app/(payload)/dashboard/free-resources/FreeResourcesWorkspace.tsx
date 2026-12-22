'use client'

import React, { useMemo, useState } from 'react'
import { FolderDown, GripVertical, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { deleteCollectionDoc, saveCollectionDoc, slugify } from '../_lib/api'
import { MediaPickerField } from '../_components/MediaPickerField'
import { DeliverableListEditor, FaqListEditor, StringListEditor } from '../_components/RepeaterFields'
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

const RESOURCE_CATEGORIES = ['Guides', 'Templates', 'Starter Kits', 'Checklists'] as const
const RESOURCE_LEVELS = ['All Levels', 'Beginner', 'Intermediate', 'Advanced'] as const

export interface FreeResourceDoc {
  id: string
  slug: string
  category: (typeof RESOURCE_CATEGORIES)[number]
  badge: string
  featured: boolean
  sortOrder: number
  title: string
  subtitle: string
  summary: string
  accessLabel: string
  accessNote: string
  deliveryFormat: string
  level: (typeof RESOURCE_LEVELS)[number]
  durationOrSize: string
  lastUpdated: string
  heroImage: string
  resourceUrl: string
  highlights: string[]
  outcomes: string[]
  deliverables: Array<{ title: string; detail: string }>
  sections: Array<{
    number: string
    title: string
    durationOrScope: string
    description: string
    topics: string[]
  }>
  faqs: Array<{ question: string; answer: string }>
  seo: { title: string; description: string; socialImage: string }
}

const EMPTY_RESOURCE = (): Omit<FreeResourceDoc, 'id'> => ({
  slug: '',
  category: 'Checklists',
  badge: '',
  featured: false,
  sortOrder: 0,
  title: '',
  subtitle: '',
  summary: '',
  accessLabel: 'Free',
  accessNote: 'Instant access • No payment required',
  deliveryFormat: 'Notion Checklist',
  level: 'All Levels',
  durationOrSize: '20 Checks',
  lastUpdated: 'Dec 2026',
  heroImage: '/images/img1.jpg',
  resourceUrl: '/#contact',
  highlights: [],
  outcomes: [],
  deliverables: [],
  sections: [],
  faqs: [],
  seo: { title: '', description: '', socialImage: '' },
})

export function FreeResourcesWorkspace({
  initialDocs,
  openNewOnMount = false,
}: {
  initialDocs: FreeResourceDoc[]
  openNewOnMount?: boolean
}) {
  const [docs, setDocs] = useState<FreeResourceDoc[]>(() =>
    [...initialDocs].sort((a, b) => a.sortOrder - b.sortOrder),
  )
  const [dragId, setDragId] = useState<string | null>(null)
  const [dragOverId, setDragOverId] = useState<string | null>(null)
  const [catFilter, setCatFilter] = useState('All')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(openNewOnMount)
  const [form, setForm] = useState(EMPTY_RESOURCE)
  const [saving, setSaving] = useState(false)

  const filtered = useMemo(
    () => (catFilter === 'All' ? docs : docs.filter((d) => d.category === catFilter)),
    [docs, catFilter],
  )

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_RESOURCE())
    setDialogOpen(true)
  }

  const openEdit = (doc: FreeResourceDoc) => {
    setEditingId(doc.id)
    setForm({ ...doc })
    setDialogOpen(true)
  }

  const toggleFeatured = async (doc: FreeResourceDoc, next: boolean) => {
    setDocs((prev) => prev.map((d) => (d.id === doc.id ? { ...d, featured: next } : d)))
    try {
      await saveCollectionDoc('free-resources', doc.id, { featured: next })
      toast.success(next ? 'Marked as featured' : 'Removed from featured')
    } catch {
      setDocs((prev) => prev.map((d) => (d.id === doc.id ? { ...d, featured: !next } : d)))
      toast.error('Unable to update featured status')
    }
  }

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
        withOrder.map((d) => saveCollectionDoc('free-resources', d.id, { sortOrder: d.sortOrder })),
      )
      toast.success('Resource order saved')
    } catch {
      toast.error('Failed to save resource order')
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        ...form,
        slug: form.slug.trim() || slugify(form.title),
        highlights: form.highlights.filter(Boolean).map((text) => ({ text })),
        outcomes: form.outcomes.filter(Boolean).map((text) => ({ text })),
        sections: form.sections.map((s) => ({
          ...s,
          topics: s.topics.filter(Boolean).map((text) => ({ text })),
        })),
      }
      const saved = await saveCollectionDoc<Record<string, unknown>>('free-resources', editingId, payload)
      const normalized: FreeResourceDoc = { ...form, id: String(saved.id), slug: String(saved.slug) }
      setDocs((prev) =>
        editingId ? prev.map((d) => (d.id === editingId ? normalized : d)) : [normalized, ...prev],
      )
      setDialogOpen(false)
      toast.success(editingId ? 'Resource updated' : 'Resource created')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save resource')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteCollectionDoc('free-resources', id)
      setDocs((prev) => prev.filter((d) => d.id !== id))
      toast.success('Resource deleted')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {['All', ...RESOURCE_CATEGORIES].map((cat) => (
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
        <Button type="button" variant="brand" size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Free Resource
        </Button>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <FolderDown className="h-10 w-10 text-zinc-300" />
            <p className="mt-3 text-sm font-medium text-zinc-900">No free resources yet</p>
            <Button type="button" variant="brand" size="sm" className="mt-4" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Create Free Resource
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
                <div className="relative aspect-video w-full bg-zinc-100 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={doc.heroImage} alt={doc.title} className="h-full w-full object-cover" />
                  <Badge className="absolute left-3 top-3">{doc.category}</Badge>
                  <div className="absolute right-3 top-3 flex items-center gap-1.5">
                    <Badge variant="success">{doc.accessLabel}</Badge>
                    <span
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-white/90 text-zinc-600 shadow-sm cursor-grab active:cursor-grabbing"
                      title="Drag to reorder"
                    >
                      <GripVertical className="h-4 w-4" />
                    </span>
                  </div>
                </div>
                <CardHeader className="pb-2">
                  <CardTitle className="line-clamp-2 text-base">{doc.title}</CardTitle>
                  <CardDescription className="text-xs">
                    {doc.level} · {doc.durationOrSize}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pb-4">
                  <p className="line-clamp-2 text-xs text-zinc-600">{doc.subtitle}</p>
                </CardContent>
              </div>
              <CardContent className="pt-0">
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
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>{editingId ? `Edit Resource: ${form.title}` : 'Add Free Resource'}</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-5">
            <Tabs defaultValue="basics">
              <TabsList>
                <TabsTrigger value="basics">Basics & Delivery</TabsTrigger>
                <TabsTrigger value="highlights">Highlights & Deliverables</TabsTrigger>
                <TabsTrigger value="faqs">FAQs</TabsTrigger>
              </TabsList>

              <TabsContent value="basics" className="space-y-4">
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

                <div className="grid gap-4 sm:grid-cols-4">
                  <div className="space-y-1.5">
                    <Label>Category</Label>
                    <Select
                      value={form.category}
                      onValueChange={(category: FreeResourceDoc['category']) => setForm((p) => ({ ...p, category }))}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {RESOURCE_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Level</Label>
                    <Select
                      value={form.level}
                      onValueChange={(level: FreeResourceDoc['level']) => setForm((p) => ({ ...p, level }))}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {RESOURCE_LEVELS.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Access Label</Label>
                    <Input required value={form.accessLabel} onChange={(e) => setForm((p) => ({ ...p, accessLabel: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Duration / Size</Label>
                    <Input required value={form.durationOrSize} onChange={(e) => setForm((p) => ({ ...p, durationOrSize: e.target.value }))} />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label>Access Note</Label>
                    <Input required value={form.accessNote} onChange={(e) => setForm((p) => ({ ...p, accessNote: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Delivery Format</Label>
                    <Input required value={form.deliveryFormat} onChange={(e) => setForm((p) => ({ ...p, deliveryFormat: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Resource URL</Label>
                    <Input required value={form.resourceUrl} onChange={(e) => setForm((p) => ({ ...p, resourceUrl: e.target.value }))} />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Subtitle</Label>
                  <Textarea required rows={2} value={form.subtitle} onChange={(e) => setForm((p) => ({ ...p, subtitle: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label>Summary</Label>
                  <Textarea required rows={3} value={form.summary} onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))} />
                </div>

                <MediaPickerField
                  label="Hero Image"
                  accept="image"
                  value={form.heroImage}
                  onChange={(heroImage) => setForm((p) => ({ ...p, heroImage }))}
                />

                <label className="flex items-center gap-2 text-sm font-medium cursor-pointer pt-1">
                  <Switch checked={form.featured} onCheckedChange={(featured) => setForm((p) => ({ ...p, featured }))} />
                  Feature as spotlight resource
                </label>
              </TabsContent>

              <TabsContent value="highlights" className="space-y-6">
                <StringListEditor
                  label="Highlights"
                  items={form.highlights}
                  onChange={(highlights) => setForm((p) => ({ ...p, highlights }))}
                />
                <StringListEditor
                  label="Outcomes"
                  items={form.outcomes}
                  onChange={(outcomes) => setForm((p) => ({ ...p, outcomes }))}
                />
                <DeliverableListEditor
                  detailKey="detail"
                  items={form.deliverables.map((d) => ({ title: d.title, text: d.detail }))}
                  onChange={(items) =>
                    setForm((p) => ({ ...p, deliverables: items.map((d) => ({ title: d.title, detail: d.text })) }))
                  }
                />
              </TabsContent>

              <TabsContent value="faqs" className="space-y-6">
                <FaqListEditor items={form.faqs} onChange={(faqs) => setForm((p) => ({ ...p, faqs }))} />

                <div className="space-y-4 rounded-xl border border-zinc-200 p-4">
                  <div>
                    <Label className="text-sm font-semibold">SEO & Social Sharing</Label>
                    <p className="text-xs text-zinc-500">
                      Optional overrides for this resource&apos;s meta title, description, and OpenGraph image.
                    </p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      placeholder="SEO Title"
                      value={form.seo.title}
                      onChange={(e) => setForm((p) => ({ ...p, seo: { ...p.seo, title: e.target.value } }))}
                    />
                    <Input
                      placeholder="SEO Description"
                      value={form.seo.description}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, seo: { ...p.seo, description: e.target.value } }))
                      }
                    />
                  </div>
                  <MediaPickerField
                    label="Social Share Image (OG)"
                    accept="image"
                    value={form.seo.socialImage}
                    onChange={(socialImage) =>
                      setForm((p) => ({ ...p, seo: { ...p.seo, socialImage } }))
                    }
                  />
                </div>
              </TabsContent>
            </Tabs>

            <div className="flex justify-end gap-2 border-t border-zinc-200 pt-4">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="brand" disabled={saving}>
                {saving ? 'Saving…' : editingId ? 'Save Changes' : 'Create Resource'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
