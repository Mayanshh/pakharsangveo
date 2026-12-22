"use client";

import { useState } from "react";
import type { OneOnOneSession } from "@/data/OneOnOneSessions";

type CatalogSession = OneOnOneSession & { checkoutEnabled: boolean };

interface RazorpayOrder {
  id: string;
  amount: number;
  currency: "INR";
  keyId: string;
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
  handler: (payment: RazorpayPayment) => void;
  modal?: { ondismiss?: () => void };
  theme?: { color: string };
}

type SessionRazorpayCtor = new (options: RazorpayCheckoutOptions) => { open: () => void };

function getSessionRazorpay(): SessionRazorpayCtor | undefined {
  if (typeof window === "undefined") return undefined;
  return (window as unknown as { Razorpay?: SessionRazorpayCtor }).Razorpay;
}

let razorpayScriptPromise: Promise<void> | null = null;

function loadRazorpayScript(): Promise<void> {
  if (getSessionRazorpay()) return Promise.resolve();
  if (razorpayScriptPromise) return razorpayScriptPromise;

  razorpayScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      razorpayScriptPromise = null;
      reject(new Error("Razorpay checkout could not be loaded. Please try again."));
    };
    document.body.appendChild(script);
  });

  return razorpayScriptPromise;
}

function formatPrice(price: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(price);
}

