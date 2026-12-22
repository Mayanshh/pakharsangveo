import type { CollectionConfig } from 'payload'
import { contentAccess } from '../access/roles'

export const Media: CollectionConfig = {
  slug: 'media',
  access: contentAccess,
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
  ],
  upload: {
    mimeTypes: ['image/*', 'video/*'],
  },
}
