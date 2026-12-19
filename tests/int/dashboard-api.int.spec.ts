import { describe, expect, it, vi, beforeEach } from 'vitest'
import {
  deleteCollectionDoc,
  saveCollectionDoc,
  saveGlobalDoc,
  slugify,
} from '../../src/app/(payload)/dashboard/_lib/api'

describe('dashboard api helpers', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('slugifies titles cleanly', () => {
    expect(slugify('Why Your Ads Stop Scaling at £50K!')).toBe('why-your-ads-stop-scaling-at-50k')
    expect(slugify('  Hello   World  ')).toBe('hello-world')
  })

  it('uses POST for creating and PATCH for updating collection docs', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ doc: { id: '123', title: 'Test' } }),
    })
    vi.stubGlobal('fetch', fetchMock)

    await saveCollectionDoc('blogs', null, { title: 'Test' })
    expect(fetchMock).toHaveBeenCalledWith('/api/blogs', expect.objectContaining({ method: 'POST' }))

    await saveCollectionDoc('blogs', '123', { title: 'Updated' })
    expect(fetchMock).toHaveBeenCalledWith('/api/blogs/123', expect.objectContaining({ method: 'PATCH' }))
  })

  it('surfaces Payload validation error messages', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({ errors: [{ message: 'Slug must be unique' }] }),
      }),
    )

    await expect(saveCollectionDoc('blogs', null, { slug: 'dup' })).rejects.toThrow('Slug must be unique')
    await expect(deleteCollectionDoc('blogs', '123')).rejects.toThrow('Slug must be unique')
    await expect(saveGlobalDoc('site-settings', {})).rejects.toThrow('Slug must be unique')
  })
})
