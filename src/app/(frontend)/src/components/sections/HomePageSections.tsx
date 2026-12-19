"use client";

import { Fragment, type ReactNode } from "react";
import type { SiteSetting } from "../../../../../payload-types";
import { useSiteContent } from "@/components/providers/SiteContentProvider";
import About from "@/components/sections/About";
import LearnSection from "@/components/sections/LearnSection";
import FaqSection from "@/components/sections/FaqSection";
import FloatingTextSection from "@/components/sections/FloatingTextSection";
import Hero from "@/components/sections/Hero";
import PortraitHeroSlide from "@/components/sections/PortraitHero";
import ResultsShowcaseSection from "@/components/sections/ResultsShowcaseSection";
import ServiceSection from "@/components/sections/ServicesSection";
import WhatsHappeningSection from "@/components/sections/WhatsHappeningSection";
import { FloatingVideo } from "@/components/ui/FloatingVideo";

type HomepageSection = NonNullable<SiteSetting["homepageSections"]>[number]["section"];

const DEFAULT_SECTION_ORDER: HomepageSection[] = [
  "hero",
  "portraitHero",
  "floatingVideo",
  "about",
  "learning",
  "services",
  "marquee",
  "updates",
  "results",
  "faqs",
];

export default function HomePageSections() {
  const homepageSections = useSiteContent()?.homepageSections;
  const configuredSectionNames = new Set(
    homepageSections?.map((item) => item.section) ?? [],
  );
  const configuredSections = homepageSections?.length
    ? [...homepageSections]
    : DEFAULT_SECTION_ORDER.map((section) => ({ section, enabled: true }));
  if (homepageSections?.length && !configuredSectionNames.has("learning")) {
    const aboutIndex = configuredSections.findIndex((item) => item.section === "about");
    configuredSections.splice(aboutIndex + 1, 0, { section: "learning", enabled: true });
  }
  if (homepageSections?.length) {
    configuredSections.push(
      ...DEFAULT_SECTION_ORDER
        .filter((section) => !configuredSectionNames.has(section) && section !== "learning")
        .map((section) => ({ section, enabled: true })),
    );
  }

  const sections: Record<HomepageSection, ReactNode> = {
    hero: <Hero />,
    portraitHero: <PortraitHeroSlide />,
    floatingVideo: (
      <FloatingVideo
        src="/videos/p3.mp4"
        poster="/images/img1.jpg"
        title="Watch our story"
        position="bottom-right"
      />
    ),
    about: <About />,
    learning: <LearnSection />,
    services: <ServiceSection />,
    marquee: (
      <FloatingTextSection
        marqueeText="Decade of experience • Global impact • Trusted scale •"
        marqueeConfig={{
          pixelsPerSecond: 220,
          direction: "left",
          gap: "1rem",
        }}
      />
    ),
    updates: <WhatsHappeningSection />,
    results: <ResultsShowcaseSection />,
    faqs: <FaqSection />,
  };

  const seen = new Set<HomepageSection>();
  const visibleSections = configuredSections.filter((item) => {
    if (item.enabled === false || seen.has(item.section)) return false;
    seen.add(item.section);
    return true;
  });

  return (
    <main className="relative min-h-screen bg-(--bg) flex flex-col items-center justify-center overflow-x-hidden">
      {visibleSections.map((item) => (
        <Fragment key={item.section}>
          {sections[item.section]}
        </Fragment>
      ))}
    </main>
  );
}
