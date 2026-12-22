'use client'

import React, { useState } from 'react'
import { ArrowDown, ArrowUp, Code2, Copy, ExternalLink, FileCode2, GripVertical, Pencil, Plus, Redo2, RotateCcw, Sparkles, Trash2, Undo2 } from 'lucide-react'
import { toast } from 'sonner'
import { deleteCollectionDoc, saveCollectionDoc, slugify } from '../_lib/api'
import { MediaPickerField } from '../_components/MediaPickerField'
import { FaqListEditor } from '../_components/RepeaterFields'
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
import { Alert } from '../_components/ui/alert'

export interface PageSectionItem {
  sectionKey: string
  heading: string
  body: string
  layout: 'default' | 'dark' | 'lime' | 'split'
  enabled: boolean
}

export interface PageDoc {
  id: string
  slug: string
  title: string
  routePath: string
  enabled: boolean
  template: number
  sortOrder: number
  hero: {
    eyebrow: string
    heading: string
    subheading: string
    ctaLabel: string
    ctaHref: string
  }
  sections: PageSectionItem[]
  faqEnabled: boolean
  faqHeading: string
  faqs: Array<{ question: string; answer: string }>
  customCodeEnabled: boolean
  customCode: string
  seo: {
    title: string
    description: string
    socialImage: string
  }
}

const STANDARD_PAGES: Array<{ slug: string; title: string; routePath: string }> = [
  { slug: 'home', title: 'Homepage', routePath: '/' },
  { slug: 'about', title: 'About', routePath: '/about' },
  { slug: 'blog', title: 'Journal / Blog', routePath: '/blog' },
  { slug: 'case-studies', title: 'Case Studies', routePath: '/case-studies' },
  { slug: 'resources', title: 'Resources Hub', routePath: '/learn-performance-marketing' },
  { slug: 'courses-playbooks', title: 'Courses & Playbooks', routePath: '/learn' },
  { slug: 'free-resources', title: 'Free Resources', routePath: '/learn/free-resources' },
  { slug: 'one-on-one-session', title: '1:1 Sessions', routePath: '/one-on-one-session' },
  { slug: 'marketing-calculators', title: 'Marketing Calculators', routePath: '/marketing-calculators' },
  { slug: 'testimonials', title: 'Testimonials', routePath: '/testimonials' },
  { slug: 'updates', title: 'Month in a Nutshell (Updates)', routePath: '/updates' },
]

const EMPTY_PAGE = (): Omit<PageDoc, 'id'> => ({
  slug: '',
  title: '',
  routePath: '/',
  enabled: true,
  template: 1,
  sortOrder: 0,
  hero: { eyebrow: '', heading: '', subheading: '', ctaLabel: '', ctaHref: '' },
  sections: [],
  faqEnabled: true,
  faqHeading: 'Frequently Asked Questions',
  faqs: [],
  customCodeEnabled: false,
  customCode: '',
  seo: { title: '', description: '', socialImage: '' },
})

function buildAiPrompt(page: Omit<PageDoc, 'id'>): string {
  return `You are redesigning the "${page.title || 'Page'}" page (route: ${page.routePath || '/'}) for Pakharsangve (a performance marketing consultancy & creative studio).

STRICT DESIGN SYSTEM & THEME RULES (DO NOT DEVIATE):
1. Colors & Surfaces:
   - Light paper background: bg-(--bg) (#F3F3F3)
   - Primary brand orange: text-(--primary-clr) / bg-(--primary-clr) (#FF6A13)
   - Dark obsidian contrast sections: bg-[#121212] or bg-[#050606] with text-white
   - Lime accent pills/buttons: bg-lime-300 text-neutral-950
   - Neutral text: text-neutral-950 / text-neutral-600 on light; text-white / text-neutral-300 on dark
   - Card borders: border-neutral-200/90 on light; border-neutral-800 on dark
2. Typography & Spacing:
   - Fonts: Plus Jakarta Sans (font-sans) & Inter (font-inter), monospace eyebrows (text-xs font-mono uppercase tracking-[0.22em])
   - Display headings: tracking-tight / tracking-[-0.04em], leading-[0.96]
   - Container: max-w-7xl mx-auto px-5 sm:px-12 lg:px-20
   - Rounded corners: rounded-3xl and rounded-4xl for cards/sections, rounded-full for buttons/pills
3. Output Format:
   - Return ONLY clean, self-contained HTML with Tailwind CSS v4 utility classes (no <html>, <head>, <body>, or external CSS/JS frameworks).
   - Keep it 100% responsive from 320px mobile to 1440px+ desktop with zero horizontal overflow.
   - Do NOT invent new brand colors, fonts, or generic SaaS gradients.

CURRENT PAGE CONTEXT:
- Title: ${page.title}
- Route: ${page.routePath}
- Hero Heading: ${page.hero.heading || '(default)'}
- Hero Subheading: ${page.hero.subheading || '(default)'}
- Existing Sections: ${page.sections.map((s) => s.heading).join(', ') || 'None'}

MY REQUESTED CHANGES:
[Describe the layout or section changes you want here...]`
}

