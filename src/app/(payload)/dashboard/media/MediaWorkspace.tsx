'use client'

import React, { useMemo, useState } from 'react'
import { Copy, Film, Image as ImageIcon, Pencil, Search, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '../_components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../_components/ui/card'
import { Input } from '../_components/ui/input'
import { Label } from '../_components/ui/label'
import { Badge } from '../_components/ui/badge'
import { Tabs, TabsList, TabsTrigger } from '../_components/ui/tabs'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '../_components/ui/sheet'

export interface MediaAsset {
  id: string
  alt: string
  url?: string | null
  filename?: string | null
  mimeType?: string | null
  filesize?: number | null
  width?: number | null
  height?: number | null
  updatedAt: string
}

function formatBytes(bytes?: number | null): string {
  if (!bytes) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function MediaWorkspace({ initialItems }: { initialItems: MediaAsset[] }) {
  const [items, setItems] = useState<MediaAsset[]>(initialItems)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'image' | 'video'>('all')
  const [file, setFile] = useState<File | null>(null)
  const [alt, setAlt] = useState('')
  const [uploading, setUploading] = useState(false)
  const [editing, setEditing] = useState<MediaAsset | null>(null)
  const [editAlt, setEditAlt] = useState('')
  const [saving, setSaving] = useState(false)

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const isVideo = item.mimeType?.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(item.url || '')
      if (filter === 'image' && isVideo) return false
      if (filter === 'video' && !isVideo) return false
      const q = search.trim().toLowerCase()
      if (!q) return true
      return (
        item.alt.toLowerCase().includes(q) ||
        (item.filename || '').toLowerCase().includes(q)
      )
    })
  }, [items, search, filter])

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) return
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('_payload', JSON.stringify({ alt: alt.trim() || file.name }))
      const res = await fetch('/api/media', { method: 'POST', body: formData })
      const data = (await res.json().catch(() => ({}))) as { doc?: MediaAsset; errors?: Array<{ message?: string }> }
      if (!res.ok || !data.doc) throw new Error(data.errors?.[0]?.message || 'Upload failed')
      setItems((prev) => [data.doc!, ...prev])
      setFile(null)
      setAlt('')
      toast.success('File uploaded to Media Library')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const handleSaveAlt = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editing) return
    setSaving(true)
    try {
      const res = await fetch(`/api/media/${editing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alt: editAlt.trim() }),
      })
      const data = (await res.json().catch(() => ({}))) as { doc?: MediaAsset }
      if (!res.ok || !data.doc) throw new Error('Update failed')
      setItems((prev) => prev.map((it) => (it.id === editing.id ? data.doc! : it)))
      setEditing(null)
      toast.success('Alt text updated')
    } catch {
      toast.error('Failed to update media')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/media/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Delete failed')
      setItems((prev) => prev.filter((it) => it.id !== id))
      if (editing?.id === id) setEditing(null)
      toast.success('Media deleted')
    } catch {
      toast.error('Failed to delete media')
    }
  }

  const copyUrl = async (url?: string | null) => {
    if (!url) return
    await navigator.clipboard.writeText(url)
    toast.success('Copied media URL')
  }

  return (
    <div className="space-y-6">
      {/* Upload Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Upload New Asset</CardTitle>
          <CardDescription>
            Upload images or videos once, then pick them anywhere across blogs, case studies, and settings.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUpload} className="grid gap-4 sm:grid-cols-12 sm:items-end">
            <div className="space-y-1.5 sm:col-span-5">
              <Label htmlFor="media-file">File (Image or MP4/WebM)</Label>
              <Input
                id="media-file"
                type="file"
                accept="image/*,video/*"
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null
                  setFile(f)
                  if (f && !alt) setAlt(f.name.replace(/\.[^.]+$/, ''))
                }}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-5">
              <Label htmlFor="media-alt">Alternative text (required)</Label>
              <Input
                id="media-alt"
                required
                placeholder="Describe the image or video"
                value={alt}
                onChange={(e) => setAlt(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" variant="brand" className="w-full" disabled={!file || uploading}>
                <Upload className="h-4 w-4" />
                {uploading ? 'Uploading…' : 'Upload'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
          <TabsList>
            <TabsTrigger value="all">All ({items.length})</TabsTrigger>
            <TabsTrigger value="image">Images</TabsTrigger>
            <TabsTrigger value="video">Videos</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
          <Input
            placeholder="Search filename or alt…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Asset Grid */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <ImageIcon className="h-10 w-10 text-zinc-300" />
            <p className="mt-3 text-sm font-medium text-zinc-900">No media files found</p>
            <p className="text-xs text-zinc-500">Upload an image or video above to get started.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filtered.map((item) => {
            const isVideo = item.mimeType?.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(item.url || '')
            return (
              <Card key={item.id} className="overflow-hidden flex flex-col justify-between">
                <div className="relative aspect-video w-full bg-zinc-100 flex items-center justify-center overflow-hidden">
                  {isVideo && item.url ? (
                    <video src={item.url} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                  ) : isVideo ? (
                    <div className="flex flex-col items-center gap-1 text-xs text-zinc-500">
                      <Film className="h-8 w-8 text-[#FF6A13]" />
                      <span>Video file</span>
                    </div>
                  ) : item.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.url} alt={item.alt} className="h-full w-full object-cover" />
                  ) : null}
                  <Badge variant="secondary" className="absolute left-2 top-2 text-[10px]">
                    {formatBytes(item.filesize)}
                  </Badge>
                </div>

                <CardContent className="p-3.5 space-y-3">
                  <div>
                    <p className="truncate text-sm font-medium text-zinc-950">{item.alt}</p>
                    <p className="truncate text-[11px] font-mono text-zinc-400">{item.filename}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="flex-1 text-xs"
                      onClick={() => void copyUrl(item.url)}
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy URL
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      aria-label={`Edit ${item.alt}`}
                      onClick={() => {
                        setEditing(item)
                        setEditAlt(item.alt)
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-red-600 hover:text-red-700"
                      aria-label={`Delete ${item.alt}`}
                      onClick={() => void handleDelete(item.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Edit Sheet */}
      <Sheet open={Boolean(editing)} onOpenChange={(o) => !o && setEditing(null)}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Media Details</SheetTitle>
            <SheetDescription>{editing?.filename}</SheetDescription>
          </SheetHeader>
          {editing && (
            <form onSubmit={handleSaveAlt} className="mt-4 space-y-4">
              {editing.url && !editing.mimeType?.startsWith('video/') && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={editing.url} alt={editing.alt} className="w-full rounded-xl border border-zinc-200 object-cover" />
              )}
              <div className="space-y-1.5">
                <Label>Public URL</Label>
                <div className="flex gap-2">
                  <Input readOnly value={editing.url || ''} className="font-mono text-xs" />
                  <Button type="button" variant="outline" size="sm" onClick={() => void copyUrl(editing.url)}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-alt">Alt text</Label>
                <Input id="edit-alt" required value={editAlt} onChange={(e) => setEditAlt(e.target.value)} />
              </div>
              <div className="flex justify-between pt-2">
                <Button type="button" variant="destructive" size="sm" onClick={() => void handleDelete(editing.id)}>
                  Delete Asset
                </Button>
                <Button type="submit" variant="brand" disabled={saving}>
                  {saving ? 'Saving…' : 'Save Changes'}
                </Button>
              </div>
            </form>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
