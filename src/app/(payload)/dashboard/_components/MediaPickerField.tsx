'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { Check, Film, Image as ImageIcon, Search, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs'

export interface MediaRecord {
  id: string
  alt: string
  url?: string | null
  filename?: string | null
  mimeType?: string | null
}

function isVideoUrl(url: string, mimeType?: string | null): boolean {
  if (mimeType?.startsWith('video/')) return true
  return /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url)
}

export function MediaPickerField({
  label,
  value,
  onChange,
  accept = 'all',
  description,
  placeholder = '/images/img1.jpg',
}: {
  label: string
  value: string
  onChange: (nextUrl: string) => void
  accept?: 'image' | 'video' | 'all'
  description?: string
  placeholder?: string
}) {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<MediaRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [uploadAlt, setUploadAlt] = useState('')
  const [uploading, setUploading] = useState(false)

  const loadMedia = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/media?limit=100&sort=-createdAt')
      if (!res.ok) throw new Error('Failed to load media')
      const data = (await res.json()) as { docs?: MediaRecord[] }
      setItems(data.docs ?? [])
    } catch {
      toast.error('Could not load media library')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (open) {
      void loadMedia()
    }
  }, [open, loadMedia])

  const filteredItems = items.filter((item) => {
    const url = item.url || ''
    const isVid = isVideoUrl(url, item.mimeType)
    if (accept === 'image' && isVid) return false
    if (accept === 'video' && !isVid) return false
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      item.alt?.toLowerCase().includes(q) ||
      item.filename?.toLowerCase().includes(q) ||
      url.toLowerCase().includes(q)
    )
  })

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!uploadFile) {
      toast.error('Select a file first')
      return
    }
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', uploadFile)
      formData.append('_payload', JSON.stringify({ alt: uploadAlt.trim() || uploadFile.name }))
      const res = await fetch('/api/media', { method: 'POST', body: formData })
      const data = (await res.json().catch(() => ({}))) as { doc?: MediaRecord; errors?: Array<{ message?: string }> }
      if (!res.ok || !data.doc?.url) {
        throw new Error(data.errors?.[0]?.message || 'Upload failed')
      }
      toast.success('Media uploaded')
      onChange(data.doc.url)
      setUploadFile(null)
      setUploadAlt('')
      setOpen(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const previewIsVideo = value ? isVideoUrl(value) : false

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="flex items-start gap-3">
        <div className="relative flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100">
          {value ? (
            previewIsVideo ? (
              <div className="flex flex-col items-center gap-1 text-[10px] font-medium text-zinc-600">
                <Film className="h-5 w-5 text-[#FF6A13]" />
                <span>Video</span>
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={value} alt={label} className="h-full w-full object-cover" />
            )
          ) : (
            <ImageIcon className="h-5 w-5 text-zinc-400" />
          )}
        </div>

        <div className="flex-1 space-y-2 min-w-0">
          <div className="flex gap-2">
            <Input
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              className="font-mono text-xs"
            />
            <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)} className="shrink-0">
              <ImageIcon className="h-4 w-4" />
              Browse
            </Button>
          </div>
          {description && <p className="text-xs text-zinc-500">{description}</p>}
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Select or Upload Media</DialogTitle>
          </DialogHeader>

          <Tabs defaultValue="library">
            <TabsList>
              <TabsTrigger value="library">Media Library ({items.length})</TabsTrigger>
              <TabsTrigger value="upload">Upload New</TabsTrigger>
            </TabsList>

            <TabsContent value="library" className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                <Input
                  placeholder="Search by alt text or filename…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>

              {loading ? (
                <p className="py-10 text-center text-sm text-zinc-500">Loading media library…</p>
              ) : filteredItems.length === 0 ? (
                <p className="py-10 text-center text-sm text-zinc-500">No matching media files found.</p>
              ) : (
                <div className="grid max-h-[50vh] grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-3">
                  {filteredItems.map((item) => {
                    const url = item.url || ''
                    const selected = url && url === value
                    const vid = isVideoUrl(url, item.mimeType)
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (url) {
                            onChange(url)
                            setOpen(false)
                          }
                        }}
                        className={`group relative flex flex-col overflow-hidden rounded-xl border text-left transition-all cursor-pointer ${
                          selected
                            ? 'border-[#FF6A13] ring-2 ring-[#FF6A13]/30'
                            : 'border-zinc-200 hover:border-zinc-400'
                        }`}
                      >
                        <div className="relative aspect-video w-full bg-zinc-100 flex items-center justify-center overflow-hidden">
                          {vid ? (
                            <Film className="h-7 w-7 text-zinc-500" />
                          ) : url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={url} alt={item.alt} className="h-full w-full object-cover" />
                          ) : null}
                          {selected && (
                            <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#FF6A13] text-white">
                              <Check className="h-3.5 w-3.5" />
                            </span>
                          )}
                        </div>
                        <div className="p-2">
                          <p className="truncate text-xs font-medium text-zinc-900">{item.alt || item.filename}</p>
                          <p className="truncate text-[10px] font-mono text-zinc-400">{item.filename}</p>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </TabsContent>

            <TabsContent value="upload">
              <form onSubmit={handleUpload} className="space-y-4 rounded-xl border border-zinc-200 bg-zinc-50/70 p-4">
                <div className="space-y-1.5">
                  <Label htmlFor="picker-file">Choose file</Label>
                  <Input
                    id="picker-file"
                    type="file"
                    accept={accept === 'image' ? 'image/*' : accept === 'video' ? 'video/*' : 'image/*,video/*'}
                    onChange={(e) => {
                      const f = e.target.files?.[0] ?? null
                      setUploadFile(f)
                      if (f && !uploadAlt) setUploadAlt(f.name.replace(/\.[^.]+$/, ''))
                    }}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="picker-alt">Alt text (required for accessibility)</Label>
                  <Input
                    id="picker-alt"
                    required
                    value={uploadAlt}
                    onChange={(e) => setUploadAlt(e.target.value)}
                    placeholder="Describe what this image or video shows"
                  />
                </div>
                <Button type="submit" variant="brand" disabled={uploading || !uploadFile}>
                  <Upload className="h-4 w-4" />
                  {uploading ? 'Uploading…' : 'Upload & Select'}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </div>
  )
}
