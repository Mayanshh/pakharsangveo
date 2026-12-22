'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowDown, ArrowUp, ExternalLink, Globe, Plus, RotateCcw, Save, Trash2, Undo2 } from 'lucide-react'
import { toast } from 'sonner'
import { saveGlobalDoc } from '../_lib/api'
import { MediaPickerField } from '../_components/MediaPickerField'
import { Button } from '../_components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../_components/ui/card'
import { Badge } from '../_components/ui/badge'
import { Input } from '../_components/ui/input'
import { Label } from '../_components/ui/label'
import { Textarea } from '../_components/ui/textarea'
import { Switch } from '../_components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../_components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../_components/ui/select'

const SECTION_LABELS: Record<string, { label: string; desc: string }> = {
  hero: { label: 'Editorial Hero (Main Hero)', desc: 'Headline with inline videos, floating stats & contact' },
  portraitHero: { label: 'Portrait Hero', desc: 'Full-screen portrait hero section' },
  clientLogosMarquee: { label: 'Client Logos Marquee', desc: 'Scrolling client & partner logo strip' },
  floatingVideo: { label: 'Floating Video Player', desc: 'Picture-in-picture story video' },
  about: { label: 'About & Selected Work', desc: 'Highlighted intro + 4 case studies + quotes' },
  learning: { label: 'Learn Performance Marketing', desc: 'Dark banner linking to the learning hub' },
  services: { label: 'Services List', desc: 'Interactive expandable service rows' },
  marquee: { label: 'Moving Text & Floating Media', desc: 'Giant dual scrolling marquee + floating pills/videos' },
  updates: { label: 'Latest Updates', desc: 'Month in a Nutshell horizontal carousel' },
  results: { label: 'Results Showcase', desc: 'Triple phone mockup case study highlight' },
  faqs: { label: 'Frequently Asked Questions', desc: 'Expandable FAQ accordion' },
}

const DEFAULT_SECTIONS = Object.keys(SECTION_LABELS).map((section) => ({
  section,
  enabled: true,
}))

function mergeHomepageSections(
  existing: Array<{ section: string; enabled?: boolean }> | undefined,
): Array<{ section: string; enabled?: boolean }> {
  if (!Array.isArray(existing) || existing.length === 0) return DEFAULT_SECTIONS
  const result = [...existing]
  const present = new Set(result.map((s) => s.section))
  DEFAULT_SECTIONS.forEach((def, idx) => {
    if (present.has(def.section)) return
    const prevKey = idx > 0 ? DEFAULT_SECTIONS[idx - 1].section : null
    const prevIdx = prevKey ? result.findIndex((s) => s.section === prevKey) : -1
    if (prevIdx !== -1) {
      result.splice(prevIdx + 1, 0, { ...def })
    } else {
      result.unshift({ ...def })
    }
    present.add(def.section)
  })
  return result
}

const DEFAULT_FLOATING_MEDIA = [
  { item: 'float-1', enabled: true, text: '', videoUrl: '/videos/p.mp4' },
  { item: 'float-2', enabled: true, text: 'Decades of experience', videoUrl: '' },
  { item: 'float-3', enabled: true, text: '', videoUrl: '/videos/p2.mp4' },
  { item: 'float-4', enabled: true, text: 'Clients in 30 countries', videoUrl: '' },
  { item: 'float-5', enabled: true, text: '', videoUrl: '/videos/p3.mp4' },
]

const SEO_PAGE_OPTIONS = [
  { label: 'Homepage', value: 'home' },
  { label: 'Blog index', value: 'blogIndex' },
  { label: 'Blog article', value: 'blogDetail' },
  { label: 'Case studies', value: 'caseStudies' },
  { label: 'Case study detail', value: 'caseStudyDetail' },
  { label: 'Service detail', value: 'serviceDetail' },
  { label: 'Products and learning', value: 'products' },
  { label: 'Learn performance marketing', value: 'learnLanding' },
  { label: 'About', value: 'about' },
  { label: '1:1 sessions', value: 'oneOnOneSessions' },
  { label: 'Product detail', value: 'productDetail' },
  { label: 'Free resources', value: 'freeResources' },
  { label: 'Free resource detail', value: 'freeResourceDetail' },
  { label: 'Testimonials', value: 'testimonials' },
  { label: 'Industry updates', value: 'updates' },
  { label: 'Updates quarter', value: 'updatesQuarter' },
  { label: 'Updates month', value: 'updatesMonth' },
  { label: 'Marketing calculators', value: 'marketingCalculators' },
]

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type SiteSettingsData = Record<string, any>

