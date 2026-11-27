import { cache } from "react";
import { db } from "./db";
import { safeJson } from "./utils";

// Everything here is editable from Admin → Settings / Content / Policies.
// Values in square brackets are placeholders that must be replaced before launch.

export type StoreSettings = {
  businessName: string;
  businessAddress: string;
  supportEmail: string;
  supportPhone: string;
  supportHours: string;
  // Every order is placed on the site and sent to this WhatsApp number; you reply with
  // payment details and record the payment in Admin → Orders.
  whatsappNumber: string; // digits with country code, e.g. 60123456789
  whatsappHoldHours: number; // how long unpaid orders keep their stock reserved
  paymentInstructions: string; // shown on the order page after an order is placed
  instagramUrl: string;
  instagramHandle: string;
  tiktokUrl: string;
  facebookUrl: string;
  lowStockEmailAlerts: boolean;
  launch: {
    priceConfirmed: boolean;
    stockConfirmed: boolean;
    shippingRatesConfirmed: boolean;
    policiesReviewed: boolean;
    businessDetailsComplete: boolean;
  };
};

export type FaqItem = { q: string; a: string };

export type SiteContent = {
  promoBar: { enabled: boolean; text: string; href: string };
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    image: string;
    videoUrl: string;
    ctaLabel: string;
    ctaHref: string;
    secondaryLabel: string;
    secondaryHref: string;
    sideImages: string[];
  };
  campaign: { eyebrow: string; title: string; body: string; image: string; ctaLabel: string; ctaHref: string };
  story: { eyebrow: string; title: string; body: string; image: string };
  pillars: { title: string; body: string }[];
  about: { title: string; intro: string; philosophy: string; mission: string; vision: string; difference: string; quality: string };
  faq: FaqItem[];
};

export type Policies = { shipping: string; returns: string; privacy: string; terms: string };

export const DEFAULT_SETTINGS: StoreSettings = {
  businessName: "Ghostphergear",
  businessAddress: "[Business address], Malaysia",
  supportEmail: "",
  supportPhone: "",
  supportHours: "Mon–Fri, 10:00–18:00 (GMT+8)",
  whatsappNumber: "",
  instagramUrl: "",
  instagramHandle: "",
  tiktokUrl: "",
  facebookUrl: "",
  whatsappHoldHours: 48,
  paymentInstructions:
    "Tap the button to send your order to us on WhatsApp. We'll confirm your size is reserved and reply with payment details (DuitNow QR or bank transfer). Your order ships once payment is confirmed.",
  lowStockEmailAlerts: false,
  launch: {
    priceConfirmed: false,
    stockConfirmed: false,
    shippingRatesConfirmed: false,
    policiesReviewed: false,
    businessDetailsComplete: false,
  },
};

