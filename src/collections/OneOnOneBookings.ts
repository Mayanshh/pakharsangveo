import type { CollectionConfig } from 'payload'
import { canManageContent } from '../access/roles'

export const OneOnOneBookings: CollectionConfig = {
  slug: 'one-on-one-bookings',
  admin: {
    useAsTitle: 'sessionTitle',
    defaultColumns: ['sessionTitle', 'priceInRupees', 'status', 'createdAt'],
    description: 'Payment-confirmed 1:1 session bookings. Calendar times are booked in Cal.com.',
  },
  access: {
    read: ({ req }) => canManageContent(req.user),
    create: ({ req }) => canManageContent(req.user),
    update: ({ req }) => canManageContent(req.user),
    delete: ({ req }) => canManageContent(req.user),
  },
  fields: [
    { name: 'sessionSlug', type: 'text', required: true },
    { name: 'sessionTitle', type: 'text', required: true },
    { name: 'priceInRupees', type: 'number', required: true },
    { name: 'durationMinutes', type: 'number', required: true },
    { name: 'razorpayOrderId', type: 'text', required: true, unique: true },
    { name: 'razorpayPaymentId', type: 'text', required: true, unique: true },
    { name: 'calendarUrl', type: 'text' },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'paid',
      options: [
        { label: 'Paid — time not booked', value: 'paid' },
        { label: 'Scheduled in calendar', value: 'scheduled' },
        { label: 'Cancelled', value: 'cancelled' },
      ],
    },
  ],
}
