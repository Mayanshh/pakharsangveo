import React, { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductDetailView from "@/components/sections/ProductDetailView";
import { getPageMetadata, getProductBySlug, getProducts } from "@/lib/cms";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return {};
  return getPageMetadata(
    "productDetail",
    product.title,
    product.subtitle,
    product.heroImage,
    product.seo,
  );
}

async function ProductContent({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const products = await getProducts();
  const sameCategory = products.filter((item) => item.slug !== product.slug && item.category === product.category);
  const others = products.filter((item) => item.slug !== product.slug && item.category !== product.category);
  const relatedProducts = [...sameCategory, ...others].slice(0, 3);

  return (
    <ProductDetailView
      product={product}
      relatedProducts={relatedProducts}
    />
  );
}

function ProductLoadingFallback() {
  return (
    <main className="min-h-screen w-full bg-(--bg) px-6 sm:px-12 lg:px-20 py-14 animate-pulse">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 h-120 rounded-4xl bg-neutral-300/60" />
        <div className="lg:col-span-7 flex flex-col gap-6">
          <div className="w-full aspect-16/10 rounded-3xl bg-neutral-300/70" />
          <div className="h-10 w-2/3 rounded-xl bg-neutral-300/70" />
          <div className="h-32 w-full rounded-2xl bg-neutral-200/80" />
        </div>
      </div>
    </main>
  );
}

export default function ProductSlugPage({ params }: ProductPageProps) {
  return (
    <Suspense fallback={<ProductLoadingFallback />}>
      <ProductContent params={params} />
    </Suspense>
  );
}