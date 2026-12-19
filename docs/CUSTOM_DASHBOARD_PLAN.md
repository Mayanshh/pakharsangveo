# Custom Payload CMS Dashboard Redesign Plan (shadcn/ui)

**Project:** `integrated-cms` (Pakharsangave CMS + Public Website)  
**Objective:** Completely replace the default Payload CMS admin UI/UX (`/dashboard`) with a custom, structured, non-technical-user-friendly management workspace built with **shadcn/ui** and **Tailwind CSS**—featuring rich cards, visual toggles, drag/reorder controls, inline editors, media pickers, and live business/content metrics—while keeping **100% of the public `(frontend)` styles, UI, and design untouched**.

---

## Non-Negotiable Guardrails

1. **Zero Frontend Visual Changes:** Do not alter `src/app/(frontend)/src/app/globals.css`, `(frontend)` layouts, typography, colors, animations, or public page designs.
2. **Complete Payload UI Replacement:** Move away from Payload's default list/form views in `/dashboard` to a custom React + shadcn/ui application shell. Payload remains the headless engine (Auth, MongoDB adapter, REST/Local API, access control, media storage, and `SiteSettings` global).
3. **Strict CSS Isolation:** Scope shadcn/ui theme variables and Tailwind utilities to the `(payload)` dashboard shell (e.g., `.cms-dashboard` wrapper and a dedicated `(payload)/dashboard/dashboard.css`) so there is zero leakage into `(frontend)`.
4. **Server-Enforced RBAC:** Preserve `admin` vs `manager` permissions from `src/access/roles.ts` and `src/collections/Users.ts` on both API routes and server-rendered dashboard pages.
5. **Non-Technical UX First:** Replace raw JSON/URL text inputs, nested array accordions, and plain tables with visual cards, `Switch` toggles, `Select` pills, steppers, and a visual **Media Picker Modal**.

---

## Architecture Overview

```text
/dashboard/*  (Custom shadcn/ui Workspace under src/app/(payload)/dashboard/)
   ├── Auth & Session: Payload cookies + payload.auth({ headers })
   ├── Data Layer: Payload REST API (/api/*) + Server Actions / Local API
   ├── UI Layer: shadcn/ui (Sidebar, Cards, Tabs, Dialog, Sheet, Switch, Table, Badge, Toast)
   └── Media: Direct upload to /api/media + Reusable MediaPickerDialog

/(frontend)/* (Public Website under src/app/(frontend)/)
   └── 100% UNCHANGED styles, components, and animations
```

---

## Phase 1: Foundation, Routing, Auth & shadcn/ui Setup

**Goal:** Establish the isolated shadcn/ui design system, custom `/dashboard` shell, and Payload session authentication without affecting `(frontend)`.

### 1.1 Dependencies & shadcn/ui Initialization
- Install UI & utility packages in `integrated-cms/package.json`:
  - `class-variance-authority`, `clsx`, `tailwind-merge` (already present—verify versions)
  - `@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`, `@radix-ui/react-select`, `@radix-ui/react-switch`, `@radix-ui/react-tabs`, `@radix-ui/react-tooltip`, `@radix-ui/react-popover`, `@radix-ui/react-checkbox`, `@radix-ui/react-slot`, `@radix-ui/react-separator`
  - `sonner` (toast notifications), `@dnd-kit/core` + `@dnd-kit/sortable` (for visual section/FAQ/menu reordering)
- Create `src/app/(payload)/dashboard/_components/ui/` containing standard shadcn/ui primitives:
  - `button`, `card`, `badge`, `input`, `textarea`, `label`, `select`, `switch`, `tabs`, `dialog`, `sheet`, `table`, `dropdown-menu`, `separator`, `skeleton`, `tooltip`, `alert`.
- Create `src/app/(payload)/dashboard/dashboard.css` with scoped shadcn CSS tokens (`--background`, `--foreground`, `--card`, `--primary`, `--muted`, `--border`, `--radius`) inside `.cms-dashboard`.

