import type { CollectionConfig } from 'payload'
import { contentAccess } from '../access/roles'

export const Products: CollectionConfig = {
  slug: 'products',
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'category', 'featured', 'updatedAt'] },
  access: contentAccess,
  fields: [
    { name: 'slug', type: 'text', required: true, unique: true },
    { name: 'category', type: 'select', required: true, options: ['Guides', 'Playbooks', 'Templates', 'Courses', 'Mentorship'] },
    { name: 'badge', type: 'text' },
    { name: 'featured', type: 'checkbox', defaultValue: false },
    { name: 'sortOrder', type: 'number', defaultValue: 0 },
    { name: 'title', type: 'text', required: true },
    { name: 'subtitle', type: 'textarea', required: true },
    { name: 'summary', type: 'textarea', required: true },
    { name: 'price', type: 'text', required: true },
    { name: 'originalPrice', type: 'text' },
    { name: 'billingNote', type: 'text', required: true },
    { name: 'deliveryFormat', type: 'text', required: true },
    { name: 'level', type: 'select', required: true, options: ['All Levels', 'Intermediate', 'Advanced', '1:1 Tailored'] },
    { name: 'durationOrSize', type: 'text', required: true },
    { name: 'lastUpdated', type: 'text', required: true },
    { name: 'heroImage', type: 'text', required: true },
    { name: 'checkoutUrl', type: 'text', required: true },
    { name: 'secondaryCta', type: 'group', fields: [{ name: 'label', type: 'text' }, { name: 'href', type: 'text' }] },
    { name: 'highlights', type: 'array', fields: [{ name: 'text', type: 'text', required: true }] },
    { name: 'outcomes', type: 'array', fields: [{ name: 'text', type: 'text', required: true }] },
    { name: 'deliverables', type: 'array', fields: [{ name: 'title', type: 'text', required: true }, { name: 'detail', type: 'textarea', required: true }] },
    { name: 'curriculum', type: 'array', fields: [{ name: 'number', type: 'text', required: true }, { name: 'title', type: 'text', required: true }, { name: 'durationOrScope', type: 'text', required: true }, { name: 'description', type: 'textarea', required: true }, { name: 'topics', type: 'array', fields: [{ name: 'text', type: 'text', required: true }] }] },
    { name: 'previews', type: 'array', fields: [{ name: 'src', type: 'text', required: true }, { name: 'alt', type: 'text', required: true }, { name: 'caption', type: 'text', required: true }] },
    { name: 'testimonial', type: 'group', fields: [{ name: 'quote', type: 'textarea' }, { name: 'author', type: 'text' }, { name: 'role', type: 'text' }] },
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
