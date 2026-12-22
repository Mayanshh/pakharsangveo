import { describe, expect, it, vi } from 'vitest'
import { extractYoutubeId, isVideoSource } from '../../src/app/(frontend)/src/components/ui/DynamicMedia'
import { resolveUpdateQuarterAndMonth, getQuarterBySlug, getMonthInQuarter } from '../../src/app/(frontend)/src/data/UpdatesQuarters'
import { resolveRelatedServiceSlug } from '../../src/app/(frontend)/src/data/CaseStudies'
import { createSingleFeaturedHook } from '../../src/access/featuredHook'

describe('DynamicMedia YouTube & video helpers', () => {
  it('extracts YouTube video IDs from watch, short, shorts, and embed URLs', () => {
    expect(extractYoutubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
    expect(extractYoutubeId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
    expect(extractYoutubeId('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
    expect(extractYoutubeId('https://www.youtube.com/embed/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
    expect(extractYoutubeId('/videos/p.mp4')).toBeNull()
  })

  it('detects video sources correctly', () => {
    expect(isVideoSource('/videos/p.mp4')).toBe(true)
    expect(isVideoSource('/api/media/file/clip.webm')).toBe(true)
    expect(isVideoSource('/images/img1.jpg')).toBe(false)
  })
})

describe('Updates Quarters & Months helpers', () => {
  it('resolves quarters and months from explicit fields or date strings', () => {
    expect(
      resolveUpdateQuarterAndMonth({
        id: '1',
        slug: 'a',
        date: 'Nov 19, 2026',
        category: 'AI & Tooling',
        source: 'Test',
        readTime: '2m',
        title: 'T',
        headlineNote: 'N',
        excerpt: 'E',
        details: [],
        keyTakeaways: [],
        media: { type: 'image', src: '/images/img1.jpg', alt: 'A', caption: 'C' },
      }),
    ).toEqual({ quarter: 'Q4', month: 'November' })

    const q4 = getQuarterBySlug('q4')
    expect(q4?.id).toBe('Q4')
    expect(q4 && getMonthInQuarter(q4, 'november')).toBe('November')
  })
})

describe('CaseStudy related service resolver', () => {
  it('uses explicit relatedServiceSlug when set and infers from category otherwise', () => {
    expect(resolveRelatedServiceSlug({ category: 'Any', relatedServiceSlug: 'seo' })).toEqual({
      slug: 'seo',
      label: 'SEO & Growth',
    })
    expect(resolveRelatedServiceSlug({ category: 'Paid Acquisition & PPC' })).toEqual({
      slug: 'ppc',
      label: 'PPC Advertising',
    })
    expect(resolveRelatedServiceSlug({ category: 'Brand & Commerce Architecture' })).toEqual({
      slug: 'branding',
      label: 'Branding',
    })
  })
})

describe('createSingleFeaturedHook', () => {
  it('unsets previously featured documents when a new document is marked featured', async () => {
    const find = vi.fn(async () => ({ docs: [{ id: 'old-1' }, { id: 'old-2' }] }))
    const update = vi.fn(async () => ({}))
    const hook = createSingleFeaturedHook('testimonials')

    const result = await hook({
      data: { featured: true },
      originalDoc: { id: 'new-1' },
      req: { payload: { find, update } } as never,
    } as never)

    expect(result).toEqual({ featured: true })
    expect(find).toHaveBeenCalledTimes(1)
    expect(update).toHaveBeenCalledTimes(2)
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({ collection: 'testimonials', id: 'old-1', data: { featured: false } }),
    )
  })
})
