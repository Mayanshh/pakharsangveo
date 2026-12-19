import type { Metadata } from "next";
import BlogIndexView from "@/components/sections/hero-slides/BlogIndexView";
import { getBlogs, getPageMetadata } from "@/lib/cms";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return getPageMetadata(
    "blogIndex",
    "Journal | Pakharsangave",
    "Notes on ads, branding, SEO and growth from the work we do every day.",
  );
}

export default async function BlogPage() {
  const posts = await getBlogs();
  return <BlogIndexView posts={posts} />;
}