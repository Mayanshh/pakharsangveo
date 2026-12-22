"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ArrowRight, Menu, X } from "lucide-react";
import { useGSAP } from "@gsap/react";
import { gsap } from "@/lib/gsap";
import { SERVICES, type ServiceData } from "@/data/Services";
import { PRODUCTS, type DigitalProduct } from "@/data/Products";
import { CASE_STUDIES, type CaseStudy } from "@/data/CaseStudies";
import { useSiteContent } from "@/components/providers/SiteContentProvider";

interface SubItem {
  label: string;
  href: string;
}

interface FeaturedPreview {
  title: string;
  image: string;
  href: string;
}

interface NavItem {
  label: string;
  href: string;
  subItems?: SubItem[];
  featured?: FeaturedPreview[];
}

const defaultServices = Object.values(SERVICES);
const defaultProducts = PRODUCTS;
const defaultCaseStudies = CASE_STUDIES;

const DEFAULT_NAV_ITEMS: NavItem[] = [
  {
    label: "Resources",
    href: "/learn-performance-marketing",
    subItems: [
      { label: "Courses & Playbooks", href: "/learn" },
      { label: "Free Resources", href: "/learn/free-resources" },
      { label: "1:1 Sessions", href: "/one-on-one-session" },
      { label: "Marketing Calculators", href: "/marketing-calculators" },
      { label: "Month in a Nutshell", href: "/updates" },
      { label: "Blog", href: "/blog" },
    ],
    featured: [
      {
        title: "How A Catchy Line Started A Cultural Conversation",
        image: defaultProducts[0].previews[0].src,
        href: "/learn/free-resources",
      },
      {
        title: "Sharpest Moment Marketing Breakdown & Strategy",
        image: defaultProducts[0].previews[1].src,
        href: "/learn",
      },
    ],
  },
  {
    label: "Testimonials",
    href: "/testimonials",
  },
  {
    label: "Services",
    href: "/#services",
    subItems: [
      { label: "Branding", href: "/services/branding" },
      { label: "Web Design", href: "/services/web-design" },
      { label: "SEO", href: "/services/seo" },
      { label: "PPC", href: "/services/ppc" },
    ],
    featured: [
      {
        title: "Distinctive brands built with clarity.",
        image: defaultServices[0].heroImage,
        href: "/services/branding",
      },
      {
        title: "Sharpest Moment Marketing Breakdown & Strategy",
        image: defaultServices[1].heroImage,
        href: "/services/ppc",
      },
    ],
  },
  {
    label: "Work",
    href: "/case-studies",
    subItems: [{ label: "Case Studies", href: "/case-studies" }],
    featured: [
      {
        title: "Distinctive brands built with clarity.",
        image: defaultCaseStudies[0].heroImage,
        href: `/case-studies/${defaultCaseStudies[0].slug}`,
      },
      {
        title: "Sharpest Moment Marketing Breakdown & Strategy",
        image: defaultCaseStudies[1].heroImage,
        href: `/case-studies/${defaultCaseStudies[1].slug}`,
      },
    ],
  },
];

type NavbarProduct = Pick<DigitalProduct, "slug" | "title" | "heroImage" | "previews">;
type NavbarService = Pick<ServiceData, "slug" | "title" | "heroImage">;
type NavbarCaseStudy = Pick<CaseStudy, "slug" | "title" | "heroImage">;

async function fetchCollection<T>(slug: string): Promise<T[]> {
  const response = await fetch(`/api/${slug}?limit=100&depth=1`);
  if (!response.ok) {
    throw new Error(`Payload ${slug} collection returned ${response.status}`);
  }
  const payload = (await response.json()) as { docs?: T[] };
  return payload.docs ?? [];
}

