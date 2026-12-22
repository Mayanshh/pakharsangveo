"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import CapsuleButton from "@/components/ui/Button";
import { getProductPriceInRupees, PRODUCTS, type DigitalProduct } from "@/data/Products";
import { FloatingVideo } from "@/components/ui/FloatingVideo";
import { useSiteContent } from "@/components/providers/SiteContentProvider";

type LearningTrack = "Courses" | "Playbooks";

export default function LearnProductsPage() {
  const copy = useSiteContent()?.pageCopy?.productsIndex;
  const [activeTrack, setActiveTrack] = useState<LearningTrack>("Courses");
  const [products, setProducts] = useState<DigitalProduct[]>(PRODUCTS);

  useEffect(() => {
    fetch("/api/products?limit=100&depth=1&sort=sortOrder")
      .then((response) => response.ok ? response.json() : Promise.reject(new Error(`CMS returned ${response.status}`)))
      .then((payload: { docs?: Array<Record<string, unknown>> }) => {
        if (!payload.docs?.length) return;
        setProducts(payload.docs.map((doc) => ({
          ...(doc as unknown as DigitalProduct),
          category: doc.category === "Guides" ? "Playbooks" : doc.category as DigitalProduct["category"],
          highlights: ((doc.highlights as Array<{ text: string }> | undefined) ?? []).map((item) => item.text),
          outcomes: ((doc.outcomes as Array<{ text: string }> | undefined) ?? []).map((item) => item.text),
          deliverables: (doc.deliverables as DigitalProduct["deliverables"]) ?? [],
          curriculum: ((doc.curriculum as Array<Record<string, unknown>> | undefined) ?? []).map((item) => ({
            ...(item as unknown as DigitalProduct["curriculum"][number]),
            topics: ((item.topics as Array<{ text: string }> | undefined) ?? []).map((topic) => topic.text),
          })),
          previews: (doc.previews as DigitalProduct["previews"]) ?? [],
          faqs: (doc.faqs as DigitalProduct["faqs"]) ?? [],
        })));
      })
      .catch((error) => console.error("[CMS] Unable to load products:", error));
  }, []);

  const filteredProducts = useMemo(
    () => products.filter((product) =>
      activeTrack === "Courses"
        ? product.category === "Courses" && (getProductPriceInRupees(product.price) ?? 0) >= 2000
        : (product.category === "Playbooks" || product.category === "Guides") &&
          (getProductPriceInRupees(product.price) ?? 0) >= 99 &&
          (getProductPriceInRupees(product.price) ?? 1000) <= 999,
    ),
    [activeTrack, products],
  );
  const featuredProduct = filteredProducts.find((product) => product.featured) ?? filteredProducts[0];
  const showFeatured = Boolean(featuredProduct);

  return (
    <main className="min-h-screen w-full max-lg:overflow-x-clip bg-(--bg) text-neutral-900 selection:bg-lime-300 selection:text-black">
            <FloatingVideo
              src="/videos/p3.mp4"
              poster="/images/img1.jpg"
              title="Watch our story"
              position="bottom-left"
            />
      <div className="max-w-7xl mx-auto px-5 sm:px-12 lg:px-20 pt-24 sm:pt-32 pb-16 sm:pb-24 flex flex-col gap-10 sm:gap-18 lg:gap-18">
        {/* 1. EDITORIAL HEADER */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 lg:gap-8">
          <div className="flex flex-col gap-4 max-w-3xl min-w-0">
            <Link
              href="/learn-performance-marketing"
              className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.22em] text-neutral-500 hover:text-black transition-colors w-fit"
            >
              ← {copy?.backLinkLabel ?? "Back to Home"}
            </Link>
            <h1 className="text-5xl mt-5 sm:text-7xl lg:text-[6.5rem] text-(--primary-clr) font-bold tracking-tight leading-[0.95] lg:leading-[0.85] break-words">
              {copy?.heading === "Learn & Resources"
                ? "Courses & Playbooks"
                : copy?.heading ?? "Courses & Playbooks"}
            </h1>
          </div>

          <p className="text-base sm:text-lg text-neutral-600 max-w-md leading-relaxed">
            {            copy?.description && !copy.description.includes("commercial engineering")
              ? copy.description
              :
              "Build practical performance marketing skills with structured courses and focused Pro Playbooks."}
          </p>
        </header>

        {/* 2. FEATURED FLAGSHIP SPOTLIGHT */}
        {showFeatured && (
          <Link
            href={`/learn/${featuredProduct.slug}`}
            className="group grid grid-cols-1 lg:grid-cols-12 rounded-4xl bg-[#121212] text-white border border-neutral-800 hover:border-neutral-600 overflow-hidden shadow-2xl transition-all duration-500"
          >
            <div className="relative lg:col-span-6 aspect-16/10 lg:aspect-auto min-h-56 sm:min-h-96 lg:min-h-96 bg-neutral-950 overflow-hidden">
              <Image
                src={featuredProduct.heroImage}
                alt={featuredProduct.title}
                fill
                priority
                sizes="(max-width: 1023px) 100vw, 50vw"
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
              {featuredProduct.badge && (
                <span className="absolute top-3 left-3 sm:top-4 sm:left-4 px-3.5 py-2 lg:px-4.5 lg:py-3 rounded-full text-[11px] sm:text-xs font-semibold uppercase tracking-wider bg-lime-300/70 backdrop-blur-md text-neutral-950 shadow-md">
                  {featuredProduct.badge}
                </span>
              )}
            </div>

            <div className="lg:col-span-6 min-w-0 p-6 sm:p-10 lg:p-12 flex flex-col justify-between gap-8">
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono uppercase tracking-widest text-neutral-400">
                  <span className="text-lime-300">{featuredProduct.category}</span>
                  <span>•</span>
                  <span>{featuredProduct.deliveryFormat}</span>
                </div>

                <h2 className="text-2xl sm:text-4xl lg:text-[2.6rem] font-normal tracking-tight leading-tight text-white break-words">
                  {featuredProduct.title}
                </h2>

                <p className="text-neutral-300 text-base sm:text-lg leading-relaxed">
                  {featuredProduct.subtitle}
                </p>

                <ul className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm text-neutral-300">
                  {featuredProduct.highlights.slice(0, 4).map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-lime-300 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-6 border-t border-neutral-800 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl sm:text-4xl font-semibold tracking-tight text-white">
                    {featuredProduct.price}
                  </span>
                  {featuredProduct.originalPrice && (
                    <span className="text-base text-neutral-500 line-through">
                      {featuredProduct.originalPrice}
                    </span>
                  )}
                </div>

                <span className="inline-flex items-center justify-center max-sm:w-full gap-2 px-6 py-4 lg:py-5 rounded-full hover:bg-lime-400 bg-lime-300 text-neutral-950 text-xs font-semibold uppercase tracking-widest transition-transform duration-300 group-hover:translate-x-1">
                  {copy?.featuredCtaLabel ?? "Inspect Resource"} →
                </span>
              </div>
            </div>
          </Link>
        )}

        {/* 3. COURSE / PLAYBOOK SWITCH */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 lg:gap-y-4 border-y border-neutral-200 py-4 sm:py-5">
          <div
            role="tablist"
            aria-label="Learning catalog"
            className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-white p-1"
          >
            {(["Courses", "Playbooks"] as const).map((track) => {
              const isSelected = activeTrack === track;
              return (
                <button
                  key={track}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTrack(track)}
                  className={`rounded-full px-5 py-2.5 text-xs font-medium transition-colors duration-200 sm:text-sm ${
                    isSelected
                      ? "bg-[#121212] text-lime-300 shadow-sm"
                      : "text-neutral-600 hover:text-neutral-950"
                  }`}
                >
                  {track === "Playbooks" ? "Pro Playbooks" : track}
                </button>
              );
            })}
          </div>

          <span className="text-xs font-mono uppercase tracking-widest text-neutral-500">
            {activeTrack === "Courses" ? "From ₹2,000" : "₹99–₹999"}
          </span>
        </div>

        {/* 4. PRODUCTS GRID */}
        <section
          aria-label="Digital products catalog"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8"
        >
          {filteredProducts.map((product, idx) => (
            <Link
              key={product.slug}
              href={`/learn/${product.slug}`}
              className="group min-w-0 rounded-4xl bg-white border border-neutral-200/90 hover:border-neutral-400 overflow-hidden flex flex-col justify-between transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl"
            >
              <div>
                {/* Image Header */}
                <div className="relative w-full aspect-16/10 bg-neutral-950 overflow-hidden">
                  <Image
                    src={product.heroImage}
                    alt={product.title}
                    fill
                    priority={!showFeatured && idx < 3}
                    sizes="(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 33vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="absolute top-3 left-3 right-3 sm:top-3.5 sm:left-3.5 sm:right-3.5 flex items-center justify-between gap-2">
                    <span className="px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-full text-[11px] font-mono uppercase tracking-wider bg-white/60 text-black backdrop-blur-md">
                      {product.category}
                    </span>
                    {product.badge && (
                      <span className="px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-lime-300/60 backdrop-blur-md text-neutral-950">
                        {product.badge}
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Copy */}
                <div className="p-5 sm:p-7 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3 text-xs font-mono text-neutral-500">
                    <span>{product.level}</span>
                    <span>{product.durationOrSize}</span>
                  </div>

                  <h2 className="text-xl sm:text-2xl font-medium text-neutral-950 tracking-tight leading-snug break-words">
                    {product.title}
                  </h2>

                  <p className="text-sm text-neutral-600 leading-relaxed line-clamp-3">
                    {product.subtitle}
                  </p>
                </div>
              </div>

              {/* Card Price Footer */}
              <div className="px-5 sm:px-7 pb-5 sm:pb-7 pt-4 border-t border-neutral-100 flex items-center justify-between gap-4">
                <div className="flex items-baseline gap-2.5">
                  <span className="text-2xl font-semibold tracking-tight text-neutral-950">
                    {product.price}
                  </span>
                  {product.originalPrice && (
                    <span className="text-xs text-neutral-400 line-through">
                      {product.originalPrice}
                    </span>
                  )}
                </div>

                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-neutral-900 group-hover:underline">
                  {copy?.detailsCtaLabel ?? "View Details"}
                  <span className="transition-transform duration-300 group-hover:translate-x-1">
                    →
                  </span>
                </span>
              </div>
            </Link>
          ))}
        </section>
      </div>

      {/* 5. SESSION LINK */}
      <section className="py-16 sm:py-24 px-5 sm:px-12 lg:px-20 bg-(--bg) text-neutral-800 text-left rounded-t-[3rem] lg:rounded-t-[4rem]">
        <div className="max-w-8xl flex flex-col items-start gap-6">
          <span className="text-xs font-mono uppercase tracking-[0.25em] text-(--primary-clr)">
            {copy?.bannerEyebrow ?? "Tailored Guidance"}
          </span>
          <h2 className="text-4xl uppercase lg:mt-8 max-w-4xl sm:text-6xl lg:text-7xl font-semibold tracking-tight leading-none break-words">
            {copy?.bannerHeading ??
              "Want a clearer next step for your marketing?"}
          </h2>
          <div className="flex flex-col items-start gap-6 w-full lg:flex-row lg:items-center lg:justify-between lg:gap-0 lg:w-6xl lg:mt-12">
            <p className="text-base sm:text-lg text-left text-neutral-700 max-w-xl">
              {copy?.bannerDescription ??
                "Talk through your campaigns, unit economics, or growth priorities in a focused 1:1 session with Anand."}
            </p>
            <div>
              <CapsuleButton
                text={copy?.bannerButtonLabel ?? "Explore 1:1 Sessions"}
                href={copy?.bannerButtonHref ?? "/one-on-one-session"}
              />
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
