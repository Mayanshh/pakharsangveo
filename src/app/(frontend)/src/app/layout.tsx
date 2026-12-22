import type { Metadata } from "next";
import { Plus_Jakarta_Sans , Inter } from "next/font/google";
import { SmoothScrollProvider } from "@/components/motion/SmoothScrollProvider";
import "./globals.css";
import { Navbar } from "@/components/ui/Navbar";
import FooterSection from "@/components/sections/FooterSection";
import PageDynamicSlot from "@/components/sections/PageDynamicSlot";
import SmoothHashNavigator from "@/components/motion/SmoothHashNavigator";
import { SiteContentProvider } from "@/components/providers/SiteContentProvider";
import { getPageMetadata, getSiteSettings } from "@/lib/cms";

export const dynamic = "force-dynamic";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  return getPageMetadata(
    "home",
    "Pakharsangve — Creative Studio",
    "Awwwards-grade animated digital experience",
  );
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const siteSettings = await getSiteSettings();

  return (
    <html lang="en" className={`${plusJakartaSans.variable} ${inter.variable}`}>
      <body className="bg-[#0a0a0a] text-zinc-100 antialiased selection:bg-white selection:text-black">
        <SiteContentProvider settings={siteSettings}>
          <SmoothHashNavigator
            headerOffset={32}
            duration={1.2}
            ease="power4.inOut"
            highlightTarget={true}
            routeTransitionVeil={true}
          />
          <SmoothScrollProvider>
            <Navbar />
            {children}
            <PageDynamicSlot />
            <FooterSection />
          </SmoothScrollProvider>
        </SiteContentProvider>
      </body>
    </html>
  );
}