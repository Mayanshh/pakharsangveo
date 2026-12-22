"use client";

import { useState } from "react";
import Link from "next/link";
import { useSiteContent } from "@/components/providers/SiteContentProvider";

type Calculator = "budget" | "unit-economics";

function formatRupees(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0);
}

function NumberField({
  id,
  label,
  value,
  onChange,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  step = 1,
  suffix,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
}) {
  return (
    <label htmlFor={id} className="flex flex-col gap-2 text-sm font-medium text-neutral-700">
      {label}
      <span className="flex items-center rounded-2xl border border-neutral-200 bg-white focus-within:border-neutral-500">
        <input
          id={id}
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => onChange(Math.min(max, Math.max(min, Number(event.target.value) || 0)))}
          className="min-w-0 flex-1 rounded-2xl bg-transparent px-4 py-3.5 text-lg font-medium text-neutral-950 outline-none"
        />
        {suffix && <span className="pr-4 text-sm text-neutral-400">{suffix}</span>}
      </span>
    </label>
  );
}

function ResultCard({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-3xl bg-[#121212] p-6 text-white sm:p-8">
      <p className="text-xs font-mono uppercase tracking-[0.18em] text-lime-300">{label}</p>
      <p className="mt-5 text-3xl font-semibold tracking-tight sm:text-4xl">{value}</p>
      <p className="mt-3 text-sm leading-relaxed text-white/55">{note}</p>
    </div>
  );
}

export default function MarketingCalculatorsPage() {
  const site = useSiteContent();
  const calcCopy = site?.pageCopy?.marketingCalculators;
  const [calculator, setCalculator] = useState<Calculator>("budget");
  const [monthlySpend, setMonthlySpend] = useState(150000);
  const [averageOrderValue, setAverageOrderValue] = useState(2500);
  const [grossMargin, setGrossMargin] = useState(60);
  const [targetRoas, setTargetRoas] = useState(3);

  const breakEvenRoas = grossMargin > 0 ? 100 / grossMargin : 0;
  const targetCac = targetRoas > 0 ? averageOrderValue / targetRoas : 0;
  const breakEvenCac = averageOrderValue * (grossMargin / 100);
  const contributionAfterAds = targetRoas > 0 ? breakEvenCac - targetCac : 0;

  return (
    <main className="min-h-screen bg-(--bg) text-neutral-950">
      <section className="mx-auto max-w-7xl px-5 pb-12 pt-28 sm:px-12 sm:pb-16 sm:pt-36 lg:px-20">
        <Link href="/learn-performance-marketing" className="mb-7 inline-flex text-xs font-mono uppercase tracking-[0.2em] text-neutral-500 transition-colors hover:text-neutral-950">
          ← Learn performance marketing
        </Link>
        <p className="mb-5 text-xs font-mono uppercase tracking-[0.24em] text-neutral-500">
          {calcCopy?.eyebrow || "Useful tools · Free to use"}
        </p>
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <h1 className="text-5xl font-semibold leading-[0.96] tracking-[-0.05em] text-(--primary-clr) sm:text-7xl lg:col-span-8 lg:text-[6.25rem]">
            {calcCopy?.heading || "Marketing calculators"}
          </h1>
          <p className="max-w-xl leading-relaxed text-neutral-600 lg:col-span-4">
            {calcCopy?.description ||
              "A quick way to put your budget and unit economics in context. Use the numbers as a starting point, then factor in your business’s real costs."}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-12 sm:pb-28 lg:px-20">
        <div role="tablist" aria-label="Marketing calculator" className="mb-8 inline-flex rounded-full border border-neutral-200 bg-white p-1">
          <button
            type="button"
            role="tab"
            aria-selected={calculator === "budget"}
            onClick={() => setCalculator("budget")}
            className={`rounded-full px-5 py-3 text-sm font-medium transition-colors ${calculator === "budget" ? "bg-[#121212] text-lime-300" : "text-neutral-600 hover:text-neutral-950"}`}
          >
            Daily budget
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={calculator === "unit-economics"}
            onClick={() => setCalculator("unit-economics")}
            className={`rounded-full px-5 py-3 text-sm font-medium transition-colors ${calculator === "unit-economics" ? "bg-[#121212] text-lime-300" : "text-neutral-600 hover:text-neutral-950"}`}
          >
            Unit economics
          </button>
        </div>

        {calculator === "budget" ? (
          <div className="grid gap-8 rounded-[2rem] border border-neutral-200 bg-white p-6 sm:p-10 lg:grid-cols-2 lg:gap-14 lg:p-14">
            <div>
              <p className="text-xs font-mono uppercase tracking-[0.2em] text-neutral-500">01 / Daily budget</p>
              <h2 className="mt-5 text-3xl font-medium tracking-tight sm:text-4xl">Turn a monthly target into a daily starting point.</h2>
              <p className="mt-4 leading-relaxed text-neutral-600">This estimate divides monthly ad spend evenly across a 30-day month. Actual platform pacing can vary.</p>
              <div className="mt-9 max-w-md">
                <NumberField id="monthly-spend" label="Monthly ad budget" value={monthlySpend} onChange={setMonthlySpend} suffix="INR" />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <ResultCard label="Daily starting budget" value={formatRupees(monthlySpend / 30)} note="Monthly budget ÷ 30 days" />
              <ResultCard label="Weekly pacing guide" value={formatRupees((monthlySpend / 30) * 7)} note="Daily budget × 7 days" />
              <div className="sm:col-span-2">
                <ResultCard label="90-day planning total" value={formatRupees(monthlySpend * 3)} note="A simple three-month budget estimate, before fees and taxes." />
              </div>
            </div>
          </div>
        ) : (
          <div className="grid gap-8 rounded-[2rem] border border-neutral-200 bg-white p-6 sm:p-10 lg:grid-cols-2 lg:gap-14 lg:p-14">
            <div>
              <p className="text-xs font-mono uppercase tracking-[0.2em] text-neutral-500">02 / Unit economics</p>
              <h2 className="mt-5 text-3xl font-medium tracking-tight sm:text-4xl">Know what your acquisition cost needs to work against.</h2>
              <p className="mt-4 leading-relaxed text-neutral-600">A simplified first-order model. Add shipping, discounts, repeat purchases, and operating costs separately for a fuller view.</p>
              <div className="mt-9 grid max-w-xl gap-4 sm:grid-cols-2">
                <NumberField id="average-order-value" label="Average order value" value={averageOrderValue} onChange={setAverageOrderValue} suffix="INR" />
                <NumberField id="gross-margin" label="Gross margin" value={grossMargin} onChange={setGrossMargin} min={0} max={100} step={1} suffix="%" />
                <div className="sm:col-span-2">
                  <NumberField id="target-roas" label="Target ROAS" value={targetRoas} onChange={setTargetRoas} min={0} step={0.1} suffix="×" />
                </div>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <ResultCard label="Break-even ROAS" value={grossMargin > 0 ? `${breakEvenRoas.toFixed(2)}×` : "—"} note="100 ÷ gross margin percentage" />
              <ResultCard label="Break-even CAC" value={formatRupees(breakEvenCac)} note="AOV × gross margin. Excludes fixed costs." />
              <ResultCard label="Target CAC" value={targetRoas > 0 ? formatRupees(targetCac) : "—"} note="Average order value ÷ target ROAS" />
              <ResultCard
                label="Gross profit after target ad cost"
                value={targetRoas > 0 ? formatRupees(contributionAfterAds) : "—"}
                note={targetRoas <= 0
                  ? "Enter a target ROAS to estimate contribution after ad cost."
                  : contributionAfterAds >= 0
                    ? "Positive before other variable and operating costs."
                    : "Target CAC is above first-order gross profit."}
              />
            </div>
          </div>
        )}

        <p className="mt-6 max-w-3xl text-xs leading-relaxed text-neutral-500">
          Estimates only; they are not financial advice or a guarantee of campaign results. Platform fees, taxes, fulfilment, discounts, refunds, and repeat purchases are not included unless entered.
        </p>
      </section>
    </main>
  );
}
