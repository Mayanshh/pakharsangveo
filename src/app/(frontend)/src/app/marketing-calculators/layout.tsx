import type { Metadata } from "next";
import { getPageMetadata } from "@/lib/cms";

export async function generateMetadata(): Promise<Metadata> {
  return getPageMetadata(
    "marketingCalculators",
    "Marketing Calculators",
    "Estimate daily ad budgets, break-even ROAS, and customer acquisition costs with practical marketing calculators.",
  );
}

export default function MarketingCalculatorsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
