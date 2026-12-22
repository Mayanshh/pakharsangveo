import type { CollectionConfig } from 'payload'
import { contentAccess } from '../access/roles'

export const FreeResources: CollectionConfig = {
  slug: 'free-resources',
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'category', 'featured', 'updatedAt'] },
  access: contentAccess,
  fields: [
    { name: 'slug', type: 'text', required: true, unique: true },
    { name: 'category', type: 'select', required: true, options: ['Guides', 'Templates', 'Starter Kits', 'Checklists'] },
    { name: 'badge', type: 'text' },
    { name: 'featured', type: 'checkbox', defaultValue: false },
    { name: 'sortOrder', type: 'number', defaultValue: 0 },
    { name: 'title', type: 'text', required: true },
    { name: 'subtitle', type: 'textarea', required: true },
    { name: 'summary', type: 'textarea', required: true },
    { name: 'accessLabel', type: 'text', required: true },
    { name: 'accessNote', type: 'text', required: true },
    { name: 'deliveryFormat', type: 'text', required: true },
    { name: 'level', type: 'select', required: true, options: ['All Levels', 'Beginner', 'Intermediate', 'Advanced'] },
    { name: 'durationOrSize', type: 'text', required: true },
    { name: 'lastUpdated', type: 'text', required: true },
    { name: 'heroImage', type: 'text', required: true },
    { name: 'resourceUrl', type: 'text', required: true },
    { name: 'secondaryCta', type: 'group', fields: [{ name: 'label', type: 'text' }, { name: 'href', type: 'text' }] },
    { name: 'highlights', type: 'array', fields: [{ name: 'text', type: 'text', required: true }] },
    { name: 'outcomes', type: 'array', fields: [{ name: 'text', type: 'text', required: true }] },
    { name: 'deliverables', type: 'array', fields: [{ name: 'title', type: 'text', required: true }, { name: 'detail', type: 'textarea', required: true }] },
    { name: 'sections', type: 'array', fields: [{ name: 'number', type: 'text', required: true }, { name: 'title', type: 'text', required: true }, { name: 'durationOrScope', type: 'text', required: true }, { name: 'description', type: 'textarea', required: true }, { name: 'topics', type: 'array', fields: [{ name: 'text', type: 'text', required: true }] }] },
    { name: 'previews', type: 'array', fields: [{ name: 'src', type: 'text', required: true }, { name: 'alt', type: 'text', required: true }, { name: 'caption', type: 'text', required: true }] },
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
