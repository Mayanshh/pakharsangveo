import type { NormalizedBookingSettings } from './defaults'

export interface BookingNotificationPayload {
  bookingReference: string
  track: 'individual' | 'business'
  sessionTitle: string
  scheduledDate: string // YYYY-MM-DD
  startTime: string // HH:mm
  endTime: string // HH:mm
  timezone: string
  durationMinutes: number
  priceInRupees: number
  customerName: string
  customerEmail: string
  customerPhone?: string
  companyName?: string
  meetingLink?: string
  manageToken?: string
}

export interface NotificationLogEntry {
  channel: 'email' | 'whatsapp'
  status: 'sent' | 'queued' | 'failed'
  sentAt: string
  detail: string
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n')
}

function toIcsLocalStamp(dateStr: string, timeStr: string): string {
  const [y, m, d] = dateStr.split('-')
  const [hh, mm] = timeStr.split(':')
  return `${y}${m}${d}T${hh}${mm}00`
}

function interpolateTemplate(
  template: string,
  booking: BookingNotificationPayload,
): string {
  const replacements: Record<string, string> = {
    '{{name}}': booking.customerName || 'there',
    '{{sessionTitle}}': booking.sessionTitle,
    '{{duration}}': String(booking.durationMinutes),
    '{{date}}': booking.scheduledDate,
    '{{time}}': booking.startTime,
    '{{endTime}}': booking.endTime,
    '{{timezone}}': booking.timezone,
    '{{ref}}': booking.bookingReference,
    '{{meetingLink}}': booking.meetingLink || 'Will be shared shortly',
    '{{company}}': booking.companyName || '',
  }
  let output = template
  for (const [token, val] of Object.entries(replacements)) {
    output = output.split(token).join(val)
  }
  return output
}

export function generateIcsContent(
  booking: BookingNotificationPayload,
  settings: NormalizedBookingSettings,
): string {
  const dtStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
  const dtStart = toIcsLocalStamp(booking.scheduledDate, booking.startTime)
  const dtEnd = toIcsLocalStamp(booking.scheduledDate, booking.endTime)
  const tz = booking.timezone || settings.availability.timezone || 'Asia/Kolkata'

  const descLines = [
    `Booking Reference: ${booking.bookingReference}`,
    `Track: ${booking.track === 'business' ? 'Business Strategy' : '1:1 Individual'}`,
    `Duration: ${booking.durationMinutes} minutes`,
    booking.companyName ? `Company: ${booking.companyName}` : null,
    booking.meetingLink ? `Meeting Link: ${booking.meetingLink}` : null,
  ].filter(Boolean)

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Pakharsangve//Session Booking Engine//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:REQUEST',
    'BEGIN:VEVENT',
    `UID:${booking.bookingReference}@pakharsangve.com`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;TZID=${tz}:${dtStart}`,
    `DTEND;TZID=${tz}:${dtEnd}`,
    `SUMMARY:${escapeIcsText(`${booking.sessionTitle} — Pakharsangve`)}`,
    `DESCRIPTION:${escapeIcsText(descLines.join('\n'))}`,
    booking.meetingLink ? `LOCATION:${escapeIcsText(booking.meetingLink)}` : null,
    `ORGANIZER;CN=${escapeIcsText(settings.notifications.fromName)}:mailto:${settings.notifications.adminEmail}`,
    `ATTENDEE;CN=${escapeIcsText(booking.customerName)}:mailto:${booking.customerEmail}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
    .filter(Boolean)
    .join('\r\n')
}

export function buildGoogleCalendarUrl(booking: BookingNotificationPayload): string {
  const start = toIcsLocalStamp(booking.scheduledDate, booking.startTime)
  const end = toIcsLocalStamp(booking.scheduledDate, booking.endTime)
  const details = [
    `Booking Reference: ${booking.bookingReference}`,
    booking.meetingLink ? `Meeting Link: ${booking.meetingLink}` : '',
  ]
    .filter(Boolean)
    .join('\n')

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${booking.sessionTitle} — Pakharsangve`,
    dates: `${start}/${end}`,
    ctz: booking.timezone || 'Asia/Kolkata',
    details,
    location: booking.meetingLink || '',
  })
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

export function buildWhatsAppMessage(
  booking: BookingNotificationPayload,
  settings: NormalizedBookingSettings,
  eventType: 'confirmed' | 'rescheduled' | 'cancelled' = 'confirmed',
): string {
  if (eventType === 'rescheduled') {
    return `Hi ${booking.customerName}, your ${booking.sessionTitle} (Ref: ${booking.bookingReference}) has been rescheduled to ${booking.scheduledDate} at ${booking.startTime} (${booking.timezone}). Meeting link: ${booking.meetingLink || 'TBD'}`
  }
  if (eventType === 'cancelled') {
    return `Hi ${booking.customerName}, your ${booking.sessionTitle} (Ref: ${booking.bookingReference}) scheduled for ${booking.scheduledDate} at ${booking.startTime} has been cancelled.`
  }
  return interpolateTemplate(settings.notifications.whatsappTemplate, booking)
}

export function buildWhatsAppClickUrl(phone: string | undefined, message: string): string {
  const digits = (phone ?? '').replace(/[^\d]/g, '')
  const encoded = encodeURIComponent(message)
  return digits ? `https://wa.me/${digits}?text=${encoded}` : `https://wa.me/?text=${encoded}`
}

