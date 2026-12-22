import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getIndustryUpdates, getPageMetadata } from "@/lib/cms";
import { getQuarterBySlug, resolveUpdateQuarterAndMonth } from "@/data/UpdatesQuarters";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ quarter: string }>;
}): Promise<Metadata> {
  const { quarter: quarterSlug } = await params;
  const quarter = getQuarterBySlug(quarterSlug);
  if (!quarter) return {};
  return getPageMetadata(
    "updatesQuarter",
    `${quarter.title} — Month in a Nutshell`,
    quarter.subtitle,
  );
}

export default async function QuarterUpdatesPage({
  params,
}: {
  params: Promise<{ quarter: string }>;
}) {
  const { quarter: quarterSlug } = await params;
  const quarter = getQuarterBySlug(quarterSlug);
  if (!quarter) notFound();

  const updates = await getIndustryUpdates();
  const quarterItems = updates.filter(
    (item) => resolveUpdateQuarterAndMonth(item).quarter === quarter.id,
  );

  return (
    <main className="min-h-screen w-full bg-(--bg) text-neutral-900 selection:bg-lime-300 selection:text-black">
      <div className="max-w-7xl mx-auto px-5 sm:px-12 lg:px-20 pt-24 sm:pt-32 pb-20 sm:pb-28 flex flex-col gap-12">
        <header className="flex flex-col gap-5 border-b border-neutral-300/90 pb-8">
          <Link
            href="/updates"
            className="w-fit text-xs font-mono uppercase tracking-[0.2em] text-neutral-500 hover:text-neutral-950 transition-colors"
          >
            ← All Quarters
          </Link>
          <span className="text-xs font-mono uppercase tracking-[0.24em] text-neutral-500">
            Month in a Nutshell · {quarter.id}
          </span>
          <h1 className="text-5xl sm:text-7xl font-bold tracking-tight leading-[0.95] text-(--primary-clr)">
            {quarter.title}
          </h1>
          <p className="max-w-xl text-base text-neutral-600">{quarter.subtitle}</p>
        </header>

        {/* 3 Months in This Quarter */}
        <section aria-label={`${quarter.id} months`} className="grid gap-6 md:grid-cols-3">
          {quarter.months.map((month, idx) => {
            const monthItems = quarterItems.filter(
              (item) => resolveUpdateQuarterAndMonth(item).month === month,
            );
            const latest = monthItems[0];

            return (
              <Link
                key={month}
                href={`/updates/${quarter.slug}/${month.toLowerCase()}`}
                className="group rounded-4xl border border-neutral-200/90 bg-white p-7 flex flex-col justify-between gap-8 transition-all duration-300 hover:-translate-y-1 hover:border-neutral-400 hover:shadow-xl"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono uppercase tracking-widest text-neutral-400">
                      0{idx + 1} · {quarter.id}
                    </span>
                    <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-mono font-semibold text-neutral-800">
                      {monthItems.length} {monthItems.length === 1 ? "Update" : "Updates"}
                    </span>
                  </div>

                  <h2 className="text-3xl font-medium tracking-tight text-neutral-950">
                    {month}
                  </h2>

                  {latest ? (
                    <div className="space-y-2 border-t border-neutral-100 pt-4">
                      <p className="text-[11px] font-mono uppercase tracking-wider text-neutral-400">
                        Featured Highlight
                      </p>
                      <p className="text-sm font-medium text-neutral-800 line-clamp-2">
                        {latest.title}
                      </p>
                    </div>
                  ) : (
                    <p className="text-sm text-neutral-500">
                      No dispatches published for {month} yet.
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-neutral-100 pt-4 text-xs font-semibold uppercase tracking-widest text-neutral-900">
                  <span>Open {month}</span>
                  <span className="transition-transform duration-300 group-hover:translate-x-1">
                    →
                  </span>
                </div>
              </Link>
            );
          })}
        </section>
      </div>
    </main>
  );
}
