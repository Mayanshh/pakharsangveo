'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Film, FolderOpen, Image as ImageIcon, Loader2, Search, Upload } from 'lucide-react'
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
  return /\.(mp4|webm|mov|m4v|ogg)(\?|$)/i.test(url)
}

function formatDefaultAlt(filename: string): string {
  const base = filename.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim()
  return base || 'Media asset'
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
  const directFileInputRef = useRef<HTMLInputElement | null>(null)
  const [localPreview, setLocalPreview] = useState<{ url: string; isVideo: boolean } | null>(null)
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<MediaRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [uploadAlt, setUploadAlt] = useState('')
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    return () => {
      if (localPreview?.url) {
        URL.revokeObjectURL(localPreview.url)
      }
    }
  }, [localPreview])

  const fileAccept =
    accept === 'image' ? 'image/*' : accept === 'video' ? 'video/*' : 'image/*,video/*'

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

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen)
    if (nextOpen) {
      void loadMedia()
    }
  }

  const uploadAndAssignFile = async (file: File, customAlt?: string): Promise<boolean> => {
    const blobUrl = URL.createObjectURL(file)
    const fileIsVideo = file.type.startsWith('video/') || isVideoUrl(file.name, file.type)
    setLocalPreview((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url)
      return { url: blobUrl, isVideo: fileIsVideo }
    })
    setUploading(true)

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append(
        '_payload',
        JSON.stringify({ alt: customAlt?.trim() || formatDefaultAlt(file.name) }),
      )
      const res = await fetch('/api/media', { method: 'POST', body: formData })
      const data = (await res.json().catch(() => ({}))) as {
        doc?: MediaRecord
        errors?: Array<{ message?: string }>
      }
      if (!res.ok || !data.doc?.url) {
        throw new Error(data.errors?.[0]?.message || 'Upload failed')
      }

      onChange(data.doc.url)
      setItems((prev) => (data.doc ? [data.doc, ...prev] : prev))
      setLocalPreview((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url)
        return null
      })
      toast.success('Media added and saved to Media Library')
      return true
    } catch (err) {
      setLocalPreview((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url)
        return null
      })
      toast.error(err instanceof Error ? err.message : 'Upload failed')
      return false
    } finally {
      setUploading(false)
    }
  }

  const handleDirectFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    void uploadAndAssignFile(file)
  }

  const handleDropFile = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (!file) return
    void uploadAndAssignFile(file)
  }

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

  const handleModalUpload = async () => {
    if (!uploadFile) {
      toast.error('Select a file first')
      return
    }
    const ok = await uploadAndAssignFile(uploadFile, uploadAlt)
    if (ok) {
      setUploadFile(null)
      setUploadAlt('')
      setOpen(false)
    }
  }

  const displayUrl = localPreview?.url || value
  const previewIsVideo = localPreview ? localPreview.isVideo : value ? isVideoUrl(value) : false

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <input
        ref={directFileInputRef}
        type="file"
        accept={fileAccept}
        className="hidden"
        onChange={handleDirectFileChange}
      />

      <div className="flex items-start gap-3">
        <div
          onClick={() => !uploading && directFileInputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDropFile}
          title="Click or drop a file to upload directly"
          className="relative flex h-16 w-24 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100 transition-colors hover:border-[#FF6A13]"
        >
          {displayUrl ? (
            previewIsVideo ? (
              <video
                src={displayUrl}
                muted
                playsInline
                preload="metadata"
                className="h-full w-full object-cover"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={displayUrl} alt={label} className="h-full w-full object-cover" />
            )
          ) : (
            <ImageIcon className="h-5 w-5 text-zinc-400" />
          )}

          {uploading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/45 text-white">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          )}
        </div>

        <div className="flex-1 space-y-2 min-w-0">
          <div className="flex flex-wrap sm:flex-nowrap gap-2">
            <Input
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={uploading ? 'Uploading to Media Library…' : placeholder}
              className="font-mono text-xs min-w-[140px]"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={uploading}
              onClick={() => directFileInputRef.current?.click()}
              className="shrink-0"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Uploading…
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4" />
                  Browse
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={uploading}
              onClick={() => handleOpenChange(true)}
              className="shrink-0 text-zinc-600"
              title="Choose from existing Media Library"
            >
              <FolderOpen className="h-4 w-4" />
              Library
            </Button>
          </div>
          {description && <p className="text-xs text-zinc-500">{description}</p>}
        </div>
      </div>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Select or Upload Media</DialogTitle>
          </DialogHeader>

          <Tabs defaultValue="library">
            <TabsList>
              <TabsTrigger value="library">Media Library ({items.length})</TabsTrigger>
              <TabsTrigger value="upload">Upload with Custom Alt</TabsTrigger>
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
                          {vid && url ? (
                            <video src={url} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                          ) : vid ? (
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
              <div className="space-y-4 rounded-xl border border-zinc-200 bg-zinc-50/70 p-4">
                <div className="space-y-1.5">
                  <Label htmlFor="picker-file">Choose file</Label>
                  <Input
                    id="picker-file"
                    type="file"
                    accept={fileAccept}
                    onChange={(e) => {
                      const f = e.target.files?.[0] ?? null
                      setUploadFile(f)
                      if (f && !uploadAlt) setUploadAlt(formatDefaultAlt(f.name))
                    }}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="picker-alt">Alt text</Label>
                  <Input
                    id="picker-alt"
                    value={uploadAlt}
                    onChange={(e) => setUploadAlt(e.target.value)}
                    placeholder="Describe what this image or video shows"
                  />
                </div>
                <Button
                  type="button"
                  variant="brand"
                  disabled={uploading || !uploadFile}
                  onClick={() => void handleModalUpload()}
                >
                  <Upload className="h-4 w-4" />
                  {uploading ? 'Uploading…' : 'Upload & Select'}
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </div>
  )
}
