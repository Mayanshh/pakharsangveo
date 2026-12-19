'use client'

import React from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Textarea } from './ui/textarea'
import { Label } from './ui/label'

export function StringListEditor({
  label,
  items,
  onChange,
  placeholder = 'Add item…',
  addLabel = 'Add item',
}: {
  label: string
  items: string[]
  onChange: (next: string[]) => void
  placeholder?: string
  addLabel?: string
}) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <Label>{label}</Label>
        <Button type="button" variant="outline" size="sm" onClick={() => onChange([...items, ''])}>
          <Plus className="h-3.5 w-3.5" />
          {addLabel}
        </Button>
      </div>
      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-zinc-200 p-3 text-xs text-zinc-400">
          No items yet.
        </p>
      ) : (
        <div className="space-y-2">
          {items.map((item, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <Input
                value={item}
                placeholder={placeholder}
                onChange={(e) => onChange(items.map((v, i) => (i === idx ? e.target.value : v)))}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-9 w-9 shrink-0 text-red-600"
                onClick={() => onChange(items.filter((_, i) => i !== idx))}
                aria-label="Remove item"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function MetricListEditor({
  label = 'Impact Metrics',
  items,
  onChange,
}: {
  label?: string
  items: Array<{ value: string; label: string }>
  onChange: (next: Array<{ value: string; label: string }>) => void
}) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <Label>{label}</Label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onChange([...items, { value: '', label: '' }])}
        >
          <Plus className="h-3.5 w-3.5" />
          Add metric
        </Button>
      </div>
      <div className="space-y-2">
        {items.map((item, idx) => (
          <div key={idx} className="grid grid-cols-12 gap-2 items-center">
            <Input
              className="col-span-4"
              placeholder="e.g. 4.5x"
              value={item.value}
              onChange={(e) =>
                onChange(items.map((v, i) => (i === idx ? { ...v, value: e.target.value } : v)))
              }
            />
            <Input
              className="col-span-7"
              placeholder="e.g. Average ROAS"
              value={item.label}
              onChange={(e) =>
                onChange(items.map((v, i) => (i === idx ? { ...v, label: e.target.value } : v)))
              }
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="col-span-1 h-9 w-9 text-red-600"
              onClick={() => onChange(items.filter((_, i) => i !== idx))}
              aria-label="Remove metric"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  )
}

export function DeliverableListEditor({
  label = 'Deliverables',
  items,
  onChange,
  detailKey = 'description',
}: {
  label?: string
  items: Array<{ title: string; text: string }>
  onChange: (next: Array<{ title: string; text: string }>) => void
  detailKey?: 'description' | 'detail'
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label>{label}</Label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onChange([...items, { title: '', text: '' }])}
        >
          <Plus className="h-3.5 w-3.5" />
          Add deliverable
        </Button>
      </div>
      {items.map((item, idx) => (
        <div key={idx} className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50/50 p-3">
          <div className="flex items-center justify-between gap-2">
            <Input
              placeholder="Deliverable title"
              value={item.title}
              onChange={(e) =>
                onChange(items.map((v, i) => (i === idx ? { ...v, title: e.target.value } : v)))
              }
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-9 w-9 shrink-0 text-red-600"
              onClick={() => onChange(items.filter((_, i) => i !== idx))}
              aria-label="Remove deliverable"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
          <Textarea
            rows={2}
            placeholder={detailKey === 'detail' ? 'Short detail…' : 'Description…'}
            value={item.text}
            onChange={(e) =>
              onChange(items.map((v, i) => (i === idx ? { ...v, text: e.target.value } : v)))
            }
          />
        </div>
      ))}
    </div>
  )
}

export function ProcessListEditor({
  label = 'Process Steps',
  items,
  onChange,
}: {
  label?: string
  items: Array<{ number: string; title: string; description: string }>
  onChange: (next: Array<{ number: string; title: string; description: string }>) => void
}) {
  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir
    if (target < 0 || target >= items.length) return
    const copy = [...items]
    ;[copy[idx], copy[target]] = [copy[target], copy[idx]]
    onChange(copy)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label>{label}</Label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            onChange([
              ...items,
              { number: String(items.length + 1).padStart(2, '0'), title: '', description: '' },
            ])
          }
        >
          <Plus className="h-3.5 w-3.5" />
          Add step
        </Button>
      </div>
      {items.map((item, idx) => (
        <div key={idx} className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50/50 p-3">
          <div className="flex items-center gap-2">
            <Input
              className="w-20 font-mono"
              placeholder="01"
              value={item.number}
              onChange={(e) =>
                onChange(items.map((v, i) => (i === idx ? { ...v, number: e.target.value } : v)))
              }
            />
            <Input
              placeholder="Step title"
              value={item.title}
              onChange={(e) =>
                onChange(items.map((v, i) => (i === idx ? { ...v, title: e.target.value } : v)))
              }
            />
            <Button type="button" variant="ghost" size="icon" onClick={() => move(idx, -1)} disabled={idx === 0}>
              <ArrowUp className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => move(idx, 1)}
              disabled={idx === items.length - 1}
            >
              <ArrowDown className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="text-red-600"
              onClick={() => onChange(items.filter((_, i) => i !== idx))}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
          <Textarea
            rows={2}
            placeholder="Step description…"
            value={item.description}
            onChange={(e) =>
              onChange(items.map((v, i) => (i === idx ? { ...v, description: e.target.value } : v)))
            }
          />
        </div>
      ))}
    </div>
  )
}

export function FaqListEditor({
  label = 'FAQs',
  items,
  onChange,
}: {
  label?: string
  items: Array<{ question: string; answer: string }>
  onChange: (next: Array<{ question: string; answer: string }>) => void
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label>{label}</Label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onChange([...items, { question: '', answer: '' }])}
        >
          <Plus className="h-3.5 w-3.5" />
          Add FAQ
        </Button>
      </div>
      {items.map((item, idx) => (
        <div key={idx} className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50/50 p-3">
          <div className="flex items-center gap-2">
            <Input
              placeholder="Question"
              value={item.question}
              onChange={(e) =>
                onChange(items.map((v, i) => (i === idx ? { ...v, question: e.target.value } : v)))
              }
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="shrink-0 text-red-600"
              onClick={() => onChange(items.filter((_, i) => i !== idx))}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
          <Textarea
            rows={2}
            placeholder="Answer…"
            value={item.answer}
            onChange={(e) =>
              onChange(items.map((v, i) => (i === idx ? { ...v, answer: e.target.value } : v)))
            }
          />
        </div>
      ))}
    </div>
  )
}
