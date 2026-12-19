import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function LearnSection() {
  return (
    <section className="w-full bg-[#121212] px-5 py-16 text-white sm:px-12 sm:py-24 lg:px-20">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl">
          <p className="mb-5 text-xs font-mono uppercase tracking-[0.24em] text-lime-300">
            Learn
          </p>
          <h2 className="text-4xl font-medium leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
            Make your next marketing decision a sharper one.
          </h2>
        </div>
        <Link
          href="/learn-performance-marketing"
          className="group inline-flex w-fit items-center gap-4 rounded-full bg-lime-300 px-6 py-4 text-sm font-semibold text-neutral-950 transition-colors hover:bg-white"
        >
          Start here
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-950 text-lime-300 transition-transform group-hover:translate-x-1">
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </span>
        </Link>
      </div>
    </section>
  );
}
