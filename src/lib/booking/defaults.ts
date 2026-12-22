export type BookingTrack = 'individual' | 'business'

export interface CustomQuestion {
  key: string
  label: string
  type: 'text' | 'textarea' | 'url'
  required: boolean
  placeholder?: string
}

export interface DurationTier {
  minutes: number
  label: string
  priceInRupees: number
  popular?: boolean
  enabled?: boolean
}

export interface DaySchedule {
  enabled: boolean
  startTime: string
  endTime: string
  breakStart?: string
  breakEnd?: string
}

export interface BlackoutRule {
  id?: string
  title: string
  type: 'full_day' | 'time_range' | 'date_range'
  startDate: string // YYYY-MM-DD
  endDate?: string
  startTime?: string // HH:mm
  endTime?: string // HH:mm
  active?: boolean
}

export type DayOfWeekKey =
  | 'sunday'
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'

export interface NormalizedBookingSettings {
  tracks: {
    individual: {
      enabled: boolean
      label: string
      eyebrow: string
      description: string
      durations: DurationTier[]
      formHeading: string
      customQuestions: CustomQuestion[]
    }
    business: {
      enabled: boolean
      label: string
      eyebrow: string
      description: string
      durationMinutes: number
      priceInRupees: number
      restrictHours: boolean
      businessStartTime: string
      businessEndTime: string
      businessWeekdaysOnly: boolean
      formHeading: string
      customQuestions: CustomQuestion[]
    }
  }
  availability: {
    timezone: string
    slotStepMinutes: number
    bufferBeforeMinutes: number
    bufferAfterMinutes: number
    minNoticeHours: number
    maxAdvanceDays: number
    maxBookingsPerDay: number
    holdDurationMinutes: number
    blockWeekends: boolean
    weeklyHours: Record<DayOfWeekKey, DaySchedule>
  }
  blackouts: BlackoutRule[]
  notifications: {
    defaultMeetingLink: string
    adminEmail: string
    fromName: string
    replyTo: string
    emailEnabled: boolean
    sendEmailConfirmation: boolean
    includeIcsAttachment: boolean
    emailSubjectTemplate: string
    whatsappEnabled: boolean
    adminWhatsapp: string
    whatsappWebhookUrl: string
    whatsappTemplate: string
  }
}

