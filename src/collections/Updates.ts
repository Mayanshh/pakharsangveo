import type { CollectionConfig } from 'payload'
import { contentAccess } from '../access/roles'

export const IndustryUpdates: CollectionConfig = {
  slug: 'industry-updates',
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'category', 'date', 'updatedAt'] },
  access: contentAccess,
  fields: [
    { name: 'updateId', type: 'text', required: true, unique: true },
    { name: 'slug', type: 'text', required: true, unique: true },
    { name: 'date', type: 'text', required: true },
    { name: 'category', type: 'select', required: true, options: ['Frontend & Motion', 'AI & Tooling', 'Systems & Cloud', 'Design & Culture'] },
    { name: 'source', type: 'text', required: true },
    { name: 'readTime', type: 'text', required: true },
    { name: 'title', type: 'text', required: true },
    { name: 'headlineNote', type: 'text', required: true },
    { name: 'excerpt', type: 'textarea', required: true },
    { name: 'details', type: 'array', fields: [{ name: 'text', type: 'text', required: true }] },
    { name: 'keyTakeaways', type: 'array', fields: [{ name: 'text', type: 'text', required: true }] },
    { name: 'media', type: 'group', fields: [{ name: 'type', type: 'select', required: true, options: ['image', 'video'] }, { name: 'src', type: 'text', required: true }, { name: 'poster', type: 'text' }, { name: 'alt', type: 'text', required: true }, { name: 'caption', type: 'text', required: true }] },
    { name: 'externalUrl', type: 'text' },
  ],
}
