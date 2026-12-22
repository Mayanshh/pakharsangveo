import Link from "next/link";
import { getIndustryUpdates, getSiteSettings } from "@/lib/cms";
import { QUARTERS, resolveUpdateQuarterAndMonth } from "@/data/UpdatesQuarters";

export const dynamic = "force-dynamic";

export default async function UpdatesQuartersPage() {
  const [updates, settings] = await Promise.all([
    getIndustryUpdates(),
    getSiteSettings(),
  ]);
  const copy = settings?.pageCopy?.updates;

  return (
    <main className="min-h-screen w-full bg-(--bg) text-neutral-900 selection:bg-lime-300 selection:text-black">
      <div className="max-w-7xl mx-auto px-5 sm:px-12 lg:px-20 pt-24 sm:pt-32 pb-20 sm:pb-28 flex flex-col gap-12 sm:gap-16">
        <header className="flex flex-col gap-6 border-b border-neutral-300/90 pb-8 sm:pb-10">
          <div className="flex flex-wrap items-center justify-between gap-4 text-xs font-mono uppercase tracking-[0.2em] text-neutral-500">
            <Link href="/" className="hover:text-neutral-950 transition-colors">
              ← {copy?.navigationHomeLabel ?? "Home"}
            </Link>
            <div className="flex items-center gap-4">
              <Link href="/learn/free-resources" className="hover:text-neutral-950 transition-colors">
                {copy?.freeResourcesLabel ?? "Free Resources"}
              </Link>
              <span>/</span>
              <Link href="/learn" className="hover:text-neutral-950 transition-colors">
                {copy?.learnLabel ?? "Resources"}
              </Link>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="flex flex-col gap-3">
              <span className="text-xs font-mono uppercase tracking-[0.25em] text-neutral-500">
                {copy?.eyebrow ?? "Month in a Nutshell · Quarterly Archive"}
              </span>
              <h1 className="text-5xl sm:text-7xl lg:text-[6.25rem] font-bold tracking-tight leading-[0.92] text-(--primary-clr)">
                {copy?.heading ?? "Updates"}
              </h1>
            </div>
            <p className="text-sm sm:text-base text-neutral-600 max-w-md leading-relaxed">
              {copy?.description ??
                "Explore monthly marketing, creative, and systems dispatches organized into four quarters."}
            </p>
          </div>
        </header>

        {/* 4 Quarter Cards */}
        <section aria-label="Quarterly archive" className="grid gap-6 md:grid-cols-2">
          {QUARTERS.map((quarter, idx) => {
            const quarterItems = updates.filter(
              (item) => resolveUpdateQuarterAndMonth(item).quarter === quarter.id,
            );
            const isHighlighted = idx === 3;

            return (
              <Link
                key={quarter.id}
                href={`/updates/${quarter.slug}`}
                className={`group rounded-4xl border p-7 sm:p-10 flex flex-col justify-between gap-8 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
                  isHighlighted
                    ? "bg-[#121212] text-white border-neutral-800 hover:border-lime-300/60"
                    : "bg-white text-neutral-950 border-neutral-200/90 hover:border-neutral-400"
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={`rounded-full px-3.5 py-1.5 text-xs font-mono font-semibold uppercase tracking-widest ${
                        isHighlighted
                          ? "bg-lime-300 text-neutral-950"
                          : "bg-neutral-100 text-neutral-700"
                      }`}
                    >
                      {quarter.id}
                    </span>
                    <span
                      className={`text-xs font-mono uppercase tracking-widest ${
                        isHighlighted ? "text-neutral-400" : "text-neutral-500"
                      }`}
                    >
                      {quarterItems.length}{" "}
                      {quarterItems.length === 1 ? "Dispatch" : "Dispatches"}
                    </span>
                  </div>

                  <h2 className="text-3xl sm:text-4xl font-medium tracking-tight">
                    {quarter.title}
                  </h2>
                  <p className={isHighlighted ? "text-neutral-300" : "text-neutral-600"}>
                    {quarter.subtitle}
                  </p>

                  <div className="flex flex-wrap gap-2 pt-2">
                    {quarter.months.map((month) => {
                      const monthCount = quarterItems.filter(
                        (item) => resolveUpdateQuarterAndMonth(item).month === month,
                      ).length;
                      return (
                        <span
                          key={month}
                          className={`rounded-full border px-3 py-1 text-xs font-mono ${
                            isHighlighted
                              ? "border-neutral-700 text-neutral-200"
                              : "border-neutral-200 text-neutral-700"
                          }`}
                        >
                          {month} ({monthCount})
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div
                  className={`flex items-center justify-between border-t pt-5 text-xs font-semibold uppercase tracking-widest ${
                    isHighlighted
                      ? "border-neutral-800 text-lime-300"
                      : "border-neutral-100 text-neutral-900"
                  }`}
                >
                  <span>Open {quarter.id} Months</span>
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
