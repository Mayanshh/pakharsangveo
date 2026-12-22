'use client'

import React, { useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  GripVertical,
  LayoutGrid,
  List as ListIcon,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { deleteCollectionDoc, saveCollectionDoc, slugify } from '../_lib/api'
import { MediaPickerField } from '../_components/MediaPickerField'
import { StringListEditor } from '../_components/RepeaterFields'
import { Button } from '../_components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../_components/ui/card'
import { Badge } from '../_components/ui/badge'
import { Input } from '../_components/ui/input'
import { Label } from '../_components/ui/label'
import { Textarea } from '../_components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../_components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../_components/ui/table'

export type BlogBlockItem =
  | { blockType: 'paragraph'; text: string }
  | { blockType: 'heading'; text: string }
  | { blockType: 'quote'; text: string }
  | { blockType: 'list'; items: string[] }

export interface BlogDoc {
  id: string
  slug: string
  template: number
  sortOrder: number
  title: string
  excerpt: string
  category: string
  date: string
  readTime: string
  author: string
  image: string
  seo: { title: string; description: string; socialImage: string }
  content: BlogBlockItem[]
  updatedAt: string
}

const BLOG_TEMPLATES = [
  { id: 1, name: 'Editorial Classic', desc: 'Light paper layout' },
  { id: 2, name: 'Split Dossier', desc: 'Sticky meta + stream' },
  { id: 3, name: 'Dark Magazine', desc: 'Obsidian + lime accents' },
]

const EMPTY_BLOG = (): Omit<BlogDoc, 'id' | 'updatedAt'> => ({
  slug: '',
  template: 1,
  sortOrder: 0,
  title: '',
  excerpt: '',
  category: 'Growth',
  date: new Date().toISOString().slice(0, 10),
  readTime: '5 min read',
  author: 'Pakharsangave',
  image: '/images/img1.jpg',
  seo: { title: '', description: '', socialImage: '' },
  content: [{ blockType: 'paragraph', text: '' }],
})

export function BlogsWorkspace({
  initialDocs,
  openNewOnMount = false,
}: {
  initialDocs: BlogDoc[]
  openNewOnMount?: boolean
}) {
  const [docs, setDocs] = useState<BlogDoc[]>(() =>
    [...initialDocs].sort((a, b) => a.sortOrder - b.sortOrder),
  )
  const [dragId, setDragId] = useState<string | null>(null)
  const [dragOverId, setDragOverId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(openNewOnMount)
  const [form, setForm] = useState(EMPTY_BLOG)
  const [saving, setSaving] = useState(false)

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(docs.map((d) => d.category).filter(Boolean)))],
    [docs],
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return docs.filter((d) => {
      if (categoryFilter !== 'All' && d.category !== categoryFilter) return false
      if (!q) return true
      return (
        d.title.toLowerCase().includes(q) ||
        d.slug.toLowerCase().includes(q) ||
        d.author.toLowerCase().includes(q)
      )
    })
  }, [docs, search, categoryFilter])

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_BLOG())
    setDialogOpen(true)
  }

  const openEdit = (doc: BlogDoc) => {
    setEditingId(doc.id)
    setForm({
      slug: doc.slug,
      template: doc.template ?? 1,
      sortOrder: doc.sortOrder ?? 0,
      title: doc.title,
      excerpt: doc.excerpt,
      category: doc.category,
      date: doc.date.slice(0, 10),
      readTime: doc.readTime,
      author: doc.author,
      image: doc.image,
      seo: {
        title: doc.seo?.title ?? '',
        description: doc.seo?.description ?? '',
        socialImage: doc.seo?.socialImage ?? '',
      },
      content: doc.content.length ? doc.content : [{ blockType: 'paragraph', text: '' }],
    })
    setDialogOpen(true)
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
        withOrder.map((d) => saveCollectionDoc('blogs', d.id, { sortOrder: d.sortOrder })),
      )
      toast.success('Blog order saved')
    } catch {
      toast.error('Failed to save blog order')
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        ...form,
        slug: form.slug.trim() || slugify(form.title),
        content: form.content.map((block) =>
          block.blockType === 'list'
            ? { blockType: 'list', items: block.items.filter(Boolean).map((text) => ({ text })) }
            : block,
        ),
      }
      const saved = await saveCollectionDoc<Record<string, unknown>>('blogs', editingId, payload)
      const normalized: BlogDoc = {
        id: String(saved.id),
        slug: String(saved.slug),
        template: Number(saved.template ?? form.template ?? 1),
        sortOrder: Number(saved.sortOrder ?? form.sortOrder ?? 0),
        title: String(saved.title),
        excerpt: String(saved.excerpt),
        category: String(saved.category),
        date: String(saved.date),
        readTime: String(saved.readTime),
        author: String(saved.author),
        image: String(saved.image),
        seo: form.seo,
        content: form.content,
        updatedAt: String(saved.updatedAt ?? new Date().toISOString()),
      }
      setDocs((prev) =>
        editingId ? prev.map((d) => (d.id === editingId ? normalized : d)) : [normalized, ...prev],
      )
      setDialogOpen(false)
      toast.success(editingId ? 'Blog post updated' : 'Blog post created')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save blog post')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteCollectionDoc('blogs', id)
      setDocs((prev) => prev.filter((d) => d.id !== id))
      toast.success('Blog post deleted')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed')
    }
  }

  const addBlock = (blockType: BlogBlockItem['blockType']) => {
    const next: BlogBlockItem =
      blockType === 'list' ? { blockType: 'list', items: [''] } : { blockType, text: '' }
    setForm((prev) => ({ ...prev, content: [...prev.content, next] }))
  }

  const moveBlock = (idx: number, dir: -1 | 1) => {
    const target = idx + dir
    if (target < 0 || target >= form.content.length) return
    const copy = [...form.content]
    ;[copy[idx], copy[target]] = [copy[target], copy[idx]]
    setForm((prev) => ({ ...prev, content: copy }))
  }

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => (
            <Button
              key={cat}
              type="button"
              size="sm"
              variant={categoryFilter === cat ? 'default' : 'outline'}
              onClick={() => setCategoryFilter(cat)}
            >
              {cat}
            </Button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-56 sm:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
            <Input
              placeholder="Search articles…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex rounded-lg border border-zinc-200 bg-white p-0.5">
            <Button
              type="button"
              variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
              size="icon"
              className="h-8 w-8"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant={viewMode === 'table' ? 'secondary' : 'ghost'}
              size="icon"
              className="h-8 w-8"
              onClick={() => setViewMode('table')}
              aria-label="Table view"
            >
              <ListIcon className="h-4 w-4" />
            </Button>
          </div>
          <Button type="button" variant="brand" size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New Post
          </Button>
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <BookOpen className="h-10 w-10 text-zinc-300" />
            <p className="mt-3 text-sm font-medium text-zinc-900">No blog posts found</p>
            <p className="mt-1 text-xs text-zinc-500">Create a new article or clear your filters.</p>
            <Button type="button" variant="brand" size="sm" className="mt-4" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Create Blog Post
            </Button>
          </CardContent>
        </Card>
      ) : viewMode === 'grid' ? (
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
                  <img src={doc.image} alt={doc.title} className="h-full w-full object-cover" />
                  <Badge className="absolute left-3 top-3">{doc.category}</Badge>
                  <span
                    className="absolute right-3 top-3 inline-flex h-7 w-7 items-center justify-center rounded-md bg-white/90 text-zinc-600 shadow-sm cursor-grab active:cursor-grabbing"
                    title="Drag to reorder"
                  >
                    <GripVertical className="h-4 w-4" />
                  </span>
                </div>
                <CardHeader className="pb-2">
                  <CardTitle className="line-clamp-2 text-base leading-snug">{doc.title}</CardTitle>
                  <CardDescription className="text-xs">
                    {doc.date.slice(0, 10)} · {doc.readTime} · {doc.author}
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
                    className="h-8 w-8 text-red-600"
                    onClick={() => void handleDelete(doc.id)}
                    aria-label={`Delete ${doc.title}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Author</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((doc) => (
                <TableRow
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
                  className={`transition-all cursor-grab active:cursor-grabbing select-none ${
                    dragId === doc.id ? 'opacity-50' : ''
                  } ${
                    dragOverId === doc.id && dragId !== doc.id
                      ? 'bg-orange-50/80 ring-2 ring-inset ring-[#FF6A13]'
                      : ''
                  }`}
                >
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <GripVertical className="h-4 w-4 text-zinc-400 shrink-0" />
                      <span>{doc.title}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{doc.category}</Badge>
                  </TableCell>
                  <TableCell className="text-xs text-zinc-500">{doc.date.slice(0, 10)}</TableCell>
                  <TableCell className="text-xs text-zinc-500">{doc.author}</TableCell>
                  <TableCell className="text-right space-x-1">
                    <Button type="button" variant="ghost" size="sm" onClick={() => openEdit(doc)}>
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
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Editor Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-5xl">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Blog Post' : 'Create Blog Post'}</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSave} className="grid gap-6 lg:grid-cols-12">
            {/* Left Metadata */}
            <div className="space-y-4 lg:col-span-5">
              <div className="space-y-1.5">
                <Label>Article Template</Label>
                <div className="grid grid-cols-3 gap-2">
                  {BLOG_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, template: tpl.id }))}
                      className={`rounded-lg border p-2 text-left text-xs transition-all cursor-pointer ${
                        form.template === tpl.id
                          ? 'border-[#FF6A13] bg-orange-50/60 ring-1 ring-[#FF6A13]/30'
                          : 'border-zinc-200 hover:border-zinc-300'
                      }`}
                    >
                      <p className="font-semibold text-zinc-950">{tpl.id}. {tpl.name}</p>
                      <p className="text-[10px] text-zinc-500">{tpl.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="blog-title">Title</Label>
                <Input
                  id="blog-title"
                  required
                  value={form.title}
                  onChange={(e) => {
                    const title = e.target.value
                    setForm((prev) => ({
                      ...prev,
                      title,
                      slug: editingId ? prev.slug : slugify(title),
                    }))
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="blog-slug">URL Slug</Label>
                <Input
                  id="blog-slug"
                  required
                  className="font-mono text-xs"
                  value={form.slug}
                  onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="blog-cat">Category</Label>
                  <Input
                    id="blog-cat"
                    required
                    value={form.category}
                    onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="blog-date">Publish Date</Label>
                  <Input
                    id="blog-date"
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => setForm((prev) => ({ ...prev, date: e.target.value }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="blog-author">Author</Label>
                  <Input
                    id="blog-author"
                    required
                    value={form.author}
                    onChange={(e) => setForm((prev) => ({ ...prev, author: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="blog-read">Read Time</Label>
                  <Input
                    id="blog-read"
                    required
                    value={form.readTime}
                    onChange={(e) => setForm((prev) => ({ ...prev, readTime: e.target.value }))}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="blog-excerpt">Excerpt</Label>
                <Textarea
                  id="blog-excerpt"
                  required
                  rows={3}
                  value={form.excerpt}
                  onChange={(e) => setForm((prev) => ({ ...prev, excerpt: e.target.value }))}
                />
              </div>

              <MediaPickerField
                label="Cover Image"
                accept="image"
                value={form.image}
                onChange={(image) => setForm((prev) => ({ ...prev, image }))}
              />
            </div>

            {/* Right Visual Block Editor */}
            <div className="space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label>Article Content Blocks ({form.content.length})</Label>
                <div className="flex flex-wrap gap-1.5">
                  <Button type="button" variant="outline" size="sm" onClick={() => addBlock('paragraph')}>
                    + Paragraph
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => addBlock('heading')}>
                    + Heading
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => addBlock('quote')}>
                    + Quote
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => addBlock('list')}>
                    + List
                  </Button>
                </div>
              </div>

              <div className="max-h-[55vh] space-y-3 overflow-y-auto pr-1">
                {form.content.map((block, idx) => (
                  <div key={idx} className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50/70 p-3">
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="uppercase text-[10px]">
                        {block.blockType}
                      </Badge>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          disabled={idx === 0}
                          onClick={() => moveBlock(idx, -1)}
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          disabled={idx === form.content.length - 1}
                          onClick={() => moveBlock(idx, 1)}
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-red-600"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              content: prev.content.filter((_, i) => i !== idx),
                            }))
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    {block.blockType === 'list' ? (
                      <StringListEditor
                        label="Bullet Items"
                        items={block.items}
                        onChange={(items) =>
                          setForm((prev) => ({
                            ...prev,
                            content: prev.content.map((b, i) =>
                              i === idx ? { blockType: 'list', items } : b,
                            ),
                          }))
                        }
                      />
                    ) : block.blockType === 'heading' ? (
                      <Input
                        placeholder="Section heading…"
                        value={block.text}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            content: prev.content.map((b, i) =>
                              i === idx ? { ...block, text: e.target.value } : b,
                            ),
                          }))
                        }
                      />
                    ) : (
                      <Textarea
                        rows={block.blockType === 'quote' ? 2 : 3}
                        placeholder={block.blockType === 'quote' ? 'Pull quote…' : 'Paragraph text…'}
                        value={block.text}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            content: prev.content.map((b, i) =>
                              i === idx ? { ...block, text: e.target.value } : b,
                            ),
                          }))
                        }
                      />
                    )}
                  </div>
                ))}
              </div>

              <div className="space-y-4 rounded-xl border border-zinc-200 p-4">
                <div>
                  <Label className="text-sm font-semibold">SEO & Social Sharing</Label>
                  <p className="text-xs text-zinc-500">
                    Optional overrides for this post&apos;s meta title, description, and OpenGraph image.
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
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
              </div>

              <div className="flex justify-end gap-2 border-t border-zinc-200 pt-4">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="brand" disabled={saving}>
                  {saving ? 'Saving…' : editingId ? 'Save Changes' : 'Publish Post'}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
