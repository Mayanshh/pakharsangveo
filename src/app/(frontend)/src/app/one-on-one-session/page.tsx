import type { Metadata } from "next";
import Link from "next/link";
import InHouseBookingEngine from "@/components/sections/InHouseBookingEngine";
import { getPageMetadata, getSiteSettings } from "@/lib/cms";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return getPageMetadata(
    "oneOnOneSessions",
    "1:1 Performance Marketing Sessions",
    "Book a focused one-on-one performance marketing session with Anand, from ₹200 to ₹2,000.",
  );
}

export default async function OneOnOneSessionPage() {
  const settings = await getSiteSettings();
  const sessionCopy = settings?.pageCopy?.oneOnOneSessions;

  return (
    <main className="min-h-screen bg-(--bg) text-neutral-950">
      <section className="mx-auto max-w-7xl px-5 pb-12 pt-28 sm:px-12 sm:pb-16 sm:pt-36 lg:px-20">
        <Link href="/learn-performance-marketing" className="mb-7 inline-flex text-xs font-mono uppercase tracking-[0.2em] text-neutral-500 transition-colors hover:text-neutral-950">
          ← Learn performance marketing
        </Link>
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <p className="mb-5 text-xs font-mono uppercase tracking-[0.24em] text-neutral-500">
              {sessionCopy?.eyebrow || "Personalised learning"}
            </p>
            <h1 className="text-5xl font-semibold leading-[0.96] tracking-[-0.05em] text-(--primary-clr) sm:text-7xl lg:text-[6.25rem]">
              {sessionCopy?.heading || "One-on-one sessions"}
            </h1>
          </div>
          <p className="max-w-xl leading-relaxed text-neutral-600 lg:col-span-4">
            {sessionCopy?.description ||
              "Bring your real questions, campaigns, and numbers. Choose a session, pay securely with Razorpay, then pick an available time in Anand’s calendar."}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-10 sm:px-12 lg:px-20">
        <div className="flex flex-col gap-3 border-y border-neutral-200 py-5 text-sm text-neutral-600 sm:flex-row sm:items-center sm:justify-between">
          <p>In-house instant calendar · Email & WhatsApp confirmations · Secure Razorpay checkout</p>
          <p>Flexible <span className="font-semibold text-neutral-950">1:1 Individual</span> &amp; <span className="font-semibold text-neutral-950">Business Strategy</span> slots</p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-12 sm:pb-28 lg:px-20">
        <InHouseBookingEngine />
      </section>

      <section className="bg-[#121212] px-5 py-14 text-white sm:px-12 sm:py-18 lg:px-20">
        <div className="mx-auto flex max-w-7xl flex-col gap-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-lime-300">For brands</p>
            <h2 className="mt-4 max-w-3xl text-3xl font-medium tracking-tight sm:text-4xl">Looking for ongoing growth support?</h2>
            <p className="mt-3 max-w-xl leading-relaxed text-white/65">Brand-service enquiries can book a 2-hour Business Strategy session directly in the calendar above.</p>
          </div>
          <a href="#inhouse-booking-engine" className="inline-flex w-fit items-center gap-3 rounded-full bg-lime-300 px-6 py-4 text-sm font-semibold text-neutral-950 transition-colors hover:bg-white">
            Book a session <span aria-hidden="true">→</span>
          </a>
        </div>
      </section>
    </main>
  );
}
