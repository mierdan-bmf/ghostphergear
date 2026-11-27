"use client";

import Script from "next/script";
import Link from "next/link";
import { useEffect, useState } from "react";

// Google Analytics 4 and Meta Pixel load only when their IDs are set in the
// environment AND the visitor accepts analytics cookies.
const GA_ID = process.env.NEXT_PUBLIC_GA_ID;
const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;
const CONSENT_KEY = "gpg_consent";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

const PIXEL_EVENTS: Record<string, string> = {
  add_to_cart: "AddToCart",
  begin_checkout: "InitiateCheckout",
  place_order: "Lead",
  view_item: "ViewContent",
  sign_up: "CompleteRegistration",
  newsletter_signup: "Subscribe",
};

export function track(event: string, params: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  window.gtag?.("event", event, params);
  const pixelEvent = PIXEL_EVENTS[event];
  if (pixelEvent) window.fbq?.("track", pixelEvent, { currency: params.currency, value: params.value });
}

export function Analytics() {
  const [consent, setConsent] = useState<"granted" | "denied" | null | "unknown">("unknown");

  useEffect(() => {
    const v = localStorage.getItem(CONSENT_KEY);
    setConsent(v === "granted" || v === "denied" ? v : null);
  }, []);

  if (!GA_ID && !PIXEL_ID) return null;

  const decide = (v: "granted" | "denied") => {
    localStorage.setItem(CONSENT_KEY, v);
    setConsent(v);
  };

  return (
    <>
      {consent === "granted" && GA_ID && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
          <Script id="ga" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA_ID}');`}
          </Script>
        </>
      )}
      {consent === "granted" && PIXEL_ID && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${PIXEL_ID}');fbq('track','PageView');`}
        </Script>
      )}
      {consent === null && (
        <div className="animate-fade-up fixed inset-x-3 bottom-3 z-[70] mx-auto max-w-xl border border-steel bg-iron p-4 text-sm text-chrome md:bottom-5">
          <p>
            We use analytics cookies to understand how the store is used. See our{" "}
            <Link href="/policies/privacy" className="link text-bone">
              privacy policy
            </Link>
            .
          </p>
          <div className="mt-3 flex gap-2">
            <button className="btn btn-primary btn-sm" onClick={() => decide("granted")}>
              Accept
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => decide("denied")}>
              Decline
            </button>
          </div>
        </div>
      )}
    </>
  );
}
