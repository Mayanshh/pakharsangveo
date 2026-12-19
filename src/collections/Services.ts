import type { CollectionConfig } from 'payload'
import { contentAccess } from '../access/roles'

const metric = { name: 'metrics', type: 'array' as const, fields: [{ name: 'label', type: 'text' as const, required: true }, { name: 'value', type: 'text' as const, required: true }] }

export const Services: CollectionConfig = {
  slug: 'services',
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'slug', 'updatedAt'] },
  access: contentAccess,
  fields: [
    { name: 'slug', type: 'text', required: true, unique: true },
    { name: 'title', type: 'text', required: true },
    { name: 'tagline', type: 'textarea', required: true },
    { name: 'description', type: 'textarea', required: true },
    { name: 'subItems', type: 'array', fields: [{ name: 'item', type: 'text', required: true }] },
    { name: 'heroImage', type: 'text', required: true },
    { name: 'accentColor', type: 'text', required: true },
    metric,
    { name: 'deliverables', type: 'array', fields: [{ name: 'title', type: 'text', required: true }, { name: 'description', type: 'textarea', required: true }] },
    { name: 'process', type: 'array', fields: [{ name: 'number', type: 'text', required: true }, { name: 'title', type: 'text', required: true }, { name: 'description', type: 'textarea', required: true }] },
    { name: 'faqs', type: 'array', fields: [{ name: 'question', type: 'text', required: true }, { name: 'answer', type: 'textarea', required: true }] },
  ],
}