export function SiteSettingsWorkspace({ initialSettings }: { initialSettings: SiteSettingsData }) {
  const router = useRouter()
  const buildInitialState = (): SiteSettingsData => ({
    ...initialSettings,
    homepageSections: mergeHomepageSections(
      initialSettings.homepageSections as Array<{ section: string; enabled?: boolean }> | undefined,
    ),
    floatingMedia:
      Array.isArray(initialSettings.floatingMedia) && initialSettings.floatingMedia.length > 0
        ? initialSettings.floatingMedia
        : DEFAULT_FLOATING_MEDIA,
    navigation: initialSettings.navigation ?? { items: [], contactLabel: 'Book a session', contactHref: '/#contact' },
    homepageHero: initialSettings.homepageHero ?? {},
    portraitHero: initialSettings.portraitHero ?? { clientLogos: [] },
    about: initialSettings.about ?? { introSegments: [] },
    aboutPage: initialSettings.aboutPage ?? { principles: [], stats: [] },
    booking: initialSettings.booking ?? { brandCallUrl: '' },
    pageCopy: initialSettings.pageCopy ?? {},
    faqSection: initialSettings.faqSection ?? {},
    footer: initialSettings.footer ?? { serviceLinks: [], columns: [] },
    seo: initialSettings.seo ?? { pages: [] },
  })
  const [savedSnapshot, setSavedSnapshot] = useState<SiteSettingsData>(buildInitialState)
  const [settings, setSettings] = useState<SiteSettingsData>(buildInitialState)
  const [sectionsUndoStack, setSectionsUndoStack] = useState<
    Array<Array<{ section: string; enabled?: boolean }>>
  >([])
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)

  const updateGroup = (group: string, patch: Record<string, unknown>) => {
    setDirty(true)
    setSettings((prev) => ({
      ...prev,
      [group]: { ...(prev[group] ?? {}), ...patch },
    }))
  }

  const updateRoot = (patch: Record<string, unknown>) => {
    setDirty(true)
    setSettings((prev) => ({ ...prev, ...patch }))
  }

  const moveSection = (idx: number, dir: -1 | 1) => {
    const list = [...(settings.homepageSections ?? [])]
    const target = idx + dir
    if (target < 0 || target >= list.length) return
    setSectionsUndoStack((prev) => [...prev.slice(-19), list])
    ;[list[idx], list[target]] = [list[target], list[idx]]
    updateRoot({ homepageSections: list })
  }

  const handleUndoSections = () => {
    if (sectionsUndoStack.length === 0) return
    const previous = sectionsUndoStack[sectionsUndoStack.length - 1]
    setSectionsUndoStack((prev) => prev.slice(0, -1))
    updateRoot({ homepageSections: previous })
    toast.success('Restored previous homepage layout')
  }

  const handleResetDefaultSections = () => {
    const current = [...(settings.homepageSections ?? [])]
    setSectionsUndoStack((prev) => [...prev.slice(-19), current])
    updateRoot({ homepageSections: DEFAULT_SECTIONS.map((s) => ({ ...s })) })
    toast.success('Reset homepage sections to default order & visibility')
  }

  const handleDiscard = () => {
    setSettings(savedSnapshot)
    setSectionsUndoStack([])
    setDirty(false)
    toast.info('Discarded unsaved changes')
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const { id: _id, createdAt: _c, updatedAt: _u, globalType: _g, ...cleanPayload } = settings
      await saveGlobalDoc('site-settings', cleanPayload)
      setSavedSnapshot(settings)
      setDirty(false)
      router.refresh()
      toast.success('Site Settings saved and live')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save Site Settings')
    } finally {
      setSaving(false)
    }
  }

  const sectionsList = (settings.homepageSections ?? []) as Array<{ section: string; enabled?: boolean }>
  const floatingList = (settings.floatingMedia ?? []) as Array<{
    item: string
    enabled?: boolean
    text?: string
    videoUrl?: string
  }>
  const navItems = (settings.navigation?.items ?? []) as Array<{
    label: string
    href: string
    enabled?: boolean
    subItems?: Array<{ label: string; href: string }>
    featured?: Array<{ title: string; image?: string; href: string }>
  }>
  const introSegments = (settings.about?.introSegments ?? []) as Array<{ text: string; highlighted?: boolean }>
  const clientLogos = (settings.portraitHero?.clientLogos ?? []) as Array<{ name: string; logoUrl?: string }>
  const disciplinesMarquee = (settings.portraitHero?.disciplinesMarquee ?? []) as Array<{ label: string }>
  const seoPages = (settings.seo?.pages ?? []) as Array<{
    page: string
    title?: string
    description?: string
    socialImage?: string
  }>

  return (
    <div className="space-y-6">
      {/* Sticky Save Bar */}
      <Card className="sticky top-16 z-20 border-zinc-200/90 bg-white/95 backdrop-blur-md">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-2.5">
            <Badge variant={dirty ? 'warning' : 'success'}>
              {dirty ? 'Unsaved changes' : 'All changes saved'}
            </Badge>
            <span className="text-xs text-zinc-500">
              Updates apply immediately across the public website.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" asChild>
              <a href="/" target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3.5 w-3.5" />
                View Live Site
              </a>
            </Button>
            {dirty && (
              <Button type="button" variant="ghost" size="sm" onClick={handleDiscard} disabled={saving}>
                <RotateCcw className="h-3.5 w-3.5" />
                Discard
              </Button>
            )}
            <Button type="button" variant="brand" size="sm" onClick={() => void handleSave()} disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? 'Saving…' : 'Save Site Settings'}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="layout">
        <TabsList className="w-full justify-start">
          <TabsTrigger value="layout">1. Homepage Layout</TabsTrigger>
          <TabsTrigger value="hero">2. Hero & Portrait</TabsTrigger>
          <TabsTrigger value="about">3. About & Story</TabsTrigger>
          <TabsTrigger value="nav">4. Navigation & Footer</TabsTrigger>
          <TabsTrigger value="copy">5. Booking & Page Copy</TabsTrigger>
          <TabsTrigger value="seo">6. SEO & Social</TabsTrigger>
        </TabsList>

        {/* TAB 1: HOMEPAGE LAYOUT */}
        <TabsContent value="layout" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">Homepage Sections Order & Visibility</CardTitle>
                <CardDescription>
                  Reorder sections or toggle any section off without touching code.
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={sectionsUndoStack.length === 0}
                  onClick={handleUndoSections}
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  Undo
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleResetDefaultSections}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset to Default Layout
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {sectionsList.map((row, idx) => {
                const meta = SECTION_LABELS[row.section] ?? { label: row.section, desc: '' }
                const enabled = row.enabled !== false
                return (
                  <div
                    key={`${row.section}-${idx}`}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 ${
                      enabled ? 'border-zinc-200 bg-white' : 'border-zinc-200 bg-zinc-50 opacity-65'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Badge variant="outline" className="font-mono">
                        {String(idx + 1).padStart(2, '0')}
                      </Badge>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-zinc-950">{meta.label}</p>
                        <p className="truncate text-xs text-zinc-500">{meta.desc}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <label className="flex items-center gap-2 text-xs font-medium mr-2 cursor-pointer">
                        <Switch
                          checked={enabled}
                          onCheckedChange={(checked) => {
                            setSectionsUndoStack((prev) => [...prev.slice(-19), sectionsList])
                            const next = sectionsList.map((s, i) =>
                              i === idx ? { ...s, enabled: checked } : s,
                            )
                            updateRoot({ homepageSections: next })
                          }}
                        />
                        {enabled ? 'Visible' : 'Hidden'}
                      </label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={idx === 0}
                        onClick={() => moveSection(idx, -1)}
                        aria-label={`Move ${meta.label} up`}
                      >
                        <ArrowUp className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={idx === sectionsList.length - 1}
                        onClick={() => moveSection(idx, 1)}
                        aria-label={`Move ${meta.label} down`}
                      >
                        <ArrowDown className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )
              })}
            </CardContent>
          </Card>

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Section Headings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Marquee Text</Label>
                  <Input
                    value={settings.marqueeText ?? ''}
                    onChange={(e) => updateRoot({ marqueeText: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Secondary Sub-Marquee Text (Opposite Direction)</Label>
                  <Input
                    value={settings.secondaryMarqueeText ?? ''}
                    placeholder="Performance Marketing • Brand Strategy • Web Design • CRO & Growth •"
                    onChange={(e) => updateRoot({ secondaryMarqueeText: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Results Showcase Heading</Label>
                  <Input
                    value={settings.resultsHeading ?? ''}
                    onChange={(e) => updateRoot({ resultsHeading: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>FAQ Section Heading</Label>
                  <Input
                    value={settings.faqSection?.heading ?? ''}
                    onChange={(e) => updateGroup('faqSection', { heading: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>FAQ Section Description</Label>
                  <Textarea
                    rows={2}
                    value={settings.faqSection?.description ?? ''}
                    onChange={(e) => updateGroup('faqSection', { description: e.target.value })}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Floating Text & Media Slots</CardTitle>
                <CardDescription>Customize the 5 floating items in the marquee section.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {floatingList.map((slot, idx) => {
                  const isPill = slot.item === 'float-2' || slot.item === 'float-4'
                  return (
                    <div key={slot.item} className="space-y-2 rounded-xl border border-zinc-200 p-3">
                      <div className="flex items-center justify-between">
                        <Badge variant="secondary">{isPill ? `Text Pill (${slot.item})` : `Video (${slot.item})`}</Badge>
                        <Switch
                          checked={slot.enabled !== false}
                          onCheckedChange={(checked) => {
                            const next = floatingList.map((f, i) => (i === idx ? { ...f, enabled: checked } : f))
                            updateRoot({ floatingMedia: next })
                          }}
                        />
                      </div>
                      {isPill ? (
                        <Input
                          placeholder="Pill text…"
                          value={slot.text ?? ''}
                          onChange={(e) => {
                            const next = floatingList.map((f, i) =>
                              i === idx ? { ...f, text: e.target.value } : f,
                            )
                            updateRoot({ floatingMedia: next })
                          }}
                        />
                      ) : (
                        <MediaPickerField
                          label="Video URL"
                          accept="video"
                          value={slot.videoUrl ?? ''}
                          onChange={(videoUrl) => {
                            const next = floatingList.map((f, i) => (i === idx ? { ...f, videoUrl } : f))
                            updateRoot({ floatingMedia: next })
                          }}
                        />
                      )}
                    </div>
                  )
                })}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 2: HERO & PORTRAIT */}
        <TabsContent value="hero" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Main Editorial Hero</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Brand Name</Label>
                  <Input
                    value={settings.homepageHero?.brandName ?? ''}
                    onChange={(e) => updateGroup('homepageHero', { brandName: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Ownership Highlight (%)</Label>
                  <Input
                    value={settings.homepageHero?.ownershipPercent ?? ''}
                    onChange={(e) => updateGroup('homepageHero', { ownershipPercent: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Floating Video Title</Label>
                  <Input
                    value={settings.homepageHero?.floatingVideoTitle ?? ''}
                    onChange={(e) => updateGroup('homepageHero', { floatingVideoTitle: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Headline Start</Label>
                  <Input
                    value={settings.homepageHero?.headlineStart ?? ''}
                    onChange={(e) => updateGroup('homepageHero', { headlineStart: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Headline After First Video</Label>
                  <Input
                    value={settings.homepageHero?.headlineAfterVideo ?? ''}
                    onChange={(e) => updateGroup('homepageHero', { headlineAfterVideo: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Headline After Metric</Label>
                  <Input
                    value={settings.homepageHero?.headlineAfterMetric ?? ''}
                    onChange={(e) => updateGroup('homepageHero', { headlineAfterMetric: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Headline End</Label>
                  <Input
                    value={settings.homepageHero?.headlineEnd ?? ''}
                    onChange={(e) => updateGroup('homepageHero', { headlineEnd: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <MediaPickerField
                  label="First Inline Video"
                  accept="video"
                  value={settings.homepageHero?.firstVideo ?? ''}
                  onChange={(firstVideo) => updateGroup('homepageHero', { firstVideo })}
                />
                <MediaPickerField
                  label="Second Inline Video"
                  accept="video"
                  value={settings.homepageHero?.secondVideo ?? ''}
                  onChange={(secondVideo) => updateGroup('homepageHero', { secondVideo })}
                />
                <MediaPickerField
                  label="Bottom / Floating Video"
                  accept="video"
                  value={settings.homepageHero?.bottomVideo ?? ''}
                  onChange={(bottomVideo) => updateGroup('homepageHero', { bottomVideo })}
                />
                <MediaPickerField
                  label="Floating Video Poster"
                  accept="image"
                  value={settings.homepageHero?.floatingVideoPoster ?? ''}
                  onChange={(floatingVideoPoster) => updateGroup('homepageHero', { floatingVideoPoster })}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <div className="space-y-1.5">
                  <Label>First Floating Stat</Label>
                  <Input
                    value={settings.homepageHero?.firstStat ?? ''}
                    onChange={(e) => updateGroup('homepageHero', { firstStat: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Second Floating Stat</Label>
                  <Input
                    value={settings.homepageHero?.secondStat ?? ''}
                    onChange={(e) => updateGroup('homepageHero', { secondStat: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Hero Email</Label>
                  <Input
                    value={settings.homepageHero?.email ?? ''}
                    onChange={(e) => updateGroup('homepageHero', { email: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Hero Phone</Label>
                  <Input
                    value={settings.homepageHero?.phone ?? ''}
                    onChange={(e) => updateGroup('homepageHero', { phone: e.target.value })}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Portrait Hero & Client Logos</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <MediaPickerField
                label="Portrait Image"
                accept="image"
                value={settings.portraitHero?.portraitImage ?? ''}
                onChange={(portraitImage) => updateGroup('portraitHero', { portraitImage })}
              />
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Headline Start</Label>
                  <Input
                    value={settings.portraitHero?.headlineStart ?? ''}
                    onChange={(e) => updateGroup('portraitHero', { headlineStart: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Highlight %</Label>
                  <Input
                    value={settings.portraitHero?.ownershipPercent ?? ''}
                    onChange={(e) => updateGroup('portraitHero', { ownershipPercent: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Headline End</Label>
                  <Input
                    value={settings.portraitHero?.headlineEnd ?? ''}
                    onChange={(e) => updateGroup('portraitHero', { headlineEnd: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Description</Label>
                <Textarea
                  rows={2}
                  value={settings.portraitHero?.description ?? ''}
                  onChange={(e) => updateGroup('portraitHero', { description: e.target.value })}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Contact Email</Label>
                  <Input
                    value={settings.portraitHero?.email ?? ''}
                    onChange={(e) => updateGroup('portraitHero', { email: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>CTA Label</Label>
                  <Input
                    value={settings.portraitHero?.ctaLabel ?? ''}
                    onChange={(e) => updateGroup('portraitHero', { ctaLabel: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>CTA Href</Label>
                  <Input
                    value={settings.portraitHero?.ctaHref ?? ''}
                    onChange={(e) => updateGroup('portraitHero', { ctaHref: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-3 border-t border-zinc-100 pt-4">
                <div className="flex items-center justify-between">
                  <Label>Client Logos ({clientLogos.length})</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => updateGroup('portraitHero', { clientLogos: [...clientLogos, { name: '', logoUrl: '' }] })}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Client
                  </Button>
                </div>
                {clientLogos.map((logo, idx) => (
                  <div key={idx} className="grid gap-3 rounded-xl border border-zinc-200 p-3 sm:grid-cols-12 items-start">
                    <div className="sm:col-span-4 space-y-1.5">
                      <Label>Client Name</Label>
                      <Input
                        value={logo.name}
                        onChange={(e) =>
                          updateGroup('portraitHero', {
                            clientLogos: clientLogos.map((l, i) =>
                              i === idx ? { ...l, name: e.target.value } : l,
                            ),
                          })
                        }
                      />
                    </div>
                    <div className="sm:col-span-7">
                      <MediaPickerField
                        label="Logo Image (optional)"
                        accept="image"
                        value={logo.logoUrl ?? ''}
                        placeholder="Leave blank to show text"
                        onChange={(logoUrl) =>
                          updateGroup('portraitHero', {
                            clientLogos: clientLogos.map((l, i) => (i === idx ? { ...l, logoUrl } : l)),
                          })
                        }
                      />
                    </div>
                    <div className="sm:col-span-1 pt-6 flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-red-600"
                        onClick={() =>
                          updateGroup('portraitHero', {
                            clientLogos: clientLogos.filter((_, i) => i !== idx),
                          })
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-3 border-t border-zinc-100 pt-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Sub-Marquee Disciplines & Brand Collections ({disciplinesMarquee.length})</Label>
                    <p className="text-xs text-zinc-500">
                      Runs directly below the Client Logos Marquee in the opposite direction. Leave empty for defaults.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      updateGroup('portraitHero', {
                        disciplinesMarquee: [...disciplinesMarquee, { label: '' }],
                      })
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Discipline
                  </Button>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {disciplinesMarquee.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <Input
                        placeholder="e.g. D2C & E-Commerce"
                        value={item.label}
                        onChange={(e) =>
                          updateGroup('portraitHero', {
                            disciplinesMarquee: disciplinesMarquee.map((d, i) =>
                              i === idx ? { label: e.target.value } : d,
                            ),
                          })
                        }
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-red-600 shrink-0"
                        onClick={() =>
                          updateGroup('portraitHero', {
                            disciplinesMarquee: disciplinesMarquee.filter((_, i) => i !== idx),
                          })
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: ABOUT & STORY */}
        <TabsContent value="about" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Homepage About Intro (Highlighted Phrase Builder)</CardTitle>
              <CardDescription>Toggle Highlighted on any phrase to wrap it in the lime pill badge.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm leading-relaxed">
                {introSegments.length === 0 ? (
                  <span className="text-zinc-400">No segments yet.</span>
                ) : (
                  introSegments.map((seg, i) =>
                    seg.highlighted ? (
                      <span key={i} className="mx-0.5 inline-block rounded-full bg-lime-300 px-2.5 py-0.5 font-medium text-zinc-950">
                        {seg.text}
                      </span>
                    ) : (
                      <span key={i}>{seg.text}</span>
                    ),
                  )
                )}
              </div>

              <div className="space-y-2">
                {introSegments.map((seg, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <Input
                      value={seg.text}
                      onChange={(e) =>
                        updateGroup('about', {
                          introSegments: introSegments.map((s, i) =>
                            i === idx ? { ...s, text: e.target.value } : s,
                          ),
                        })
                      }
                    />
                    <label className="flex items-center gap-1.5 text-xs font-medium shrink-0 cursor-pointer">
                      <Switch
                        checked={Boolean(seg.highlighted)}
                        onCheckedChange={(highlighted) =>
                          updateGroup('about', {
                            introSegments: introSegments.map((s, i) =>
                              i === idx ? { ...s, highlighted } : s,
                            ),
                          })
                        }
                      />
                      Pill
                    </label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-red-600 shrink-0"
                      onClick={() =>
                        updateGroup('about', {
                          introSegments: introSegments.filter((_, i) => i !== idx),
                        })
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
                    updateGroup('about', {
                      introSegments: [...introSegments, { text: '', highlighted: false }],
                    })
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Phrase Segment
                </Button>
              </div>

              <div className="grid gap-4 border-t border-zinc-100 pt-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>About Button Label</Label>
                  <Input
                    value={settings.about?.buttonLabel ?? ''}
                    onChange={(e) => updateGroup('about', { buttonLabel: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>About Button Link</Label>
                  <Input
                    value={settings.about?.buttonHref ?? ''}
                    onChange={(e) => updateGroup('about', { buttonHref: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Selected Work Heading</Label>
                  <Input
                    value={settings.about?.workHeading ?? ''}
                    onChange={(e) => updateGroup('about', { workHeading: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Selected Work Link Label</Label>
                  <Input
                    value={settings.about?.workLinkLabel ?? ''}
                    onChange={(e) => updateGroup('about', { workLinkLabel: e.target.value })}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">/about Page Content</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Eyebrow</Label>
                  <Input
                    value={settings.aboutPage?.eyebrow ?? ''}
                    onChange={(e) => updateGroup('aboutPage', { eyebrow: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Title</Label>
                  <Input
                    value={settings.aboutPage?.title ?? ''}
                    onChange={(e) => updateGroup('aboutPage', { title: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Lead Paragraph</Label>
                <Textarea
                  rows={2}
                  value={settings.aboutPage?.lead ?? ''}
                  onChange={(e) => updateGroup('aboutPage', { lead: e.target.value })}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Story Heading</Label>
                  <Input
                    value={settings.aboutPage?.storyHeading ?? ''}
                    onChange={(e) => updateGroup('aboutPage', { storyHeading: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Point of View Heading</Label>
                  <Input
                    value={settings.aboutPage?.pointOfViewHeading ?? ''}
                    onChange={(e) => updateGroup('aboutPage', { pointOfViewHeading: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Story Copy</Label>
                  <Textarea
                    rows={3}
                    value={settings.aboutPage?.story ?? ''}
                    onChange={(e) => updateGroup('aboutPage', { story: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Point of View Copy</Label>
                  <Textarea
                    rows={3}
                    value={settings.aboutPage?.pointOfView ?? ''}
                    onChange={(e) => updateGroup('aboutPage', { pointOfView: e.target.value })}
                  />
                </div>
              </div>
              <MediaPickerField
                label="About Portrait Image"
                accept="image"
                value={settings.aboutPage?.portraitImage ?? ''}
                onChange={(portraitImage) => updateGroup('aboutPage', { portraitImage })}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 4: NAVIGATION & FOOTER */}
        <TabsContent value="nav" className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">Top Navigation Menu</CardTitle>
                <CardDescription>Leave empty to use the built-in navigation menu.</CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  updateGroup('navigation', {
                    items: [...navItems, { label: 'New Item', href: '/', enabled: true, subItems: [], featured: [] }],
                  })
                }
              >
                <Plus className="h-3.5 w-3.5" />
                Add Menu Item
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Primary CTA Label</Label>
                  <Input
                    value={settings.navigation?.contactLabel ?? ''}
                    onChange={(e) => updateGroup('navigation', { contactLabel: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Primary CTA Link</Label>
                  <Input
                    value={settings.navigation?.contactHref ?? ''}
                    onChange={(e) => updateGroup('navigation', { contactHref: e.target.value })}
                  />
                </div>
              </div>

              {navItems.map((item, idx) => (
                <div key={idx} className="space-y-3 rounded-xl border border-zinc-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-1 min-w-[240px]">
                      <Input
                        placeholder="Label"
                        value={item.label}
                        onChange={(e) =>
                          updateGroup('navigation', {
                            items: navItems.map((n, i) => (i === idx ? { ...n, label: e.target.value } : n)),
                          })
                        }
                      />
                      <Input
                        placeholder="/href"
                        value={item.href}
                        onChange={(e) =>
                          updateGroup('navigation', {
                            items: navItems.map((n, i) => (i === idx ? { ...n, href: e.target.value } : n)),
                          })
                        }
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={item.enabled !== false}
                        onCheckedChange={(enabled) =>
                          updateGroup('navigation', {
                            items: navItems.map((n, i) => (i === idx ? { ...n, enabled } : n)),
                          })
                        }
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-red-600"
                        onClick={() =>
                          updateGroup('navigation', { items: navItems.filter((_, i) => i !== idx) })
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Footer Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Display Heading</Label>
                  <Input
                    value={settings.footer?.displayHeading ?? ''}
                    onChange={(e) => updateGroup('footer', { displayHeading: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Brand Mark Text</Label>
                  <Input
                    value={settings.footer?.brandMarkText ?? ''}
                    onChange={(e) => updateGroup('footer', { brandMarkText: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Email</Label>
                  <Input
                    value={settings.footer?.email ?? ''}
                    onChange={(e) => updateGroup('footer', { email: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Phone</Label>
                  <Input
                    value={settings.footer?.phone ?? ''}
                    onChange={(e) => updateGroup('footer', { phone: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Address</Label>
                <Input
                  value={settings.footer?.address ?? ''}
                  onChange={(e) => updateGroup('footer', { address: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Legal Meta</Label>
                <Input
                  value={settings.footer?.legalMeta ?? ''}
                  onChange={(e) => updateGroup('footer', { legalMeta: e.target.value })}
                />
              </div>
              <MediaPickerField
                label="Footer Brand Logo (optional)"
                accept="image"
                value={settings.footer?.brandLogoUrl ?? ''}
                onChange={(brandLogoUrl) => updateGroup('footer', { brandLogoUrl })}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 5: BOOKING & PAGE COPY */}
        <TabsContent value="copy" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Brand Session Booking Link</CardTitle>
              <CardDescription>Destination opened when visitors click “Book a session” in the footer (defaults to /one-on-one-session).</CardDescription>
            </CardHeader>
            <CardContent>
              <Input
                placeholder="/one-on-one-session"
                value={settings.booking?.brandCallUrl ?? ''}
                onChange={(e) => updateGroup('booking', { brandCallUrl: e.target.value })}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Page Headings & Labels</CardTitle>
              <CardDescription>Customize key headings across index pages.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Services Section Heading</Label>
                <Input
                  value={settings.pageCopy?.services?.heading ?? ''}
                  onChange={(e) =>
                    updateGroup('pageCopy', {
                      services: { ...(settings.pageCopy?.services ?? {}), heading: e.target.value },
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Blog Index Heading</Label>
                <Input
                  value={settings.pageCopy?.blogIndex?.heading ?? ''}
                  onChange={(e) =>
                    updateGroup('pageCopy', {
                      blogIndex: { ...(settings.pageCopy?.blogIndex ?? {}), heading: e.target.value },
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Case Studies Heading</Label>
                <Input
                  value={settings.pageCopy?.caseStudiesIndex?.heading ?? ''}
                  onChange={(e) =>
                    updateGroup('pageCopy', {
                      caseStudiesIndex: {
                        ...(settings.pageCopy?.caseStudiesIndex ?? {}),
                        heading: e.target.value,
                      },
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Testimonials Heading</Label>
                <Input
                  value={settings.pageCopy?.testimonials?.heading ?? ''}
                  onChange={(e) =>
                    updateGroup('pageCopy', {
                      testimonials: { ...(settings.pageCopy?.testimonials ?? {}), heading: e.target.value },
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Updates Heading</Label>
                <Input
                  value={settings.pageCopy?.updates?.heading ?? ''}
                  onChange={(e) =>
                    updateGroup('pageCopy', {
                      updates: { ...(settings.pageCopy?.updates ?? {}), heading: e.target.value },
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Free Resources Heading</Label>
                <Input
                  value={settings.pageCopy?.freeResourcesIndex?.heading ?? ''}
                  onChange={(e) =>
                    updateGroup('pageCopy', {
                      freeResourcesIndex: {
                        ...(settings.pageCopy?.freeResourcesIndex ?? {}),
                        heading: e.target.value,
                      },
                    })
                  }
                />
              </div>

              <div className="space-y-3 rounded-xl border border-zinc-200 p-4">
                <Label className="text-sm font-semibold">Homepage Learn Banner</Label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    placeholder="Eyebrow (e.g. Learn)"
                    value={settings.pageCopy?.homepage?.learnEyebrow ?? ''}
                    onChange={(e) =>
                      updateGroup('pageCopy', {
                        homepage: { ...(settings.pageCopy?.homepage ?? {}), learnEyebrow: e.target.value },
                      })
                    }
                  />
                  <Input
                    placeholder="Heading"
                    value={settings.pageCopy?.homepage?.learnHeading ?? ''}
                    onChange={(e) =>
                      updateGroup('pageCopy', {
                        homepage: { ...(settings.pageCopy?.homepage ?? {}), learnHeading: e.target.value },
                      })
                    }
                  />
                  <Input
                    placeholder="Button Label (e.g. Start here)"
                    value={settings.pageCopy?.homepage?.learnButtonLabel ?? ''}
                    onChange={(e) =>
                      updateGroup('pageCopy', {
                        homepage: { ...(settings.pageCopy?.homepage ?? {}), learnButtonLabel: e.target.value },
                      })
                    }
                  />
                  <Input
                    placeholder="Button Link (/learn-performance-marketing)"
                    value={settings.pageCopy?.homepage?.learnButtonHref ?? ''}
                    onChange={(e) =>
                      updateGroup('pageCopy', {
                        homepage: { ...(settings.pageCopy?.homepage ?? {}), learnButtonHref: e.target.value },
                      })
                    }
                  />
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-zinc-200 p-4">
                <Label className="text-sm font-semibold">Learn Performance Marketing Hub</Label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    placeholder="Eyebrow"
                    value={settings.pageCopy?.learnLanding?.eyebrow ?? ''}
                    onChange={(e) =>
                      updateGroup('pageCopy', {
                        learnLanding: { ...(settings.pageCopy?.learnLanding ?? {}), eyebrow: e.target.value },
                      })
                    }
                  />
                  <Input
                    placeholder="Heading"
                    value={settings.pageCopy?.learnLanding?.heading ?? ''}
                    onChange={(e) =>
                      updateGroup('pageCopy', {
                        learnLanding: { ...(settings.pageCopy?.learnLanding ?? {}), heading: e.target.value },
                      })
                    }
                  />
                </div>
                <Textarea
                  rows={2}
                  placeholder="Description"
                  value={settings.pageCopy?.learnLanding?.description ?? ''}
                  onChange={(e) =>
                    updateGroup('pageCopy', {
                      learnLanding: { ...(settings.pageCopy?.learnLanding ?? {}), description: e.target.value },
                    })
                  }
                />
              </div>

              <div className="space-y-3 rounded-xl border border-zinc-200 p-4">
                <Label className="text-sm font-semibold">1:1 Sessions Page</Label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    placeholder="Eyebrow"
                    value={settings.pageCopy?.oneOnOneSessions?.eyebrow ?? ''}
                    onChange={(e) =>
                      updateGroup('pageCopy', {
                        oneOnOneSessions: {
                          ...(settings.pageCopy?.oneOnOneSessions ?? {}),
                          eyebrow: e.target.value,
                        },
                      })
                    }
                  />
                  <Input
                    placeholder="Heading"
                    value={settings.pageCopy?.oneOnOneSessions?.heading ?? ''}
                    onChange={(e) =>
                      updateGroup('pageCopy', {
                        oneOnOneSessions: {
                          ...(settings.pageCopy?.oneOnOneSessions ?? {}),
                          heading: e.target.value,
                        },
                      })
                    }
                  />
                </div>
                <Textarea
                  rows={2}
                  placeholder="Description"
                  value={settings.pageCopy?.oneOnOneSessions?.description ?? ''}
                  onChange={(e) =>
                    updateGroup('pageCopy', {
                      oneOnOneSessions: {
                        ...(settings.pageCopy?.oneOnOneSessions ?? {}),
                        description: e.target.value,
                      },
                    })
                  }
                />
              </div>

              <div className="space-y-3 rounded-xl border border-zinc-200 p-4">
                <Label className="text-sm font-semibold">Marketing Calculators Page</Label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    placeholder="Eyebrow"
                    value={settings.pageCopy?.marketingCalculators?.eyebrow ?? ''}
                    onChange={(e) =>
                      updateGroup('pageCopy', {
                        marketingCalculators: {
                          ...(settings.pageCopy?.marketingCalculators ?? {}),
                          eyebrow: e.target.value,
                        },
                      })
                    }
                  />
                  <Input
                    placeholder="Heading"
                    value={settings.pageCopy?.marketingCalculators?.heading ?? ''}
                    onChange={(e) =>
                      updateGroup('pageCopy', {
                        marketingCalculators: {
                          ...(settings.pageCopy?.marketingCalculators ?? {}),
                          heading: e.target.value,
                        },
                      })
                    }
                  />
                </div>
                <Textarea
                  rows={2}
                  placeholder="Description"
                  value={settings.pageCopy?.marketingCalculators?.description ?? ''}
                  onChange={(e) =>
                    updateGroup('pageCopy', {
                      marketingCalculators: {
                        ...(settings.pageCopy?.marketingCalculators ?? {}),
                        description: e.target.value,
                      },
                    })
                  }
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 6: SEO & SOCIAL */}
        <TabsContent value="seo" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle className="text-base">Global Search & Social Defaults</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Site Title</Label>
                  <Input
                    value={settings.seo?.siteTitle ?? ''}
                    onChange={(e) => updateGroup('seo', { siteTitle: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Site Description</Label>
                  <Textarea
                    rows={3}
                    value={settings.seo?.siteDescription ?? ''}
                    onChange={(e) => updateGroup('seo', { siteDescription: e.target.value })}
                  />
                </div>
                <MediaPickerField
                  label="Default Social Share Image"
                  accept="image"
                  value={settings.seo?.socialImage ?? ''}
                  onChange={(socialImage) => updateGroup('seo', { socialImage })}
                />
              </CardContent>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Globe className="h-4 w-4 text-zinc-500" />
                  Search Result Preview
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 space-y-1.5">
                  <p className="text-xs text-zinc-500">https://pakharsangave.com</p>
                  <p className="text-base font-medium text-blue-700">
                    {settings.seo?.siteTitle || 'Pakharsangave — Creative Studio'}
                  </p>
                  <p className="text-xs text-zinc-600 line-clamp-3">
                    {settings.seo?.siteDescription ||
                      'A creative studio helping ambitious brands grow through strategy, design, and performance.'}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">Page-Specific SEO Overrides</CardTitle>
                <CardDescription>Override metadata and social share images for individual routes.</CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const existingKeys = new Set(seoPages.map((p) => p.page))
                    const missing = SEO_PAGE_OPTIONS.filter((o) => !existingKeys.has(o.value)).map((o) => ({
                      page: o.value,
                      title: `${o.label} | Pakharsangave`,
                      description: `Explore ${o.label.toLowerCase()} at Pakharsangave Creative Studio.`,
                      socialImage: '/images/portrait.jpg',
                    }))
                    if (missing.length === 0) {
                      toast.info('All pages already have SEO entries')
                      return
                    }
                    updateGroup('seo', { pages: [...seoPages, ...missing] })
                    toast.success(`Added ${missing.length} missing page SEO entries`)
                  }}
                >
                  Fill Missing Pages
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    updateGroup('seo', {
                      pages: [...seoPages, { page: 'home', title: '', description: '', socialImage: '' }],
                    })
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Page Override
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {seoPages.map((row, idx) => (
                <div key={idx} className="space-y-3 rounded-xl border border-zinc-200 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Select
                      value={row.page}
                      onValueChange={(page) =>
                        updateGroup('seo', {
                          pages: seoPages.map((p, i) => (i === idx ? { ...p, page } : p)),
                        })
                      }
                    >
                      <SelectTrigger className="w-64"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {SEO_PAGE_OPTIONS.map((o) => (
                          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-red-600"
                      onClick={() =>
                        updateGroup('seo', { pages: seoPages.filter((_, i) => i !== idx) })
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <Input
                    placeholder="Custom title…"
                    value={row.title ?? ''}
                    onChange={(e) =>
                      updateGroup('seo', {
                        pages: seoPages.map((p, i) => (i === idx ? { ...p, title: e.target.value } : p)),
                      })
                    }
                  />
                  <Textarea
                    rows={2}
                    placeholder="Custom description…"
                    value={row.description ?? ''}
                    onChange={(e) =>
                      updateGroup('seo', {
                        pages: seoPages.map((p, i) =>
                          i === idx ? { ...p, description: e.target.value } : p,
                        ),
                      })
                    }
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