### 1.2 Route & Auth Shell Replacement
- Decouple `/dashboard` from Payload's default `RootPage` (`@payloadcms/next/views`) while keeping `/api/[...slug]`, `/api/graphql`, and Payload's auth endpoints intact:
  - Server-side session helper `src/app/(payload)/dashboard/_lib/auth.ts`: uses `getPayload({ config })` + `payload.auth({ headers: await headers() })` to resolve the authenticated `user` and role (`admin` | `manager`).
  - Custom Login View (`/dashboard/login`): Clean shadcn `Card` sign-in form calling `POST /api/users/login` (plus first-admin setup flow when `users` count is `0` via `POST /api/users/first-register`, and forgot-password flow).
  - Persistent App Shell (`DashboardShell.tsx`):
    - Collapsible left sidebar grouped by domain:
      - **Overview** (`/dashboard`)
      - **Website Content** (`Blogs`, `Services`, `Case Studies`, `Testimonials`, `Industry Updates`, `FAQs`)
      - **Learning & Bookings** (`Courses & Playbooks`, `Free Resources`, `1:1 Sessions`, `1:1 Bookings`)
      - **Assets & Config** (`Media Library`, `Site Settings`)
      - **Administration** (`Team & Users` — rendered for `admin` only)
    - Top header bar: Breadcrumbs, global quick-search (`Cmd/Ctrl + K` command palette), "View Live Website" external link, and user profile menu with Sign Out.
  - Keep `/admin` redirecting to `/dashboard`.

### 1.3 Phase 1 Verification
- Confirm `/dashboard/login` authenticates both `admin` and `manager` accounts.
- Confirm unauthenticated visits to `/dashboard/*` redirect to `/dashboard/login`.
- Confirm all `(frontend)` pages render identically with zero CSS regressions.

---

## Phase 2: Executive Overview Dashboard & Enhanced Metrics

**Goal:** Replace the basic 3-metric `ManagerDashboard.tsx` with a rich analytics & operations command center.

### 2.1 Server Metrics Aggregation (`_lib/metrics.ts`)
Compute real-time metrics from MongoDB via Payload Local API:
- **Content Inventory Metrics:** Total records across all 11 content collections, active vs inactive counts (`FAQs`, `1:1 Sessions`), featured item counts (`Products`, `Free Resources`, `Testimonials`).
- **1:1 Sessions & Revenue Metrics** (from `one-on-one-bookings` & `one-on-one-sessions`):
  - Total confirmed bookings, breakdown by status (`Paid — awaiting schedule`, `Scheduled in calendar`, `Cancelled`).
  - Total verified 1:1 revenue (`₹`) and 30-day revenue trend.
  - Active session tiers & Cal.com configuration readiness check.
- **CMS Health & Readiness Checks:**
  - Alerts for empty collections currently falling back to bundled TypeScript defaults.
  - Alerts for 1:1 sessions missing a valid `calendarUrl` or Razorpay keys.
  - Alerts for `SiteSettings.booking.brandCallUrl` if unconfigured.

### 2.2 Custom Overview UI (`/dashboard`)
- **KPI Grid:** 4–6 clean shadcn metric cards with icons, trend/status badges, and direct click-through links.
- **Quick Actions Strip:** One-click buttons for `+ New Blog Post`, `+ Add Case Study`, `+ Upload Media`, `Edit Homepage Layout`, and `Manage 1:1 Bookings`.
- **Content Sections Grid:** Visual cards per section showing live item count, active/featured breakdown, last updated timestamp, and `Manage` / `+ Add` buttons.
- **Recent Activity & Bookings Split View:**
  - Left: Cross-collection "Recently Updated" timeline with item type badges and direct edit links.
  - Right: Latest `1:1 Bookings` with status badges and one-click status update actions.

---

## Phase 3: Visual Media Library & Reusable Media Picker

**Goal:** Eliminate the manual "upload to Media → copy URL → paste into text field" friction across the entire CMS.

### 3.1 Dedicated Media Library (`/dashboard/media`)
- Grid/List view toggle, search by filename or `alt` text, filter by type (Images / Videos).
- Drag-and-drop multi-file upload dropzone (`POST /api/media`) with instant preview and required `alt` text prompt.
- Detail `Sheet` (slide-over drawer) to edit `alt` text, inspect dimensions/file size, copy public URL, or delete unused assets.

### 3.2 Reusable `<MediaPickerField />` Component
- Used across Blogs, Services, Case Studies, Products, Free Resources, Testimonials, Updates, and Site Settings.
- Displays a live thumbnail/video preview, a **Choose from Media Library** button (opens a searchable modal with upload tab), and an optional **Paste External URL** toggle so existing `/images/*` or `/videos/*` paths continue working seamlessly.

---

## Phase 4: Structured Collection Workspaces (Cards, Toggles & Visual Editors)

**Goal:** Replace every Payload default collection list/edit view with a tailored, intuitive shadcn/ui workspace.

