import type { CollectionConfig } from 'payload'
import { contentAccess } from '../access/roles'

export const Blogs: CollectionConfig = {
  slug: 'blogs',
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'category', 'date', 'updatedAt'] },
  access: contentAccess,
  fields: [
    { name: 'slug', type: 'text', required: true, unique: true },
    { name: 'template', type: 'number', min: 1, max: 3, defaultValue: 1 },
    { name: 'sortOrder', type: 'number', defaultValue: 0 },
    { name: 'title', type: 'text', required: true },
    { name: 'excerpt', type: 'textarea', required: true },
    { name: 'category', type: 'text', required: true },
    { name: 'date', type: 'date', required: true },
    { name: 'readTime', type: 'text', required: true },
    { name: 'author', type: 'text', required: true },
    { name: 'image', type: 'text', required: true },
    {
      name: 'content',
      type: 'blocks',
      blocks: [
        { slug: 'paragraph', fields: [{ name: 'text', type: 'textarea', required: true }] },
        { slug: 'heading', fields: [{ name: 'text', type: 'text', required: true }] },
        { slug: 'quote', fields: [{ name: 'text', type: 'textarea', required: true }] },
        { slug: 'list', fields: [{ name: 'items', type: 'array', fields: [{ name: 'text', type: 'text', required: true }] }] },
      ],
    },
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
