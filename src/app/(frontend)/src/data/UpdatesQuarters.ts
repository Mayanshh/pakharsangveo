import type { IndustryUpdateItem } from "./Updates";

export interface QuarterDefinition {
  id: "Q1" | "Q2" | "Q3" | "Q4";
  slug: "q1" | "q2" | "q3" | "q4";
  title: string;
  subtitle: string;
  months: [string, string, string];
}

export const QUARTERS: QuarterDefinition[] = [
  {
    id: "Q1",
    slug: "q1",
    title: "Q1 · First Quarter",
    subtitle: "January, February & March dispatches",
    months: ["January", "February", "March"],
  },
  {
    id: "Q2",
    slug: "q2",
    title: "Q2 · Second Quarter",
    subtitle: "April, May & June dispatches",
    months: ["April", "May", "June"],
  },
  {
    id: "Q3",
    slug: "q3",
    title: "Q3 · Third Quarter",
    subtitle: "July, August & September dispatches",
    months: ["July", "August", "September"],
  },
  {
    id: "Q4",
    slug: "q4",
    title: "Q4 · Fourth Quarter",
    subtitle: "October, November & December dispatches",
    months: ["October", "November", "December"],
  },
];

const MONTH_ABBR_MAP: Record<string, { quarter: "Q1" | "Q2" | "Q3" | "Q4"; month: string }> = {
  jan: { quarter: "Q1", month: "January" },
  feb: { quarter: "Q1", month: "February" },
  mar: { quarter: "Q1", month: "March" },
  apr: { quarter: "Q2", month: "April" },
  may: { quarter: "Q2", month: "May" },
  jun: { quarter: "Q2", month: "June" },
  jul: { quarter: "Q3", month: "July" },
  aug: { quarter: "Q3", month: "August" },
  sep: { quarter: "Q3", month: "September" },
  oct: { quarter: "Q4", month: "October" },
  nov: { quarter: "Q4", month: "November" },
  dec: { quarter: "Q4", month: "December" },
};

export function resolveUpdateQuarterAndMonth(item: IndustryUpdateItem): {
  quarter: "Q1" | "Q2" | "Q3" | "Q4";
  month: string;
} {
  if (item.quarter && item.month) {
    return { quarter: item.quarter, month: item.month };
  }

  const lower = item.date.toLowerCase();
  for (const [abbr, info] of Object.entries(MONTH_ABBR_MAP)) {
    if (lower.includes(abbr)) {
      return {
        quarter: item.quarter ?? info.quarter,
        month: item.month ?? info.month,
      };
    }
  }

  return {
    quarter: item.quarter ?? "Q4",
    month: item.month ?? "November",
  };
}

export function getQuarterBySlug(slug: string): QuarterDefinition | undefined {
  const normalized = slug.toLowerCase();
  return QUARTERS.find((q) => q.slug === normalized || q.id.toLowerCase() === normalized);
}

export function getMonthInQuarter(
  quarter: QuarterDefinition,
  monthSlug: string,
): string | undefined {
  const normalized = monthSlug.toLowerCase();
  return quarter.months.find((m) => m.toLowerCase() === normalized);
}