export const DEFAULT_BOOKING_SETTINGS: NormalizedBookingSettings = {
  tracks: {
    individual: {
      enabled: true,
      label: '1:1 Individual Session',
      eyebrow: 'Personalised Coaching',
      description:
        'Book the exact duration you need for campaign audits, growth roadmaps, or tactical Q&A.',
      durations: [
        { minutes: 15, label: '15 min · Quick Clarity', priceInRupees: 299, popular: false, enabled: true },
        { minutes: 30, label: '30 min · Focused Audit', priceInRupees: 599, popular: true, enabled: true },
        { minutes: 45, label: '45 min · Deep Audit', priceInRupees: 899, popular: false, enabled: true },
        { minutes: 60, label: '60 min · Full Strategy', priceInRupees: 1199, popular: false, enabled: true },
        { minutes: 90, label: '90 min · Intensive', priceInRupees: 1699, popular: false, enabled: true },
      ],
      formHeading: 'Your Session Details',
      customQuestions: [],
    },
    business: {
      enabled: true,
      label: 'Business Strategy Session',
      eyebrow: 'For Brands & Teams',
      description:
        'A focused 30-minute strategy session for brand owners, marketing teams, and agencies (Mon–Fri, 10 AM – 5 PM IST).',
      durationMinutes: 30,
      priceInRupees: 499,
      restrictHours: true,
      businessStartTime: '10:00',
      businessEndTime: '17:00',
      businessWeekdaysOnly: true,
      formHeading: 'Brand & Growth Brief',
      customQuestions: [],
    },
  },
  availability: {
    timezone: 'Asia/Kolkata',
    slotStepMinutes: 30,
    bufferBeforeMinutes: 10,
    bufferAfterMinutes: 15,
    minNoticeHours: 4,
    maxAdvanceDays: 45,
    maxBookingsPerDay: 6,
    holdDurationMinutes: 10,
    blockWeekends: false,
    weeklyHours: {
      monday: { enabled: true, startTime: '10:00', endTime: '19:00', breakStart: '13:30', breakEnd: '14:30' },
      tuesday: { enabled: true, startTime: '10:00', endTime: '19:00', breakStart: '13:30', breakEnd: '14:30' },
      wednesday: { enabled: true, startTime: '10:00', endTime: '19:00', breakStart: '13:30', breakEnd: '14:30' },
      thursday: { enabled: true, startTime: '10:00', endTime: '19:00', breakStart: '13:30', breakEnd: '14:30' },
      friday: { enabled: true, startTime: '10:00', endTime: '19:00', breakStart: '13:30', breakEnd: '14:30' },
      saturday: { enabled: true, startTime: '11:00', endTime: '16:00', breakStart: '', breakEnd: '' },
      sunday: { enabled: false, startTime: '11:00', endTime: '16:00', breakStart: '', breakEnd: '' },
    },
  },
  blackouts: [],
  notifications: {
    defaultMeetingLink: 'https://meet.google.com/',
    adminEmail: 'hello@pakharsangve.com',
    fromName: 'Pakharsangve Studio',
    replyTo: 'hello@pakharsangve.com',
    emailEnabled: true,
    sendEmailConfirmation: true,
    includeIcsAttachment: true,
    emailSubjectTemplate: 'Confirmed: {{sessionTitle}} on {{date}} at {{time}}',
    whatsappEnabled: true,
    adminWhatsapp: '',
    whatsappWebhookUrl: '',
    whatsappTemplate:
      'Hi {{name}}, your {{sessionTitle}} ({{duration}} min) with Pakharsangve is confirmed for {{date}} at {{time}} ({{timezone}}). Ref: {{ref}}. Meeting link: {{meetingLink}}',
  },
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeBookingSettings(raw: any): NormalizedBookingSettings {
  if (!raw || typeof raw !== 'object') return DEFAULT_BOOKING_SETTINGS
  const d = DEFAULT_BOOKING_SETTINGS
  const rawTracks = raw.tracks ?? {}
  const rawInd = rawTracks.individual ?? {}
  const rawBiz = rawTracks.business ?? {}
  const rawAvail = raw.availability ?? {}
  const rawWeekly = rawAvail.weeklyHours ?? {}
  const rawNotif = raw.notifications ?? {}

  const durations =
    Array.isArray(rawInd.durations) && rawInd.durations.length > 0
      ? rawInd.durations.map((item: DurationTier) => ({
          minutes: Number(item.minutes),
          label: item.label || `${item.minutes} min`,
          priceInRupees: Number(item.priceInRupees),
          popular: Boolean(item.popular),
          enabled: item.enabled !== false,
        }))
      : d.tracks.individual.durations

  const dayKeys: DayOfWeekKey[] = [
    'sunday',
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
    'saturday',
  ]
  const weeklyHours = {} as Record<DayOfWeekKey, DaySchedule>
  for (const key of dayKeys) {
    const def = d.availability.weeklyHours[key]
    const cur = rawWeekly[key] ?? {}
    weeklyHours[key] = {
      enabled: typeof cur.enabled === 'boolean' ? cur.enabled : def.enabled,
      startTime: cur.startTime || def.startTime,
      endTime: cur.endTime || def.endTime,
      breakStart: cur.breakStart ?? def.breakStart,
      breakEnd: cur.breakEnd ?? def.breakEnd,
    }
  }

  return {
    tracks: {
      individual: {
        enabled: rawInd.enabled !== false,
        label: rawInd.label || d.tracks.individual.label,
        eyebrow: rawInd.eyebrow || d.tracks.individual.eyebrow,
        description: rawInd.description || d.tracks.individual.description,
        durations,
        formHeading: rawInd.formHeading || d.tracks.individual.formHeading,
        customQuestions: Array.isArray(rawInd.customQuestions) ? rawInd.customQuestions : [],
      },
      business: {
        enabled: rawBiz.enabled !== false,
        label: rawBiz.label || d.tracks.business.label,
        eyebrow: rawBiz.eyebrow || d.tracks.business.eyebrow,
        description: rawBiz.description || d.tracks.business.description,
        durationMinutes: Number(rawBiz.durationMinutes) || d.tracks.business.durationMinutes,
        priceInRupees:
          rawBiz.priceInRupees !== undefined
            ? Number(rawBiz.priceInRupees)
            : d.tracks.business.priceInRupees,
        restrictHours: rawBiz.restrictHours !== false,
        businessStartTime: rawBiz.businessStartTime || d.tracks.business.businessStartTime,
        businessEndTime: rawBiz.businessEndTime || d.tracks.business.businessEndTime,
        businessWeekdaysOnly: rawBiz.businessWeekdaysOnly !== false,
        formHeading: rawBiz.formHeading || d.tracks.business.formHeading,
        customQuestions: Array.isArray(rawBiz.customQuestions) ? rawBiz.customQuestions : [],
      },
    },
    availability: {
      timezone: rawAvail.timezone || d.availability.timezone,
      slotStepMinutes: Number(rawAvail.slotStepMinutes) || d.availability.slotStepMinutes,
      bufferBeforeMinutes:
        rawAvail.bufferBeforeMinutes !== undefined
          ? Number(rawAvail.bufferBeforeMinutes)
          : d.availability.bufferBeforeMinutes,
      bufferAfterMinutes:
        rawAvail.bufferAfterMinutes !== undefined
          ? Number(rawAvail.bufferAfterMinutes)
          : d.availability.bufferAfterMinutes,
      minNoticeHours:
        rawAvail.minNoticeHours !== undefined
          ? Number(rawAvail.minNoticeHours)
          : d.availability.minNoticeHours,
      maxAdvanceDays: Number(rawAvail.maxAdvanceDays) || d.availability.maxAdvanceDays,
      maxBookingsPerDay: Number(rawAvail.maxBookingsPerDay) || d.availability.maxBookingsPerDay,
      holdDurationMinutes: Number(rawAvail.holdDurationMinutes) || d.availability.holdDurationMinutes,
      blockWeekends: Boolean(rawAvail.blockWeekends),
      weeklyHours,
    },
    blackouts: Array.isArray(raw.blackouts) ? raw.blackouts : [],
    notifications: {
      defaultMeetingLink: rawNotif.defaultMeetingLink || d.notifications.defaultMeetingLink,
      adminEmail: rawNotif.adminEmail || d.notifications.adminEmail,
      fromName: rawNotif.fromName || d.notifications.fromName,
      replyTo: rawNotif.replyTo || d.notifications.replyTo,
      emailEnabled: rawNotif.emailEnabled !== false,
      sendEmailConfirmation: rawNotif.sendEmailConfirmation !== false,
      includeIcsAttachment: rawNotif.includeIcsAttachment !== false,
      emailSubjectTemplate: rawNotif.emailSubjectTemplate || d.notifications.emailSubjectTemplate,
      whatsappEnabled: rawNotif.whatsappEnabled !== false,
      adminWhatsapp: rawNotif.adminWhatsapp ?? '',
      whatsappWebhookUrl: rawNotif.whatsappWebhookUrl ?? '',
      whatsappTemplate: rawNotif.whatsappTemplate || d.notifications.whatsappTemplate,
    },
  }
}
