import type { Metadata } from "next";
import Link from "next/link";
import SessionCatalog from "@/components/sections/SessionCatalog";
import { getOneOnOneSessions, getPageMetadata } from "@/lib/cms";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return getPageMetadata(
    "oneOnOneSessions",
    "1:1 Performance Marketing Sessions",
    "Book a focused one-on-one performance marketing session with Anand, from ₹200 to ₹2,000.",
  );
}

export default async function OneOnOneSessionPage() {
  const sessions = await getOneOnOneSessions();
  const checkoutEnabled = Boolean(
    process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET,
  );
  const catalogSessions = sessions.map((session) => ({ ...session, checkoutEnabled }));
  const bookingReady =
    checkoutEnabled && catalogSessions.length > 0 && catalogSessions.every((session) => session.calendarUrl);

  return (
    <main className="min-h-screen bg-(--bg) text-neutral-950">
      <section className="mx-auto max-w-7xl px-5 pb-12 pt-28 sm:px-12 sm:pb-16 sm:pt-36 lg:px-20">
        <Link href="/learn-performance-marketing" className="mb-7 inline-flex text-xs font-mono uppercase tracking-[0.2em] text-neutral-500 transition-colors hover:text-neutral-950">
          ← Learn performance marketing
        </Link>
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <p className="mb-5 text-xs font-mono uppercase tracking-[0.24em] text-neutral-500">Personalised learning</p>
            <h1 className="text-5xl font-semibold leading-[0.96] tracking-[-0.05em] text-(--primary-clr) sm:text-7xl lg:text-[6.25rem]">
              One-on-one sessions
            </h1>
          </div>
          <p className="max-w-xl leading-relaxed text-neutral-600 lg:col-span-4">
            Bring your real questions, campaigns, and numbers. Choose a session, pay securely with Razorpay, then pick an available time in Anand’s calendar.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-10 sm:px-12 lg:px-20">
        <div className="flex flex-col gap-3 border-y border-neutral-200 py-5 text-sm text-neutral-600 sm:flex-row sm:items-center sm:justify-between">
          <p>Secure Razorpay checkout · Calendar booking after payment confirmation</p>
          <p>Sessions from <span className="font-semibold text-neutral-950">₹200</span> to <span className="font-semibold text-neutral-950">₹2,000</span></p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-12 sm:pb-28 lg:px-20">
        {!bookingReady && (
          <p role="status" className="mb-6 rounded-2xl border border-neutral-200 bg-white px-5 py-4 text-sm leading-relaxed text-neutral-600">
            Online booking is being configured. Email{" "}
            <a href="mailto:hello@pakharsangve.com" className="font-semibold text-neutral-950 underline underline-offset-2">
              hello@pakharsangve.com
            </a>{" "}
            and we’ll help arrange a session.
          </p>
        )}
        {catalogSessions.length ? (
          <SessionCatalog sessions={catalogSessions} />
        ) : (
          <p className="rounded-3xl border border-neutral-200 bg-white p-8 text-neutral-600">
            No sessions are available right now. Please check back soon.
          </p>
        )}
      </section>

      <section className="bg-[#121212] px-5 py-14 text-white sm:px-12 sm:py-18 lg:px-20">
        <div className="mx-auto flex max-w-7xl flex-col gap-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-lime-300">For brands</p>
            <h2 className="mt-4 max-w-3xl text-3xl font-medium tracking-tight sm:text-4xl">Looking for ongoing growth support?</h2>
            <p className="mt-3 max-w-xl leading-relaxed text-white/65">Brand-service enquiries use a separate discovery call booking flow.</p>
          </div>
          <Link href="/#contact" className="inline-flex w-fit items-center gap-3 rounded-full bg-lime-300 px-6 py-4 text-sm font-semibold text-neutral-950 transition-colors hover:bg-white">
            Book a call <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
