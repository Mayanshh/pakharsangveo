# Pakharsangve CMS Guide

This guide explains how to sign in, what each role can do, how content reaches the
public website, and how to set up or troubleshoot the CMS.

## 1. App overview

The project has two connected parts:

- **Public website** — the Next.js site visitors use.
- **Payload CMS** — the authenticated content editor, dashboard, media library,
  user accounts, and content API.

Payload stores content in MongoDB. The public website reads that content through
Payload's local API and REST API. The collection and global definitions live in
code; the Payload editor changes records, not those definitions.

### Important routes

| Route | Purpose |
| --- | --- |
| `/` | Public home page |
| `/blog` and `/blog/[slug]` | Blog list and articles |
| `/services/[slug]` | Service pages |
| `/case-studies` and `/case-studies/[slug]` | Case studies |
| `/learn` and `/learn/[slug]` | Products and learning content |
| `/learn/free-resources` and `/learn/free-resources/[slug]` | Free resources |
| `/testimonials` | Testimonials |
| `/updates` | Industry updates |
| `/dashboard` | Payload dashboard and content editor; sign-in required |
| `/dashboard/login` | Payload sign-in page |
| `/admin` | Legacy entry point; redirects to `/dashboard` |
| `/api` | Payload REST API |

Use `/dashboard`; `/admin` is only a redirect and is not the manager workspace.

## 2. First-time setup and sign-in

### Run the app locally

From the `integrated-cms` directory:

1. Install dependencies with `pnpm install`.
2. Configure `integrated-cms/.env` with:
   - `DATABASE_URL` — the MongoDB connection string.
   - `PAYLOAD_SECRET` — a long, unique secret used by Payload.
3. Start the development server with `pnpm dev`.
4. Open `http://localhost:3000/dashboard`.

Do not commit real database credentials or `PAYLOAD_SECRET` to source control.

### Create the first administrator

On a new database with no users, Payload presents its one-time first-user
registration flow from `/dashboard`. Complete that form to create the initial
administrator. The server forces this first account to the `admin` role, even
if a request attempts to submit a different role.

There is no public, ongoing sign-up flow. After the first account exists, new
accounts must be created by an administrator.

### Sign in as an existing user

1. Go to `http://localhost:3000/dashboard/login` (or `/dashboard` if already
   signed in).
2. Enter the email address and password assigned to your account.
3. Payload authenticates the account and opens the dashboard.

If someone visits `/admin`, the app redirects them to `/dashboard`; Payload
still handles the sign-in and session. Use Payload's sign-out control in the
dashboard menu when finished.

Password recovery uses Payload's reset-password flow. Email-based recovery
depends on the deployment's email delivery configuration.

The sign-in page explains that accounts are administrator-created. An
administrator can use the dashboard's **Create manager account** action; a
manager cannot register themselves.

## 3. Roles and permissions

| Capability | Administrator | Manager | Public visitor |
| --- | :---: | :---: | :---: |
| Sign in to `/dashboard` | Yes | Yes | No |
| View, add, edit, and delete website content | Yes | Yes | No |
| Upload, edit, and delete media | Yes | Yes | No |
| Edit Site Settings content | Yes | Yes | No |
| View/manage user accounts | Yes | No | No |
| Create accounts or assign roles | Yes | No | No |
| Change collection/global schemas in Payload | No | No | No |
| Read published/public website content | Yes | Yes | Yes |

### Administrator

Administrators can manage all content and media, and can manage user accounts.
The administrator dashboard includes a **Give a teammate content access**
section with a **Create manager account** button. It opens the Users form.

1. Enter the new manager's work email and a temporary password.
2. Leave the role set to **Manager**. New accounts default to Manager to avoid
   granting account-management permissions by mistake.
3. Save the account and give the manager their sign-in details through a
   private channel.
4. The manager signs in at `/dashboard/login`.

This is account provisioning, not a public sign-up or automatic email
invitation. There is no self-service manager registration. Choose
**Administrator** only when the person also needs to manage user accounts.

