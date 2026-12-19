import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Marketing Calculators | Pakharsangve",
  description:
    "Estimate daily ad budgets, break-even ROAS, and customer acquisition costs with practical marketing calculators.",
};

export default function MarketingCalculatorsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
