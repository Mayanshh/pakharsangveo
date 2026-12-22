"use client";

import Marquee, { MarqueeItem } from "@/components/ui/Marquee";
import { useSiteContent } from "@/components/providers/SiteContentProvider";

const CLIENT_LOGOS: MarqueeItem[] = [
  {
    id: "leonardo",
    name: "Leonardo Hotels",
    content: (
      <div className="flex flex-col items-center leading-none text-neutral-900">
        <span className="text-lg sm:text-xl font-medium tracking-[0.22em] uppercase">
          LEONARDO
        </span>
        <span className="mt-1 font-serif italic text-base sm:text-lg tracking-wide text-neutral-700">
          Hotels
        </span>
      </div>
    ),
  },
  {
    id: "hitachi",
    name: "Hitachi",
    content: (
      <span className="text-xl sm:text-2xl font-black tracking-[0.12em] uppercase text-black">
        HITACHI
      </span>
    ),
  },
  {
    id: "haines-watts",
    name: "Haines Watts",
    content: (
      <span className="text-lg sm:text-xl font-bold tracking-tight text-black">
        Haines<span className="font-extrabold ml-0.5">Watts</span>
      </span>
    ),
  },
  {
    id: "vislink",
    name: "Vislink",
    content: (
      <div className="flex items-center gap-2.5 text-black">
        <svg
          className="h-6 w-6 sm:h-7 sm:w-7"
          viewBox="0 0 32 28"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
        >
          <path d="M2 3L16 25L30 3" />
          <path d="M9 3L16 14L23 3" />
        </svg>
        <span className="text-lg sm:text-xl font-semibold tracking-[0.18em] uppercase">
          VISLINK
        </span>
      </div>
    ),
  },
  {
    id: "applied-nutrition",
    name: "Applied Nutrition",
    content: (
      <div className="flex flex-col leading-[0.9] font-black uppercase tracking-tighter text-black text-base sm:text-lg">
        <span>APPLIED</span>
        <span>NUTRITION</span>
      </div>
    ),
  },
  {
    id: "global",
    name: "Global",
    content: (
      <span className="text-xl sm:text-2xl font-extrabold tracking-[0.08em] uppercase text-black">
        GLOBAL
      </span>
    ),
  },
];


const DEFAULT_DISCIPLINES = [
  "Performance Marketing",
  "D2C & E-Commerce",
  "Brand Strategy & Identity",
  "Web Design & CRO",
  "B2B SaaS Growth",
  "Paid Social & Search",
  "Technical SEO",
  "Creative Systems",
];

export function ClientLogosMarquee() {
  const content = useSiteContent()?.portraitHero;
  const clientLogos = content?.clientLogos?.map((logo, index): MarqueeItem => ({
    id: logo.id ?? `client-${index}`,
    name: logo.name,
    content: logo.logoUrl ? (
      <img
        src={logo.logoUrl}
        alt={logo.name}
        className="max-h-8 max-w-36 object-contain"
      />
    ) : (
      <span className="text-xl sm:text-2xl font-semibold tracking-[0.12em] uppercase text-black">
        {logo.name}
      </span>
    ),
  }));
  const marqueeItems = clientLogos?.length ? clientLogos : CLIENT_LOGOS;

  const configuredDisciplines = content?.disciplinesMarquee
    ?.map((d) => d.label?.trim())
    .filter((label): label is string => Boolean(label));
  const disciplineLabels = configuredDisciplines?.length
    ? configuredDisciplines
    : DEFAULT_DISCIPLINES;

  const disciplineItems: MarqueeItem[] = disciplineLabels.map((label, index) => ({
    id: `discipline-${index}`,
    name: label,
    content: (
      <span className="inline-flex items-center gap-3 text-[11px] sm:text-xs font-mono font-medium uppercase tracking-[0.2em] text-neutral-600 whitespace-nowrap">
        <span className="h-1.5 w-1.5 rounded-full bg-(--primary-clr)" aria-hidden="true" />
        {label}
      </span>
    ),
  }));

  return (
    <div className="w-full overflow-hidden bg-(--bg)">
      <Marquee
        items={marqueeItems}
        speed={24}
        direction="left"
        slowOnHover={true}
        fadeEdges={true}
      />
      <Marquee
        items={disciplineItems}
        speed={30}
        direction="right"
        slowOnHover={true}
        fadeEdges={true}
        ariaLabel="Brand collections and disciplines"
        gapClassName="gap-8 sm:gap-12 lg:gap-14"
        paddingRightClassName="pr-8 sm:pr-12 lg:pr-14"
        surfaceClassName="bg-neutral-50/95 py-3 sm:py-3.5 border-b border-neutral-200/80"
      />
    </div>
  );
}

export default function PortraitHeroSlide() {
  const content = useSiteContent()?.portraitHero;

  return (
    <section id="portrait-hero" className="relative w-full h-full min-h-dvh flex flex-col justify-between p-6 sm:p-10 lg:p-14 pt-24 pb-16 sm:pt-28 sm:pb-20 lg:pb-24 bg-neutral-950 text-white select-none overflow-hidden">
      <img
        src={content?.portraitImage ?? "/images/portrait.jpg"}
        alt="Pakharsangve Portrait"
        className="absolute inset-0 w-full h-full object-cover object-[50%_10%]"
      />

      <div
        className="absolute inset-0 bg-linear-to-t from-black/85 via-black/35 to-black/20 pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative z-10 flex items-center justify-between pt-8 lg:pt-6" />

      <div className="relative z-10 max-w-2xl mt-auto">
        <h2 className="text-3xl sm:text-5xl lg:text-6xl font-bold uppercase tracking-tight leading-[0.95] text-white">
          {content?.headlineStart ?? "I run your ads like i own "}
          <span className="text-lime-300">{content?.ownershipPercent ?? "50%"}</span>{content?.headlineEnd ?? " of your business."}
        </h2>
        <p className="mt-3 sm:mt-4 text-sm sm:text-base lg:text-lg text-neutral-200 max-w-xl leading-snug">
          {content?.description ?? "Indian born, globally trusted built with a world class team focused on measurable revenue and bottom line profit."}
        </p>

        <div className="mt-5 sm:mt-6 flex flex-wrap items-center gap-3">
          <a
            href={`mailto:${content?.email ?? "hello@pakharsangve.com"}`}
            className="px-6 py-3 rounded-full bg-lime-300 text-black font-semibold text-xs sm:text-sm tracking-tight hover:scale-[1.03] transition-transform duration-200 shadow-[0_0_35px_rgba(190,242,100,0.35)]"
          >
            {content?.email ?? "hello@pakharsangve.com"}
          </a>
          <a
            href={content?.ctaHref ?? "/#contact"}
            className="px-6 py-3 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/15 text-white font-medium text-xs sm:text-sm transition-colors duration-200 cursor-pointer"
          >
            {content?.ctaLabel ?? "View Editorial Hero"} &nbsp; →
          </a>
        </div>
      </div>
    </section>
  );
}