export const DEFAULT_CONTENT: SiteContent = {
  promoBar: { enabled: true, text: "Infernal Chaos — pre-orders open. Free shipping in Malaysia.", href: "/shop" },
  hero: {
    eyebrow: "Collection 01 — Infernal Chaos",
    title: "Forge your shadows",
    subtitle: "Haunt the weights. Unleash your spirit.",
    image: "/images/campaign-ivy-front.jpg",
    videoUrl: "",
    ctaLabel: "Shop the drop",
    ctaHref: "/shop",
    secondaryLabel: "Our story",
    secondaryHref: "/about",
    sideImages: ["/images/campaign-ivy-lowangle.jpg", "/images/campaign-ivy-side.jpg"],
  },
  campaign: {
    eyebrow: "The Infernal Chaos pant",
    title: "Built wide. Printed loud.",
    body: "Wide-leg sweatpants with chrome sigil artwork running down the front and back. Made to move between the gym floor and the street.",
    image: "/images/campaign-ivy-lowangle.jpg",
    ctaLabel: "View the pant",
    ctaHref: "/products/infernal-chaos-wide-leg-sweatpants",
  },
  story: {
    eyebrow: "Ghostphergear",
    title: "For the ones who train in the dark",
    body: "Ghostphergear is a Malaysian label made for late sessions, heavy sets and the discipline nobody sees. Every piece starts with original artwork and ends on the gym floor.",
    image: "/images/street-stairs-night.jpg",
  },
  pillars: [
    { title: "Strength", body: "Cut for lifting, squatting and moving without thinking about your clothes." },
    { title: "Discipline", body: "Small drops, considered pieces. We'd rather make one thing well." },
    { title: "Identity", body: "Original artwork you won't find on anyone else's rack." },
  ],
  about: {
    title: "Forge your shadows",
    intro:
      "Ghostphergear started with a simple idea: gym clothes should look the way training feels. Heavy, focused and a little dark.",
    philosophy:
      "Training is a private ritual. The early alarms, the empty gym, the last rep nobody watches. We design for that side of it.",
    mission: "To make gym and streetwear pieces with original artwork that hold up to real training.",
    vision: "A Malaysian label worn wherever people take their training seriously.",
    difference:
      "Every graphic is drawn for Ghostphergear. We release in small collections instead of endless restocks, so each drop stays distinct.",
    quality:
      "We check every batch before it ships. If something isn't right with your order, message us and we'll sort it out under our returns policy.",
  },
  faq: [
    {
      q: "How do I pre-order?",
      a: "Choose your size and quantity on the product page and tap Pre-order on WhatsApp. WhatsApp opens with your pre-order already written out, so just send it. We reply to confirm your size, the shipping cost and payment details.",
    },
    {
      q: "How do I pay?",
      a: "Once we've confirmed your pre-order on WhatsApp, we send payment details for DuitNow QR or bank transfer. We never ask for card details or passwords.",
    },
    {
      q: "When will my pre-order ship?",
      a: "We'll tell you the expected ship date on WhatsApp when we confirm your pre-order, and send tracking once it's on its way.",
    },
    {
      q: "Which currency do I pay in?",
      a: "Our prices are in Malaysian Ringgit (MYR). Prices shown in other currencies on our site are estimates to help you compare. If you pay from outside Malaysia, your bank converts the amount and sets the final exchange rate.",
    },
    {
      q: "Do you ship internationally?",
      a: "Yes. Shipping prices are shown on each product page and we confirm the total on WhatsApp. International orders may be charged import duties or taxes by the destination country.",
    },
    {
      q: "How do I find my size?",
      a: "Every product page has a size guide with measurements in centimetres. If you're between sizes, contact us and we'll help.",
    },
    {
      q: "Can I return or exchange?",
      a: "See our Returns and Refund Policy for the full conditions and how to start a return.",
    },
  ],
};

const policyBanner = "> Placeholder text. Have this policy reviewed before launch and replace every item in [square brackets].";