Schema changes are not performed in the dashboard, even by administrators.
They require code changes and deployment.

### Manager

Managers use the same Payload authentication and content editor, but the
dashboard hides the Users collection. Payload also enforces manager permissions
on the server/API: managers cannot list or change other users, create accounts,
or change roles. Their dashboard focuses on content sections and does not show
the administrator's team-access controls. Managers can edit content records and
Site Settings.

Managers can read their own account information as required by Payload's
authenticated session. Their role field is not editable by them.

### Existing accounts

Accounts created before roles were added may not have a stored role. For
backwards compatibility, an authenticated account with no role is treated as an
administrator. An administrator should explicitly set **Manager** for each
account that should have manager permissions.

## 4. Using the dashboard

The dashboard is designed around the content tasks managers perform:

- **Content items** — total records across the nine managed collections,
  including media files.
- **Content sections** — the number of available content collections.
- **Sections with content** — collections that currently contain at least one
  record.
- **Recently updated** — a short list of the newest record updates across those
  collections.

These are CMS/content metrics. The app does not currently collect page views,
visitors, sales, or revenue analytics, so those metrics are not shown.

To manage content:

1. Choose a section on the dashboard.
2. Select **View items** to browse or edit records, or **Add new** to create one.
3. Complete the required fields and save the record.
4. Revisit the corresponding public page to confirm the result.

Payload validates required fields and configured choices. For example, content
may require a unique slug, date, category, image path, or other section-specific
fields. Keep slugs unique because they are used in public page URLs.

### Content sections

| Section | Typical content |
| --- | --- |
| Blog posts | Title, unique slug, excerpt, category, date, author, image, and content blocks |
| Services | Service title/slug, description, hero image, metrics, process, deliverables, and FAQs |
| Products & programs | Product details, category, pricing, checkout link, curriculum, previews, and FAQs |
| Case studies | Client, title/slug, template, challenge, solution, results, media, and CTA |
| Free resources | Resource details, category, delivery link, sections, previews, and FAQs |
| Testimonials | Person/company details, quote, outcome, track, category tag, and featured setting |
| Industry updates | Title/slug, date, category, source, notes, takeaways, and media |
| FAQs | Question, answer, display order, and active setting |
| Media library | Uploaded files and their alternative text |

### Site Settings

Use **Edit site details** on the dashboard to edit the **Site Settings** global.
It contains shared website copy and presentation content, including homepage
hero text and media paths, portrait-hero text and client logos, about text,
marquee copy, FAQ heading/description, and footer contact details and links.

Site Settings is one global record, not a collection of separate items. Managers
can update its values; they cannot change its field structure.

The Site Settings editor also includes:

- **Website navigation** — add/reorder top-level menu items, set their links,
  add dropdown links and featured cards, and change the Contact button. If the
  main menu list is empty, the built-in menu is used.
- **Homepage sections** — reorder configured rows and turn sections on/off.
  Any sections not explicitly listed remain visible in their default order.
- **Floating text and media** — edit the existing floating video URLs and pill
  text, or hide individual items without changing their layout or animation.
- **Page headings and labels** — update key page headings, descriptions,
  navigation labels, and calls to action. Content records such as articles,
  services, products, updates, and case studies remain managed in their
  respective collections.
- **Search and social preview** — set the site title, description, social image,
  and optional metadata overrides for individual page types.

Images, logos, and videos can use a public URL or a URL copied from the Media
library. Keep the existing layout and design in code; these CMS settings change
content, links, visibility, and ordering only. There is currently no visitor
contact form or submission handler, so form customization is not available.

### Images and media

The Media library stores uploaded files, but many content fields such as
`heroImage`, `image`, `avatar`, and update media `src` are text URL/path fields,
not automatic Media relationships. After uploading a file, copy its Payload URL
or use an existing public path (for example `/images/img2.jpg`) in the relevant
content field. Use meaningful alt text for accessibility.

## 5. When content appears on the public website

