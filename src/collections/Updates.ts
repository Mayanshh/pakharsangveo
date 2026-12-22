import type { CollectionConfig } from 'payload'
import { contentAccess } from '../access/roles'

export const IndustryUpdates: CollectionConfig = {
  slug: 'industry-updates',
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'category', 'date', 'updatedAt'] },
  access: contentAccess,
  fields: [
    { name: 'updateId', type: 'text', required: true, unique: true },
    { name: 'slug', type: 'text', required: true, unique: true },
    { name: 'year', type: 'text', defaultValue: '2026' },
    { name: 'quarter', type: 'select', options: ['Q1', 'Q2', 'Q3', 'Q4'], defaultValue: 'Q4' },
    {
      name: 'month',
      type: 'select',
      options: [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December',
      ],
      defaultValue: 'November',
    },
    { name: 'date', type: 'text', required: true },
    { name: 'category', type: 'select', required: true, options: ['Frontend & Motion', 'AI & Tooling', 'Systems & Cloud', 'Design & Culture'] },
    { name: 'source', type: 'text', required: true },
    { name: 'readTime', type: 'text', required: true },
    { name: 'title', type: 'text', required: true },
    { name: 'headlineNote', type: 'text', required: true },
    { name: 'excerpt', type: 'textarea', required: true },
    { name: 'details', type: 'array', fields: [{ name: 'text', type: 'text', required: true }] },
    { name: 'keyTakeaways', type: 'array', fields: [{ name: 'text', type: 'text', required: true }] },
    { name: 'media', type: 'group', fields: [{ name: 'type', type: 'select', required: true, options: ['image', 'video', 'youtube'] }, { name: 'src', type: 'text', required: true }, { name: 'poster', type: 'text' }, { name: 'allowYoutubeRedirect', type: 'checkbox', defaultValue: true }, { name: 'alt', type: 'text', required: true }, { name: 'caption', type: 'text', required: true }] },
    { name: 'externalUrl', type: 'text' },
    { name: 'sortOrder', type: 'number', defaultValue: 0 },
  ],
}