### 4.1 Editorial & Marketing Collections
1. **Blog Posts (`/dashboard/blogs`):**
   - Filterable card/table view by `category`, search by title/author.
   - Split editor: Left column for metadata (`title`, auto-generated `slug`, `category`, `date`, `readTime`, `author`, `<MediaPickerField />` for cover image); Right column for a **Visual Block Editor** (`Paragraph`, `Heading`, `Quote`, `Bullet List` cards with move up/down, duplicate, and delete buttons).
2. **Services (`/dashboard/services`):**
   - 4-card overview showing `accentColor` swatch, tagline, and metrics summary.
   - Structured tabbed editor: *Overview & Media*, *Impact Metrics*, *Deliverables Cards*, *4-Step Process*, and *Service FAQs*.
3. **Case Studies (`/dashboard/case-studies`):**
   - Bento-style cards displaying client, year, category, and selected template.
   - **Visual Template Selector:** 3 clickable layout preview cards (`1: Editorial`, `2: Split Showcase`, `3: Dark Narrative`) instead of a plain number input.
   - Structured tabs for *Client & Story (Challenge/Solution)*, *Metrics*, *Deliverables*, *Process*, *Media Gallery (Image/Video)*, *Client Quote*, *FAQs*, and *Closing CTA*.
4. **Testimonials (`/dashboard/testimonials`):**
   - Segmented tabs (`Growth` vs `Mentorship`), search, and an inline **Featured `Switch`** directly on each card.
   - Card editor with avatar + showcase `<MediaPickerField />`, metric highlight preview, and quote editor.
5. **Industry Updates (`/dashboard/updates`):**
   - Category pills (`Frontend & Motion`, `AI & Tooling`, `Systems & Cloud`, `Design & Culture`).
   - Media type toggle (`Image` vs `Video` + poster picker), key takeaways tag-pill input, and multi-paragraph details builder.
6. **FAQs (`/dashboard/faqs`):**
   - Clean sortable card list with drag-and-drop / up-down order controls, inline **Active `Switch` toggle**, and quick-edit modal/drawer (no full-page reload needed to toggle or reorder FAQs).

### 4.2 Learning & Monetization Collections
7. **Products & Courses (`/dashboard/products`):**
   - Category tabs (`Courses`, `Playbooks`, `Templates`, `Mentorship`, `Guides`), inline **Featured `Switch`**, price (`₹`) & original price display.
   - Visual **Curriculum Module Builder** (expandable module cards with topics tag input), deliverables builder, preview gallery, and testimonial/FAQ tabs.
8. **Free Resources (`/dashboard/free-resources`):**
   - Category tabs (`Starter Kits`, `Checklists`, `Guides`, `Templates`), inline **Featured `Switch`**, and structured sections/deliverables/previews editor.
9. **1:1 Sessions (`/dashboard/one-on-one-sessions`):**
   - Visual pricing tier cards (`₹200`–`₹2,000` validated slider/input, `15–120 min` duration selector, `Popular` & `Active` `Switch` toggles).
   - Built-in Cal.com URL validation (`https://`) with live readiness badge ("Ready for Checkout" vs "Missing Calendar URL").
10. **1:1 Bookings (`/dashboard/one-on-one-bookings`):**
    - Dedicated bookings ledger with status summary cards (`Paid`, `Scheduled`, `Cancelled`), search by session/Razorpay ID, and one-click status transition buttons (`Mark Scheduled`, `Cancel`).

---

## Phase 5: Visual `SiteSettings` Global Builder & Team Management

**Goal:** Transform the 480-line `SiteSettings` global form into a guided, visual site configuration studio, plus clean admin-only user management.

### 5.1 Visual Site Settings (`/dashboard/site-settings`)
Organized into 6 clean tabs with sticky "Save Changes" bar & unsaved-changes indicator:
1. **Homepage Layout:** Reorderable section cards (`hero`, `portraitHero`, `floatingVideo`, `about`, `learning`, `services`, `marquee`, `updates`, `results`, `faqs`) with instant **Enable/Disable `Switch`** toggles.
2. **Hero & Portrait:** Hero copy fields, inline video/poster `<MediaPickerField />`, Portrait Hero editor, and **Client Logos Manager** (add/reorder/upload logo or text fallback).
3. **About & Floating Media:**
   - Interactive **Highlighted Phrase Builder** for `about.introSegments` (type text + toggle `Highlight Pill` badge with live preview).
   - `aboutPage` principles & stats card editors.
   - 5-slot `floatingMedia` cards with enable toggle and video/text editors.
