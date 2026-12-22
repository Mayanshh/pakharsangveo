'use client'

import React, { useMemo, useState } from 'react'
import { GripVertical, Package, Pencil, Plus, Trash2 } from 'lucide-react'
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

const PRODUCT_CATEGORIES = ['Courses', 'Playbooks', 'Guides', 'Templates', 'Mentorship'] as const
const PRODUCT_LEVELS = ['All Levels', 'Intermediate', 'Advanced', '1:1 Tailored'] as const

export interface ProductDoc {
  id: string
  slug: string
  category: (typeof PRODUCT_CATEGORIES)[number]
  badge: string
  featured: boolean
  sortOrder: number
  title: string
  subtitle: string
  summary: string
  price: string
  originalPrice: string
  billingNote: string
  deliveryFormat: string
  level: (typeof PRODUCT_LEVELS)[number]
  durationOrSize: string
  lastUpdated: string
  heroImage: string
  checkoutUrl: string
  secondaryCta: { label: string; href: string }
  highlights: string[]
  outcomes: string[]
  deliverables: Array<{ title: string; detail: string }>
  curriculum: Array<{
    number: string
    title: string
    durationOrScope: string
    description: string
    topics: string[]
  }>
  previews: Array<{ src: string; alt: string; caption: string }>
  testimonial: { quote: string; author: string; role: string }
  faqs: Array<{ question: string; answer: string }>
  seo: { title: string; description: string; socialImage: string }
}

const EMPTY_PRODUCT = (): Omit<ProductDoc, 'id'> => ({
  slug: '',
  category: 'Playbooks',
  badge: '',
  featured: false,
  sortOrder: 0,
  title: '',
  subtitle: '',
  summary: '',
  price: '₹999',
  originalPrice: '',
  billingNote: 'One-time purchase • Instant access',
  deliveryFormat: 'PDF + Notion Workspace',
  level: 'All Levels',
  durationOrSize: '120 Pages',
  lastUpdated: 'Dec 2026',
  heroImage: '/images/img1.jpg',
  checkoutUrl: '/#contact',
  secondaryCta: { label: '', href: '' },
  highlights: [],
  outcomes: [],
  deliverables: [],
  curriculum: [],
  previews: [],
  testimonial: { quote: '', author: '', role: '' },
  faqs: [],
  seo: { title: '', description: '', socialImage: '' },
})