export default function SessionCatalog({
  sessions,
}: {
  sessions: CatalogSession[];
}) {
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [booking, setBooking] = useState<{ title: string; url: string } | null>(null);
  const [paymentNeedsSupport, setPaymentNeedsSupport] = useState(false);

  const startCheckout = async (session: OneOnOneSession) => {
    setBusySlug(session.slug);
    setErrorMessage(null);

    try {
      const orderResponse = await fetch("/api/razorpay/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionSlug: session.slug }),
      });
      const orderResult = (await orderResponse.json()) as RazorpayOrder & { error?: string };
      if (!orderResponse.ok) {
        throw new Error(orderResult.error || "Checkout is not available right now.");
      }

      await loadRazorpayScript();
      const RazorpayCtor = getSessionRazorpay();
      if (!RazorpayCtor) {
        throw new Error("Razorpay checkout could not be loaded. Please try again.");
      }

      let paymentSubmitted = false;
      const checkout = new RazorpayCtor({
        key: orderResult.keyId,
        amount: orderResult.amount,
        currency: orderResult.currency,
        name: "Pakharsangve",
        description: session.title,
        order_id: orderResult.id,
        theme: { color: "#FF6A13" },
        modal: {
          ondismiss: () => {
            if (!paymentSubmitted) setBusySlug(null);
          },
        },
        handler: (payment) => {
          paymentSubmitted = true;
          void (async () => {
            try {
              const verificationResponse = await fetch("/api/razorpay/verify", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  sessionSlug: session.slug,
                  orderId: payment.razorpay_order_id,
                  paymentId: payment.razorpay_payment_id,
                  signature: payment.razorpay_signature,
                }),
              });
              const verification = (await verificationResponse.json()) as {
                bookingUrl?: string | null;
                error?: string;
              };

              if (!verificationResponse.ok) {
                setPaymentNeedsSupport(true);
                throw new Error(
                  "We received your payment response but could not verify it. Please do not pay again; contact us and we will help.",
                );
              }

              if (!verification.bookingUrl) {
                setPaymentNeedsSupport(true);
                throw new Error(
                  "Your payment was verified, but this session does not have a calendar link configured yet. Contact us to arrange your time.",
                );
              }

              setBooking({ title: session.title, url: verification.bookingUrl });
              setBusySlug(null);
            } catch (error) {
              setErrorMessage(
                error instanceof Error ? error.message : "Payment confirmation could not be completed.",
              );
              setBusySlug(null);
            }
          })();
        },
      });
      checkout.open();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Checkout could not be started.");
      setBusySlug(null);
    }
  };

  return (
    <>
      <div className="grid gap-5 lg:grid-cols-3">
        {sessions.map((session) => (
          <article
            key={session.slug}
            className={`relative flex flex-col rounded-[2rem] border p-6 sm:p-8 ${
              session.popular
                ? "border-[#121212] bg-[#121212] text-white"
                : "border-neutral-200 bg-white text-neutral-950"
            }`}
          >
            {session.popular && (
              <span className="absolute right-6 top-6 rounded-full bg-lime-300 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-950">
                Most booked
              </span>
            )}
            <p className={`text-xs font-mono uppercase tracking-[0.18em] ${session.popular ? "text-lime-300" : "text-neutral-500"}`}>
              {session.eyebrow}
            </p>
            <h2 className="mt-7 text-2xl font-medium tracking-tight sm:text-3xl">{session.title}</h2>
            <p className={`mt-4 min-h-20 leading-relaxed ${session.popular ? "text-white/65" : "text-neutral-600"}`}>
              {session.description}
            </p>
            <div className={`mt-6 flex items-end justify-between border-t pt-5 ${session.popular ? "border-white/15" : "border-neutral-100"}`}>
              <p className="text-3xl font-semibold tracking-tight">{formatPrice(session.priceInRupees)}</p>
              <p className={`pb-1 text-xs ${session.popular ? "text-white/55" : "text-neutral-500"}`}>
                {session.durationMinutes} minutes
              </p>
            </div>
            <p className={`mt-6 text-xs font-mono uppercase tracking-[0.16em] ${session.popular ? "text-white/45" : "text-neutral-400"}`}>
              Best for
            </p>
            <p className="mt-2 text-sm leading-relaxed">{session.bestFor}</p>
            <ul className={`mt-6 flex-1 space-y-3 border-t pt-5 text-sm ${session.popular ? "border-white/15 text-white/75" : "border-neutral-100 text-neutral-600"}`}>
              {session.includes.map((item) => (
                <li key={item} className="flex gap-3">
                  <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${session.popular ? "bg-lime-300" : "bg-(--primary-clr)"}`} />
                  {item}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => void startCheckout(session)}
              disabled={busySlug !== null || paymentNeedsSupport || !session.calendarUrl || !session.checkoutEnabled}
              className={`mt-8 inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-full px-5 py-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                session.popular
                  ? "bg-lime-300 text-neutral-950 hover:bg-white"
                  : "bg-[#121212] text-white hover:bg-neutral-700"
              }`}
            >
              {busySlug === session.slug
                ? "Preparing secure checkout…"
                : !session.calendarUrl
                  ? "Calendar not configured yet"
                  : !session.checkoutEnabled
                    ? "Secure checkout not available yet"
                  : `Book this session · ${formatPrice(session.priceInRupees)}`}
            </button>
          </article>
        ))}
      </div>

      {errorMessage && (
        <p role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm leading-relaxed text-red-800">
          {errorMessage}{" "}
          <a className="font-semibold underline underline-offset-2" href="mailto:hello@pakharsangve.com">
            Contact Anand
          </a>
        </p>
      )}

      {booking && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="session-booking-title"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-6"
        >
          <div className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between gap-5 border-b border-neutral-200 px-5 py-4 sm:px-7">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-neutral-500">Payment verified</p>
                <h2 id="session-booking-title" className="mt-1 text-lg font-medium text-neutral-950">
                  Choose a time for {booking.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setBooking(null)}
                aria-label="Close calendar"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-xl text-neutral-700 transition-colors hover:bg-neutral-200"
              >
                ×
              </button>
            </div>
            <iframe
              title={`Anand's calendar for ${booking.title}`}
              src={`${booking.url}${booking.url.includes("?") ? "&" : "?"}embed=true`}
              className="min-h-[65dvh] w-full flex-1 border-0"
              allow="payment"
            />
            <div className="border-t border-neutral-200 px-5 py-3 text-center text-xs text-neutral-500">
              If the calendar does not load,{" "}
              <a href={booking.url} target="_blank" rel="noreferrer" className="font-semibold text-neutral-900 underline underline-offset-2">
                open it in a new tab
              </a>
              .
            </div>
          </div>
        </div>
      )}
    </>
  );
}
