import type { CollectionConfig } from 'payload'
import { contentAccess } from '../access/roles'

export const CaseStudies: CollectionConfig = {
  slug: 'case-studies',
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'client', 'category', 'updatedAt'] },
  access: contentAccess,
  fields: [
    { name: 'slug', type: 'text', required: true, unique: true },
    { name: 'template', type: 'number', required: true, min: 1, max: 3, defaultValue: 2 },
    { name: 'title', type: 'text', required: true },
    { name: 'client', type: 'text', required: true },
    { name: 'category', type: 'text', required: true },
    { name: 'year', type: 'text', required: true },
    { name: 'timeline', type: 'text', required: true },
    { name: 'tagline', type: 'textarea', required: true },
    { name: 'summary', type: 'textarea', required: true },
    { name: 'challenge', type: 'textarea', required: true },
    { name: 'solution', type: 'textarea', required: true },
    { name: 'heroImage', type: 'text', required: true },
    { name: 'heroVideo', type: 'text' },
    { name: 'accentColor', type: 'text' },
    { name: 'metrics', type: 'array', fields: [{ name: 'label', type: 'text', required: true }, { name: 'value', type: 'text', required: true }] },
    { name: 'deliverables', type: 'array', fields: [{ name: 'title', type: 'text', required: true }, { name: 'description', type: 'textarea', required: true }] },
    { name: 'process', type: 'array', fields: [{ name: 'number', type: 'text', required: true }, { name: 'title', type: 'text', required: true }, { name: 'description', type: 'textarea', required: true }] },
    { name: 'gallery', type: 'array', fields: [{ name: 'src', type: 'text', required: true }, { name: 'alt', type: 'text', required: true }, { name: 'caption', type: 'text' }, { name: 'type', type: 'select', options: ['image', 'video'], defaultValue: 'image' }] },
    { name: 'quote', type: 'group', fields: [{ name: 'text', type: 'textarea' }, { name: 'author', type: 'text' }, { name: 'role', type: 'text' }] },
    { name: 'faqs', type: 'array', fields: [{ name: 'question', type: 'text', required: true }, { name: 'answer', type: 'textarea', required: true }] },
    { name: 'cta', type: 'group', fields: [{ name: 'heading', type: 'text', required: true }, { name: 'description', type: 'textarea', required: true }, { name: 'buttonText', type: 'text', required: true }, { name: 'href', type: 'text', required: true }] },
  ],
}
