'use client'

import React, { useMemo, useState } from 'react'
import { GripVertical, Pencil, Plus, Search, Sparkles, Star, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { deleteCollectionDoc, saveCollectionDoc, slugify } from '../_lib/api'
import { DynamicMediaField, type DynamicMediaType } from '../_components/DynamicMediaField'
import { MediaPickerField } from '../_components/MediaPickerField'
import {
  DeliverableListEditor,
  FaqListEditor,
  MetricListEditor,
  ProcessListEditor,
} from '../_components/RepeaterFields'
import { Button } from '../_components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../_components/ui/card'
import { Badge } from '../_components/ui/badge'
import { Input } from '../_components/ui/input'
import { Label } from '../_components/ui/label'
import { Textarea } from '../_components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../_components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../_components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../_components/ui/select'

export interface CaseStudyDoc {
  id: string
  slug: string
  template: number
  title: string
  client: string
  category: string
  relatedServiceSlug: string
  year: string
  timeline: string
  tagline: string
  summary: string
  challenge: string
  solution: string
  heroImage: string
  heroVideo?: string
  heroMediaType: DynamicMediaType
  allowYoutubeRedirect: boolean
  featured: boolean
  sortOrder: number
  accentColor?: string
  metrics: Array<{ label: string; value: string }>
  deliverables: Array<{ title: string; description: string }>
  process: Array<{ number: string; title: string; description: string }>
  gallery: Array<{ src: string; alt: string; caption?: string; type: 'image' | 'video' }>
  quote: { text: string; author: string; role: string }
  faqs: Array<{ question: string; answer: string }>
  seo: { title: string; description: string; socialImage: string }
  cta: { heading: string; description: string; buttonText: string; href: string }
}

const TEMPLATE_OPTIONS = [
  { id: 1, name: 'Editorial', desc: 'Clean paper layout with narrative flow' },
  { id: 2, name: 'Split Showcase', desc: 'Sticky dossier rail + visual stream' },
  { id: 3, name: 'Dark Narrative', desc: 'Full-bleed dark stage with lime accents' },
]

const EMPTY_CASE_STUDY = (): Omit<CaseStudyDoc, 'id'> => ({
  slug: '',
  template: 2,
  title: '',
  client: '',
  category: 'Performance Marketing',
  relatedServiceSlug: 'ppc',
  year: String(new Date().getFullYear()),
  timeline: '8 Weeks',
  tagline: '',
  summary: '',
  challenge: '',
  solution: '',
  heroImage: '/images/img1.jpg',
  heroVideo: '',
  heroMediaType: 'image',
  allowYoutubeRedirect: true,
  featured: false,
  sortOrder: 0,
  accentColor: '#171717',
  metrics: [],
  deliverables: [],
  process: [],
  gallery: [],
  quote: { text: '', author: '', role: '' },
  faqs: [],
  seo: { title: '', description: '', socialImage: '' },
  cta: {
    heading: 'Ready to scale your brand?',
    description: 'Let’s discuss your project requirements and growth targets.',
    buttonText: 'Book a Session',
    href: '/one-on-one-session',
  },
})

export function CaseStudiesWorkspace({
  initialDocs,
  openNewOnMount = false,
}: {
  initialDocs: CaseStudyDoc[]
  openNewOnMount?: boolean
}) {
  const [docs, setDocs] = useState<CaseStudyDoc[]>(() =>
    [...initialDocs].sort((a, b) => a.sortOrder - b.sortOrder),
  )
  const [dragId, setDragId] = useState<string | null>(null)
  const [dragOverId, setDragOverId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(openNewOnMount)
  const [form, setForm] = useState(EMPTY_CASE_STUDY)
  const [saving, setSaving] = useState(false)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return docs
    return docs.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.client.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q),
    )
  }, [docs, search])

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_CASE_STUDY())
    setDialogOpen(true)
  }

  const openEdit = (doc: CaseStudyDoc) => {
    setEditingId(doc.id)
    setForm({ ...doc })
    setDialogOpen(true)
  }

  const toggleFeatured = async (doc: CaseStudyDoc, next: boolean) => {
    setDocs((prev) =>
      prev.map((d) =>
        d.id === doc.id ? { ...d, featured: next } : next ? { ...d, featured: false } : d,
      ),
    )
    try {
      await saveCollectionDoc('case-studies', doc.id, { featured: next })
      toast.success(next ? `${doc.title} set as Featured` : 'Removed from featured')
    } catch {
      setDocs(initialDocs)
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
        withOrder.map((d) => saveCollectionDoc('case-studies', d.id, { sortOrder: d.sortOrder })),
      )
      toast.success('Case study order saved')
    } catch {
      toast.error('Failed to save case study order')
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        ...form,
        slug: form.slug.trim() || slugify(form.title),
      }
      const saved = await saveCollectionDoc<Record<string, unknown>>('case-studies', editingId, payload)
      const normalized: CaseStudyDoc = { ...form, id: String(saved.id), slug: String(saved.slug) }
      setDocs((prev) => {
        const base = form.featured ? prev.map((d) => ({ ...d, featured: false })) : prev
        return editingId ? base.map((d) => (d.id === editingId ? normalized : d)) : [normalized, ...base]
      })
      setDialogOpen(false)
      toast.success(editingId ? 'Case study updated' : 'Case study created')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save case study')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteCollectionDoc('case-studies', id)
      setDocs((prev) => prev.filter((d) => d.id !== id))
      toast.success('Case study deleted')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
          <Input
            placeholder="Search client or title…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button type="button" variant="brand" size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Case Study
        </Button>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <Sparkles className="h-10 w-10 text-zinc-300" />
            <p className="mt-3 text-sm font-medium text-zinc-900">No case studies found</p>
            <Button type="button" variant="brand" size="sm" className="mt-4" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Create Case Study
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
                doc.featured ? 'border-amber-400 ring-2 ring-amber-400/20' : ''
              } ${dragId === doc.id ? 'opacity-50 scale-[0.98]' : ''} ${
                dragOverId === doc.id && dragId !== doc.id
                  ? 'ring-2 ring-[#FF6A13] border-[#FF6A13] bg-orange-50/50 scale-[1.01] shadow-md'
                  : ''
              }`}
            >
              <div>
                <div className="relative aspect-video w-full bg-zinc-100 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={doc.heroImage} alt={doc.title} className="h-full w-full object-cover" />
                  <span
                    title="Drag to reorder"
                    className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-zinc-900 shadow-xs cursor-grab active:cursor-grabbing"
                  >
                    <GripVertical className="h-3.5 w-3.5 text-zinc-500" />
                    Template {doc.template}
                  </span>
                  {doc.metrics[0] && (
                    <Badge variant="brand" className="absolute right-3 top-3">
                      {doc.metrics[0].value}
                    </Badge>
                  )}
                </div>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{doc.title}</CardTitle>
                  <CardDescription className="text-xs">
                    {doc.client} · {doc.year} · {doc.category}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pb-4">
                  <p className="line-clamp-2 text-xs text-zinc-600">{doc.tagline}</p>
                </CardContent>
              </div>
              <CardContent className="pt-0">
                <div className="flex items-center justify-between border-t border-zinc-100 pt-3">
                  <Button
                    type="button"
                    size="sm"
                    variant={doc.featured ? 'default' : 'outline'}
                    onClick={() => void toggleFeatured(doc, !doc.featured)}
                    className={doc.featured ? 'bg-amber-500 text-white hover:bg-amber-600' : ''}
                  >
                    <Star className={`h-3.5 w-3.5 ${doc.featured ? 'fill-white' : ''}`} />
                    Featured
                  </Button>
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
        <DialogContent className="max-w-5xl">
          <DialogHeader>
            <DialogTitle>{editingId ? `Edit Case Study: ${form.title}` : 'Create Case Study'}</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-5">
            <Tabs defaultValue="story">
              <TabsList>
                <TabsTrigger value="story">Story & Template</TabsTrigger>
                <TabsTrigger value="metrics">Metrics & Deliverables</TabsTrigger>
                <TabsTrigger value="media">Process & Gallery</TabsTrigger>
                <TabsTrigger value="cta">Quote, FAQs & CTA</TabsTrigger>
                <TabsTrigger value="seo">SEO</TabsTrigger>
              </TabsList>

              <TabsContent value="story" className="space-y-4">
                <div className="space-y-2">
                  <Label>Detail Page Template</Label>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {TEMPLATE_OPTIONS.map((tpl) => {
                      const active = form.template === tpl.id
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => setForm((p) => ({ ...p, template: tpl.id }))}
                          className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                            active
                              ? 'border-[#FF6A13] bg-orange-50/50 ring-2 ring-[#FF6A13]/20'
                              : 'border-zinc-200 hover:border-zinc-300'
                          }`}
                        >
                          <p className="text-sm font-semibold text-zinc-950">
                            {tpl.id}. {tpl.name}
                          </p>
                          <p className="mt-0.5 text-xs text-zinc-500">{tpl.desc}</p>
                        </button>
                      )
                    })}
                  </div>
                </div>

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
                    <Label>Client</Label>
                    <Input required value={form.client} onChange={(e) => setForm((p) => ({ ...p, client: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Category</Label>
                    <Input required value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Related Service</Label>
                    <Select
                      value={form.relatedServiceSlug || 'web-design'}
                      onValueChange={(relatedServiceSlug) => setForm((p) => ({ ...p, relatedServiceSlug }))}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="branding">Branding</SelectItem>
                        <SelectItem value="web-design">Web Design</SelectItem>
                        <SelectItem value="seo">SEO & Growth</SelectItem>
                        <SelectItem value="ppc">PPC Advertising</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Year</Label>
                    <Input required value={form.year} onChange={(e) => setForm((p) => ({ ...p, year: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Timeline</Label>
                    <Input required value={form.timeline} onChange={(e) => setForm((p) => ({ ...p, timeline: e.target.value }))} />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Tagline</Label>
                  <Textarea required rows={2} value={form.tagline} onChange={(e) => setForm((p) => ({ ...p, tagline: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label>Executive Summary</Label>
                  <Textarea required rows={2} value={form.summary} onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))} />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Challenge</Label>
                    <Textarea required rows={3} value={form.challenge} onChange={(e) => setForm((p) => ({ ...p, challenge: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Solution</Label>
                    <Textarea required rows={3} value={form.solution} onChange={(e) => setForm((p) => ({ ...p, solution: e.target.value }))} />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <MediaPickerField
                    label="Hero Fallback / Poster Image"
                    accept="image"
                    value={form.heroImage}
                    onChange={(heroImage) => setForm((p) => ({ ...p, heroImage }))}
                  />
                  <DynamicMediaField
                    label="Hero Media (Image / Video / YouTube)"
                    mediaType={form.heroMediaType}
                    url={form.heroMediaType === 'image' ? form.heroImage : form.heroVideo || ''}
                    allowYoutubeRedirect={form.allowYoutubeRedirect}
                    onMediaTypeChange={(heroMediaType) => setForm((p) => ({ ...p, heroMediaType }))}
                    onUrlChange={(url) =>
                      setForm((p) =>
                        p.heroMediaType === 'image' ? { ...p, heroImage: url } : { ...p, heroVideo: url },
                      )
                    }
                    onAllowRedirectChange={(allowYoutubeRedirect) =>
                      setForm((p) => ({ ...p, allowYoutubeRedirect }))
                    }
                  />
                </div>
              </TabsContent>

              <TabsContent value="metrics" className="space-y-6">
                <MetricListEditor
                  items={form.metrics}
                  onChange={(metrics) => setForm((p) => ({ ...p, metrics }))}
                />
                <DeliverableListEditor
                  items={form.deliverables.map((d) => ({ title: d.title, text: d.description }))}
                  onChange={(items) =>
                    setForm((p) => ({
                      ...p,
                      deliverables: items.map((d) => ({ title: d.title, description: d.text })),
                    }))
                  }
                />
              </TabsContent>

              <TabsContent value="media" className="space-y-6">
                <ProcessListEditor
                  items={form.process}
                  onChange={(process) => setForm((p) => ({ ...p, process }))}
                />

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label>Gallery Media ({form.gallery.length})</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          gallery: [...p.gallery, { src: '/images/img2.jpg', alt: '', caption: '', type: 'image' }],
                        }))
                      }
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Media Item
                    </Button>
                  </div>
                  {form.gallery.map((g, idx) => (
                    <div key={idx} className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50/50 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <Select
                          value={g.type}
                          onValueChange={(type: 'image' | 'video') =>
                            setForm((p) => ({
                              ...p,
                              gallery: p.gallery.map((item, i) => (i === idx ? { ...item, type } : item)),
                            }))
                          }
                        >
                          <SelectTrigger className="w-32">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="image">Image</SelectItem>
                            <SelectItem value="video">Video</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="text-red-600"
                          onClick={() =>
                            setForm((p) => ({ ...p, gallery: p.gallery.filter((_, i) => i !== idx) }))
                          }
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <MediaPickerField
                        label="Media File"
                        accept={g.type}
                        value={g.src}
                        onChange={(src) =>
                          setForm((p) => ({
                            ...p,
                            gallery: p.gallery.map((item, i) => (i === idx ? { ...item, src } : item)),
                          }))
                        }
                      />
                      <div className="grid gap-2 sm:grid-cols-2">
                        <Input
                          placeholder="Alt text (required)"
                          value={g.alt}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              gallery: p.gallery.map((item, i) => (i === idx ? { ...item, alt: e.target.value } : item)),
                            }))
                          }
                        />
                        <Input
                          placeholder="Caption (optional)"
                          value={g.caption || ''}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              gallery: p.gallery.map((item, i) =>
                                i === idx ? { ...item, caption: e.target.value } : item,
                              ),
                            }))
                          }
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="cta" className="space-y-6">
                <div className="space-y-3 rounded-xl border border-zinc-200 p-4">
                  <Label>Client Quote (optional)</Label>
                  <Textarea
                    rows={2}
                    placeholder="Quote text…"
                    value={form.quote.text}
                    onChange={(e) => setForm((p) => ({ ...p, quote: { ...p.quote, text: e.target.value } }))}
                  />
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Input
                      placeholder="Author name"
                      value={form.quote.author}
                      onChange={(e) => setForm((p) => ({ ...p, quote: { ...p.quote, author: e.target.value } }))}
                    />
                    <Input
                      placeholder="Role / Title"
                      value={form.quote.role}
                      onChange={(e) => setForm((p) => ({ ...p, quote: { ...p.quote, role: e.target.value } }))}
                    />
                  </div>
                </div>

                <FaqListEditor items={form.faqs} onChange={(faqs) => setForm((p) => ({ ...p, faqs }))} />

                <div className="space-y-3 rounded-xl border border-zinc-200 p-4">
                  <Label>Closing CTA</Label>
                  <Input
                    required
                    placeholder="CTA heading"
                    value={form.cta.heading}
                    onChange={(e) => setForm((p) => ({ ...p, cta: { ...p.cta, heading: e.target.value } }))}
                  />
                  <Textarea
                    required
                    rows={2}
                    placeholder="CTA description"
                    value={form.cta.description}
                    onChange={(e) => setForm((p) => ({ ...p, cta: { ...p.cta, description: e.target.value } }))}
                  />
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Input
                      required
                      placeholder="Button text"
                      value={form.cta.buttonText}
                      onChange={(e) => setForm((p) => ({ ...p, cta: { ...p.cta, buttonText: e.target.value } }))}
                    />
                    <Input
                      required
                      placeholder="/#contact"
                      value={form.cta.href}
                      onChange={(e) => setForm((p) => ({ ...p, cta: { ...p.cta, href: e.target.value } }))}
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="seo" className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>SEO Title</Label>
                    <Input
                      placeholder="Optional custom meta title"
                      value={form.seo.title}
                      onChange={(e) => setForm((p) => ({ ...p, seo: { ...p.seo, title: e.target.value } }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>SEO Description</Label>
                    <Input
                      placeholder="Optional custom meta description"
                      value={form.seo.description}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, seo: { ...p.seo, description: e.target.value } }))
                      }
                    />
                  </div>
                </div>
                <MediaPickerField
                  label="Social Share Image (OG)"
                  accept="image"
                  value={form.seo.socialImage}
                  onChange={(socialImage) =>
                    setForm((p) => ({ ...p, seo: { ...p.seo, socialImage } }))
                  }
                />
              </TabsContent>
            </Tabs>

            <div className="flex justify-end gap-2 border-t border-zinc-200 pt-4">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="brand" disabled={saving}>
                {saving ? 'Saving…' : editingId ? 'Save Changes' : 'Create Case Study'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
