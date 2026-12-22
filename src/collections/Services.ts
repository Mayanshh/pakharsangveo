import type { CollectionConfig } from 'payload'
import { contentAccess } from '../access/roles'
import { createSingleFeaturedHook } from '../access/featuredHook'

const metric = { name: 'metrics', type: 'array' as const, fields: [{ name: 'label', type: 'text' as const, required: true }, { name: 'value', type: 'text' as const, required: true }] }

export const Services: CollectionConfig = {
  slug: 'services',
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'slug', 'featured', 'sortOrder', 'updatedAt'] },
  access: contentAccess,
  hooks: {
    beforeChange: [createSingleFeaturedHook('services')],
  },
  fields: [
    { name: 'slug', type: 'text', required: true, unique: true },
    { name: 'title', type: 'text', required: true },
    { name: 'tagline', type: 'textarea', required: true },
    { name: 'description', type: 'textarea', required: true },
    { name: 'subItems', type: 'array', fields: [{ name: 'item', type: 'text', required: true }] },
    { name: 'heroImage', type: 'text', required: true },
    { name: 'heroMediaType', type: 'select', options: ['image', 'video', 'youtube'], defaultValue: 'image' },
    { name: 'allowYoutubeRedirect', type: 'checkbox', defaultValue: true },
    { name: 'featured', type: 'checkbox', defaultValue: false },
    { name: 'sortOrder', type: 'number', defaultValue: 0 },
    { name: 'accentColor', type: 'text', required: true },
    metric,
    { name: 'deliverables', type: 'array', fields: [{ name: 'title', type: 'text', required: true }, { name: 'description', type: 'textarea', required: true }] },
    { name: 'process', type: 'array', fields: [{ name: 'number', type: 'text', required: true }, { name: 'title', type: 'text', required: true }, { name: 'description', type: 'textarea', required: true }] },
    { name: 'faqs', type: 'array', fields: [{ name: 'question', type: 'text', required: true }, { name: 'answer', type: 'textarea', required: true }] },
    {
      name: 'seo',
      type: 'group',
      fields: [
        { name: 'title', type: 'text' },
        { name: 'description', type: 'textarea' },
        { name: 'socialImage', type: 'text' },
      ],
    },
  ],
}
