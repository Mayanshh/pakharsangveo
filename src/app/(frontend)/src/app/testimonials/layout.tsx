import type { Metadata } from "next";
import { getPageMetadata } from "@/lib/cms";

export async function generateMetadata(): Promise<Metadata> {
  return getPageMetadata(
    "testimonials",
    "Proof in Practice",
    "Client outcomes and testimonials.",
  );
}

export default function TestimonialsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
