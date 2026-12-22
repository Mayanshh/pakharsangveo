# In-House Session Booking System Engine — Architecture & Phase Plan

> **Goal:** Completely replace third-party Cal.com scheduling with a self-contained, modular, intelligent, and fully CMS-manageable **Session Booking Engine** inside `integrated-cms`. Every rule, duration, price tier, intake form, availability window, blackout block, notification, and analytics metric is configurable from `/dashboard` without breaking any existing frontend pages or payment flows.

---

## 1. Core Product Design

### Two Distinct Booking Tracks
| Feature | **Track A: 1:1 Individual** (`individual`) | **Track B: Business Strategy** (`business`) |
| --- | --- | --- |
| **Target User** | Founders, marketers, creators, students | Companies, agencies, D2C/SaaS brands |
| **Duration Model** | **Flexible** — user picks from CMS-enabled durations (e.g. `15m`, `30m`, `45m`, `60m`, `90m`, or custom) | **Fixed (Customizable)** — defaults to `120 min (2 hours)`, adjustable anytime in `/dashboard` |
| **Pricing Model** | **Dynamic by duration** (configurable per-duration price or per-15-min rate in dashboard) | **Fixed/Custom Business rate** (configurable in dashboard) |
| **Intake Form** | Individual form: Full Name, Email, WhatsApp Number, Role/Stage, Primary Topic, Specific Questions | Business form: Company Name, Website URL, Contact Name & Title, Work Email, WhatsApp Number, Monthly Ad Spend / Revenue Tier, Team Size, Core Objectives & Brief |
| **Calendar & Slots** | Uses shared availability engine + buffer + blackout checks | Requires contiguous `120 min` (or configured) window + buffer + blackout checks |

---

## 2. Data Architecture (Payload CMS)

### A. New Global: `BookingSettings` (`src/globals/BookingSettings.ts`)
Stores all engine rules, customizable from the dashboard:
- **Tracks & Pricing (`tracks`)**
  - `individual`: `enabled`, `label`, `description`, `durations[]` (`minutes`, `label`, `priceInRupees`, `popular`, `enabled`), `formHeading`, `customQuestions[]`
  - `business`: `enabled`, `label`, `description`, `durationMinutes` (default `120`), `priceInRupees` (default `4999` or customizable), `formHeading`, `customQuestions[]`
- **Weekly Availability (`availability`)**
  - `timezone` (default `'Asia/Kolkata'`)
  - `slotStepMinutes` (`15` or `30`)
  - `bufferBeforeMinutes` (default `10`), `bufferAfterMinutes` (default `15`)
  - `minNoticeHours` (default `4`), `maxAdvanceDays` (default `45`)
  - `maxBookingsPerDay` (default `6`), `holdDurationMinutes` (default `10` during checkout)
  - `blockWeekends` (quick toggle for Sat/Sun)
  - `weeklyHours`: `monday`..`sunday` (`enabled`, `startTime` `"10:00"`, `endTime` `"19:00"`, optional `breakStart` / `breakEnd`)
- **Blocked Dates & Time Ranges (`blackouts[]`)**
  - `id`, `title` (e.g. "Diwali Holiday", "Client Shoot"), `type` (`full_day` | `time_range` | `date_range`), `startDate` (`YYYY-MM-DD`), `endDate` (`YYYY-MM-DD`), `startTime` (`HH:mm`), `endTime` (`HH:mm`), `active`
- **Notifications (`notifications`)**
  - **Email**: `enabled`, `adminEmail`, `fromName`, `replyTo`, `sendConfirmation`, `send24hReminder`, `includeIcsAttachment`, customizable subject/intro templates
  - **WhatsApp**: `enabled`, `adminWhatsapp`, `provider` (`meta_cloud` | `webhook` | `manual_link`), `sendConfirmation`, `sendReminder`, customizable message template

### B. Upgraded Collections
1. **`OneOnOneBookings` (`src/collections/OneOnOneBookings.ts`)** *(extended backward-compatibly)*:
   - `bookingReference` (unique human-readable ID, e.g. `PS-2026-0042`)
   - `track` (`individual` | `business`)
   - `sessionSlug` / `sessionTitle` (links to catalog or track)
   - `scheduledDate` (`YYYY-MM-DD`), `startTime` (`HH:mm`), `endTime` (`HH:mm`), `timezone`, `visitorTimezone`
   - `durationMinutes`, `priceInRupees`
   - `customerName`, `customerEmail`, `customerPhone` (WhatsApp), `companyName`, `websiteUrl`, `intakeData` (JSON / structured fields for Individual vs Business forms)
   - `razorpayOrderId`, `razorpayPaymentId`, `holdExpiresAt`
   - `status`: `pending_hold` | `confirmed` | `completed` | `rescheduled` | `cancelled` | `no_show`
   - `meetingLink` (auto-generated or custom Google Meet / Zoom / Jitsi URL), `managerNotes`
   - `notificationLog`: array of `{ channel: 'email' | 'whatsapp', status: 'sent' | 'failed' | 'queued', sentAt, detail }`
   - `manageToken` (secure random token so the customer can view/reschedule/download `.ics` cleanly)
2. **`OneOnOneSessions` (`src/collections/OneOnOneSessions.ts`)**:
   - Keep existing 1:1 session cards working seamlessly, removing mandatory Cal.com URL requirement and adding `track` (`individual` | `business`) so clicking any session opens the in-house booking engine pre-selected to that track/duration.

---

## 3. Phase-Wise Implementation Plan

> **Rule:** We will execute **one phase at a time** and wait for your explicit approval before moving to the next phase.

