"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  BriefcaseBusiness,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Loader2,
  MessageCircle,
  Sparkles,
  User,
} from "lucide-react";
import type {
  BookingTrack,
  CustomQuestion,
  DurationTier,
} from "../../../../../lib/booking/defaults";
import type {
  ComputedTimeSlot,
  DayAvailabilitySummary,
} from "../../../../../lib/booking/engine";

interface AvailabilityPayload {
  track: BookingTrack;
  durationMinutes: number;
  priceInRupees: number;
  sessionLabel: string;
  timezone: string;
  holdDurationMinutes: number;
  bypassPayment?: boolean;
  checkoutEnabled: boolean;
  tracks: {
    individual: {
      enabled: boolean;
      label: string;
      eyebrow: string;
      description: string;
      durations: DurationTier[];
      formHeading: string;
      customQuestions: CustomQuestion[];
    };
    business: {
      enabled: boolean;
      label: string;
      eyebrow: string;
      description: string;
      durationMinutes: number;
      priceInRupees: number;
      formHeading: string;
      customQuestions: CustomQuestion[];
    };
  };
  selectedDate: string;
  days: DayAvailabilitySummary[];
  slots: ComputedTimeSlot[];
}

interface ConfirmedBookingState {
  bookingReference: string;
  track: BookingTrack;
  sessionTitle: string;
  scheduledDate: string;
  startTime: string;
  endTime: string;
  timezone: string;
  durationMinutes: number;
  priceInRupees: number;
  meetingLink?: string;
  googleCalendarUrl: string;
  whatsappUrl: string;
  icsUrl: string;
}

interface RazorpayPayment {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: { name?: string; email?: string; contact?: string };
  handler: (payment: RazorpayPayment) => void;
  modal?: { ondismiss?: () => void };
  theme?: { color: string };
}

type RazorpayConstructor = new (options: RazorpayCheckoutOptions) => { open: () => void };

function getWindowRazorpay(): RazorpayConstructor | undefined {
  if (typeof window === "undefined") return undefined;
  return (window as unknown as { Razorpay?: RazorpayConstructor }).Razorpay;
}

let razorpayPromise: Promise<void> | null = null;
function loadRazorpay(): Promise<void> {
  if (getWindowRazorpay()) return Promise.resolve();
  if (razorpayPromise) return razorpayPromise;
  razorpayPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      razorpayPromise = null;
      reject(new Error("Could not load Razorpay checkout."));
    };
    document.body.appendChild(script);
  });
  return razorpayPromise;
}

function formatRupees(n: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
}

