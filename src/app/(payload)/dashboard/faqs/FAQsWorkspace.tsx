'use client'

import React, { useState } from 'react'
import { ArrowDown, ArrowUp, CircleHelp, GripVertical, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { deleteCollectionDoc, saveCollectionDoc } from '../_lib/api'
import { Button } from '../_components/ui/button'
import { Card, CardContent } from '../_components/ui/card'
import { Badge } from '../_components/ui/badge'
import { Input } from '../_components/ui/input'
import { Label } from '../_components/ui/label'
import { Textarea } from '../_components/ui/textarea'
import { Switch } from '../_components/ui/switch'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../_components/ui/dialog'

export interface FaqDoc {
  id: string
  question: string
  answer: string
  order: number
  active: boolean
}

export function FAQsWorkspace({
  initialDocs,
  openNewOnMount = false,
}: {
  initialDocs: FaqDoc[]
  openNewOnMount?: boolean
}) {
  const [docs, setDocs] = useState<FaqDoc[]>(() => [...initialDocs].sort((a, b) => a.order - b.order))
  const [dragId, setDragId] = useState<string | null>(null)
  const [dragOverId, setDragOverId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(openNewOnMount)
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [order, setOrder] = useState(docs.length + 1)
  const [active, setActive] = useState(true)
  const [saving, setSaving] = useState(false)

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
    const withOrder = reordered.map((d, i) => ({ ...d, order: i + 1 }))
    setDocs(withOrder)
    setDragId(null)

    try {
      await Promise.all(
        withOrder.map((d) => saveCollectionDoc('faqs', d.id, { order: d.order })),
      )
      toast.success('FAQ order saved')
    } catch {
      toast.error('Failed to save FAQ order')
    }
  }

  const openCreate = () => {
    setEditingId(null)
    setQuestion('')
    setAnswer('')
    setOrder(docs.length ? Math.max(...docs.map((d) => d.order)) + 1 : 1)
    setActive(true)
    setDialogOpen(true)
  }

  const openEdit = (doc: FaqDoc) => {
    setEditingId(doc.id)
    setQuestion(doc.question)
    setAnswer(doc.answer)
    setOrder(doc.order)
    setActive(doc.active)
    setDialogOpen(true)
  }

  const toggleActive = async (doc: FaqDoc, next: boolean) => {
    setDocs((prev) => prev.map((d) => (d.id === doc.id ? { ...d, active: next } : d)))
    try {
      await saveCollectionDoc('faqs', doc.id, { active: next })
      toast.success(next ? 'FAQ enabled' : 'FAQ hidden from website')
    } catch {
      setDocs((prev) => prev.map((d) => (d.id === doc.id ? { ...d, active: !next } : d)))
      toast.error('Unable to update FAQ visibility')
    }
  }

  const moveItem = async (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir
    if (targetIdx < 0 || targetIdx >= docs.length) return
    const copy = [...docs]
    const current = copy[idx]
    const swap = copy[targetIdx]
    const currentOrder = current.order
    const swapOrder = swap.order === currentOrder ? currentOrder + dir : swap.order

    copy[idx] = { ...swap, order: currentOrder }
    copy[targetIdx] = { ...current, order: swapOrder }
    copy.sort((a, b) => a.order - b.order)
    setDocs(copy)

    try {
      await Promise.all([
        saveCollectionDoc('faqs', current.id, { order: swapOrder }),
        saveCollectionDoc('faqs', swap.id, { order: currentOrder }),
      ])
      toast.success('FAQ order updated')
    } catch {
      toast.error('Failed to persist order')
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const saved = await saveCollectionDoc<Record<string, unknown>>('faqs', editingId, {
        question,
        answer,
        order,
        active,
      })
      const normalized: FaqDoc = {
        id: String(saved.id),
        question: String(saved.question),
        answer: String(saved.answer),
        order: Number(saved.order),
        active: saved.active !== false,
      }
      setDocs((prev) => {
        const next = editingId ? prev.map((d) => (d.id === editingId ? normalized : d)) : [...prev, normalized]
        return next.sort((a, b) => a.order - b.order)
      })
      setDialogOpen(false)
      toast.success(editingId ? 'FAQ updated' : 'FAQ created')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save FAQ')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteCollectionDoc('faqs', id)
      setDocs((prev) => prev.filter((d) => d.id !== id))
      toast.success('FAQ deleted')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-zinc-500">
          {docs.filter((d) => d.active).length} active of {docs.length} FAQs
        </p>
        <Button type="button" variant="brand" size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add FAQ
        </Button>
      </div>

      {docs.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <CircleHelp className="h-10 w-10 text-zinc-300" />
            <p className="mt-3 text-sm font-medium text-zinc-900">No FAQs yet</p>
            <Button type="button" variant="brand" size="sm" className="mt-4" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Create First FAQ
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {docs.map((doc, idx) => (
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
              className={`transition-all cursor-grab active:cursor-grabbing select-none ${
                !doc.active ? 'opacity-65' : ''
              } ${dragId === doc.id ? 'opacity-50 scale-[0.98]' : ''} ${
                dragOverId === doc.id && dragId !== doc.id
                  ? 'ring-2 ring-[#FF6A13] border-[#FF6A13] bg-orange-50/50 scale-[1.01] shadow-md'
                  : ''
              }`}
            >
              <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3 min-w-0">
                  <GripVertical className="mt-1 h-4 w-4 text-zinc-400 shrink-0" />
                  <Badge variant="outline" className="mt-0.5 font-mono shrink-0">
                    #{doc.order}
                  </Badge>
                  <div className="min-w-0 space-y-1">
                    <p className="font-medium text-zinc-950">{doc.question}</p>
                    <p className="line-clamp-2 text-xs text-zinc-500">{doc.answer}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <label className="flex items-center gap-2 text-xs font-medium text-zinc-700 mr-2 cursor-pointer">
                    <Switch checked={doc.active} onCheckedChange={(v) => void toggleActive(doc, v)} />
                    {doc.active ? 'Active' : 'Hidden'}
                  </label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={idx === 0}
                    onClick={() => void moveItem(idx, -1)}
                    aria-label="Move up"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={idx === docs.length - 1}
                    onClick={() => void moveItem(idx, 1)}
                    aria-label="Move down"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </Button>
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
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit FAQ' : 'Add FAQ'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="faq-q">Question</Label>
              <Input id="faq-q" required value={question} onChange={(e) => setQuestion(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="faq-a">Answer</Label>
              <Textarea id="faq-a" required rows={4} value={answer} onChange={(e) => setAnswer(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-4 items-center">
              <div className="space-y-1.5">
                <Label htmlFor="faq-order">Display Order</Label>
                <Input
                  id="faq-order"
                  type="number"
                  required
                  value={order}
                  onChange={(e) => setOrder(Number(e.target.value) || 0)}
                />
              </div>
              <label className="flex items-center gap-2 text-sm font-medium pt-5 cursor-pointer">
                <Switch checked={active} onCheckedChange={setActive} />
                Active on website
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="brand" disabled={saving}>
                {saving ? 'Saving…' : 'Save FAQ'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