### Phase 1: Core Engine, Schemas & Slot Availability Logic
- Create `src/globals/BookingSettings.ts` and register it in `src/payload.config.ts`.
- Extend `src/collections/OneOnOneBookings.ts` and `src/collections/OneOnOneSessions.ts` (backward-compatible, no Cal.com requirement).
- Run `pnpm run generate:types`.
- Build pure, unit-tested availability & pricing engine in `src/lib/booking/engine.ts`:
  - `calculateSessionPricing(settings, track, durationMinutes)`
  - `computeAvailableSlots(settings, existingBookings, dateStr, durationMinutes)` (respects weekly hours, breaks, weekend toggle, full-day/time-range/date-range blackouts, buffers, min notice, daily cap, and active non-expired `pending_hold` locks).
  - `isSlotAvailable(...)` atomic conflict check.
- Seed sensible `BookingSettings` defaults in `src/scripts/import-default-content.ts` (non-destructively).

### Phase 2: Booking APIs, Atomic Slot Locking & Razorpay Integration
- `GET /api/bookings/availability?track=individual&duration=30&month=2026-12` (returns available days + slots + pricing + public track/form config without leaking private customer data).
- `POST /api/bookings/hold` (creates an atomic `pending_hold` booking for `holdDurationMinutes` + creates Razorpay order for the exact server-computed duration price, returning `orderId`, `amount`, `bookingReference`).
- `POST /api/bookings/confirm` (verifies Razorpay HMAC signature + captures/verifies payment, promotes `pending_hold` → `confirmed`, generates `manageToken` & `.ics` payload, and dispatches Email + WhatsApp notifications).
- `GET /api/bookings/ics?ref=...&token=...` (downloads standard `.ics` calendar invite for user/manager).
- `POST /api/bookings/manage` (reschedule or cancel using `manageToken` or manager session, enforcing notice rules and sending update notifications).
- Keep `/api/razorpay/order` and `/api/razorpay/verify` compatible so nothing existing breaks.

### Phase 3: Notification Engine (Email + WhatsApp + `.ics`)
- Build modular notification service in `src/lib/booking/notifications.ts`:
  - **ICS Generator**: RFC-5545 compliant `.ics` calendar invite generator (with timezone, title, meeting link, and description).
  - **Email Sender**: Clean HTML confirmation, reschedule, cancellation, and reminder emails via `nodemailer` / SMTP or Resend HTTP API (using env vars `SMTP_HOST`/`SMTP_USER`/`SMTP_PASS` or `RESEND_API_KEY`), with graceful console/log fallback if not configured yet.
  - **WhatsApp Sender**: Supports Meta WhatsApp Cloud API (`WHATSAPP_TOKEN` + `WHATSAPP_PHONE_ID`) or custom webhook (`WHATSAPP_WEBHOOK_URL`), plus formatted `wa.me` quick-message fallback and per-booking delivery logging.
- Add `POST /api/bookings/notify` (authenticated manager endpoint to resend Email/WhatsApp or trigger a test notification from the dashboard).

### Phase 4: Frontend Modular Booking Experience (`/one-on-one-session`)
- Build modular, responsive components matching Pakharsangve's exact visual language (`--bg`, `#121212`, `lime-300`, `#FF6A13`) without breaking any existing frontend styles:
  - **Track & Duration Selector**: Switch smoothly between **1:1 Individual** (flexible duration pills: 15m, 30m, 45m, 60m, 90m with live price) and **Business Strategy** (customizable 2-hour fixed slot).
  - **Interactive Calendar & Slot Picker**: Month grid highlighting available vs blocked/weekend/full days, crisp time-slot pills with visitor local time + IST badge, and live 10-minute hold countdown during checkout.
  - **Dynamic Dual Intake Forms**: Cleanly renders Individual form vs Business form with inline validation and custom CMS questions.
  - **Confirmation & Manage Screen**: Shows booking reference, date/time, meeting link, **Download `.ics`**, **Add to Google Calendar**, and **Send to WhatsApp** receipt.

### Phase 5: Dashboard Booking Suite, Calendar, Blockouts & Analytics
- Upgrade `/dashboard/one-on-one-bookings` (and add `/dashboard/bookings-engine` or unified tabbed workspace) with:
  - **Tab 1 — Analytics & Earnings**: Total earnings, Individual vs Business revenue split, bookings by duration, status breakdown, upcoming sessions today/this week, and peak booking hours.
  - **Tab 2 — Visual Calendar & Quick Blockouts**: Interactive Month/Week schedule showing confirmed bookings and blackouts; 1-click **"Block This Day"** or **"Block Time Range"** directly from the calendar.
  - **Tab 3 — Bookings List & Intake Inspector**: Filter by track/status/date, search by name/company/ref, inspect full Individual/Business intake answers, update status/meeting link/notes, reschedule, and 1-click **Resend Email / WhatsApp**.
  - **Tab 4 — Availability, Pricing & Blackouts**: Customize Individual duration tiers & prices, Business duration & price, weekly working hours, weekend toggle, buffers/notice/window, and blackout rules.
  - **Tab 5 — Forms & Notifications**: Customize form headings, extra questions, Email & WhatsApp templates, and test-send notifications.

### Phase 6: Comprehensive Testing & End-to-End Verification
- Unit & integration tests (`vitest`) covering:
  - Dynamic duration pricing for Individual vs Business tracks.
  - Slot generation with weekly hours, breaks, weekend blocking, full-day/time-range/date-range blackouts, buffers, and daily limits.
  - Concurrent `pending_hold` collision prevention & expired-hold release.
  - Razorpay order + HMAC verification & booking confirmation.
  - `.ics` calendar file generation & notification payload formatting.
- Full `npx next typegen`, `npx tsc --noEmit`, `npx vitest run`, and `npx eslint` verification.
