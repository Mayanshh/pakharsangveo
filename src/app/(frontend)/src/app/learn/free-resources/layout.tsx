import type { Metadata } from "next";
import { getPageMetadata } from "@/lib/cms";

export async function generateMetadata(): Promise<Metadata> {
  return getPageMetadata(
    "freeResources",
    "Free Resources",
    "Free guides, templates, and resources.",
  );
}

export default function FreeResourcesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
