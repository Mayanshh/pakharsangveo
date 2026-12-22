'use client'

import React from 'react'
import { Label } from './ui/label'
import { Input } from './ui/input'
import { Switch } from './ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { MediaPickerField } from './MediaPickerField'

export type DynamicMediaType = 'image' | 'video' | 'youtube'

export function DynamicMediaField({
  label = 'Media',
  mediaType,
  url,
  allowYoutubeRedirect = true,
  onMediaTypeChange,
  onUrlChange,
  onAllowRedirectChange,
}: {
  label?: string
  mediaType: DynamicMediaType
  url: string
  allowYoutubeRedirect?: boolean
  onMediaTypeChange: (type: DynamicMediaType) => void
  onUrlChange: (url: string) => void
  onAllowRedirectChange: (allow: boolean) => void
}) {
  return (
    <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50/50 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label>{label}</Label>
        <Select value={mediaType} onValueChange={(v) => onMediaTypeChange(v as DynamicMediaType)}>
          <SelectTrigger className="w-40 h-8 text-xs bg-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="image">Image</SelectItem>
            <SelectItem value="video">Uploaded / MP4 Video</SelectItem>
            <SelectItem value="youtube">YouTube Video URL</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {mediaType === 'youtube' ? (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>YouTube Video Link</Label>
            <Input
              type="url"
              placeholder="https://www.youtube.com/watch?v=..."
              value={url}
              onChange={(e) => onUrlChange(e.target.value)}
            />
          </div>
          <label className="flex items-center justify-between rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium cursor-pointer">
            <span>Allow visitors to open / redirect to YouTube</span>
            <Switch checked={allowYoutubeRedirect} onCheckedChange={onAllowRedirectChange} />
          </label>
        </div>
      ) : (
        <MediaPickerField
          label={mediaType === 'video' ? 'Video File' : 'Image File'}
          accept={mediaType}
          value={url}
          placeholder={mediaType === 'video' ? '/videos/p.mp4' : '/images/img1.jpg'}
          onChange={onUrlChange}
        />
      )}
    </div>
  )
}
