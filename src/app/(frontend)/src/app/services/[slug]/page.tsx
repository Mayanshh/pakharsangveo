import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ServiceDetailView from "@/components/sections/ServiceDetailView";
import { getPageMetadata, getServices } from "@/lib/cms";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const service = (await getServices()).find((item) => item.slug === slug);
  if (!service) return {};
  return getPageMetadata(
    "serviceDetail",
    service.title,
    service.description,
    service.heroImage,
    service.seo,
  );
}

async function ServiceContent({ params }: PageProps) {
  const { slug } = await params;
  const service = (await getServices()).find((item) => item.slug === slug);

  if (!service) {
    notFound();
  }

  return <ServiceDetailView service={service} />;
}

export default function ServicePage({ params }: PageProps) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-(--bg)" />}>
      <ServiceContent params={params} />
    </Suspense>
  );
}