import type { CollectionConfig } from 'payload'
import { isAdminUser } from '../access/roles'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'role', 'updatedAt'],
    description: 'Manage sign-in accounts. Manager accounts can edit website content but cannot manage users.',
    hidden: ({ user }) => !isAdminUser(user),
  },
  auth: true,
  hooks: {
    beforeChange: [
      ({ data, req }) => {
        if (!req.user) data.role = 'admin'
        return data
      },
    ],
  },
  access: {
    read: ({ req }) =>
      isAdminUser(req.user) ? true : req.user ? { id: { equals: req.user.id } } : false,
    create: ({ req }) => isAdminUser(req.user),
    update: ({ req }) => isAdminUser(req.user),
    delete: ({ req }) => isAdminUser(req.user),
  },
  fields: [
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'manager',
      admin: {
        condition: (_data, _siblingData, { user }) => isAdminUser(user),
        description: 'Choose Administrator only when this person also needs to manage user accounts.',
      },
      options: [
        { label: 'Administrator', value: 'admin' },
        { label: 'Manager', value: 'manager' },
      ],
      access: {
        create: ({ req }) => isAdminUser(req.user),
        update: ({ req }) => isAdminUser(req.user),
      },
    },
  ],
}