export function PagesWorkspace({
  initialDocs,
  openNewOnMount = false,
}: {
  initialDocs: PageDoc[]
  openNewOnMount?: boolean
}) {
  const [docs, setDocs] = useState<PageDoc[]>(() =>
    [...initialDocs].sort((a, b) => a.sortOrder - b.sortOrder),
  )
  const [dragId, setDragId] = useState<string | null>(null)
  const [dragOverId, setDragOverId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(openNewOnMount)
  const [form, setForm] = useState(EMPTY_PAGE)
  const [saving, setSaving] = useState(false)
  const [seeding, setSeeding] = useState(false)
  const [codeHistory, setCodeHistory] = useState<
    Array<{ customCode: string; customCodeEnabled: boolean; template: number }>
  >([{ customCode: '', customCodeEnabled: false, template: 1 }])
  const [historyIdx, setHistoryIdx] = useState(0)

  const initHistoryFromPage = (page: { customCode: string; customCodeEnabled: boolean; template: number }) => {
    setCodeHistory([
      {
        customCode: page.customCode ?? '',
        customCodeEnabled: Boolean(page.customCodeEnabled),
        template: page.template ?? 1,
      },
    ])
    setHistoryIdx(0)
  }

  const pushCodeHistory = (next: { customCode: string; customCodeEnabled: boolean; template: number }) => {
    setCodeHistory((prev) => {
      const sliced = prev.slice(0, historyIdx + 1)
      const last = sliced[sliced.length - 1]
      if (
        last &&
        last.customCode === next.customCode &&
        last.customCodeEnabled === next.customCodeEnabled &&
        last.template === next.template
      ) {
        return sliced
      }
      const updated = [...sliced, next].slice(-30)
      setHistoryIdx(updated.length - 1)
      return updated
    })
  }

  const canUndoCode = historyIdx > 0
  const canRedoCode = historyIdx < codeHistory.length - 1

  const handleUndoCode = () => {
    if (!canUndoCode) return
    const nextIdx = historyIdx - 1
    const snap = codeHistory[nextIdx]
    setHistoryIdx(nextIdx)
    setForm((p) => ({
      ...p,
      customCode: snap.customCode,
      customCodeEnabled: snap.customCodeEnabled,
      template: snap.template,
    }))
    toast.success('Undid custom code change')
  }

  const handleRedoCode = () => {
    if (!canRedoCode) return
    const nextIdx = historyIdx + 1
    const snap = codeHistory[nextIdx]
    setHistoryIdx(nextIdx)
    setForm((p) => ({
      ...p,
      customCode: snap.customCode,
      customCodeEnabled: snap.customCodeEnabled,
      template: snap.template,
    }))
    toast.success('Redid custom code change')
  }

  const handleResetDefaultLayout = () => {
    const resetSnap = { customCode: '', customCodeEnabled: false, template: 1 }
    pushCodeHistory(resetSnap)
    setForm((p) => ({
      ...p,
      customCode: '',
      customCodeEnabled: false,
      template: 1,
      enabled: true,
    }))
    toast.success('Reset to default layout (use Undo if you want to restore)')
  }

  const openCreate = () => {
    const empty = EMPTY_PAGE()
    setEditingId(null)
    setForm(empty)
    initHistoryFromPage(empty)
    setDialogOpen(true)
  }

  const openEdit = (doc: PageDoc) => {
    setEditingId(doc.id)
    setForm({ ...doc })
    initHistoryFromPage(doc)
    setDialogOpen(true)
  }

  const toggleFaqEnabled = async (doc: PageDoc, next: boolean) => {
    setDocs((prev) => prev.map((d) => (d.id === doc.id ? { ...d, faqEnabled: next } : d)))
    try {
      await saveCollectionDoc('pages', doc.id, { faqEnabled: next })
      toast.success(next ? `FAQs enabled on ${doc.title}` : `FAQs hidden on ${doc.title}`)
    } catch {
      setDocs((prev) => prev.map((d) => (d.id === doc.id ? { ...d, faqEnabled: !next } : d)))
      toast.error('Unable to update FAQ visibility')
    }
  }

  const handleInitStandardPages = async () => {
    setSeeding(true)
    try {
      const existingRoutes = new Set(docs.map((d) => d.routePath))
      const missing = STANDARD_PAGES.filter((p) => !existingRoutes.has(p.routePath))
      if (missing.length === 0) {
        toast.info('All standard pages are already configured')
        return
      }
      const created: PageDoc[] = []
      for (const p of missing) {
        const res = await saveCollectionDoc<Record<string, unknown>>('pages', null, {
          ...EMPTY_PAGE(),
          slug: p.slug,
          title: p.title,
          routePath: p.routePath,
        })
        created.push({
          ...EMPTY_PAGE(),
          id: String(res.id),
          slug: p.slug,
          title: p.title,
          routePath: p.routePath,
        })
      }
      setDocs((prev) => [...created, ...prev])
      toast.success(`Created ${created.length} standard pages`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to initialize pages')
    } finally {
      setSeeding(false)
    }
  }

  const handleCopyPrompt = async () => {
    await navigator.clipboard.writeText(buildAiPrompt(form))
    toast.success('Theme-locked AI prompt copied to clipboard!')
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
        withOrder.map((d) => saveCollectionDoc('pages', d.id, { sortOrder: d.sortOrder })),
      )
      toast.success('Page order saved')
    } catch {
      toast.error('Failed to save page order')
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
      const saved = await saveCollectionDoc<Record<string, unknown>>('pages', editingId, payload)
      const normalized: PageDoc = { ...form, id: String(saved.id), slug: String(saved.slug) }
      setDocs((prev) =>
        editingId ? prev.map((d) => (d.id === editingId ? normalized : d)) : [normalized, ...prev],
      )
      setDialogOpen(false)
      toast.success(editingId ? 'Page configuration saved' : 'Page created')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save page')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteCollectionDoc('pages', id)
      setDocs((prev) => prev.filter((d) => d.id !== id))
      toast.success('Page deleted')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed')
    }
  }

  const moveSection = (idx: number, dir: -1 | 1) => {
    const target = idx + dir
    if (target < 0 || target >= form.sections.length) return
    const copy = [...form.sections]
    ;[copy[idx], copy[target]] = [copy[target], copy[idx]]
    setForm((p) => ({ ...p, sections: copy }))
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-zinc-500">
          Customize page sections, per-page FAQs, and AI-assisted custom layouts.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => void handleInitStandardPages()} disabled={seeding}>
            <Sparkles className="h-4 w-4 text-[#FF6A13]" />
            {seeding ? 'Creating…' : 'Quick-Create Standard Pages'}
          </Button>
          <Button type="button" variant="brand" size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Page
          </Button>
        </div>
      </div>

      {docs.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <FileCode2 className="h-10 w-10 text-zinc-300" />
            <p className="mt-3 text-sm font-medium text-zinc-900">No custom page configs yet</p>
            <p className="mt-1 max-w-md text-xs text-zinc-500">
              Click “Quick-Create Standard Pages” to populate all site routes, then customize sections,
              per-page FAQs, or AI custom code for any page.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {docs.map((doc) => (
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
                dragId === doc.id ? 'opacity-50 scale-[0.98]' : ''
              } ${
                dragOverId === doc.id && dragId !== doc.id
                  ? 'ring-2 ring-[#FF6A13] border-[#FF6A13] bg-orange-50/50 scale-[1.01] shadow-md'
                  : ''
              }`}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="inline-flex h-6 w-6 items-center justify-center rounded text-zinc-400 hover:text-zinc-700 cursor-grab active:cursor-grabbing"
                      title="Drag to reorder"
                    >
                      <GripVertical className="h-4 w-4" />
                    </span>
                    <Badge variant="outline" className="font-mono text-xs">
                      {doc.routePath}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {doc.customCodeEnabled && (
                      <Badge variant="brand" className="text-[10px]">
                        <Code2 className="h-3 w-3" /> Custom AI
                      </Badge>
                    )}
                    <Badge variant={doc.enabled ? 'success' : 'secondary'}>
                      {doc.enabled ? 'Active' : 'Disabled'}
                    </Badge>
                  </div>
                </div>
                <CardTitle className="pt-2 text-base">{doc.title}</CardTitle>
                <CardDescription className="text-xs">
                  {doc.sections.length} custom sections · {doc.faqs.length} FAQs
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-3 pt-0">
                <div className="flex items-center justify-between border-t border-zinc-100 pt-3">
                  <label className="flex items-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer">
                    <Switch checked={doc.faqEnabled} onCheckedChange={(v) => void toggleFaqEnabled(doc, v)} />
                    Show FAQs
                  </label>
                  <div className="flex items-center gap-1">
                    <Button type="button" variant="ghost" size="icon" asChild title={`Open ${doc.routePath}`}>
                      <a href={doc.routePath || '/'} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={() => openEdit(doc)}>
                      <Pencil className="h-3.5 w-3.5" />
                      Customize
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
            <DialogTitle>{editingId ? `Customize Page: ${form.title}` : 'Create Page Configuration'}</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-5">
            <Tabs defaultValue="basics">
              <TabsList>
                <TabsTrigger value="basics">Basics & Hero</TabsTrigger>
                <TabsTrigger value="sections">Sections ({form.sections.length})</TabsTrigger>
                <TabsTrigger value="faqs">Page FAQs ({form.faqs.length})</TabsTrigger>
                <TabsTrigger value="seo">SEO</TabsTrigger>
                <TabsTrigger value="ai">Custom Code & AI Prompt</TabsTrigger>
              </TabsList>

              <TabsContent value="basics" className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label>Page Title</Label>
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
                    <Label>Route Path</Label>
                    <Input
                      required
                      className="font-mono text-xs"
                      placeholder="/about"
                      value={form.routePath}
                      onChange={(e) => setForm((p) => ({ ...p, routePath: e.target.value }))}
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

                <div className="space-y-3 rounded-xl border border-zinc-200 p-4">
                  <Label>Hero Overrides (optional)</Label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      placeholder="Eyebrow"
                      value={form.hero.eyebrow}
                      onChange={(e) => setForm((p) => ({ ...p, hero: { ...p.hero, eyebrow: e.target.value } }))}
                    />
                    <Input
                      placeholder="Heading"
                      value={form.hero.heading}
                      onChange={(e) => setForm((p) => ({ ...p, hero: { ...p.hero, heading: e.target.value } }))}
                    />
                  </div>
                  <Textarea
                    rows={2}
                    placeholder="Subheading…"
                    value={form.hero.subheading}
                    onChange={(e) => setForm((p) => ({ ...p, hero: { ...p.hero, subheading: e.target.value } }))}
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      placeholder="CTA Label"
                      value={form.hero.ctaLabel}
                      onChange={(e) => setForm((p) => ({ ...p, hero: { ...p.hero, ctaLabel: e.target.value } }))}
                    />
                    <Input
                      placeholder="CTA Href"
                      value={form.hero.ctaHref}
                      onChange={(e) => setForm((p) => ({ ...p, hero: { ...p.hero, ctaHref: e.target.value } }))}
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="sections" className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Custom Dynamic Sections</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        sections: [
                          ...p.sections,
                          {
                            sectionKey: `section-${p.sections.length + 1}`,
                            heading: '',
                            body: '',
                            layout: 'default',
                            enabled: true,
                          },
                        ],
                      }))
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Section
                  </Button>
                </div>

                {form.sections.map((sec, idx) => (
                  <div key={idx} className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50/50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Select
                          value={sec.layout}
                          onValueChange={(layout: PageSectionItem['layout']) =>
                            setForm((p) => ({
                              ...p,
                              sections: p.sections.map((s, i) => (i === idx ? { ...s, layout } : s)),
                            }))
                          }
                        >
                          <SelectTrigger className="w-36 h-8 text-xs bg-white"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="default">Light Paper</SelectItem>
                            <SelectItem value="dark">Obsidian Dark</SelectItem>
                            <SelectItem value="lime">Lime Accent</SelectItem>
                            <SelectItem value="split">Split 2-Col</SelectItem>
                          </SelectContent>
                        </Select>
                        <Switch
                          checked={sec.enabled}
                          onCheckedChange={(enabled) =>
                            setForm((p) => ({
                              ...p,
                              sections: p.sections.map((s, i) => (i === idx ? { ...s, enabled } : s)),
                            }))
                          }
                        />
                      </div>
                      <div className="flex items-center gap-1">
                        <Button type="button" variant="ghost" size="icon" disabled={idx === 0} onClick={() => moveSection(idx, -1)}>
                          <ArrowUp className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled={idx === form.sections.length - 1}
                          onClick={() => moveSection(idx, 1)}
                        >
                          <ArrowDown className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="text-red-600"
                          onClick={() => setForm((p) => ({ ...p, sections: p.sections.filter((_, i) => i !== idx) }))}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    <Input
                      required
                      placeholder="Section heading"
                      value={sec.heading}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          sections: p.sections.map((s, i) => (i === idx ? { ...s, heading: e.target.value } : s)),
                        }))
                      }
                    />
                    <Textarea
                      rows={3}
                      placeholder="Section body…"
                      value={sec.body}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          sections: p.sections.map((s, i) => (i === idx ? { ...s, body: e.target.value } : s)),
                        }))
                      }
                    />
                  </div>
                ))}
              </TabsContent>

              <TabsContent value="faqs" className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-200 p-4">
                  <div className="space-y-1">
                    <Label>Show FAQs on this page</Label>
                    <p className="text-xs text-zinc-500">Toggle off to hide the FAQ section on {form.routePath}.</p>
                  </div>
                  <Switch
                    checked={form.faqEnabled}
                    onCheckedChange={(faqEnabled) => setForm((p) => ({ ...p, faqEnabled }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>FAQ Section Heading</Label>
                  <Input
                    value={form.faqHeading}
                    onChange={(e) => setForm((p) => ({ ...p, faqHeading: e.target.value }))}
                  />
                </div>
                <FaqListEditor items={form.faqs} onChange={(faqs) => setForm((p) => ({ ...p, faqs }))} />
              </TabsContent>

              <TabsContent value="seo" className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>SEO Meta Title</Label>
                    <Input
                      placeholder="Custom page title"
                      value={form.seo.title}
                      onChange={(e) => setForm((p) => ({ ...p, seo: { ...p.seo, title: e.target.value } }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>SEO Meta Description</Label>
                    <Input
                      placeholder="Search result summary"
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

              <TabsContent value="ai" className="space-y-4">
                <Alert>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <p className="font-medium text-zinc-950">AI Redesign Prompt (Theme-Locked)</p>
                      <p className="text-xs text-zinc-600">
                        Copy this prompt into any AI assistant and describe your desired changes. It locks the AI to
                        Pakharsangve’s exact colors, typography, and Tailwind v4 classes so the result matches your site.
                      </p>
                    </div>
                    <Button type="button" variant="brand" size="sm" onClick={() => void handleCopyPrompt()} className="shrink-0">
                      <Copy className="h-4 w-4" />
                      Copy AI Prompt
                    </Button>
                  </div>
                </Alert>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 p-3.5">
                  <div>
                    <Label>Enable Custom AI Code on {form.routePath}</Label>
                    <p className="text-xs text-zinc-500">
                      When enabled, your custom HTML/Tailwind snippet renders on this page.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!canUndoCode}
                      onClick={handleUndoCode}
                      title="Undo custom code change"
                    >
                      <Undo2 className="h-3.5 w-3.5" />
                      Undo
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!canRedoCode}
                      onClick={handleRedoCode}
                      title="Redo custom code change"
                    >
                      <Redo2 className="h-3.5 w-3.5" />
                      Redo
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleResetDefaultLayout}
                      title="Disable custom AI code and restore default page layout"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset to Default Layout
                    </Button>
                    <Button type="button" variant="ghost" size="sm" asChild>
                      <a href={form.routePath || '/'} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="h-3.5 w-3.5" />
                        Preview
                      </a>
                    </Button>
                    <Switch
                      checked={form.customCodeEnabled}
                      onCheckedChange={(customCodeEnabled) => {
                        pushCodeHistory({
                          customCode: form.customCode,
                          customCodeEnabled,
                          template: form.template,
                        })
                        setForm((p) => ({ ...p, customCodeEnabled }))
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="page-custom-code">Custom HTML + Tailwind Code</Label>
                  <Textarea
                    id="page-custom-code"
                    rows={12}
                    className="font-mono text-xs leading-relaxed"
                    placeholder='<section class="bg-(--bg) py-20 px-5 sm:px-12 lg:px-20">...</section>'
                    value={form.customCode}
                    onChange={(e) => {
                      const customCode = e.target.value
                      pushCodeHistory({
                        customCode,
                        customCodeEnabled: form.customCodeEnabled,
                        template: form.template,
                      })
                      setForm((p) => ({ ...p, customCode }))
                    }}
                  />
                </div>
              </TabsContent>
            </Tabs>

            <div className="flex justify-end gap-2 border-t border-zinc-200 pt-4">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="brand" disabled={saving}>
                {saving ? 'Saving…' : 'Save Page'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
