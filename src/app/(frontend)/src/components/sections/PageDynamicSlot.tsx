"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

interface DynamicPageData {
  routePath: string;
  enabled?: boolean;
  sections?: Array<{
    sectionKey: string;
    heading: string;
    body?: string;
    layout?: "default" | "dark" | "lime" | "split";
    enabled?: boolean;
  }>;
  faqEnabled?: boolean;
  faqHeading?: string;
  faqs?: Array<{ question: string; answer: string }>;
  customCodeEnabled?: boolean;
  customCode?: string;
}

export default function PageDynamicSlot() {
  const pathname = usePathname() || "/";
  const [pageData, setPageData] = useState<DynamicPageData | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/pages?where[routePath][equals]=${encodeURIComponent(pathname)}&limit=1`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`CMS returned ${res.status}`))))
      .then((payload: { docs?: DynamicPageData[] }) => {
        if (cancelled) return;
        const doc = payload.docs?.[0] ?? null;
        setPageData(doc && doc.enabled !== false ? doc : null);
        setOpenFaq(0);
      })
      .catch(() => {
        if (!cancelled) setPageData(null);
      });

    return () => {
      cancelled = true;
    };
  }, [pathname]);

  if (!pageData) return null;

  const activeSections = (pageData.sections ?? []).filter((s) => s.enabled !== false);
  const showFaqs = pageData.faqEnabled !== false && (pageData.faqs?.length ?? 0) > 0;
  const showCustomCode = Boolean(pageData.customCodeEnabled && pageData.customCode?.trim());

  if (!activeSections.length && !showFaqs && !showCustomCode) return null;

  return (
    <>
      {showCustomCode && (
        <div
          data-custom-ai-page={pageData.routePath}
          dangerouslySetInnerHTML={{ __html: pageData.customCode! }}
        />
      )}

      {activeSections.map((sec, idx) => {
        const isDark = sec.layout === "dark";
        const isLime = sec.layout === "lime";
        const isSplit = sec.layout === "split";
        return (
          <section
            key={`${sec.sectionKey}-${idx}`}
            className={`w-full px-5 py-16 sm:px-12 sm:py-24 lg:px-20 ${
              isDark
                ? "bg-[#121212] text-white"
                : isLime
                  ? "bg-lime-300 text-neutral-950"
                  : "bg-(--bg) text-neutral-950"
            }`}
          >
            <div
              className={`mx-auto max-w-7xl ${
                isSplit ? "grid gap-8 lg:grid-cols-12 lg:items-start" : "space-y-4"
              }`}
            >
              <h2
                className={`text-3xl font-medium tracking-tight sm:text-5xl ${
                  isSplit ? "lg:col-span-5" : ""
                } ${isDark ? "text-lime-300" : ""}`}
              >
                {sec.heading}
              </h2>
              {sec.body && (
                <p
                  className={`text-base leading-relaxed sm:text-lg ${
                    isSplit ? "lg:col-span-7" : "max-w-3xl"
                  } ${isDark ? "text-neutral-300" : "text-neutral-700"}`}
                >
                  {sec.body}
                </p>
              )}
            </div>
          </section>
        );
      })}

      {showFaqs && (
        <section
          aria-label={pageData.faqHeading || "Frequently Asked Questions"}
          className="w-full bg-(--bg) px-5 py-16 text-neutral-900 sm:px-12 sm:py-24 lg:px-20"
        >
          <div className="mx-auto max-w-5xl">
            <h2 className="mb-10 text-3xl font-normal tracking-tight sm:text-5xl">
              {pageData.faqHeading || "Frequently Asked Questions"}
            </h2>
            <div className="flex flex-col gap-3">
              {pageData.faqs!.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={`${faq.question}-${idx}`}
                    className="rounded-2xl border border-neutral-300 bg-white overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 p-5 text-left sm:p-7 cursor-pointer"
                    >
                      <span className="text-base font-medium text-neutral-900 sm:text-lg">
                        {faq.question}
                      </span>
                      <span
                        className={`text-2xl transition-transform duration-300 shrink-0 ${
                          isOpen ? "rotate-45" : ""
                        }`}
                      >
                        +
                      </span>
                    </button>
                    {isOpen && (
                      <p className="border-t border-neutral-100 px-5 pb-6 pt-3 text-sm leading-relaxed text-neutral-600 sm:px-7 sm:text-base">
                        {faq.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
