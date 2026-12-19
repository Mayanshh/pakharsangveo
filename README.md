# Payload Blank Template

This template comes configured with the bare minimum to get started on anything you need.

## Quick start

This template can be deployed directly from our Cloud hosting and it will setup MongoDB and cloud S3 object storage for media.

## Quick Start - local setup

To spin up this template locally, follow these steps:

### Clone

After you click the `Deploy` button above, you'll want to have standalone copy of this repo on your machine. If you've already cloned this repo, skip to [Development](#development).

### Development

1. First [clone the repo](#clone) if you have not done so already
2. `cd my-project && cp .env.example .env` to copy the example environment variables. You'll need to add the `MONGODB_URL` from your Cloud project to your `.env` if you want to use S3 storage and the MongoDB database that was created for you.

3. `pnpm install && pnpm dev` to install dependencies and start the dev server
4. open `http://localhost:3000` to open the app in your browser

That's it! Changes made in `./src` will be reflected in your app. Follow the on-screen instructions to login and create your first admin user. Then check out [Production](#production) once you're ready to build and serve your app, and [Deployment](#deployment) when you're ready to go live.

## Frontend content

The public frontend reads content from Payload collections: Blogs, Services, Products, Case Studies, Free Resources, Testimonials, Industry Updates, FAQs, and 1:1 Sessions. Verified 1:1 payments are recorded in the private **1:1 Bookings** collection. Homepage copy, the About page, booking links, FAQ headings, footer details, client logos, and hero media are managed in the **Site Settings** global.

Open `/dashboard` to manage website content. The dashboard shows live content counts and recent updates, with links to Payload's content editors. `/admin` redirects to `/dashboard`; authentication and editing remain handled by Payload. Managers can add, edit, and delete website content and media, but cannot manage users or access the schema configuration. Administrators create accounts from the Users collection; new accounts default to Manager, and an administrator role must be selected explicitly when needed. There is no public manager sign-up or automatic invitation email.

Frontend routes read CMS data on request, and client-rendered sections refresh from the Payload API. When a collection is empty or a Site Settings field is unset, the frontend keeps its existing bundled content as the default. No design or styling data is changed by the CMS integration.

### Seed CMS test content

From `integrated-cms`, run `pnpm seed` to import the current bundled frontend content into Payload, including blogs, services, products, case studies, free resources, testimonials, industry updates, FAQs, 1:1 sessions, and Site Settings. The script requires `DATABASE_URL` in `.env`; it creates or updates the bundled collection records and Site Settings. Review any existing content edits before running it.

### Booking and payments

Set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in `.env` to enable 1:1 checkout. Set `CALCOM_SESSION_URL` as a fallback calendar event URL, or add a session-specific `calendarUrl` to each 1:1 session in Payload. Set `NEXT_PUBLIC_CALCOM_BRAND_CALL_URL` (or the Site Settings booking link) for the brand discovery-call popup. Configure the Cal.com event types with the required availability, booking questions, and confirmation settings. Checkout stays unavailable until both Razorpay credentials and a valid session calendar URL are configured; successful payments are verified server-side and recorded in Payload before the calendar step is shown.

The original small smoke-test dataset is still available through `pnpm seed:test`. Remove only those sample records with `pnpm seed:clear`; this does not remove the imported frontend content.

#### Docker (Optional)

If you prefer to use Docker for local development instead of a local MongoDB instance, the provided docker-compose.yml file can be used.

To do so, follow these steps:

- Modify the `MONGODB_URL` in your `.env` file to `mongodb://127.0.0.1/<dbname>`
- Modify the `docker-compose.yml` file's `MONGODB_URL` to match the above `<dbname>`
- Run `docker-compose up` to start the database, optionally pass `-d` to run in the background.

## How it works

The Payload config is tailored specifically to the needs of most websites. It is pre-configured in the following ways:

### Collections

See the [Collections](https://payloadcms.com/docs/configuration/collections) docs for details on how to extend this functionality.

- #### Users (Authentication)

  Users are authenticated by Payload and assigned either the Administrator or Manager role. Only administrators can view and manage user accounts; managers can edit website content but cannot manage users.

  For additional help, see the official [Auth Example](https://github.com/payloadcms/payload/tree/3.x/examples/auth) or the [Authentication](https://payloadcms.com/docs/authentication/overview#authentication-overview) docs.

- #### Media

  This is the uploads enabled collection. It features pre-configured sizes, focal point and manual resizing to help you manage your pictures.

### Docker

Alternatively, you can use [Docker](https://www.docker.com) to spin up this template locally. To do so, follow these steps:

1. Follow [steps 1 and 2 from above](#development), the docker-compose file will automatically use the `.env` file in your project root
1. Next run `docker-compose up`
1. Follow [steps 4 and 5 from above](#development) to login and create your first admin user

That's it! The Docker instance will help you get up and running quickly while also standardizing the development environment across your teams.

## Questions

If you have any issues or questions, reach out to us on [Discord](https://discord.com/invite/payload) or start a [GitHub discussion](https://github.com/payloadcms/payload/discussions).
