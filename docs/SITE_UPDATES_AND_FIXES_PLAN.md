# Site Fixes, Features & Redesign Plan (Phase-Wise)

**Project:** `integrated-cms` (Pakharsangave CMS + Public Website)  
**Rule:** Do **not** proceed from one phase to the next until the current phase is reviewed and approved.  
**Guardrail:** Preserve the existing `(frontend)` visual identity, color tokens (`--bg: #F3F3F3`, `--primary-clr: #FF6A13`, `#121212`, `lime-300`), typography (`Plus Jakarta Sans`, `Inter`), and animations while making all requested fixes, responsiveness improvements, and CMS capabilities fast, robust, and dynamic.

---

## Clarification: `1:1 Sessions` vs `1:1 Bookings` (Item #9)

| Concept | Collection Slug | What It Is | Who Uses It |
| --- | --- | --- | --- |
| **1:1 Sessions** | `one-on-one-sessions` | The **catalog of paid consultation tiers** you offer (e.g., *Quick Clarity ₹200 / 15m*, *Growth Strategy ₹999 / 30m*, *Performance Deep Dive ₹2,000 / 60m*). Controls title, price (`₹200–₹2,000`), duration, inclusions, `Active`/`Popular` toggles, and Cal.com event URL. | Public visitors browse and buy these on `/one-on-one-session`; Managers configure them in `/dashboard/one-on-one-sessions`. |
| **1:1 Bookings** | `one-on-one-bookings` | The **private ledger of completed, Razorpay-verified orders**. A record is created automatically by `/api/razorpay/verify` *only after* payment signature verification and capture succeed. Tracks `razorpayOrderId`, `razorpayPaymentId`, amount, and booking status (`paid` → `scheduled` → `cancelled`). | **Private** (never exposed publicly). Managers/Admins track payments and mark sessions scheduled or cancelled in `/dashboard/one-on-one-bookings`. |

---

## Phase 1: Navigation, Branding, Copy & Footer Rendering Fixes
**Covers Items:** `#1`, `#2`, `#3`, `#15`, `#17`, `#19`

1. **Rename "Learn" → "Resources" (`#2`) & Move Calculator Link (`#1`):**
   - Remove the floating `<Calculator />` icon buttons (desktop and mobile) from `Navbar.tsx`.
   - Rename the `"Learn"` top-level menu item to `"Resources"` across `Navbar.tsx`, `SiteSettings`, and `import-default-content.ts` (and remove the hardcoded override in `Navbar.tsx` that forced `"Resources"` back to `"Learn"`).
   - Add `{ label: "Marketing Calculators", href: "/marketing-calculators" }` inside the `Resources` dropdown `subItems`.
2. **Consistent Fixed Brand Logo `"Pakharsangve."` (`#3`):**
   - Standardize spelling to **`Pakharsangve.`** across `Navbar.tsx`, `Hero.tsx`, `PortraitHero.tsx`, `FooterSection.tsx`, `SiteSettings.ts`, and metadata.
   - Attach a persistent, fixed `<Link href="/">Pakharsangve<span className="text-(--primary-clr)">.</span></Link>` to the navbar header so it stays visible and attached to the navigation bar on every page, redirecting directly to `/`.
3. **Services Dropdown Links → Direct Service Detail Pages (`#17`):**
   - Update `Services` dropdown `subItems` in `Navbar.tsx` and `import-default-content.ts` from `/#<slug>` to `/services/<slug>` so clicking any service opens its dedicated detail page.
4. **"Book a session" Everywhere (`#19`):**
   - Replace `"Book a call"` with `"Book a session"` across `Navbar.tsx`, `FooterSection.tsx`, `SiteSettings.ts`, `import-default-content.ts`, `BlogPostView.tsx`, and bundled data defaults.
5. **Fix Blank Footer on Client-Side Navigation (`#15`):**
   - **Root Cause:** `FooterSection.tsx` lives in `RootLayout` and uses `gsap.from(".ft-reveal", { opacity: 0, scrollTrigger: ... })` only on initial mount. On client-side route transitions, `ScrollTrigger` positions go stale or `.ft-reveal` remains at `opacity: 0` until a full page reload.
   - **Fix:** Re-sync `ScrollTrigger.refresh()` on `usePathname()` changes, replace fragile initial `opacity: 0` traps with `immediateRender: false` + an `IntersectionObserver` / visibility safety fallback so the footer always renders reliably on every route without reloading.

---

## Phase 2: Full Multi-Device Responsiveness & Section Separation + Dual Marquee
**Covers Items:** `#4`, `#10`, `#11`, `#20`

