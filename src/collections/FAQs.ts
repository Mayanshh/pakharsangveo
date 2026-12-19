import type { CollectionConfig } from 'payload'
import { contentAccess } from '../access/roles'

export const FAQs: CollectionConfig = {
  slug: 'faqs',
  admin: { useAsTitle: 'question', defaultColumns: ['question', 'order', 'updatedAt'] },
  access: contentAccess,
  fields: [
    { name: 'question', type: 'text', required: true },
    { name: 'answer', type: 'textarea', required: true },
    { name: 'order', type: 'number', required: true, defaultValue: 0 },
    { name: 'active', type: 'checkbox', defaultValue: true },
  ],
}
