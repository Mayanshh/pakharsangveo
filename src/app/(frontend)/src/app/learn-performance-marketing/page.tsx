import type { Metadata } from "next";
import Link from "next/link";
import { getFreeResources, getOneOnOneSessions, getPageMetadata, getProducts, getSiteSettings } from "@/lib/cms";
import { getProductPriceInRupees } from "@/data/Products";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return getPageMetadata(
    "learnLanding",
    "Learn performance marketing",
    "Courses, Pro Playbooks, 1:1 sessions, and free resources to help you make better marketing decisions.",
  );
}

export default async function LearnPerformanceMarketingPage() {
  const [products, freeResources, sessions, settings] = await Promise.all([
    getProducts(),
    getFreeResources(),
    getOneOnOneSessions(),
    getSiteSettings(),
  ]);
  const learnCopy = settings?.pageCopy?.learnLanding;
  const courses = products.filter(
    (product) =>
      product.category === "Courses" &&
      (getProductPriceInRupees(product.price) ?? 0) >= 2000,
  );
  const playbooks = products.filter((product) => {
    const price = getProductPriceInRupees(product.price);
    return (
      (product.category === "Playbooks" || product.category === "Guides") &&
      price !== null &&
      price >= 99 &&
      price <= 999
    );
  });
  const featuredResources = freeResources.slice(0, 3);
  const featuredSessions = sessions.slice(0, 3);

  return (
    <main className="min-h-screen bg-(--bg) text-neutral-950">
      <section className="mx-auto max-w-7xl px-5 pb-14 pt-28 sm:px-12 sm:pb-20 sm:pt-36 lg:px-20">
        <p className="mb-5 text-xs font-mono uppercase tracking-[0.24em] text-neutral-500">
          {learnCopy?.eyebrow || "The learning hub"}
        </p>
        <h1 className="max-w-5xl text-5xl font-semibold leading-[0.96] tracking-[-0.05em] text-(--primary-clr) sm:text-7xl lg:text-[6.5rem]">
          {learnCopy?.heading || "Learn performance marketing"}
        </h1>
        <div className="mt-8 flex flex-col gap-8 border-t border-neutral-200 pt-7 sm:flex-row sm:items-end sm:justify-between">
          <p className="max-w-2xl text-lg leading-relaxed text-neutral-600">
            {learnCopy?.description ||
              "Learn the fundamentals, sharpen a specific skill, or get direct help with your next growth decision. Choose the format that fits where you are now."}
          </p>
          <Link href="/learn" className="inline-flex w-fit items-center gap-2 rounded-full bg-[#121212] px-5 py-3 text-sm font-medium text-lime-300 transition-colors hover:bg-black">
            Browse courses & playbooks <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-5 px-5 pb-20 sm:px-12 sm:pb-28 md:grid-cols-2 lg:px-20">
        <Link href="/learn" className="group rounded-[2rem] bg-[#121212] p-7 text-white transition-transform hover:-translate-y-1 sm:p-10">
          <p className="text-xs font-mono uppercase tracking-[0.2em] text-lime-300">Structured learning</p>
          <h2 className="mt-8 text-3xl font-medium tracking-tight sm:text-4xl">Courses & Playbooks</h2>
          <p className="mt-4 max-w-lg leading-relaxed text-white/65">Go deeper with guided courses or pick up a focused playbook for your next practical challenge.</p>
          <p className="mt-10 text-sm font-semibold text-lime-300">Courses from ₹2,000 · Playbooks ₹99–₹999 <span className="ml-2 transition-transform group-hover:translate-x-1">→</span></p>
          <div className="mt-7 flex flex-wrap gap-2">
            {courses.slice(0, 2).map((product) => (
              <span key={product.slug} className="rounded-full border border-white/15 px-3 py-2 text-xs text-white/70">{product.title}</span>
            ))}
            {playbooks.slice(0, 2).map((product) => (
              <span key={product.slug} className="rounded-full border border-white/15 px-3 py-2 text-xs text-white/70">{product.title}</span>
            ))}
          </div>
        </Link>

        <Link href="/one-on-one-session" className="group rounded-[2rem] border border-neutral-200 bg-white p-7 transition-transform hover:-translate-y-1 sm:p-10">
          <p className="text-xs font-mono uppercase tracking-[0.2em] text-neutral-500">Learn together</p>
          <h2 className="mt-8 text-3xl font-medium tracking-tight sm:text-4xl">1:1 Sessions</h2>
          <p className="mt-4 max-w-lg leading-relaxed text-neutral-600">Bring a real campaign, question, or growth challenge to a focused session with Anand.</p>
          <p className="mt-10 text-sm font-semibold text-neutral-950">Sessions from ₹200 to ₹2,000 <span className="ml-2 transition-transform group-hover:translate-x-1">→</span></p>
          <div className="mt-7 flex flex-wrap gap-2">
            {featuredSessions.map((session) => (
              <span key={session.slug} className="rounded-full bg-neutral-100 px-3 py-2 text-xs text-neutral-600">{session.title}</span>
            ))}
          </div>
        </Link>

        <Link href="/learn/free-resources" className="group rounded-[2rem] border border-neutral-200 bg-white p-7 transition-transform hover:-translate-y-1 sm:p-10">
          <p className="text-xs font-mono uppercase tracking-[0.2em] text-neutral-500">Open access</p>
          <h2 className="mt-8 text-3xl font-medium tracking-tight sm:text-4xl">Free Resources</h2>
          <p className="mt-4 max-w-lg leading-relaxed text-neutral-600">Explore practical notes, tools, and resources from the Open Vault. No payment required.</p>
          <div className="mt-8 space-y-3">
            {featuredResources.map((resource) => (
              <p key={resource.slug} className="flex items-center justify-between gap-4 border-t border-neutral-100 pt-3 text-sm text-neutral-700">
                {resource.title}<span aria-hidden="true" className="text-neutral-400">↗</span>
              </p>
            ))}
          </div>
          <p className="mt-8 text-sm font-semibold text-neutral-950">Browse the Open Vault <span className="ml-2 transition-transform group-hover:translate-x-1">→</span></p>
        </Link>

        <Link href="/updates" className="group flex flex-col justify-between rounded-[2rem] bg-lime-300 p-7 transition-transform hover:-translate-y-1 sm:p-10">
          <div>
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-neutral-700">Keep learning</p>
            <h2 className="mt-8 text-3xl font-medium tracking-tight sm:text-4xl">Month in a Nutshell</h2>
            <p className="mt-4 max-w-lg leading-relaxed text-neutral-800">Monthly updates and useful shifts worth knowing across the marketing landscape.</p>
          </div>
          <p className="mt-10 text-sm font-semibold text-neutral-950">Read the latest edition <span className="ml-2 transition-transform group-hover:translate-x-1">→</span></p>
        </Link>
      </section>
    </main>
  );
}
