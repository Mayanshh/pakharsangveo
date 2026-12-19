import type { Metadata } from "next";
import { getPageMetadata } from "@/lib/cms";

export async function generateMetadata(): Promise<Metadata> {
  return getPageMetadata(
    "products",
    "Courses & Playbooks",
    "Performance marketing courses and practical playbooks.",
  );
}

export default function LearnLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
