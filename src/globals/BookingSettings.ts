import type { GlobalConfig } from 'payload'
import { canManageContent } from '../access/roles'

const dayScheduleFields = (defaultEnabled: boolean) => [
  { name: 'enabled', type: 'checkbox' as const, defaultValue: defaultEnabled },
  { name: 'startTime', type: 'text' as const, defaultValue: '10:00' },
  { name: 'endTime', type: 'text' as const, defaultValue: '19:00' },
  { name: 'breakStart', type: 'text' as const, defaultValue: '13:30' },
  { name: 'breakEnd', type: 'text' as const, defaultValue: '14:30' },
]

const customQuestionFields = [
  { name: 'key', type: 'text' as const, required: true },
  { name: 'label', type: 'text' as const, required: true },
  {
    name: 'type',
    type: 'select' as const,
    defaultValue: 'text',
    options: [
      { label: 'Short Text', value: 'text' },
      { label: 'Long Text', value: 'textarea' },
      { label: 'URL', value: 'url' },
    ],
  },
  { name: 'required', type: 'checkbox' as const, defaultValue: false },
  { name: 'placeholder', type: 'text' as const },
]

export const BookingSettings: GlobalConfig = {
  slug: 'booking-settings',
  label: 'Booking Engine Settings',
  access: {
    read: () => true,
    update: ({ req }) => canManageContent(req.user),
  },
  fields: [
    {
      name: 'tracks',
      type: 'group',
      fields: [
        {
          name: 'individual',
          type: 'group',
          fields: [
            { name: 'enabled', type: 'checkbox', defaultValue: true },
            { name: 'label', type: 'text', defaultValue: '1:1 Individual Session' },
            { name: 'eyebrow', type: 'text', defaultValue: 'Personalised Coaching' },
            {
              name: 'description',
              type: 'textarea',
              defaultValue:
                'Book the exact duration you need for campaign audits, growth roadmaps, or tactical Q&A.',
            },
            {
              name: 'durations',
              type: 'array',
              fields: [
                { name: 'minutes', type: 'number', required: true, min: 15, max: 240 },
                { name: 'label', type: 'text', required: true },
                { name: 'priceInRupees', type: 'number', required: true, min: 100 },
                { name: 'popular', type: 'checkbox', defaultValue: false },
                { name: 'enabled', type: 'checkbox', defaultValue: true },
              ],
            },
            { name: 'formHeading', type: 'text', defaultValue: 'Your Session Details' },
            { name: 'customQuestions', type: 'array', fields: customQuestionFields },
          ],
        },
        {
          name: 'business',
          type: 'group',
          fields: [
            { name: 'enabled', type: 'checkbox', defaultValue: true },
            { name: 'label', type: 'text', defaultValue: 'Business Strategy Deep-Dive' },
            { name: 'eyebrow', type: 'text', defaultValue: 'For Brands & Teams' },
            {
              name: 'description',
              type: 'textarea',
              defaultValue:
                'A dedicated 2-hour working session covering unit economics, channel mix, creative strategy, and scale bottlenecks.',
            },
            { name: 'durationMinutes', type: 'number', required: true, defaultValue: 30, min: 15, max: 480 },
            { name: 'priceInRupees', type: 'number', required: true, defaultValue: 499, min: 0 },
            { name: 'restrictHours', type: 'checkbox', defaultValue: true },
            { name: 'businessStartTime', type: 'text', defaultValue: '10:00' },
            { name: 'businessEndTime', type: 'text', defaultValue: '17:00' },
            { name: 'businessWeekdaysOnly', type: 'checkbox', defaultValue: true },
            { name: 'formHeading', type: 'text', defaultValue: 'Company & Growth Brief' },
            { name: 'customQuestions', type: 'array', fields: customQuestionFields },
          ],
        },
      ],
    },
    {
      name: 'availability',
      type: 'group',
      fields: [
        { name: 'timezone', type: 'text', defaultValue: 'Asia/Kolkata' },
        { name: 'slotStepMinutes', type: 'number', defaultValue: 30, min: 15, max: 60 },
        { name: 'bufferBeforeMinutes', type: 'number', defaultValue: 10, min: 0, max: 120 },
        { name: 'bufferAfterMinutes', type: 'number', defaultValue: 15, min: 0, max: 120 },
        { name: 'minNoticeHours', type: 'number', defaultValue: 4, min: 0, max: 168 },
        { name: 'maxAdvanceDays', type: 'number', defaultValue: 45, min: 1, max: 180 },
        { name: 'maxBookingsPerDay', type: 'number', defaultValue: 6, min: 1, max: 30 },
        { name: 'holdDurationMinutes', type: 'number', defaultValue: 10, min: 3, max: 30 },
        { name: 'blockWeekends', type: 'checkbox', defaultValue: false },
        {
          name: 'weeklyHours',
          type: 'group',
          fields: [
            { name: 'monday', type: 'group', fields: dayScheduleFields(true) },
            { name: 'tuesday', type: 'group', fields: dayScheduleFields(true) },
            { name: 'wednesday', type: 'group', fields: dayScheduleFields(true) },
            { name: 'thursday', type: 'group', fields: dayScheduleFields(true) },
            { name: 'friday', type: 'group', fields: dayScheduleFields(true) },
            { name: 'saturday', type: 'group', fields: dayScheduleFields(true) },
            { name: 'sunday', type: 'group', fields: dayScheduleFields(false) },
          ],
        },
      ],
    },
    {
      name: 'blackouts',
      type: 'array',
      fields: [
        { name: 'title', type: 'text', required: true },
        {
          name: 'type',
          type: 'select',
          required: true,
          defaultValue: 'full_day',
          options: [
            { label: 'Full Day Block', value: 'full_day' },
            { label: 'Specific Time Range', value: 'time_range' },
            { label: 'Date Range (Multi-day)', value: 'date_range' },
          ],
        },
        { name: 'startDate', type: 'text', required: true },
        { name: 'endDate', type: 'text' },
        { name: 'startTime', type: 'text' },
        { name: 'endTime', type: 'text' },
        { name: 'active', type: 'checkbox', defaultValue: true },
      ],
    },
    {
      name: 'notifications',
      type: 'group',
      fields: [
        { name: 'defaultMeetingLink', type: 'text', defaultValue: 'https://meet.google.com/' },
        { name: 'adminEmail', type: 'text', defaultValue: 'hello@pakharsangve.com' },
        { name: 'fromName', type: 'text', defaultValue: 'Pakharsangve Studio' },
        { name: 'replyTo', type: 'text', defaultValue: 'hello@pakharsangve.com' },
        { name: 'emailEnabled', type: 'checkbox', defaultValue: true },
        { name: 'sendEmailConfirmation', type: 'checkbox', defaultValue: true },
        { name: 'includeIcsAttachment', type: 'checkbox', defaultValue: true },
        {
          name: 'emailSubjectTemplate',
          type: 'text',
          defaultValue: 'Confirmed: {{sessionTitle}} on {{date}} at {{time}}',
        },
        { name: 'whatsappEnabled', type: 'checkbox', defaultValue: true },
        { name: 'adminWhatsapp', type: 'text', defaultValue: '' },
        { name: 'whatsappWebhookUrl', type: 'text', defaultValue: '' },
        {
          name: 'whatsappTemplate',
          type: 'textarea',
          defaultValue:
            'Hi {{name}}, your {{sessionTitle}} ({{duration}} min) with Pakharsangve is confirmed for {{date}} at {{time}} ({{timezone}}). Ref: {{ref}}. Meeting link: {{meetingLink}}',
        },
      ],
    },
  ],
}
