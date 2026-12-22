import type { CollectionConfig } from 'payload'
import { contentAccess } from '../access/roles'
import { createSingleFeaturedHook } from '../access/featuredHook'

export const Testimonials: CollectionConfig = {
  slug: 'testimonials',
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'company', 'track', 'featured', 'sortOrder', 'updatedAt'] },
  access: contentAccess,
  hooks: {
    beforeChange: [createSingleFeaturedHook('testimonials')],
  },
  fields: [
    { name: 'testimonialId', type: 'text', required: true, unique: true },
    { name: 'template', type: 'number', min: 1, max: 3, defaultValue: 1 },
    { name: 'track', type: 'select', required: true, options: ['growth', 'mentorship'] },
    { name: 'name', type: 'text', required: true },
    { name: 'role', type: 'text', required: true },
    { name: 'company', type: 'text', required: true },
    { name: 'location', type: 'text', required: true },
    { name: 'avatar', type: 'text', required: true },
    { name: 'showcaseImage', type: 'text', required: true },
    { name: 'metricValue', type: 'text', required: true },
    { name: 'metricLabel', type: 'text', required: true },
    { name: 'quote', type: 'textarea', required: true },
    { name: 'outcomeSummary', type: 'textarea', required: true },
    { name: 'tag', type: 'text', required: true },
    { name: 'timeframe', type: 'text', required: true },
    { name: 'featured', type: 'checkbox', defaultValue: false },
    { name: 'sortOrder', type: 'number', defaultValue: 0 },
  ],
}