1. **Separate Editorial Hero & Client Logos Marquee (`#10`):**
   - Extract the `<Marquee />` out of `PortraitHero.tsx` into its own standalone section (`clientLogosMarquee`) in `HomePageSections.tsx` and `SiteSettings.ts` (`homepageSections` enum + `SiteSettingsWorkspace.tsx`).
   - Toggling `portraitHero` off will no longer hide the client logos marquee (and vice versa).
2. **Opposite-Direction Secondary Marquee (`#11`):**
   - In `FloatingTextSection.tsx`, keep the existing giant primary marquee intact and add a compact secondary marquee directly beneath it running in the **opposite direction** (`direction="right"`), showcasing brand disciplines, collections, or industries (editable via `SiteSettings`).
3. **Complete Responsive Audit (`#4`, `#20`):**
   - Audit and fix breakpoints (`320px` mobile, `640px` sm, `768px` md, `1024px` lg, `1280px+` xl) across:
     - `Navbar.tsx` (brand logo + pill bar alignment on tablet/mobile)
     - `Hero.tsx` & `PortraitHero.tsx` (prevent floating stat pill collisions, ensure readable fluid type and zero horizontal overflow)
     - `About.tsx`, `ServicesSection.tsx`, `FloatingTextSection.tsx`, `WhatsHappeningSection.tsx`, `ResultsShowcaseSection.tsx`, `FaqSection.tsx`, `FooterSection.tsx`
     - All subpages (`/blog`, `/case-studies`, `/learn`, `/learn/free-resources`, `/one-on-one-session`, `/marketing-calculators`, `/testimonials`, `/updates`, `/about`, and all `[slug]` detail pages)
   - Fix invalid Tailwind v4 class `bg-var(--bg)` → `bg-(--bg)` in `ServicesSection.tsx`, `ServiceDetailView.tsx`, and `services/[slug]/page.tsx`.
   - Fix duplicate `id="hero"` and nested `<main>` tags on the homepage.

---

## Phase 3: Media Upload Fixes, Dynamic Image/Video/YouTube Component & Card Ordering/Featured Toggles
**Covers Items:** `#5`, `#6`, `#7`, `#18`

1. **Fix Image & Video Upload Feature (`#7`):**
   - Update `src/collections/Media.ts` to cleanly accept images and videos (`image/*`, `video/mp4`, `video/webm`, `video/quicktime`) with proper `mimeTypes` and clear error handling.
   - Verify `next.config.ts` `localPatterns` (`/api/media/file/**`) and fix `MediaWorkspace.tsx` + `MediaPickerField.tsx` upload progress, validation, and preview rendering for both images and videos.
   - Fix missing local asset references in bundled data (`Testimonials.ts`, `Updates.ts`).
2. **Dynamic Media + YouTube Player with CMS Redirect Toggle (`#18`):**
   - Build a reusable `<DynamicMedia />` frontend component and `<DynamicMediaField />` CMS field group:
     - `mediaType`: `'image' | 'video' | 'youtube'`
     - `url`: uploaded media path, external URL, or YouTube URL (`watch?v=`, `youtu.be/`, `shorts/`)
     - `allowYoutubeRedirect`: boolean toggle managed in CMS — when `false`, embeds `youtube-nocookie.com/embed/<id>` cleanly without external redirect; when `true`, allows opening on YouTube.
   - Wire into Case Studies, Industry Updates, Hero/Floating Media, and Services/Blogs where media is displayed.
3. **Drag-and-Drop Reorderable Cards (`#5`):**
   - Add `sortOrder` (`number`, default `0`) to `Testimonials`, `CaseStudies`, and `Services` collections and sort frontend queries (`lib/cms.ts` + `/api/*` fetches) by `sortOrder`.
   - Add drag-and-drop card/row reordering (with keyboard up/down controls) in `TestimonialsWorkspace.tsx`, `CaseStudiesWorkspace.tsx`, and `ServicesWorkspace.tsx`, persisting order via `PATCH /api/<collection>/<id>`.
4. **Single-Active `Featured` Toggle with Icon (`#6`):**
   - Add `featured` (`checkbox`, default `false`) to `CaseStudies` and `Services` (already present on `Testimonials`).
   - Add a Payload `beforeChange` hook on `Testimonials`, `CaseStudies`, and `Services` enforcing **at most one `featured: true` record** per collection (toggling one ON automatically turns the previous featured item OFF).
   - Add a `Featured` toggle button with a star icon on each card in the dashboard; on the frontend, sort/render the featured item first as the main/scaled spotlight card in its section.

---