export function ProductsWorkspace({
  initialDocs,
  openNewOnMount = false,
}: {
  initialDocs: ProductDoc[]
  openNewOnMount?: boolean
}) {
  const [docs, setDocs] = useState<ProductDoc[]>(() =>
    [...initialDocs].sort((a, b) => a.sortOrder - b.sortOrder),
  )
  const [dragId, setDragId] = useState<string | null>(null)
  const [dragOverId, setDragOverId] = useState<string | null>(null)
  const [catFilter, setCatFilter] = useState<string>('All')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(openNewOnMount)
  const [form, setForm] = useState(EMPTY_PRODUCT)
  const [saving, setSaving] = useState(false)

  const filtered = useMemo(
    () => (catFilter === 'All' ? docs : docs.filter((d) => d.category === catFilter)),
    [docs, catFilter],
  )

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_PRODUCT())
    setDialogOpen(true)
  }

  const openEdit = (doc: ProductDoc) => {
    setEditingId(doc.id)
    setForm({ ...doc })
    setDialogOpen(true)
  }

  const toggleFeatured = async (doc: ProductDoc, next: boolean) => {
    setDocs((prev) => prev.map((d) => (d.id === doc.id ? { ...d, featured: next } : d)))
    try {
      await saveCollectionDoc('products', doc.id, { featured: next })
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
        withOrder.map((d) => saveCollectionDoc('products', d.id, { sortOrder: d.sortOrder })),
      )
      toast.success('Product order saved')
    } catch {
      toast.error('Failed to save product order')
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
        curriculum: form.curriculum.map((c) => ({
          ...c,
          topics: c.topics.filter(Boolean).map((text) => ({ text })),
        })),
      }
      const saved = await saveCollectionDoc<Record<string, unknown>>('products', editingId, payload)
      const normalized: ProductDoc = { ...form, id: String(saved.id), slug: String(saved.slug) }
      setDocs((prev) =>
        editingId ? prev.map((d) => (d.id === editingId ? normalized : d)) : [normalized, ...prev],
      )
      setDialogOpen(false)
      toast.success(editingId ? 'Product updated' : 'Product created')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save product')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteCollectionDoc('products', id)
      setDocs((prev) => prev.filter((d) => d.id !== id))
      toast.success('Product deleted')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {['All', ...PRODUCT_CATEGORIES].map((cat) => (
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
          Add Product
        </Button>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <Package className="h-10 w-10 text-zinc-300" />
            <p className="mt-3 text-sm font-medium text-zinc-900">No products in this category</p>
            <Button type="button" variant="brand" size="sm" className="mt-4" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Create Product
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
                    <Badge variant="brand">{doc.price}</Badge>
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
        <DialogContent className="max-w-5xl">
          <DialogHeader>
            <DialogTitle>{editingId ? `Edit Product: ${form.title}` : 'Create Product'}</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-5">
            <Tabs defaultValue="basics">
              <TabsList>
                <TabsTrigger value="basics">Basics & Pricing</TabsTrigger>
                <TabsTrigger value="highlights">Highlights & Deliverables</TabsTrigger>
                <TabsTrigger value="curriculum">Curriculum</TabsTrigger>
                <TabsTrigger value="extras">Previews, Quote & FAQs</TabsTrigger>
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
                      onValueChange={(category: ProductDoc['category']) => setForm((p) => ({ ...p, category }))}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {PRODUCT_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Level</Label>
                    <Select
                      value={form.level}
                      onValueChange={(level: ProductDoc['level']) => setForm((p) => ({ ...p, level }))}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {PRODUCT_LEVELS.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Price</Label>
                    <Input required value={form.price} onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Original Price (optional)</Label>
                    <Input value={form.originalPrice} onChange={(e) => setForm((p) => ({ ...p, originalPrice: e.target.value }))} />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label>Badge (optional)</Label>
                    <Input value={form.badge} placeholder="Most Popular" onChange={(e) => setForm((p) => ({ ...p, badge: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Delivery Format</Label>
                    <Input required value={form.deliveryFormat} onChange={(e) => setForm((p) => ({ ...p, deliveryFormat: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Duration / Size</Label>
                    <Input required value={form.durationOrSize} onChange={(e) => setForm((p) => ({ ...p, durationOrSize: e.target.value }))} />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label>Billing Note</Label>
                    <Input required value={form.billingNote} onChange={(e) => setForm((p) => ({ ...p, billingNote: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Checkout URL</Label>
                    <Input required value={form.checkoutUrl} onChange={(e) => setForm((p) => ({ ...p, checkoutUrl: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Last Updated</Label>
                    <Input required value={form.lastUpdated} onChange={(e) => setForm((p) => ({ ...p, lastUpdated: e.target.value }))} />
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
                  Feature as spotlight product
                </label>
              </TabsContent>

              <TabsContent value="highlights" className="space-y-6">
                <StringListEditor
                  label="Key Highlights"
                  items={form.highlights}
                  onChange={(highlights) => setForm((p) => ({ ...p, highlights }))}
                />
                <StringListEditor
                  label="What You Will Achieve (Outcomes)"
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

              <TabsContent value="curriculum" className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Curriculum Modules ({form.curriculum.length})</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        curriculum: [
                          ...p.curriculum,
                          {
                            number: String(p.curriculum.length + 1).padStart(2, '0'),
                            title: '',
                            durationOrScope: '',
                            description: '',
                            topics: [],
                          },
                        ],
                      }))
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Module
                  </Button>
                </div>
                {form.curriculum.map((mod, idx) => (
                  <div key={idx} className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50/50 p-4">
                    <div className="flex items-center gap-2">
                      <Input
                        className="w-20 font-mono"
                        value={mod.number}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            curriculum: p.curriculum.map((m, i) => (i === idx ? { ...m, number: e.target.value } : m)),
                          }))
                        }
                      />
                      <Input
                        placeholder="Module title"
                        value={mod.title}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            curriculum: p.curriculum.map((m, i) => (i === idx ? { ...m, title: e.target.value } : m)),
                          }))
                        }
                      />
                      <Input
                        className="w-44"
                        placeholder="Duration / Scope"
                        value={mod.durationOrScope}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            curriculum: p.curriculum.map((m, i) =>
                              i === idx ? { ...m, durationOrScope: e.target.value } : m,
                            ),
                          }))
                        }
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-red-600 shrink-0"
                        onClick={() =>
                          setForm((p) => ({ ...p, curriculum: p.curriculum.filter((_, i) => i !== idx) }))
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <Textarea
                      rows={2}
                      placeholder="Module description…"
                      value={mod.description}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          curriculum: p.curriculum.map((m, i) =>
                            i === idx ? { ...m, description: e.target.value } : m,
                          ),
                        }))
                      }
                    />
                    <StringListEditor
                      label="Topics"
                      items={mod.topics}
                      onChange={(topics) =>
                        setForm((p) => ({
                          ...p,
                          curriculum: p.curriculum.map((m, i) => (i === idx ? { ...m, topics } : m)),
                        }))
                      }
                    />
                  </div>
                ))}
              </TabsContent>

              <TabsContent value="extras" className="space-y-6">
                <div className="space-y-3 rounded-xl border border-zinc-200 p-4">
                  <Label>Buyer Testimonial (optional)</Label>
                  <Textarea
                    rows={2}
                    placeholder="Quote…"
                    value={form.testimonial.quote}
                    onChange={(e) => setForm((p) => ({ ...p, testimonial: { ...p.testimonial, quote: e.target.value } }))}
                  />
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Input
                      placeholder="Author"
                      value={form.testimonial.author}
                      onChange={(e) => setForm((p) => ({ ...p, testimonial: { ...p.testimonial, author: e.target.value } }))}
                    />
                    <Input
                      placeholder="Role"
                      value={form.testimonial.role}
                      onChange={(e) => setForm((p) => ({ ...p, testimonial: { ...p.testimonial, role: e.target.value } }))}
                    />
                  </div>
                </div>

                <FaqListEditor items={form.faqs} onChange={(faqs) => setForm((p) => ({ ...p, faqs }))} />

                <div className="space-y-4 rounded-xl border border-zinc-200 p-4">
                  <div>
                    <Label className="text-sm font-semibold">SEO & Social Sharing</Label>
                    <p className="text-xs text-zinc-500">
                      Optional overrides for this product&apos;s meta title, description, and OpenGraph image.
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
                {saving ? 'Saving…' : editingId ? 'Save Changes' : 'Create Product'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
