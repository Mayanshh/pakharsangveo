import type { CollectionConfig } from 'payload'
import { contentAccess } from '../access/roles'

export const OneOnOneSessions: CollectionConfig = {
  slug: 'one-on-one-sessions',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'priceInRupees', 'durationMinutes', 'active', 'sortOrder'],
  },
  access: contentAccess,
  fields: [
    { name: 'slug', type: 'text', required: true, unique: true },
    { name: 'title', type: 'text', required: true },
    { name: 'eyebrow', type: 'text' },
    { name: 'description', type: 'textarea', required: true },
    {
      name: 'priceInRupees',
      type: 'number',
      required: true,
      min: 200,
      max: 2000,
      validate: (value: unknown) =>
        typeof value === 'number' && Number.isInteger(value)
          ? true
          : 'Enter a whole-rupee price between ₹200 and ₹2,000.',
    },
    {
      name: 'durationMinutes',
      type: 'number',
      required: true,
      min: 15,
      max: 120,
      validate: (value: unknown) =>
        typeof value === 'number' && Number.isInteger(value)
          ? true
          : 'Enter the session length in whole minutes.',
    },
    { name: 'bestFor', type: 'text', required: true },
    {
      name: 'track',
      type: 'select',
      defaultValue: 'individual',
      options: [
        { label: '1:1 Individual', value: 'individual' },
        { label: 'Business Strategy', value: 'business' },
      ],
    },
    { name: 'popular', type: 'checkbox', defaultValue: false },
    { name: 'active', type: 'checkbox', defaultValue: true },
    { name: 'sortOrder', type: 'number', defaultValue: 0 },
    { name: 'includes', type: 'array', fields: [{ name: 'text', type: 'text', required: true }] },
    {
      name: 'calendarUrl',
      type: 'text',
      admin: { description: 'Optional custom session link (handled by the in-house booking engine by default).' },
    },
  ],
}
