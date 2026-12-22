import type { CollectionConfig } from 'payload'
import { contentAccess } from '../access/roles'

export const Pages: CollectionConfig = {
  slug: 'pages',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'routePath', 'faqEnabled', 'customCodeEnabled', 'updatedAt'],
  },
  access: contentAccess,
  fields: [
    { name: 'slug', type: 'text', required: true, unique: true },
    { name: 'title', type: 'text', required: true },
    {
      name: 'routePath',
      type: 'text',
      required: true,
      unique: true,
      admin: { description: 'Public route path, e.g. /about, /blog, /case-studies, /updates' },
    },
    { name: 'enabled', type: 'checkbox', defaultValue: true },
    { name: 'sortOrder', type: 'number', defaultValue: 0 },
    { name: 'template', type: 'number', min: 1, max: 3, defaultValue: 1 },
    {
      name: 'hero',
      type: 'group',
      fields: [
        { name: 'eyebrow', type: 'text' },
        { name: 'heading', type: 'text' },
        { name: 'subheading', type: 'textarea' },
        { name: 'ctaLabel', type: 'text' },
        { name: 'ctaHref', type: 'text' },
      ],
    },
    {
      name: 'sections',
      type: 'array',
      fields: [
        { name: 'sectionKey', type: 'text', required: true },
        { name: 'heading', type: 'text', required: true },
        { name: 'body', type: 'textarea' },
        {
          name: 'layout',
          type: 'select',
          options: ['default', 'dark', 'lime', 'split'],
          defaultValue: 'default',
        },
        { name: 'enabled', type: 'checkbox', defaultValue: true },
      ],
    },
    { name: 'faqEnabled', type: 'checkbox', defaultValue: true },
    { name: 'faqHeading', type: 'text', defaultValue: 'Frequently Asked Questions' },
    {
      name: 'faqs',
      type: 'array',
      fields: [
        { name: 'question', type: 'text', required: true },
        { name: 'answer', type: 'textarea', required: true },
      ],
    },
    { name: 'customCodeEnabled', type: 'checkbox', defaultValue: false },
    {
      name: 'customCode',
      type: 'textarea',
      admin: { description: 'Custom HTML + Tailwind CSS snippet generated with the AI prompt.' },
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
