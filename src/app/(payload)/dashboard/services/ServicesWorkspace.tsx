'use client'

import React, { useState } from 'react'
import { BriefcaseBusiness, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { deleteCollectionDoc, saveCollectionDoc, slugify } from '../_lib/api'
import { MediaPickerField } from '../_components/MediaPickerField'
import {
  DeliverableListEditor,
  FaqListEditor,
  MetricListEditor,
  ProcessListEditor,
  StringListEditor,
} from '../_components/RepeaterFields'
import { Button } from '../_components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../_components/ui/card'
import { Badge } from '../_components/ui/badge'
import { Input } from '../_components/ui/input'
import { Label } from '../_components/ui/label'
import { Textarea } from '../_components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../_components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../_components/ui/tabs'

export interface ServiceDoc {
  id: string
  slug: string
  title: string
  tagline: string
  description: string
  subItems: string[]
  heroImage: string
  accentColor: string
  metrics: Array<{ label: string; value: string }>
  deliverables: Array<{ title: string; description: string }>
  process: Array<{ number: string; title: string; description: string }>
  faqs: Array<{ question: string; answer: string }>
}

const EMPTY_SERVICE = (): Omit<ServiceDoc, 'id'> => ({
  slug: '',
  title: '',
  tagline: '',
  description: '',
  subItems: [],
  heroImage: '/images/img1.jpg',
  accentColor: '#FF6A13',
  metrics: [],
  deliverables: [],
  process: [],
  faqs: [],
})

export function ServicesWorkspace({
  initialDocs,
  openNewOnMount = false,
}: {
  initialDocs: ServiceDoc[]
  openNewOnMount?: boolean
}) {
  const [docs, setDocs] = useState<ServiceDoc[]>(initialDocs)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(openNewOnMount)
  const [form, setForm] = useState(EMPTY_SERVICE)
  const [saving, setSaving] = useState(false)

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_SERVICE())
    setDialogOpen(true)
  }

  const openEdit = (doc: ServiceDoc) => {
    setEditingId(doc.id)
    setForm({ ...doc })
    setDialogOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        ...form,
        slug: form.slug.trim() || slugify(form.title),
        subItems: form.subItems.filter(Boolean).map((item) => ({ item })),
      }
      const saved = await saveCollectionDoc<Record<string, unknown>>('services', editingId, payload)
      const normalized: ServiceDoc = {
        ...form,
        id: String(saved.id),
        slug: String(saved.slug),
      }
      setDocs((prev) =>
        editingId ? prev.map((d) => (d.id === editingId ? normalized : d)) : [normalized, ...prev],
      )
      setDialogOpen(false)
      toast.success(editingId ? 'Service updated' : 'Service created')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save service')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteCollectionDoc('services', id)
      setDocs((prev) => prev.filter((d) => d.id !== id))
      toast.success('Service deleted')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-zinc-500">{docs.length} configured services</p>
        <Button type="button" variant="brand" size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Service
        </Button>
      </div>

      {docs.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <BriefcaseBusiness className="h-10 w-10 text-zinc-300" />
            <p className="mt-3 text-sm font-medium text-zinc-900">No services yet</p>
            <Button type="button" variant="brand" size="sm" className="mt-4" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Create First Service
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {docs.map((doc) => (
            <Card key={doc.id} className="overflow-hidden flex flex-col justify-between">
              <div>
                <div className="relative h-40 w-full bg-zinc-100 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={doc.heroImage} alt={doc.title} className="h-full w-full object-cover" />
                  <span
                    className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-zinc-900 shadow-xs"
                  >
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: doc.accentColor }} />
                    /{doc.slug}
                  </span>
                </div>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">{doc.title}</CardTitle>
                  <CardDescription className="line-clamp-2">{doc.tagline}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 pb-4">
                  <div className="flex flex-wrap gap-1.5">
                    {doc.subItems.map((sub, i) => (
                      <Badge key={i} variant="secondary">
                        {sub}
                      </Badge>
                    ))}
                  </div>
                  <p className="text-xs text-zinc-500">
                    {doc.metrics.length} metrics · {doc.deliverables.length} deliverables · {doc.process.length} steps
                  </p>
                </CardContent>
              </div>
              <CardContent className="pt-0">
                <div className="flex items-center justify-between border-t border-zinc-100 pt-3">
                  <Button type="button" variant="outline" size="sm" onClick={() => openEdit(doc)}>
                    <Pencil className="h-3.5 w-3.5" />
                    Edit Service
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
            <DialogTitle>{editingId ? `Edit Service: ${form.title}` : 'Create Service'}</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-5">
            <Tabs defaultValue="overview">
              <TabsList>
                <TabsTrigger value="overview">Overview & Media</TabsTrigger>
                <TabsTrigger value="metrics">Metrics & Deliverables</TabsTrigger>
                <TabsTrigger value="process">Process & FAQs</TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="svc-title">Service Title</Label>
                    <Input
                      id="svc-title"
                      required
                      value={form.title}
                      onChange={(e) => {
                        const title = e.target.value
                        setForm((p) => ({ ...p, title, slug: editingId ? p.slug : slugify(title) }))
                      }}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="svc-slug">URL Slug</Label>
                    <Input
                      id="svc-slug"
                      required
                      className="font-mono text-xs"
                      value={form.slug}
                      onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="svc-tagline">Tagline</Label>
                  <Textarea
                    id="svc-tagline"
                    required
                    rows={2}
                    value={form.tagline}
                    onChange={(e) => setForm((p) => ({ ...p, tagline: e.target.value }))}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="svc-desc">Full Description</Label>
                  <Textarea
                    id="svc-desc"
                    required
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <MediaPickerField
                    label="Hero Image"
                    accept="image"
                    value={form.heroImage}
                    onChange={(heroImage) => setForm((p) => ({ ...p, heroImage }))}
                  />
                  <div className="space-y-1.5">
                    <Label htmlFor="svc-color">Accent Color</Label>
                    <div className="flex gap-2">
                      <Input
                        id="svc-color"
                        type="color"
                        className="h-9 w-14 p-1"
                        value={form.accentColor}
                        onChange={(e) => setForm((p) => ({ ...p, accentColor: e.target.value }))}
                      />
                      <Input
                        value={form.accentColor}
                        className="font-mono text-xs"
                        onChange={(e) => setForm((p) => ({ ...p, accentColor: e.target.value }))}
                      />
                    </div>
                  </div>
                </div>

                <StringListEditor
                  label="Sub-Items / Pillars"
                  items={form.subItems}
                  onChange={(subItems) => setForm((p) => ({ ...p, subItems }))}
                  placeholder="e.g. Paid Search"
                />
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

              <TabsContent value="process" className="space-y-6">
                <ProcessListEditor
                  items={form.process}
                  onChange={(process) => setForm((p) => ({ ...p, process }))}
                />
                <FaqListEditor
                  items={form.faqs}
                  onChange={(faqs) => setForm((p) => ({ ...p, faqs }))}
                />
              </TabsContent>
            </Tabs>

            <div className="flex justify-end gap-2 border-t border-zinc-200 pt-4">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="brand" disabled={saving}>
                {saving ? 'Saving…' : editingId ? 'Save Changes' : 'Create Service'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
