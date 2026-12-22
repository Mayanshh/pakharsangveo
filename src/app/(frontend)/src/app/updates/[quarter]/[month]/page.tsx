import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getIndustryUpdates, getPageMetadata } from "@/lib/cms";
import {
  getMonthInQuarter,
  getQuarterBySlug,
  resolveUpdateQuarterAndMonth,
} from "@/data/UpdatesQuarters";
import UpdatesMonthStream from "@/components/sections/UpdatesMonthStream";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ quarter: string; month: string }>;
}): Promise<Metadata> {
  const { quarter: quarterSlug, month: monthSlug } = await params;
  const quarter = getQuarterBySlug(quarterSlug);
  if (!quarter) return {};
  const monthName = getMonthInQuarter(quarter, monthSlug);
  if (!monthName) return {};
  return getPageMetadata(
    "updatesMonth",
    `${monthName} (${quarter.id}) — Month in a Nutshell`,
    `Detailed performance marketing, design, and systems dispatches from ${monthName}.`,
  );
}

export default async function MonthUpdatesDetailPage({
  params,
}: {
  params: Promise<{ quarter: string; month: string }>;
}) {
  const { quarter: quarterSlug, month: monthSlug } = await params;
  const quarter = getQuarterBySlug(quarterSlug);
  if (!quarter) notFound();

  const monthName = getMonthInQuarter(quarter, monthSlug);
  if (!monthName) notFound();

  const updates = await getIndustryUpdates();
  const monthItems = updates.filter((item) => {
    const resolved = resolveUpdateQuarterAndMonth(item);
    return resolved.quarter === quarter.id && resolved.month === monthName;
  });

  return (
    <UpdatesMonthStream
      quarterSlug={quarter.slug}
      quarterTitle={quarter.title}
      monthName={monthName}
      items={monthItems}
    />
  );
}