function buildEmailHtml(
  booking: BookingNotificationPayload,
  settings: NormalizedBookingSettings,
  eventType: 'confirmed' | 'rescheduled' | 'cancelled',
): string {
  const headline =
    eventType === 'rescheduled'
      ? 'Your session has been rescheduled'
      : eventType === 'cancelled'
        ? 'Your session has been cancelled'
        : 'Your session is confirmed'

  const gcalUrl = buildGoogleCalendarUrl(booking)

  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f3f3f3;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#111111;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:20px;border:1px solid #e5e5e5;overflow:hidden;">
      <div style="background:#121212;color:#ffffff;padding:24px 28px;">
        <p style="margin:0 0 6px;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#bef264;">Pakharsangve Studio</p>
        <h1 style="margin:0;font-size:22px;font-weight:600;">${headline}</h1>
      </div>
      <div style="padding:24px 28px;font-size:14px;line-height:1.6;">
        <p style="margin-top:0;">Hi ${booking.customerName},</p>
        <div style="background:#fafafa;border:1px solid #ececec;border-radius:14px;padding:16px;margin:18px 0;">
          <p style="margin:0 0 6px;"><strong>Session:</strong> ${booking.sessionTitle}</p>
          <p style="margin:0 0 6px;"><strong>Reference:</strong> ${booking.bookingReference}</p>
          <p style="margin:0 0 6px;"><strong>Date:</strong> ${booking.scheduledDate}</p>
          <p style="margin:0 0 6px;"><strong>Time:</strong> ${booking.startTime} – ${booking.endTime} (${booking.timezone})</p>
          <p style="margin:0 0 6px;"><strong>Duration:</strong> ${booking.durationMinutes} min</p>
          ${booking.meetingLink ? `<p style="margin:0;"><strong>Meeting Link:</strong> <a href="${booking.meetingLink}" style="color:#FF6A13;">${booking.meetingLink}</a></p>` : ''}
        </div>
        ${
          eventType !== 'cancelled'
            ? `<p style="margin:20px 0;"><a href="${gcalUrl}" style="display:inline-block;background:#FF6A13;color:#ffffff;text-decoration:none;font-weight:600;padding:11px 18px;border-radius:999px;">Add to Google Calendar</a></p>`
            : ''
        }
        <p style="color:#666666;font-size:12px;margin-bottom:0;">Need to adjust? Reply to ${settings.notifications.replyTo}.</p>
      </div>
    </div>
  </body>
</html>`
}

export async function dispatchBookingNotifications(
  booking: BookingNotificationPayload,
  settings: NormalizedBookingSettings,
  eventType: 'confirmed' | 'rescheduled' | 'cancelled' = 'confirmed',
): Promise<NotificationLogEntry[]> {
  const logs: NotificationLogEntry[] = []
  const nowIso = new Date().toISOString()

  // 1. Email Notification
  if (settings.notifications.emailEnabled && settings.notifications.sendEmailConfirmation) {
    const subject =
      eventType === 'confirmed'
        ? interpolateTemplate(settings.notifications.emailSubjectTemplate, booking)
        : eventType === 'rescheduled'
          ? `Rescheduled: ${booking.sessionTitle} on ${booking.scheduledDate} at ${booking.startTime}`
          : `Cancelled: ${booking.sessionTitle} (${booking.bookingReference})`

    const html = buildEmailHtml(booking, settings, eventType)
    const ics = settings.notifications.includeIcsAttachment
      ? generateIcsContent(booking, settings)
      : null

    const resendKey = process.env.RESEND_API_KEY
    const emailWebhook = process.env.EMAIL_WEBHOOK_URL

    if (resendKey) {
      try {
        const recipients = [booking.customerEmail, settings.notifications.adminEmail].filter(Boolean)
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: `${settings.notifications.fromName} <${settings.notifications.replyTo}>`,
            to: recipients,
            subject,
            html,
            attachments: ics
              ? [
                  {
                    filename: `${booking.bookingReference}.ics`,
                    content: Buffer.from(ics, 'utf8').toString('base64'),
                  },
                ]
              : undefined,
          }),
        })
        logs.push({
          channel: 'email',
          status: res.ok ? 'sent' : 'failed',
          sentAt: nowIso,
          detail: res.ok
            ? `Email sent via Resend to ${recipients.join(', ')}`
            : `Resend API returned HTTP ${res.status}`,
        })
      } catch (err) {
        logs.push({
          channel: 'email',
          status: 'failed',
          sentAt: nowIso,
          detail: err instanceof Error ? err.message : 'Resend request failed',
        })
      }
    } else if (emailWebhook) {
      try {
        const res = await fetch(emailWebhook, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: booking.customerEmail,
            adminEmail: settings.notifications.adminEmail,
            subject,
            html,
            ics,
            booking,
          }),
        })
        logs.push({
          channel: 'email',
          status: res.ok ? 'sent' : 'failed',
          sentAt: nowIso,
          detail: res.ok ? 'Email dispatched via webhook' : `Webhook returned HTTP ${res.status}`,
        })
      } catch (err) {
        logs.push({
          channel: 'email',
          status: 'failed',
          sentAt: nowIso,
          detail: err instanceof Error ? err.message : 'Email webhook failed',
        })
      }
    } else {
      console.info(`[Booking Email] (${eventType}) -> ${booking.customerEmail} | ${subject}`)
      logs.push({
        channel: 'email',
        status: 'queued',
        sentAt: nowIso,
        detail: `Logged locally (set RESEND_API_KEY or EMAIL_WEBHOOK_URL for live delivery to ${booking.customerEmail})`,
      })
    }
  }

  // 2. WhatsApp Notification
  if (settings.notifications.whatsappEnabled && booking.customerPhone) {
    const message = buildWhatsAppMessage(booking, settings, eventType)
    const waToken = process.env.WHATSAPP_TOKEN
    const waPhoneId = process.env.WHATSAPP_PHONE_ID
    const waWebhook = settings.notifications.whatsappWebhookUrl || process.env.WHATSAPP_WEBHOOK_URL
    const normalizedPhone = booking.customerPhone.replace(/[^\d]/g, '')

    if (waToken && waPhoneId && normalizedPhone) {
      try {
        const res = await fetch(`https://graph.facebook.com/v20.0/${waPhoneId}/messages`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${waToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: normalizedPhone,
            type: 'text',
            text: { body: message },
          }),
        })
        logs.push({
          channel: 'whatsapp',
          status: res.ok ? 'sent' : 'failed',
          sentAt: nowIso,
          detail: res.ok
            ? `WhatsApp sent via Meta Cloud API to ${booking.customerPhone}`
            : `Meta WhatsApp API returned HTTP ${res.status}`,
        })
      } catch (err) {
        logs.push({
          channel: 'whatsapp',
          status: 'failed',
          sentAt: nowIso,
          detail: err instanceof Error ? err.message : 'WhatsApp Cloud API request failed',
        })
      }
    } else if (waWebhook) {
      try {
        const res = await fetch(waWebhook, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: booking.customerPhone,
            adminWhatsapp: settings.notifications.adminWhatsapp,
            message,
            eventType,
            booking,
          }),
        })
        logs.push({
          channel: 'whatsapp',
          status: res.ok ? 'sent' : 'failed',
          sentAt: nowIso,
          detail: res.ok ? 'WhatsApp dispatched via webhook' : `Webhook returned HTTP ${res.status}`,
        })
      } catch (err) {
        logs.push({
          channel: 'whatsapp',
          status: 'failed',
          sentAt: nowIso,
          detail: err instanceof Error ? err.message : 'WhatsApp webhook failed',
        })
      }
    } else {
      console.info(`[Booking WhatsApp] (${eventType}) -> ${booking.customerPhone} | ${message}`)
      logs.push({
        channel: 'whatsapp',
        status: 'queued',
        sentAt: nowIso,
        detail: `Logged locally (set WHATSAPP_TOKEN + WHATSAPP_PHONE_ID or whatsappWebhookUrl for auto-send)`,
      })
    }
  }

  return logs
}
