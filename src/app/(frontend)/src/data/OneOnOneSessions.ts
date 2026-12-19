export interface OneOnOneSession {
  slug: string;
  title: string;
  eyebrow: string;
  description: string;
  priceInRupees: number;
  durationMinutes: number;
  bestFor: string;
  popular: boolean;
  active: boolean;
  sortOrder: number;
  includes: string[];
  calendarUrl?: string;
}

export const ONE_ON_ONE_SESSIONS: OneOnOneSession[] = [
  {
    slug: "quick-clarity",
    title: "Quick Clarity",
    eyebrow: "One focused question",
    description:
      "A short, practical conversation to unblock one specific performance marketing decision.",
    priceInRupees: 200,
    durationMinutes: 15,
    bestFor: "A quick second opinion or a clear next step",
    popular: false,
    active: true,
    sortOrder: 1,
    includes: ["One focused question", "A practical recommendation", "15 minutes with Anand"],
  },
  {
    slug: "growth-strategy",
    title: "Growth Strategy",
    eyebrow: "A focused working session",
    description:
      "Review your acquisition setup and leave with a short list of high-impact actions.",
    priceInRupees: 999,
    durationMinutes: 30,
    bestFor: "Campaign reviews, channel choices, or growth planning",
    popular: true,
    active: true,
    sortOrder: 2,
    includes: ["Pre-call context review", "Live strategy discussion", "Prioritised action plan"],
  },
  {
    slug: "deep-dive",
    title: "Performance Deep Dive",
    eyebrow: "A thorough working session",
    description:
      "Take a deeper look at your funnel, unit economics, and marketing performance with Anand.",
    priceInRupees: 2000,
    durationMinutes: 60,
    bestFor: "A detailed account, funnel, or unit economics review",
    popular: false,
    active: true,
    sortOrder: 3,
    includes: ["Pre-call review", "In-depth working session", "Clear next steps to take away"],
  },
];