## Phase 4: Predefined Templates, Case Study→Service Links & Quarters→Months Updates Redesign
**Covers Items:** `#12`, `#13`, `#16`

1. **Predefined Selectable Templates for Case Studies, Testimonials & Blogs (`#12`):**
   - Fix `CaseStudiesDetailModal.tsx` to read `caseStudy.template` (`1 | 2 | 3`) instead of the hardcoded `ACTIVE_CASE_STUDY_TEMPLATE` constant.
   - Add `template` (`1 | 2 | 3`) to `Blogs` and `Testimonials` schemas + create 3 distinct visual layout templates for Blogs and Testimonials, selectable via visual template cards in `/dashboard/blogs` and `/dashboard/testimonials`.
2. **Case Study Detail: Category Label & Related Service Link (`#16`):**
   - Replace `"Discipline"` with `"Category"` on Case Study detail templates.
   - Add `relatedServiceSlug` to `CaseStudies` schema + dashboard selector, and render a prominent `"Explore <Service> →"` button/link on the case study detail page linking to `/services/<relatedServiceSlug>`.
3. **Redesign `Month in a Nutshell` / Updates into Quarters → Months → Month Detail (`#13`):**
   - Extend `IndustryUpdates` schema with `year` (e.g. `2026`), `quarter` (`Q1` | `Q2` | `Q3` | `Q4`), and `month` (`January`–`December`).
   - Redesign `/updates` to display **4 Quarter cards** (`Q1: Jan–Mar`, `Q2: Apr–Jun`, `Q3: Jul–Sep`, `Q4: Oct–Dec`).
   - Clicking a Quarter navigates to `/updates/[quarter]` (showing the 3 months in that quarter with update counts and highlights).
   - Clicking a Month navigates to `/updates/[quarter]/[month]` (detailed page displaying all dispatches, media, takeaways, and notes for that month).
   - Update `/dashboard/updates` workspace with Quarter and Month selectors.

---

## Phase 5: Dynamic `Pages` Collection, AI Custom Code + "Copy Prompt" Button & Per-Page Toggleable FAQs
**Covers Items:** `#8`, `#14`

1. **New `Pages` Collection (`src/collections/Pages.ts`) (`#8`, `#14`):**
   - Fields: `slug`, `title`, `routePath` (e.g., `/`, `/about`, `/blog`, `/case-studies`, `/services`, `/learn`, `/learn/free-resources`, `/one-on-one-session`, `/testimonials`, `/updates`, `/marketing-calculators`, or custom routes), `enabled`, `hero` (`eyebrow`, `heading`, `subheading`, `ctaLabel`, `ctaHref`), `sections[]` (reorderable, toggleable content blocks), `faqEnabled` (boolean toggle), `faqs[]` (`question`, `answer`), `customCodeEnabled` (boolean toggle), `customCode` (HTML/Tailwind/CSS custom override), `seo`.
2. **Dashboard `/dashboard/pages` Workspace + "Copy AI Prompt" Button (`#8`):**
   - Visual editor for page layout, sections, ordering, and per-page FAQ toggles.
   - **AI Custom Code Panel** with a **"Copy AI Prompt" button** that copies a structured, theme-locked prompt containing:
     - Exact brand palette (`--bg: #F3F3F3`, `--primary-clr: #FF6A13`, `#121212` obsidian, `lime-300` accents)
     - Typography (`Plus Jakarta Sans`, `Inter`), border radii (`rounded-3xl`, `rounded-4xl`), and Tailwind v4 conventions
     - Current page structure & strict instruction to preserve the site's visual language and avoid external frameworks/foreign styles.
3. **Dynamic Per-Page Toggleable FAQs (`#14`):**
   - Wire `Pages` FAQ settings into every public page so each page renders its own relevant, dynamic FAQs when `faqEnabled` is toggled ON, and hides them cleanly when toggled OFF.

---

## Phase 6: Final Verification, Performance Pass & Test Suite
**Covers Items:** `#20` + Full Regression

1. Fix `eslint.config.mjs` (`@eslint/eslintrc` missing dependency) so `pnpm run lint` runs cleanly.
2. Update Vitest integration tests (`tests/int/`) for `Pages`, `beforeChange` single-featured hooks, `sortOrder`, `DynamicMedia` YouTube URL parsing, and Quarter/Month grouping.
3. Update Playwright E2E tests (`tests/e2e/`) covering all 20 new features, mobile/desktop viewports, footer visibility across client-side navigations, and `(frontend)` regression.
4. Run `npx next typegen`, `npx tsc --noEmit`, `pnpm run lint`, `pnpm run test:int`, and `pnpm run test:e2e`.
