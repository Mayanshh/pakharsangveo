import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getPageMetadata, getSiteSettings } from "@/lib/cms";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const content = (await getSiteSettings())?.aboutPage;
  return getPageMetadata(
    "about",
    content?.title || "About Anand",
    content?.lead || "A practical, business-first approach to performance marketing.",
    content?.portraitImage || "/images/portrait.jpg",
  );
}

export default async function AboutPage() {
  const content = (await getSiteSettings())?.aboutPage;
  const principles = content?.principles?.length
    ? content.principles
    : [
        { title: "Start with the numbers", description: "Understand margins, payback, and the customer journey before scaling spend." },
        { title: "Make learning compound", description: "Turn every campaign into a clearer signal about what customers value." },
        { title: "Keep it practical", description: "Prioritise the next useful action over another complicated framework." },
      ];
  const stats = content?.stats?.length
    ? content.stats
    : [
        { value: "01", label: "Clear point of view" },
        { value: "02", label: "Business-first decisions" },
        { value: "03", label: "Useful next steps" },
      ];

  return (
    <main className="min-h-screen bg-(--bg) text-neutral-950">
      <section className="mx-auto max-w-7xl px-5 pb-20 pt-28 sm:px-12 sm:pb-28 sm:pt-36 lg:px-20">
        <p className="mb-5 text-xs font-mono uppercase tracking-[0.24em] text-neutral-500">
          {content?.eyebrow || "About Anand"}
        </p>
        <div className="grid gap-12 lg:grid-cols-12 lg:items-end">
          <h1 className="text-5xl font-semibold leading-[0.98] tracking-[-0.05em] text-(--primary-clr) sm:text-7xl lg:col-span-8 lg:text-[6.5rem]">
            {content?.title || "Performance marketing, built around the business."}
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-neutral-600 lg:col-span-4 lg:pb-2">
            {content?.lead || "I help ambitious teams make sharper marketing decisions, connect spend to outcomes, and build growth that holds up beyond the next campaign."}
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-10 px-5 pb-20 sm:px-12 sm:pb-28 lg:grid-cols-12 lg:px-20">
        <div className="relative min-h-80 overflow-hidden rounded-[2rem] bg-neutral-200 sm:min-h-[34rem] lg:col-span-5">
          <Image
            src={content?.portraitImage || "/images/portrait.jpg"}
            alt="Anand, performance marketing consultant"
            fill
            priority
            sizes="(max-width: 1023px) 100vw, 42vw"
            className="object-cover"
          />
        </div>
        <div className="flex flex-col justify-center gap-8 rounded-[2rem] bg-[#121212] p-7 text-white sm:p-10 lg:col-span-7 lg:p-14">
          <div>
            <p className="mb-5 text-xs font-mono uppercase tracking-[0.22em] text-lime-300">
              {content?.storyHeading || "A practical point of view"}
            </p>
            <p className="max-w-2xl text-xl leading-relaxed text-white/85 sm:text-2xl">
              {content?.story || "Good marketing starts with understanding the business behind the numbers. My work brings together customer insight, unit economics, creative testing, and disciplined measurement so every decision has a clear reason."}
            </p>
          </div>
          <div className="border-t border-white/15 pt-7">
            <p className="mb-3 text-xs font-mono uppercase tracking-[0.22em] text-lime-300">
              {content?.pointOfViewHeading || "Clarity over complexity."}
            </p>
            <p className="max-w-xl leading-relaxed text-white/70">
              {content?.pointOfView || "No vanity metrics or copy-paste playbooks. Just honest analysis, focused experiments, and useful next steps for the stage your business is at."}
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-12 sm:pb-28 lg:px-20">
        <div className="grid gap-4 md:grid-cols-3">
          {principles.map((principle, index) => (
            <article key={`${principle.title}-${index}`} className="rounded-3xl border border-neutral-200 bg-white p-7 sm:p-9">
              <span className="mb-12 block text-xs font-mono text-neutral-400">0{index + 1}</span>
              <h2 className="mb-3 text-2xl font-medium tracking-tight">{principle.title}</h2>
              <p className="leading-relaxed text-neutral-600">{principle.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-[#121212] px-5 py-14 text-white sm:px-12 sm:py-20 lg:px-20">
        <div className="mx-auto flex max-w-7xl flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-wrap gap-10 sm:gap-16">
            {stats.map((stat, index) => (
              <div key={`${stat.label}-${index}`}>
                <p className="text-4xl font-semibold tracking-tight text-lime-300 sm:text-5xl">{stat.value}</p>
                <p className="mt-2 text-sm text-white/60">{stat.label}</p>
              </div>
            ))}
          </div>
          <Link
            href={content?.ctaHref || "/one-on-one-session"}
            className="inline-flex w-fit items-center gap-3 rounded-full bg-lime-300 px-6 py-4 text-sm font-semibold text-neutral-950 transition-colors hover:bg-white"
          >
            {content?.ctaLabel || "Explore 1:1 sessions"}
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