function formatMonthTitle(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function shiftMonth(ym: string, delta: number): string {
  const [y, m] = ym.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return dt.toISOString().slice(0, 7);
}

function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

function getWeekDates(anchorDate: string): string[] {
  const [y, m, d] = anchorDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const sunday = new Date(Date.UTC(y, m - 1, d - dt.getUTCDay()));
  return Array.from({ length: 7 }, (_, i) => {
    const cur = new Date(sunday.getTime() + i * 86400_000);
    return cur.toISOString().slice(0, 10);
  });
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const CONFIRMED_STORAGE_KEY = "ps_confirmed_booking_v1";

const BIZ_ROLE_OPTIONS = [
  "Brand owner or founder",
  "Marketing team",
  "Agency",
  "Starting a new brand",
] as const;

const AD_SPEND_OPTIONS = [
  "Not running ads yet",
  "Under ₹1L",
  "₹1L to 5L",
  "₹5L to 20L",
  "Above ₹20L",
] as const;

const BIZ_SERVICE_OPTIONS = [
  "Performance marketing",
  "Website design and development",
  "CRO and growth",
  "Organic and social media",
  "Consultation",
  "Not sure yet",
] as const;

export default function InHouseBookingEngine({
  initialTrack = "individual",
  initialDuration,
}: {
  initialTrack?: BookingTrack;
  initialDuration?: number;
}) {
  const [track, setTrack] = useState<BookingTrack>(initialTrack);
  const [showTrackModal, setShowTrackModal] = useState<boolean>(false);
  const [durationMinutes, setDurationMinutes] = useState<number | undefined>(initialDuration);
  const [month, setMonth] = useState<string>(() => new Date().toISOString().slice(0, 7));
  const [calendarView, setCalendarView] = useState<"week" | "month">("week");
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [data, setData] = useState<AvailabilityPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [confirmed, setConfirmed] = useState<ConfirmedBookingState | null>(null);
  const [visitorTimezone] = useState<string>(() =>
    typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "Asia/Kolkata",
  );

  // Restore confirmed booking or open smart track-selection popup on mount
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const saved = window.localStorage.getItem(CONFIRMED_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as ConfirmedBookingState;
          if (parsed?.bookingReference) {
            setConfirmed(parsed);
            return;
          }
        }
        const qp = new URLSearchParams(window.location.search).get("track");
        if (qp === "business" || qp === "individual") {
          setTrack(qp);
        } else {
          setShowTrackModal(true);
        }
      } catch {
        setShowTrackModal(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const persistConfirmed = (next: ConfirmedBookingState | null) => {
    setConfirmed(next);
    try {
      if (next) {
        window.localStorage.setItem(CONFIRMED_STORAGE_KEY, JSON.stringify(next));
      } else {
        window.localStorage.removeItem(CONFIRMED_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  };

  // Shared contact fields
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  // Individual-specific intake
  const [indRole, setIndRole] = useState("");
  const [indTopic, setIndTopic] = useState("");
  const [indBudget, setIndBudget] = useState("");
  const [indQuestions, setIndQuestions] = useState("");

  // Business-specific intake
  const [companyName, setCompanyName] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [bizRole, setBizRole] = useState<string>(BIZ_ROLE_OPTIONS[0]);
  const [bizSpend, setBizSpend] = useState<string>(AD_SPEND_OPTIONS[1]);
  const [bizPlannedSpend, setBizPlannedSpend] = useState<string>(AD_SPEND_OPTIONS[1]);
  const [bizServices, setBizServices] = useState<string[]>(["Performance marketing"]);
  const [bizGoals, setBizGoals] = useState("");

  // Custom CMS questions
  const [customAnswers, setCustomAnswers] = useState<Record<string, string>>({});

  const fetchAvailability = useCallback(
    async (nextTrack: BookingTrack, nextDur: number | undefined, nextMonth: string, nextDate: string) => {
      try {
        const params = new URLSearchParams({ track: nextTrack, month: nextMonth });
        if (nextDur && nextTrack === "individual") params.set("duration", String(nextDur));
        if (nextDate) params.set("date", nextDate);

        const res = await fetch(`/api/bookings/availability?${params.toString()}`, {
          cache: "no-store",
        });
        const payload = (await res.json()) as AvailabilityPayload & { error?: string };
        if (!res.ok) throw new Error(payload.error || "Unable to load availability");

        setData(payload);
        setSelectedDate(payload.selectedDate);
        if (nextTrack === "individual" && !nextDur) {
          setDurationMinutes(payload.durationMinutes);
        }
        setSelectedTime((prev) =>
          payload.slots.some((s) => s.startTime === prev && s.available) ? prev : "",
        );
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load availability.");
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ track, month });
    if (durationMinutes && track === "individual") params.set("duration", String(durationMinutes));
    if (selectedDate) params.set("date", selectedDate);

    fetch(`/api/bookings/availability?${params.toString()}`, { cache: "no-store" })
      .then(async (res) => {
        const payload = (await res.json()) as AvailabilityPayload & { error?: string };
        if (!res.ok) throw new Error(payload.error || "Unable to load availability");
        return payload;
      })
      .then((payload) => {
        if (!active) return;
        setData(payload);
        setSelectedDate(payload.selectedDate);
        if (track === "individual" && !durationMinutes) {
          setDurationMinutes(payload.durationMinutes);
        }
        setSelectedTime((prev) =>
          payload.slots.some((s) => s.startTime === prev && s.available) ? prev : "",
        );
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Could not load availability.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [track, durationMinutes, month, selectedDate]);

  const calendarCells = useMemo(() => {
    if (!data?.days.length) return [];
    const firstDate = data.days[0].date;
    const [y, m] = firstDate.split("-").map(Number);
    const startWeekday = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
    const blanks: Array<null> = Array.from({ length: startWeekday }, () => null);
    return [...blanks, ...data.days];
  }, [data]);

  const weekCells = useMemo(() => {
    const anchor = selectedDate || data?.selectedDate || new Date().toISOString().slice(0, 10);
    const dates = getWeekDates(anchor);
    const byDate = new Map((data?.days ?? []).map((d) => [d.date, d]));
    return dates.map((d) => byDate.get(d) ?? { date: d, available: false, slotCount: 0 });
  }, [data, selectedDate]);

  const activeTrackConfig = data
    ? track === "business"
      ? data.tracks.business
      : data.tracks.individual
    : null;

  const handleTrackChange = (nextTrack: BookingTrack) => {
    setTrack(nextTrack);
    setSelectedTime("");
    if (nextTrack === "business") {
      setDurationMinutes(undefined);
    } else if (data?.tracks.individual.durations.length) {
      const enabled = data.tracks.individual.durations.filter((d) => d.enabled !== false);
      const pop = enabled.find((d) => d.popular) ?? enabled[0];
      setDurationMinutes(pop?.minutes);
    }
  };

  const handleBookAndPay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data || !selectedDate || !selectedTime) {
      setError("Please select a date and time slot first.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const showPlannedSpend =
        bizSpend === "Not running ads yet" || bizRole === "Starting a new brand";
      const intakeData =
        track === "business"
          ? {
              youAre: bizRole,
              brandName: companyName,
              websiteUrl,
              currentMonthlyAdSpend: bizSpend,
              ...(showPlannedSpend ? { plannedMonthlyAdSpend: bizPlannedSpend } : {}),
              servicesNeeded: bizServices,
              notes: bizGoals,
              customAnswers,
            }
          : {
              roleOrStage: indRole,
              primaryTopic: indTopic,
              monthlySpendOrStage: indBudget,
              specificQuestions: indQuestions,
              customAnswers,
            };

      const holdRes = await fetch("/api/bookings/hold", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          track,
          durationMinutes: data.durationMinutes,
          scheduledDate: selectedDate,
          startTime: selectedTime,
          visitorTimezone,
          customerName,
          customerEmail,
          customerPhone,
          companyName: track === "business" ? companyName : undefined,
          websiteUrl: track === "business" ? websiteUrl : undefined,
          intakeData,
        }),
      });

      const holdJson = (await holdRes.json()) as {
        bypassPayment?: boolean;
        confirmed?: ConfirmedBookingState;
        bookingReference?: string;
        orderId?: string;
        amount?: number;
        currency?: string;
        keyId?: string;
        error?: string;
      };
      if (!holdRes.ok) {
        throw new Error(holdJson.error || "Unable to reserve that slot.");
      }

      if (holdJson.bypassPayment && holdJson.confirmed) {
        persistConfirmed(holdJson.confirmed);
        setSubmitting(false);
        return;
      }

      if (!holdJson.orderId || !holdJson.keyId) {
        throw new Error(holdJson.error || "Unable to reserve that slot.");
      }

      await loadRazorpay();
      const RazorpayCtor = getWindowRazorpay();
      if (!RazorpayCtor) {
        throw new Error("Razorpay checkout failed to initialize.");
      }

      let paymentHandled = false;
      const rzp = new RazorpayCtor({
        key: holdJson.keyId,
        amount: holdJson.amount ?? data.priceInRupees * 100,
        currency: holdJson.currency ?? "INR",
        name: "Pakharsangve",
        description: `${data.sessionLabel} · ${selectedDate} ${selectedTime}`,
        order_id: holdJson.orderId,
        prefill: {
          name: customerName,
          email: customerEmail,
          contact: customerPhone,
        },
        theme: { color: "#FF6A13" },
        modal: {
          ondismiss: () => {
            if (!paymentHandled) {
              setSubmitting(false);
              void fetchAvailability(track, durationMinutes, month, selectedDate);
            }
          },
        },
        handler: (payment) => {
          paymentHandled = true;
          void (async () => {
            try {
              const confirmRes = await fetch("/api/bookings/confirm", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  orderId: payment.razorpay_order_id,
                  paymentId: payment.razorpay_payment_id,
                  signature: payment.razorpay_signature,
                }),
              });
              const confirmJson = (await confirmRes.json()) as ConfirmedBookingState & {
                verified?: boolean;
                error?: string;
              };
              if (!confirmRes.ok || !confirmJson.verified) {
                throw new Error(confirmJson.error || "Payment verification failed.");
              }
              persistConfirmed(confirmJson);
            } catch (err) {
              setError(
                err instanceof Error
                  ? err.message
                  : "Payment succeeded but confirmation failed. Please contact support.",
              );
            } finally {
              setSubmitting(false);
            }
          })();
        },
      });
      rzp.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start booking.");
      setSubmitting(false);
    }
  };

  if (confirmed) {
    return (
      <div className="rounded-[2rem] border border-neutral-200 bg-white p-6 shadow-sm sm:p-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-lime-300 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-neutral-950">
              <CheckCircle2 className="h-4 w-4" />
              Session Confirmed
            </span>
            <h2 className="text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl">
              You’re booked for {confirmed.scheduledDate} at {confirmed.startTime}
            </h2>
            <p className="text-sm text-neutral-600">
              Reference <span className="font-mono font-semibold text-neutral-950">{confirmed.bookingReference}</span> ·{" "}
              {confirmed.sessionTitle} ({confirmed.durationMinutes} min) · {formatRupees(confirmed.priceInRupees)} paid
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              persistConfirmed(null);
              setSelectedTime("");
              void fetchAvailability(track, durationMinutes, month, selectedDate);
            }}
            className="w-fit rounded-full border border-neutral-300 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-neutral-800 hover:bg-neutral-100 cursor-pointer"
          >
            Book Another Session
          </button>
        </div>

        <div className="mt-8 grid gap-4 rounded-2xl bg-neutral-50 p-5 sm:grid-cols-3 border border-neutral-200/80">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-widest text-neutral-500">Date & Time</p>
            <p className="mt-1 font-semibold text-neutral-950">
              {confirmed.scheduledDate} · {confirmed.startTime} – {confirmed.endTime}
            </p>
            <p className="text-xs text-neutral-500">{confirmed.timezone}</p>
          </div>
          <div>
            <p className="text-[11px] font-mono uppercase tracking-widest text-neutral-500">Track & Duration</p>
            <p className="mt-1 font-semibold text-neutral-950">
              {confirmed.track === "business" ? "Business Strategy" : "1:1 Individual"} ({confirmed.durationMinutes} min)
            </p>
          </div>
          <div>
            <p className="text-[11px] font-mono uppercase tracking-widest text-neutral-500">Meeting Link</p>
            {confirmed.meetingLink ? (
              <a
                href={confirmed.meetingLink}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex items-center gap-1.5 font-semibold text-(--primary-clr) underline underline-offset-2"
              >
                Join Meeting <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : (
              <p className="mt-1 text-sm text-neutral-700">Sent to your email & WhatsApp</p>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href={confirmed.icsUrl}
            className="inline-flex items-center gap-2 rounded-full bg-[#121212] px-5 py-3 text-sm font-semibold text-white hover:bg-neutral-800"
          >
            <Download className="h-4 w-4 text-lime-300" />
            Download Calendar Invite (.ics)
          </a>
          <a
            href={confirmed.googleCalendarUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-neutral-300 bg-white px-5 py-3 text-sm font-semibold text-neutral-900 hover:bg-neutral-50"
          >
            <CalendarIcon className="h-4 w-4" />
            Add to Google Calendar
          </a>
          <a
            href={confirmed.whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-lime-300 px-5 py-3 text-sm font-semibold text-neutral-950 hover:bg-lime-200"
          >
            <MessageCircle className="h-4 w-4" />
            Open WhatsApp Confirmation
          </a>
        </div>
      </div>
    );
  }

  return (
    <div id="inhouse-booking-engine" className="space-y-8">
      {/* Smart Track-Selection Popup Modal */}
      {showTrackModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="track-selector-title"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-2xl rounded-[2rem] border border-neutral-200 bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-(--primary-clr)">
                  Quick Start
                </p>
                <h2 id="track-selector-title" className="mt-1 text-2xl font-semibold tracking-tight text-neutral-950 sm:text-3xl">
                  Who is this session for?
                </h2>
                <p className="mt-1.5 text-sm text-neutral-600">
                  We’ll tailor the available time slots and questions to your goal.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTrackModal(false)}
                aria-label="Close selector"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-lg text-neutral-700 hover:bg-neutral-200 cursor-pointer"
              >
                ×
              </button>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  handleTrackChange("individual");
                  setShowTrackModal(false);
                }}
                className="group flex flex-col justify-between rounded-2xl border border-neutral-200 bg-neutral-50 p-5 text-left transition-all hover:border-[#121212] hover:bg-[#121212] hover:text-white cursor-pointer"
              >
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.18em] text-(--primary-clr) group-hover:text-lime-300">
                    <User className="h-3.5 w-3.5" /> Normal User / 1:1
                  </span>
                  <h3 className="mt-3 text-lg font-semibold">
                    {data?.tracks.individual.label || "1:1 Individual Session"}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 group-hover:text-white/75">
                    Learning performance marketing, campaign audits, or career advice. Pick any duration (15m–90m).
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center text-xs font-semibold text-neutral-950 group-hover:text-lime-300">
                  Select 1:1 Individual →
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  handleTrackChange("business");
                  setShowTrackModal(false);
                }}
                className="group flex flex-col justify-between rounded-2xl border border-neutral-200 bg-neutral-50 p-5 text-left transition-all hover:border-[#121212] hover:bg-[#121212] hover:text-white cursor-pointer"
              >
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.18em] text-(--primary-clr) group-hover:text-lime-300">
                    <BriefcaseBusiness className="h-3.5 w-3.5" /> Brand / Business / Agency
                  </span>
                  <h3 className="mt-3 text-lg font-semibold">
                    {data?.tracks.business.label || "Business Strategy Session"}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 group-hover:text-white/75">
                    For brand owners, marketing teams, agencies, or new brands. Mon–Fri, 10 AM – 5 PM IST.
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center text-xs font-semibold text-neutral-950 group-hover:text-lime-300">
                  Select Business Session →
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step 1: Track Selector & Duration Tiers */}
      <div className="grid gap-4 md:grid-cols-2">
        <button
          type="button"
          onClick={() => handleTrackChange("individual")}
          className={`group rounded-[2rem] border p-6 text-left transition-all cursor-pointer sm:p-8 ${
            track === "individual"
              ? "border-[#121212] bg-[#121212] text-white shadow-lg"
              : "border-neutral-200 bg-white text-neutral-950 hover:border-neutral-400"
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <span
              className={`inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] ${
                track === "individual" ? "text-lime-300" : "text-neutral-500"
              }`}
            >
              <User className="h-4 w-4" />
              {data?.tracks.individual.eyebrow || "Personalised Coaching"}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                track === "individual"
                  ? "bg-lime-300 text-neutral-950"
                  : "bg-neutral-100 text-neutral-700"
              }`}
            >
              Flexible Duration
            </span>
          </div>
          <h2 className="mt-5 text-2xl font-semibold tracking-tight sm:text-3xl">
            {data?.tracks.individual.label || "1:1 Individual Session"}
          </h2>
          <p className={`mt-2 text-sm leading-relaxed ${track === "individual" ? "text-white/70" : "text-neutral-600"}`}>
            {data?.tracks.individual.description ||
              "Pick the exact time you need (15 min to 90 min) and pay only for the duration you choose."}
          </p>
        </button>

        <button
          type="button"
          onClick={() => handleTrackChange("business")}
          className={`group rounded-[2rem] border p-6 text-left transition-all cursor-pointer sm:p-8 ${
            track === "business"
              ? "border-[#121212] bg-[#121212] text-white shadow-lg"
              : "border-neutral-200 bg-white text-neutral-950 hover:border-neutral-400"
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <span
              className={`inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] ${
                track === "business" ? "text-lime-300" : "text-neutral-500"
              }`}
            >
              <BriefcaseBusiness className="h-4 w-4" />
              {data?.tracks.business.eyebrow || "For Brands & Teams"}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                track === "business"
                  ? "bg-lime-300 text-neutral-950"
                  : "bg-neutral-100 text-neutral-700"
              }`}
            >
              {data?.tracks.business.durationMinutes || 120} min Fixed
            </span>
          </div>
          <h2 className="mt-5 text-2xl font-semibold tracking-tight sm:text-3xl">
            {data?.tracks.business.label || "Business Strategy Deep-Dive"}
          </h2>
          <p className={`mt-2 text-sm leading-relaxed ${track === "business" ? "text-white/70" : "text-neutral-600"}`}>
            {data?.tracks.business.description ||
              "A dedicated 2-hour working session for brands & teams covering unit economics, channels, and scale."}
          </p>
        </button>
      </div>

      {/* Individual Duration Selector */}
      {track === "individual" && data?.tracks.individual.durations.length ? (
        <div className="rounded-3xl border border-neutral-200 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-neutral-500">
              Choose Session Duration
            </p>
            <p className="text-xs text-neutral-500">Pricing scales directly with duration</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {data.tracks.individual.durations
              .filter((d) => d.enabled !== false)
              .map((tier) => {
                const active = data.durationMinutes === tier.minutes;
                return (
                  <button
                    key={tier.minutes}
                    type="button"
                    onClick={() => {
                      setDurationMinutes(tier.minutes);
                      setSelectedTime("");
                    }}
                    className={`relative flex flex-col justify-between rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                      active
                        ? "border-(--primary-clr) bg-orange-50/60 ring-2 ring-(--primary-clr)/20"
                        : "border-neutral-200 bg-white hover:border-neutral-400"
                    }`}
                  >
                    {tier.popular && (
                      <span className="mb-2 inline-flex w-fit items-center gap-1 rounded-full bg-lime-300 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-950">
                        <Sparkles className="h-3 w-3" /> Popular
                      </span>
                    )}
                    <p className="text-sm font-semibold text-neutral-950">{tier.label}</p>
                    <p className="mt-2 text-xl font-bold text-neutral-950">
                      {formatRupees(tier.priceInRupees)}
                    </p>
                  </button>
                );
              })}
          </div>
        </div>
      ) : null}

      {/* Step 2 & 3: Calendar + Slots + Track-Specific Intake Form */}
      <form onSubmit={handleBookAndPay} className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Calendar & Time Slots */}
        <div className="lg:col-span-6 space-y-6 rounded-[2rem] border border-neutral-200 bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-neutral-500">
                Step 2 · Pick Date & Time
              </p>
              <h3 className="mt-1 text-xl font-semibold text-neutral-950">
                {formatMonthTitle(month)}
              </h3>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCalendarView((v) => (v === "week" ? "month" : "week"))}
                className="mr-1 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-100 cursor-pointer"
              >
                {calendarView === "week" ? "View Full Month" : "Week View"}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (calendarView === "month") {
                    setMonth((m) => shiftMonth(m, -1));
                  } else {
                    const nextAnchor = addDays(selectedDate || new Date().toISOString().slice(0, 10), -7);
                    setSelectedDate(nextAnchor);
                    setMonth(nextAnchor.slice(0, 7));
                    setSelectedTime("");
                  }
                }}
                aria-label={calendarView === "month" ? "Previous month" : "Previous week"}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-200 text-neutral-700 hover:bg-neutral-100 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (calendarView === "month") {
                    setMonth((m) => shiftMonth(m, 1));
                  } else {
                    const nextAnchor = addDays(selectedDate || new Date().toISOString().slice(0, 10), 7);
                    setSelectedDate(nextAnchor);
                    setMonth(nextAnchor.slice(0, 7));
                    setSelectedTime("");
                  }
                }}
                aria-label={calendarView === "month" ? "Next month" : "Next week"}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-200 text-neutral-700 hover:bg-neutral-100 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {loading && !data ? (
            <div className="flex items-center justify-center py-16 text-sm text-neutral-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading live calendar…
            </div>
          ) : calendarView === "week" ? (
            <div className="grid grid-cols-7 gap-1.5">
              {weekCells.map((cell, idx) => {
                const dayNum = Number(cell.date.slice(8, 10));
                const isSelected = cell.date === selectedDate;
                return (
                  <button
                    key={cell.date}
                    type="button"
                    disabled={!cell.available}
                    onClick={() => {
                      setSelectedDate(cell.date);
                      setMonth(cell.date.slice(0, 7));
                      setSelectedTime("");
                    }}
                    className={`flex flex-col items-center justify-center rounded-2xl border py-3 px-1 transition-all ${
                      isSelected
                        ? "border-[#121212] bg-[#121212] text-lime-300 shadow-sm cursor-pointer"
                        : cell.available
                          ? "border-neutral-200 bg-neutral-50 text-neutral-900 hover:bg-lime-100 cursor-pointer"
                          : "border-transparent bg-neutral-50/40 text-neutral-300 cursor-not-allowed"
                    }`}
                  >
                    <span className="text-[10px] font-mono uppercase">{WEEKDAYS[idx]}</span>
                    <span className="mt-1 text-base font-bold">{dayNum}</span>
                    <span className={`mt-1 text-[10px] ${isSelected ? "text-white/80" : "text-neutral-500"}`}>
                      {cell.available ? `${cell.slotCount} open` : "Off"}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-mono uppercase text-neutral-400">
                {WEEKDAYS.map((d) => (
                  <div key={d} className="py-1">
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {calendarCells.map((cell, idx) => {
                  if (!cell) return <div key={`blank-${idx}`} />;
                  const dayNum = Number(cell.date.slice(8, 10));
                  const isSelected = cell.date === selectedDate;
                  return (
                    <button
                      key={cell.date}
                      type="button"
                      disabled={!cell.available}
                      onClick={() => {
                        setSelectedDate(cell.date);
                        setSelectedTime("");
                      }}
                      title={
                        cell.available
                          ? `${cell.slotCount} slots available`
                          : `Unavailable (${cell.reason || "closed"})`
                      }
                      className={`flex h-11 flex-col items-center justify-center rounded-xl text-sm font-medium transition-all ${
                        isSelected
                          ? "bg-[#121212] text-lime-300 font-semibold shadow-sm cursor-pointer"
                          : cell.available
                            ? "bg-neutral-50 text-neutral-900 hover:bg-lime-100 border border-neutral-200/70 cursor-pointer"
                            : "text-neutral-300 cursor-not-allowed line-through"
                      }`}
                    >
                      <span>{dayNum}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* Time Slots */}
          <div className="border-t border-neutral-200 pt-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-mono uppercase tracking-[0.18em] text-neutral-500 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                Available Times · {selectedDate || "Select a date"}
              </p>
              <span className="text-[11px] font-mono text-neutral-500">
                {data?.timezone || "Asia/Kolkata"}
              </span>
            </div>

            {data?.slots.filter((s) => s.available).length ? (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {data.slots
                  .filter((s) => s.available)
                  .map((slot) => {
                    const active = selectedTime === slot.startTime;
                    return (
                      <button
                        key={slot.startTime}
                        type="button"
                        onClick={() => setSelectedTime(slot.startTime)}
                        className={`rounded-xl border py-2.5 px-2 text-xs font-semibold transition-all cursor-pointer ${
                          active
                            ? "border-[#FF6A13] bg-[#FF6A13] text-white shadow-sm"
                            : "border-neutral-200 bg-white text-neutral-800 hover:border-neutral-400"
                        }`}
                      >
                        {slot.startTime}
                      </button>
                    );
                  })}
              </div>
            ) : (
              <p className="rounded-xl bg-neutral-50 px-4 py-3 text-xs text-neutral-500">
                No open slots on this date. Try another highlighted date.
              </p>
            )}
          </div>
        </div>

        {/* Intake Form */}
        <div className="lg:col-span-6 space-y-5 rounded-[2rem] border border-neutral-200 bg-white p-5 sm:p-7">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-neutral-500">
              Step 3 · {track === "business" ? "Business Brief" : "Your Details"}
            </p>
            <h3 className="mt-1 text-xl font-semibold text-neutral-950">
              {activeTrackConfig?.formHeading ||
                (track === "business" ? "Company & Growth Brief" : "Your Session Details")}
            </h3>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-xs font-medium text-neutral-700">
              Full Name *
              <input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Aarav Mehta"
                className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-950 outline-none focus:border-neutral-500"
              />
            </label>
            <label className="space-y-1.5 text-xs font-medium text-neutral-700">
              Email Address *
              <input
                required
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-950 outline-none focus:border-neutral-500"
              />
            </label>
          </div>

          <label className="block space-y-1.5 text-xs font-medium text-neutral-700">
            WhatsApp Number (for instant booking updates) *
            <input
              required
              type="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-950 outline-none focus:border-neutral-500"
            />
          </label>

          {track === "business" ? (
            <>
              <div className="rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-xs text-neutral-700">
                Learning performance marketing?{" "}
                <button
                  type="button"
                  onClick={() => handleTrackChange("individual")}
                  className="font-semibold text-(--primary-clr) underline underline-offset-2 cursor-pointer"
                >
                  Book a 1:1 session instead.
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-xs font-medium text-neutral-700">
                  You are *
                  <select
                    value={bizRole}
                    onChange={(e) => setBizRole(e.target.value)}
                    className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-950 outline-none focus:border-neutral-500"
                  >
                    {BIZ_ROLE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1.5 text-xs font-medium text-neutral-700">
                  Brand name, or the name you plan to use *
                  <input
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Acme D2C"
                    className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-950 outline-none focus:border-neutral-500"
                  />
                </label>
              </div>

              <label className="block space-y-1.5 text-xs font-medium text-neutral-700">
                Website URL (optional, leave blank if there is no website yet)
                <input
                  type="url"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://yourbrand.com"
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-950 outline-none focus:border-neutral-500"
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-xs font-medium text-neutral-700">
                  Current monthly ad spend *
                  <select
                    value={bizSpend}
                    onChange={(e) => setBizSpend(e.target.value)}
                    className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-950 outline-none focus:border-neutral-500"
                  >
                    {AD_SPEND_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </label>

                {(bizSpend === "Not running ads yet" || bizRole === "Starting a new brand") && (
                  <label className="space-y-1.5 text-xs font-medium text-neutral-700">
                    Planned monthly ad spend *
                    <select
                      value={bizPlannedSpend}
                      onChange={(e) => setBizPlannedSpend(e.target.value)}
                      className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-950 outline-none focus:border-neutral-500"
                    >
                      {AD_SPEND_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-medium text-neutral-700">
                  Services you need (pick any)
                </span>
                <div className="flex flex-wrap gap-2">
                  {BIZ_SERVICE_OPTIONS.map((svc) => {
                    const checked = bizServices.includes(svc);
                    return (
                      <button
                        key={svc}
                        type="button"
                        onClick={() =>
                          setBizServices((prev) =>
                            prev.includes(svc) ? prev.filter((s) => s !== svc) : [...prev, svc],
                          )
                        }
                        className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                          checked
                            ? "border-[#121212] bg-[#121212] text-lime-300"
                            : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400"
                        }`}
                      >
                        {svc}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="block space-y-1.5 text-xs font-medium text-neutral-700">
                Anything else we should know (optional)
                <textarea
                  rows={3}
                  value={bizGoals}
                  onChange={(e) => setBizGoals(e.target.value)}
                  placeholder="Share any context, launch timelines, or specific goals for our session."
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-950 outline-none focus:border-neutral-500"
                />
              </label>
            </>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-xs font-medium text-neutral-700">
                  Your Role / Stage
                  <input
                    value={indRole}
                    onChange={(e) => setIndRole(e.target.value)}
                    placeholder="Performance Marketer / Founder"
                    className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-950 outline-none focus:border-neutral-500"
                  />
                </label>
                <label className="space-y-1.5 text-xs font-medium text-neutral-700">
                  Current Monthly Spend (optional)
                  <input
                    value={indBudget}
                    onChange={(e) => setIndBudget(e.target.value)}
                    placeholder="e.g. ₹1.5L / month"
                    className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-950 outline-none focus:border-neutral-500"
                  />
                </label>
              </div>
              <label className="block space-y-1.5 text-xs font-medium text-neutral-700">
                Primary Topic *
                <input
                  required
                  value={indTopic}
                  onChange={(e) => setIndTopic(e.target.value)}
                  placeholder="e.g. Meta Ads scaling plateau, ROAS audit, Career review"
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-950 outline-none focus:border-neutral-500"
                />
              </label>
              <label className="block space-y-1.5 text-xs font-medium text-neutral-700">
                Specific Questions or Links
                <textarea
                  rows={3}
                  value={indQuestions}
                  onChange={(e) => setIndQuestions(e.target.value)}
                  placeholder="Share context so we can jump straight into solutions."
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-950 outline-none focus:border-neutral-500"
                />
              </label>
            </>
          )}

          {/* Custom CMS Questions */}
          {activeTrackConfig?.customQuestions?.map((q) => (
            <label key={q.key} className="block space-y-1.5 text-xs font-medium text-neutral-700">
              {q.label} {q.required ? "*" : ""}
              {q.type === "textarea" ? (
                <textarea
                  required={q.required}
                  rows={2}
                  placeholder={q.placeholder}
                  value={customAnswers[q.key] ?? ""}
                  onChange={(e) =>
                    setCustomAnswers((prev) => ({ ...prev, [q.key]: e.target.value }))
                  }
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-950 outline-none focus:border-neutral-500"
                />
              ) : (
                <input
                  type={q.type === "url" ? "url" : "text"}
                  required={q.required}
                  placeholder={q.placeholder}
                  value={customAnswers[q.key] ?? ""}
                  onChange={(e) =>
                    setCustomAnswers((prev) => ({ ...prev, [q.key]: e.target.value }))
                  }
                  className="w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-950 outline-none focus:border-neutral-500"
                />
              )}
            </label>
          ))}

          {error && (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              {error}
            </p>
          )}

          <div className="border-t border-neutral-200 pt-4 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-neutral-600">
                {data?.sessionLabel || "Selected session"} ({data?.durationMinutes ?? "—"} min)
                {data?.bypassPayment && (
                  <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-800">
                    Dev Mode · Payment Bypassed
                  </span>
                )}
              </span>
              <span className="text-xl font-bold text-neutral-950">
                {data ? formatRupees(data.priceInRupees) : "—"}
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting || !selectedDate || !selectedTime || !data?.checkoutEnabled}
              className="inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-full bg-[#121212] px-6 py-4 text-sm font-semibold text-lime-300 transition-colors hover:bg-black disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Reserving slot & opening checkout…
                </>
              ) : !data?.checkoutEnabled ? (
                "Online checkout not configured yet"
              ) : !selectedTime ? (
                "Select a date & time slot to continue"
              ) : (
                `Confirm & Pay ${data ? formatRupees(data.priceInRupees) : ""} · ${selectedDate} ${selectedTime}`
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