There is no draft/publish workflow configured for these collections. Saving a
record writes it to Payload immediately, and the public site can read it without
an additional publish step. The frontend routes are rendered dynamically, and
some interactive sections load CMS records from the Payload API in the browser;
reload the public page to verify an edit.

The public website reads:

- Blogs, services, products, case studies, free resources, testimonials, and
  industry updates through the frontend's CMS data helpers.
- Site Settings in the frontend root layout, then supplies those values to
  components through the site-content provider.
- FAQs and selected navigation/list content through client-side calls to
  `/api`.

### Bundled fallback content

The website includes bundled TypeScript content as a fallback. For the main
collection-backed pages, if a Payload collection is empty or its read fails, the
frontend helper logs the problem and uses the bundled content. Some client-side
sections also start with bundled items and replace them when CMS records load.

When a collection has one or more CMS records, those records generally replace
the bundled list for that collection; they are not merged item-by-item with the
bundled list. This means:

- An empty CMS collection may still show the bundled website content.
- Adding the first CMS record can replace the full bundled list on that page.
- Deleting the last CMS record may cause the bundled fallback to appear again.
- If CMS data does not appear, check the collection, required fields, server
  logs, and the relevant fallback behavior before assuming the save failed.

Site Settings fields also have component-level defaults. If a global value is
unset or the global cannot be read, the relevant component can display its
bundled default.

For FAQs, records with **Active** turned off are filtered out. If there are no
active CMS FAQs, the frontend can fall back to the bundled FAQ items.

## 6. Seeding content

These commands require a valid `DATABASE_URL` in `integrated-cms/.env`. Run them
from the `integrated-cms` directory.

### Import the current website content

Run `pnpm seed` to sync the bundled website content and Site Settings into
Payload. It creates missing bundled records and refreshes existing records with
the same seed identity (slug, record ID, or FAQ order). It also resets the Site
Settings global—including navigation, homepage sections, page copy, footer,
and SEO—to the bundled defaults.

This command does not delete custom collection records, but it **will overwrite
edits** to bundled records and Site Settings. Back up the database first if you
need to keep those edits. It is safe to rerun when the bundled website content
is intended to be the source of truth.

### Add integration-test sample content

Run `pnpm seed:test` to create or update records marked as CMS test content and
fill only unset homepage hero fields with test values. This is useful for
checking that the site reads from Payload, but the test records can appear on
the public website; avoid running it on production unless that is intended.

Run `pnpm seed:clear` to remove only those known CMS test records. It also clears
homepage hero values that still match the test values; changed values are
preserved. It does not remove content imported by `pnpm seed`.

## 7. Troubleshooting and safe operation

- **Cannot reach the dashboard:** confirm the app is running, the MongoDB
  connection is available, and `DATABASE_URL` and `PAYLOAD_SECRET` are set.
- **A manager sees an access error:** confirm the account has the **Manager**
  role, then sign out and sign in again after a role change.
- **Content is not visible publicly:** confirm the record was saved, required
  fields are valid, the item is in the expected collection, and the public page
  is using CMS content rather than its bundled fallback.
- **A FAQ is missing:** check its **Active** setting and display order.
- **An image is missing:** check the URL/path entered in the content field and
  the uploaded file's availability.
- **Need a new field or a different content shape:** that is a schema change.
  Update the collection/global definition in code, regenerate Payload types as
  needed, and deploy it. Do not attempt to model schema changes as content.

Use a separate account for each administrator or manager, assign only the role
needed for that person's work, and keep production secrets out of the guide and
source control.

## 8. Relevant implementation files

- [Payload configuration](./src/payload.config.ts)
- [Role and content access rules](./src/access/roles.ts)
- [User authentication and roles](./src/collections/Users.ts)
- [Manager dashboard](<./src/app/(payload)/admin/ManagerDashboard.tsx>)
- [Frontend CMS data helpers](<./src/app/(frontend)/src/lib/cms.ts>)
- [Default content import](./src/scripts/import-default-content.ts)
- [CMS integration test seed](./src/scripts/seed.ts)