export const DEFAULT_POLICIES: Policies = {
  shipping: `${policyBanner}

## Where we ship
We ship from Malaysia worldwide. If you're not sure whether we deliver to your country, ask us on WhatsApp before pre-ordering.

## Processing time
Orders are packed within [1–3] business days after payment is confirmed. Orders are not shipped until payment is confirmed.

## Shipping rates and delivery times
Shipping prices are shown on the product page and confirmed with you on WhatsApp, together with an estimated delivery time. Estimates are not guarantees; delays can happen during peak periods, public holidays or customs inspection.

## Tracking
When your order ships we add a tracking number to your order page and email it to you.

## International orders, duties and taxes
Orders shipped outside Malaysia may be charged import duties, customs fees or local taxes by the destination country. Unless we tell you otherwise when confirming your order, these charges are not included in your order total and are the customer's responsibility.

## Lost or damaged parcels
Contact us within [7] days of the expected delivery date at [support email].`,
  returns: `${policyBanner}

## Returns window
You can request a return or exchange within [14] days of delivery.

## Conditions
Items must be unworn, unwashed and returned with original tags and packaging. [Sale items are final sale.]

## How to start a return
Email [support email] or use our contact form with your order number and the reason for the return. We'll reply with instructions.

## Return shipping
[Customers pay return shipping unless the item is faulty or we sent the wrong item.]

## Refunds
Approved refunds are made to the original payment method within [7–14] business days after we receive and inspect the item.

## Faulty or wrong items
If your item is faulty or not what you ordered, contact us within [7] days of delivery with photos and we'll make it right.`,
  privacy: `${policyBanner}

This policy explains how Ghostphergear ("we") collects and uses personal data, in line with Malaysia's Personal Data Protection Act 2010 (PDPA).

## What we collect
Name, email, phone number, shipping and billing addresses, order history, and messages you send us. If you accept analytics cookies, we also collect browsing data through Google Analytics and Meta Pixel.

## Why we collect it
To process and deliver orders, provide customer support, send marketing emails you've opted into, and improve the store.

## Who we share it with
Couriers (to deliver your order), payment providers (to process payment), and service providers who host the store or send email. We don't sell your personal data.

## International transfers
Some service providers store data outside Malaysia. [List providers and locations.]

## Your rights
You can ask to access, correct or delete your personal data, and withdraw marketing consent at any time, by contacting [support email].

## Retention
We keep order records for [7] years for accounting purposes, and other data only as long as needed.

## Contact
Ghostphergear, [your address], [support email].`,
  terms: `${policyBanner}

## About us
This store is operated by Ghostphergear ([your full name]), [your address], Malaysia.

## Orders
Placing an order is an offer to buy. A contract is formed when we confirm payment. We may cancel orders that are unpaid after the holding period, or where an item is unavailable or priced in error, with a full refund of any payment made.

## Prices and currency
All prices are set in Malaysian Ringgit (MYR). Prices shown in other currencies on the website are estimates. At payment, customers outside Malaysia may be offered the option to pay in their local currency at an exchange rate set by our payment provider, which includes a conversion fee; otherwise the charge is made in MYR.

## Taxes and duties
[State whether prices include any applicable Malaysian tax.] International customers are responsible for import duties and taxes unless we tell you otherwise when confirming your order.

## Product information
We try to show colours and prints accurately, but screens vary. Measurements in the size guide may vary by [±2 cm].

## Liability
Nothing in these terms limits your rights under the Consumer Protection Act 1999 or other applicable law.

## Governing law
These terms are governed by the laws of Malaysia.`,
};

async function readSetting<T>(key: string, fallback: T): Promise<T> {
  const row = await db.setting.findUnique({ where: { key } });
  if (!row) return fallback;
  const parsed = safeJson<Partial<T>>(row.value, {});
  if (Array.isArray(fallback)) return (parsed as T) ?? fallback;
  return { ...fallback, ...parsed };
}

export const getSettings = cache(async () => {
  const s = await readSetting<StoreSettings>("store", DEFAULT_SETTINGS);
  return { ...s, launch: { ...DEFAULT_SETTINGS.launch, ...(s.launch || {}) } };
});

export const getContent = cache(async () => {
  const c = await readSetting<SiteContent>("content", DEFAULT_CONTENT);
  return {
    ...c,
    promoBar: { ...DEFAULT_CONTENT.promoBar, ...c.promoBar },
    hero: { ...DEFAULT_CONTENT.hero, ...c.hero },
    campaign: { ...DEFAULT_CONTENT.campaign, ...c.campaign },
    story: { ...DEFAULT_CONTENT.story, ...c.story },
    about: { ...DEFAULT_CONTENT.about, ...c.about },
    pillars: c.pillars?.length ? c.pillars : DEFAULT_CONTENT.pillars,
    faq: c.faq?.length ? c.faq : DEFAULT_CONTENT.faq,
  };
});

export const getPolicies = cache(async () => readSetting<Policies>("policies", DEFAULT_POLICIES));

export async function saveSetting(key: "store" | "content" | "policies", value: unknown) {
  const json = JSON.stringify(value);
  await db.setting.upsert({ where: { key }, update: { value: json }, create: { key, value: json } });
}