4. **Navigation & Footer:** Visual menu builder (enable toggle, drag order, dropdown sub-items, up to 2 featured cards with image picker), CTA button config, footer columns & service links.
5. **Page Copy & Booking:** Sub-tabs for all 9 `pageCopy` groups (`homepage`, `services`, `blogIndex`, `caseStudiesIndex`, `productsIndex`, `freeResourcesIndex`, `testimonials`, `updates`, `details`) + `booking.brandCallUrl`.
6. **SEO & Social Previews:** Global title/description/social image + per-page SEO override cards with a **live Google Search & OpenGraph preview card**.

### 5.2 Team & User Management (`/dashboard/users` — Admin Only)
- Strictly gated to `isAdminUser(user)`; managers see a clean 403/redirect if navigated directly.
- User table with role badges (`Administrator` / `Manager`), "Create Manager Account" dialog (defaults to `manager`), role switcher, and safe delete confirmation (preventing self-deletion).

---

## Phase 6: Comprehensive Test Suite (Integration + E2E + Regression)

**Goal:** Ensure every new dashboard feature, RBAC rule, API contract, and untouched `(frontend)` page is verified automatically.

### 6.1 Integration & Unit Tests (Vitest — `tests/int/`)
- **`roles.int.spec.ts` (Expand):** Verify `isAdminUser` and `canManageContent` across all edge cases.
- **`dashboard-metrics.int.spec.ts` (New):** Test metrics aggregation, booking revenue totals (`₹`), active/featured counts, and CMS health checks against seeded data.
- **`collections-crud.int.spec.ts` (New):** Test Payload Local API CRUD, unique slug enforcement, `OneOnOneSessions` price (`200`–`2000`) & duration (`15`–`120`) validation, `OneOnOneBookings` private access control (denied to anonymous, allowed to admin/manager), and `Users` manager restriction (managers cannot list/create/update other users).
- **`razorpay.int.spec.ts` (New):** Test `/api/razorpay/order` and `/api/razorpay/verify` validation, HMAC signature verification, and idempotent booking creation (with mocked Razorpay HTTP calls).

### 6.2 End-to-End Tests (Playwright — `tests/e2e/`)
- **`dashboard-auth.e2e.spec.ts` (New):** Login UI, invalid credentials error, `/admin` → `/dashboard` redirect, admin vs manager sidebar visibility, and manager blocked from `/dashboard/users`.
- **`dashboard-overview.e2e.spec.ts` (New):** Verify KPI cards, health alerts, quick actions, and recent activity render with real counts.
- **`dashboard-content.e2e.spec.ts` (New):**
  - Create, edit, and delete a Blog post using the visual block editor.
  - Toggle FAQ `Active` switch and verify order/state persists.
  - Reorder/toggle a `SiteSettings` homepage section and verify persistence.
  - Upload an image in Media Library and select it via `<MediaPickerField />`.
  - Update a `1:1 Booking` status in `/dashboard/one-on-one-bookings`.
- **`frontend-regression.e2e.spec.ts` (Replace stale `frontend.e2e.spec.ts`):**
  - Verify all public routes (`/`, `/about`, `/blog`, `/case-studies`, `/learn`, `/learn/free-resources`, `/learn-performance-marketing`, `/one-on-one-session`, `/marketing-calculators`, `/testimonials`, `/updates`, `/services/branding`) load with HTTP 200, zero console/page errors, expected headings, and no broken `(frontend)` styling.
  - Verify CMS-driven updates made in `/dashboard` (e.g., toggling a homepage section or creating a blog post) immediately reflect on the public frontend.

---

## Suggested Execution Order & Milestones

| Milestone | Scope | Exit Criteria |
| --- | --- | --- |
| **M1** | Phase 1 (shadcn setup, scoped CSS, auth, sidebar shell) | `/dashboard` renders custom shell; login/logout works; `(frontend)` untouched |
| **M2** | Phase 2 + Phase 3 (Metrics overview + Media Library & Picker) | Live KPIs, bookings revenue, and reusable `<MediaPickerField />` working |
| **M3** | Phase 4.1 (Blogs, Services, Case Studies, Testimonials, Updates, FAQs) | All 6 editorial collections managed via custom cards, toggles, and block/tab editors |
| **M4** | Phase 4.2 (Products, Free Resources, 1:1 Sessions, 1:1 Bookings) | Full learning catalog + Razorpay/Cal.com session & booking management live |
| **M5** | Phase 5 (`SiteSettings` visual builder + Admin Users) | Drag-and-drop homepage sections, nav/footer builder, SEO preview, user management |
| **M6** | Phase 6 (Vitest + Playwright suite) | `pnpm test:int` and `pnpm test:e2e` pass 100%; `pnpm build` & `pnpm lint` clean |