export function Navbar() {
  const pathname = usePathname();
  const siteContent = useSiteContent();
  const navigationSettings = siteContent?.navigation;
  const configuredNavItems = useMemo(() => {
    const items = navigationSettings?.items
      ?.filter((item) => item.enabled !== false)
      .map((item): NavItem => {
        const isLearningMenu = ["learn", "resources"].includes(item.label.toLowerCase());
        const subItems = isLearningMenu
          ? [
              { label: "Courses & Playbooks", href: "/learn" },
              { label: "Free Resources", href: "/learn/free-resources" },
              { label: "1:1 Sessions", href: "/one-on-one-session" },
              { label: "Marketing Calculators", href: "/marketing-calculators" },
              { label: "Month in a Nutshell", href: "/updates" },
              { label: "Blog", href: "/blog" },
            ]
          : item.subItems?.map(({ label, href }) => ({
              label,
              href:
                item.label.toLowerCase() === "services" && href.startsWith("/#")
                  ? `/services/${href.slice(2)}`
                  : href,
            }));
        const featured = item.featured?.flatMap(({ title, image, href }) =>
          image ? [{ title, image, href }] : [],
        );

        return {
          label: isLearningMenu ? "Resources" : item.label,
          href: isLearningMenu ? "/learn-performance-marketing" : item.href,
          subItems: subItems?.length ? subItems : undefined,
          featured: featured?.length ? featured : undefined,
        };
      });

    return items?.length ? items : undefined;
  }, [navigationSettings?.items]);
  const [navItems, setNavItems] = useState<NavItem[]>(DEFAULT_NAV_ITEMS);
  const displayedNavItems = configuredNavItems ?? navItems;
  const contactLabel =
    !navigationSettings?.contactLabel ||
    navigationSettings.contactLabel === "Contact" ||
    navigationSettings.contactLabel === "Book a call"
      ? "Book a session"
      : navigationSettings.contactLabel;
  const contactHref =
    !navigationSettings?.contactHref ||
    navigationSettings.contactHref === "/contact" ||
    navigationSettings.contactHref === "/#contact" ||
    navigationSettings.contactHref === "#contact"
      ? "/one-on-one-session"
      : navigationSettings.contactHref;

  useEffect(() => {
    if (configuredNavItems) {
      setNavItems(configuredNavItems);
      return;
    }

    let cancelled = false;

    const fetchOrFallback = async <T,>(slug: string): Promise<T[] | null> => {
      try {
        return await fetchCollection<T>(slug);
      } catch (error) {
        console.error(`[CMS] Unable to load navbar ${slug}:`, error);
        return null;
      }
    };

    const loadNavbarContent = async () => {
      const [cmsServices, cmsProducts, cmsCaseStudies] = await Promise.all([
        fetchOrFallback<NavbarService>("services"),
        fetchOrFallback<NavbarProduct>("products"),
        fetchOrFallback<NavbarCaseStudy>("case-studies"),
      ]);
      if (cancelled) return;

      const services = cmsServices?.length ? cmsServices : defaultServices;
      const products = cmsProducts?.length ? cmsProducts : defaultProducts;
      const caseStudies = cmsCaseStudies?.length ? cmsCaseStudies : defaultCaseStudies;

      setNavItems(DEFAULT_NAV_ITEMS.map((item) => {
        if (item.label === "Resources" && cmsProducts?.length) {
          const featuredProducts = products.slice(0, 2).map((product) => ({
            title: product.title,
            image: product.previews?.[0]?.src ?? product.heroImage,
            href: `/learn/${product.slug}`,
          }));
          return {
            ...item,
            featured: featuredProducts.length ? featuredProducts : item.featured,
          };
        }
        if (item.label === "Services" && cmsServices?.length) {
          return {
            ...item,
            subItems: services.map((service) => ({ label: service.title, href: `/services/${service.slug}` })),
            featured: services.slice(0, 2).map((service) => ({
              title: service.title,
              image: service.heroImage,
              href: `/services/${service.slug}`,
            })),
          };
        }
        if (item.label === "Work" && cmsCaseStudies?.length) {
          return {
            ...item,
            featured: caseStudies.slice(0, 2).map((study) => ({
              title: study.title,
              image: study.heroImage,
              href: `/case-studies/${study.slug}`,
            })),
          };
        }
        return item;
      }));
    };

    void loadNavbarContent();
    return () => {
      cancelled = true;
    };
  }, [configuredNavItems]);

  /* ---------------- desktop ---------------- */
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastItemRef = useRef<NavItem | null>(null);

  /* ---------------- mobile / tablet ---------------- */
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState<string | null>(null);
  const mobileRef = useRef<HTMLDivElement>(null);
  const mobilePanelRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  const activeItemData = displayedNavItems.find((item) => item.label === activeDropdown);
  const hasOpenDesktopPanel = !!activeItemData?.subItems;

  if (activeItemData?.subItems) {
    lastItemRef.current = activeItemData;
  }
  const panelData = hasOpenDesktopPanel ? activeItemData : lastItemRef.current;

  const clearCloseTimeout = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  useGSAP(
    () => {
      if (!panelRef.current) return;

      if (hasOpenDesktopPanel) {
        gsap.to(panelRef.current, {
          height: "auto",
          opacity: 1,
          duration: 0.4,
          ease: "power3.out",
          overwrite: "auto",
        });
        gsap.fromTo(
          ".sub-item",
          { opacity: 0, y: -6 },
          {
            opacity: 1,
            y: 0,
            duration: 0.35,
            ease: "power3.out",
            stagger: 0.04,
            overwrite: "auto",
          }
        );
      } else {
        gsap.to(panelRef.current, {
          height: 0,
          opacity: 0,
          duration: 0.3,
          ease: "power3.inOut",
          overwrite: "auto",
        });
      }
    },
    { dependencies: [hasOpenDesktopPanel, activeDropdown], scope: navRef }
  );

  useGSAP(
    () => {
      const panel = mobilePanelRef.current;
      if (!panel) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (mobileOpen) {
        gsap.to(panel, {
          height: "auto",
          autoAlpha: 1,
          duration: reduce ? 0 : 0.4,
          ease: "power3.out",
          overwrite: "auto",
        });
        gsap.fromTo(
          ".m-item",
          { opacity: 0, y: -6 },
          {
            opacity: 1,
            y: 0,
            duration: reduce ? 0 : 0.35,
            ease: "power3.out",
            stagger: reduce ? 0 : 0.04,
            overwrite: "auto",
          }
        );
      } else {
        gsap.to(panel, {
          height: 0,
          autoAlpha: 0,
          duration: reduce ? 0 : 0.3,
          ease: "power3.inOut",
          overwrite: "auto",
        });
      }
    },
    { dependencies: [mobileOpen], scope: mobileRef }
  );

  useEffect(() => {
    setMobileOpen(false);
    setActiveDropdown(null);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;

    const startY = window.scrollY;

    const onPointerDown = (e: PointerEvent) => {
      if (mobileRef.current && !mobileRef.current.contains(e.target as Node)) {
        setMobileOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    const onScroll = () => {
      if (Math.abs(window.scrollY - startY) > 12) setMobileOpen(false);
    };
    const mq = window.matchMedia("(min-width: 1024px)");
    const onBreakpoint = (e: MediaQueryListEvent) => {
      if (e.matches) setMobileOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, { passive: true });
    mq.addEventListener("change", onBreakpoint);

    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll);
      mq.removeEventListener("change", onBreakpoint);
      clearCloseTimeout();
    };
  }, [mobileOpen]);

  const handleMouseEnter = (label: string, hasSubItems?: boolean) => {
    clearCloseTimeout();
    setActiveDropdown(hasSubItems ? label : null);
  };

  const handleMouseLeave = () => {
    clearCloseTimeout();
    timeoutRef.current = setTimeout(() => setActiveDropdown(null), 200);
  };

  const toggleMobile = () => {
    if (!mobileOpen) setMobileExpanded(null);
    setMobileOpen((prev) => !prev);
  };

  const closeMobile = () => setMobileOpen(false);

  return (
    <header className="fixed top-3 inset-x-0 z-50 w-full px-3 pointer-events-none sm:top-5 sm:px-6 lg:top-8 lg:px-14">
      <div className="mx-auto flex w-full max-w-[1800px] items-start justify-between gap-4">
        <Link
          href="/"
          aria-label="Pakharsangve Home"
          className="pointer-events-auto inline-flex items-center rounded-full bg-white/80 px-5 py-3 text-lg font-semibold tracking-tight text-zinc-900 shadow-2xl shadow-black/10 backdrop-blur-md transition-transform duration-200 hover:scale-[1.02] sm:px-6 sm:py-3.5 sm:text-xl"
        >
          Pakharsangve<span className="text-(--primary-clr)">.</span>
        </Link>

        {/* ============ Desktop / laptop navbar (lg and up) ============ */}
        <nav
          ref={navRef}
          aria-label="Primary"
          onMouseLeave={handleMouseLeave}
          onMouseEnter={clearCloseTimeout}
          className="pointer-events-auto hidden w-full max-w-3xl lg:block overflow-hidden bg-white/80 backdrop-blur-md text-zinc-900 rounded-[2.5rem] shadow-2xl shadow-black/10"
        >
        <div className="flex items-stretch w-full gap-2 p-2.5">
          {displayedNavItems.map((item) => {
            const isActive = activeDropdown === item.label;
            return (
              <div
                key={item.label}
                onMouseEnter={() => handleMouseEnter(item.label, !!item.subItems)}
                className="flex-1 min-w-0"
              >
                <Link
                  href={item.href}
                  onClick={() => setActiveDropdown(null)}
                  className={`group/btn relative flex w-full items-center justify-center overflow-hidden rounded-full px-4 py-3.5 text-sm font-medium transition-colors duration-200 ${
                    isActive
                      ? "bg-zinc-200/70 text-zinc-900"
                      : "text-zinc-600 hover:bg-zinc-200/50 hover:text-zinc-900"
                  }`}
                >
                  <span className="relative inline-block">
                    {item.label}

                    <span
                      aria-hidden
                      className={`pointer-events-none absolute left-full top-1/2 ml-2 -translate-y-1/2 transition-[transform,opacity] ${
                        isActive
                          ? "translate-x-0 opacity-100 duration-300 ease-out"
                          : "translate-x-12 opacity-0 duration-150 ease-in group-hover/btn:translate-x-0 group-hover/btn:opacity-100 group-hover/btn:duration-300 group-hover/btn:ease-out"
                      }`}
                    >
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-(--primary-clr) text-zinc-900">
                        <ArrowRight
                          className={`h-3 w-3 transition-transform duration-300 ease-out ${
                            isActive ? "rotate-90" : ""
                          }`}
                        />
                      </span>
                    </span>
                  </span>
                </Link>
              </div>
            );
          })}

          <div
            onMouseEnter={() => handleMouseEnter("contact", false)}
            className="flex-1 min-w-0"
          >
            <Link
              href={contactHref}
              onClick={() => setActiveDropdown(null)}
              className="flex w-full items-center justify-center rounded-full bg-(--primary-clr) hover:bg-black hover:text-(--primary-clr) px-4 py-3.5 text-sm font-medium text-zinc-900 shadow-sm transition-colors duration-200"
            >
              {contactLabel}
            </Link>
          </div>
        </div>

        <div
          ref={panelRef}
          style={{ height: 0, opacity: 0 }}
          aria-hidden={!hasOpenDesktopPanel}
          className="overflow-hidden bg-zinc-900/6"
        >
          <div className="border-t border-zinc-200/60 px-8 py-6">
            {panelData?.featured ? (
              <div className="grid grid-cols-12 gap-6 items-start">
                <ul className="col-span-4 flex flex-col gap-3.5 pt-1">
                  {panelData.subItems?.map((sub) => (
                    <li key={sub.label} className="sub-item">
                      <Link
                        href={sub.href}
                        onClick={() => setActiveDropdown(null)}
                        tabIndex={hasOpenDesktopPanel ? 0 : -1}
                        className="group/sub flex items-center gap-2 text-base font-medium text-zinc-800 transition-colors hover:text-zinc-950"
                      >
                        <ArrowRight className="h-3.5 w-3.5 text-zinc-500 transition-all group-hover/sub:translate-x-0.5 group-hover/sub:text-(--primary-clr)" />
                        <span>{sub.label}</span>
                      </Link>
                    </li>
                  ))}
                </ul>

                <div className="col-span-8 grid grid-cols-2 gap-4">
                  {panelData.featured.map((card) => (
                    <Link
                      key={card.title}
                      href={card.href}
                      onClick={() => setActiveDropdown(null)}
                      tabIndex={hasOpenDesktopPanel ? 0 : -1}
                      className="sub-item group/card flex flex-col gap-2"
                    >
                      <div className="relative aspect-16/10 w-full overflow-hidden rounded-2xl bg-zinc-200">
                        <Image
                          src={card.image}
                          alt={card.title}
                          fill
                          sizes="240px"
                          className="object-cover transition-transform duration-500 ease-out group-hover/card:scale-105"
                        />
                      </div>
                      <p className="text-xs font-medium leading-snug text-zinc-800 group-hover/card:text-black line-clamp-2">
                        {card.title}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            ) : (
              <ul className="flex flex-wrap items-center gap-x-8 gap-y-3">
                {panelData?.subItems?.map((sub) => (
                  <li key={sub.label} className="sub-item">
                    <Link
                      href={sub.href}
                      onClick={() => setActiveDropdown(null)}
                      tabIndex={hasOpenDesktopPanel ? 0 : -1}
                      className="group/sub flex items-center gap-2 text-sm text-zinc-700 transition-colors hover:text-zinc-950"
                    >
                      <ArrowRight className="h-3.5 w-3.5 text-zinc-500 transition-all group-hover/sub:translate-x-0.5 group-hover/sub:text-(--primary-clr)" />
                      <span>{sub.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </nav>

      {/* ============ Mobile / tablet menu (below lg) ============ */}
      <div ref={mobileRef} className="lg:hidden flex flex-col items-end gap-2">
        <div className="flex items-center gap-2">
        <button
          ref={menuButtonRef}
          type="button"
          onClick={toggleMobile}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          aria-controls="mobile-menu"
          className="pointer-events-auto flex h-12 w-12 items-center justify-center rounded-full bg-white/80 backdrop-blur-md text-zinc-900 shadow-2xl shadow-black/10 transition-transform duration-200 active:scale-95"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
        </div>

        <div
          id="mobile-menu"
          ref={mobilePanelRef}
          style={{ height: 0, opacity: 0, visibility: "hidden" }}
          aria-hidden={!mobileOpen}
          className="pointer-events-auto w-full sm:max-w-sm max-h-[calc(100dvh-5.5rem)] overflow-y-auto overscroll-contain rounded-4xl bg-white/95 backdrop-blur-md text-zinc-900 shadow-2xl shadow-black/10"
        >
          <div className="p-2.5">
            <ul className="flex flex-col">
              {displayedNavItems.map((item) => {
                const hasSub = !!item.subItems;
                const isExpanded = mobileExpanded === item.label;
                return (
                  <li key={item.label} className="m-item">
                    <div className="flex items-center">
                      <Link
                        href={item.href}
                        onClick={closeMobile}
                        className="flex-1 min-w-0 rounded-full px-5 py-3.5 text-base font-medium text-zinc-700 transition-colors duration-200 active:bg-zinc-200/60"
                      >
                        {item.label}
                      </Link>

                      {hasSub && (
                        <button
                          type="button"
                          aria-label={`${isExpanded ? "Collapse" : "Expand"} ${item.label} links`}
                          aria-expanded={isExpanded}
                          onClick={() =>
                            setMobileExpanded(isExpanded ? null : item.label)
                          }
                          className="mr-1.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors duration-200 active:bg-zinc-200/60"
                        >
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-(--primary-clr) text-zinc-900">
                            <ArrowRight
                              className={`h-3 w-3 transition-transform duration-300 ease-out ${
                                isExpanded ? "rotate-90" : ""
                              }`}
                            />
                          </span>
                        </button>
                      )}
                    </div>

                    {hasSub && (
                      <div
                        className={`grid transition-[grid-template-rows] duration-300 ease-out ${
                          isExpanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                        }`}
                      >
                        <div
                          aria-hidden={!isExpanded}
                          className="min-h-0 overflow-hidden"
                        >
                          <ul className="flex flex-col">
                            {item.subItems!.map((sub) => (
                              <li key={sub.label}>
                                <Link
                                  href={sub.href}
                                  onClick={closeMobile}
                                  tabIndex={isExpanded ? 0 : -1}
                                  className="flex items-center gap-2 rounded-full py-2.5 pl-9 pr-5 text-sm text-zinc-600 transition-colors active:bg-zinc-200/60 active:text-zinc-950"
                                >
                                  <ArrowRight className="h-3.5 w-3.5 text-zinc-500" />
                                  <span>{sub.label}</span>
                                </Link>
                              </li>
                            ))}
                          </ul>

                          {item.featured && item.featured.length > 0 && (
                            <div className="grid grid-cols-2 gap-2.5 px-4 pt-2 pb-3">
                              {item.featured.map((card) => (
                                <Link
                                  key={card.title}
                                  href={card.href}
                                  onClick={closeMobile}
                                  tabIndex={isExpanded ? 0 : -1}
                                  className="group/mcard flex flex-col gap-1.5 rounded-2xl bg-zinc-100/80 p-2 transition-colors active:bg-zinc-200/70"
                                >
                                  <div className="relative aspect-16/10 w-full overflow-hidden rounded-xl bg-zinc-200">
                                    <Image
                                      src={card.image}
                                      alt={card.title}
                                      fill
                                      sizes="(max-width: 640px) 45vw, 180px"
                                      className="object-cover"
                                    />
                                  </div>
                                  <p className="text-[11px] font-medium leading-snug text-zinc-800 line-clamp-2">
                                    {card.title}
                                  </p>
                                </Link>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>

            <Link
              href={contactHref}
              onClick={closeMobile}
              className="m-item mt-2 flex w-full items-center justify-center rounded-full bg-(--primary-clr) px-4 py-3.5 text-sm font-medium text-zinc-900 shadow-sm transition-colors duration-200 active:bg-black active:text-(--primary-clr)"
            >
              {contactLabel}
            </Link>
          </div>
        </div>
      </div>
      </div>
    </header>
  );
}