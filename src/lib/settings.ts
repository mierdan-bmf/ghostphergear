import { cache } from "react";
import { STORE, isLaunched } from "./store-config";

// Site text: homepage, About, FAQ and policies. Contact details come from store-config.ts.
// Values in square brackets are placeholders that must be replaced before launch.

export type StoreSettings = {
  businessName: string;
  businessAddress: string;
  supportEmail: string;
  supportPhone: string;
  supportHours: string;
  // Every order is placed on the site and sent to this WhatsApp number; you reply with
  // payment details.
  whatsappNumber: string; // digits with country code, e.g. 60123456789
  whatsappHoldHours: number; // how long unpaid orders keep their stock reserved
  paymentInstructions: string; // shown on the order page after an order is placed
  instagramUrl: string;
  instagramHandle: string;
  tiktokUrl: string;
  tiktokHandle: string;
  telegramUrl: string;
  telegramHandle: string;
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
  tiktokHandle: "",
  telegramUrl: "",
  telegramHandle: "",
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
  promoBar: { enabled: true, text: "Infernal Chaos drops 8 December, 12am. Follow us so you don't miss it.", href: "/#follow" },
  hero: {
    eyebrow: "Collection 01 — Infernal Chaos · Drops 8 December",
    title: "Forge your shadows",
    subtitle: "Haunt the weights. Unleash your spirit.",
    image: "/images/campaign-ivy-front.jpg",
    videoUrl: "",
    ctaLabel: "View the pants",
    ctaHref: "/products/infernal-chaos-wide-leg-sweatpants",
    secondaryLabel: "Our story",
    secondaryHref: "/about",
    sideImages: ["/images/campaign-ivy-lowangle-hd.jpg", "/images/campaign-ivy-side.jpg"],
  },
  campaign: {
    eyebrow: "The Infernal Chaos pant",
    title: "Built wide. Printed loud.",
    body: "Wide-leg sweatpants with chrome sigil artwork running down the front and back. Made to move between the gym floor and the street.",
    image: "/images/campaign-ivy-lowangle-hd.jpg",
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
      q: "When does Infernal Chaos drop?",
      a: "8 December at 12am (Malaysia time). You can browse the collection now; buying opens at the drop.",
    },
    {
      q: "How will I know when it's live?",
      a: "Follow us on Telegram, TikTok and Instagram. We announce the drop and how to order there first.",
    },
    {
      q: "How do I pay?",
      a: "Once we've confirmed your order, we send payment details for DuitNow QR or bank transfer. We never ask for card details or passwords.",
    },
    {
      q: "When will my order ship?",
      a: "We'll tell you the expected ship date when we confirm your order, and send tracking once it's on its way.",
    },
    {
      q: "Which currency do I pay in?",
      a: "Our prices are in Malaysian Ringgit (MYR). Prices shown in other currencies on our site are estimates to help you compare. If you pay from outside Malaysia, your bank converts the amount and sets the final exchange rate.",
    },
    {
      q: "Do you ship internationally?",
      a: "Yes. Shipping is free within Malaysia. For other countries, message us on WhatsApp and we'll quote the shipping cost for your country before you pay. International orders may be charged import duties or taxes by the destination country.",
    },
    {
      q: "How do I find my size?",
      a: "Tap Size guide on the product page. It has the garment measurements and the height and weight each size usually fits. If you're between sizes, message us and we'll help.",
    },
    {
      q: "Can I return or exchange?",
      a: "See our Returns and Refund Policy for the full conditions and how to start a return.",
    },
  ],
};

// {whatsapp} is filled in from store-config.ts.
export const DEFAULT_POLICIES: Policies = {
  shipping: `## Where we ship
We ship from Malaysia to Malaysia and worldwide. If you're not sure whether we deliver to your country, ask us on WhatsApp before ordering.

## Shipping costs
Shipping is free within Malaysia. For orders outside Malaysia, we quote the shipping cost on WhatsApp based on your country and order, and you agree to it before paying.

## Processing time
Orders are packed within 3 business days after payment is confirmed. Orders are not shipped until payment is confirmed.

## Delivery times
We give you an estimated delivery time when we confirm your order. Estimates are not guarantees; delays can happen during peak periods, public holidays or customs inspection.

## Tracking
When your order ships, we send you the tracking number on WhatsApp.

## International orders, duties and taxes
Orders shipped outside Malaysia may be charged import duties, customs fees or local taxes by the destination country. These charges are not included in our prices and are paid by the customer.

## Lost or damaged parcels
Contact us within 7 days of the expected delivery date on WhatsApp at {whatsapp}, and we'll work with the courier to sort it out.`,
  returns: `## Size exchanges
If your size isn't right, you can exchange it for another size within 7 days of delivery, subject to stock.

## Conditions
Items must be unworn, unwashed, and returned with their original tags and packaging.

## Change of mind
We don't offer refunds for change of mind. Please check the size guide before ordering, or message us if you're unsure.

## How to start an exchange
Message us on WhatsApp at {whatsapp} with your name, order details and the size you'd like. We'll reply with instructions.

## Return shipping
The customer pays the cost of sending the item back and of sending the new size, unless the item is faulty or we sent the wrong item.

## Faulty or wrong items
If your item is faulty or not what you ordered, contact us within 7 days of delivery with photos. We'll replace it, or refund you in full if a replacement isn't available, and cover the shipping.

## Refunds
Approved refunds are made by bank transfer within 7 business days.`,
  privacy: `This policy explains how Ghostphergear ("we") collects and uses personal data, in line with Malaysia's Personal Data Protection Act 2010 (PDPA).

## What we collect
When you order or contact us, we collect the details you give us: your name, phone number, email, delivery address and the messages you send us. We count visits with Vercel Web Analytics, which is anonymous and uses no cookies. If you accept cookies, we may also collect browsing data through other analytics tools.

## Why we collect it
To confirm and deliver your order, reply to your questions, and improve the website.

## Who we share it with
Couriers, so they can deliver your order. We don't sell your personal data.

## Messaging apps
Orders and questions are handled through WhatsApp and our social media accounts, which are run by their own companies under their own privacy policies.

## Your rights
You can ask to see, correct or delete your personal data at any time by messaging us on WhatsApp at {whatsapp}.

## Retention
We keep order records for as long as needed for accounting and to handle exchanges, and other data only as long as needed.

## Contact
Ghostphergear, WhatsApp {whatsapp}.`,
  terms: `## About us
This website is run by Ghostphergear, a Malaysian clothing brand. Contact: WhatsApp {whatsapp}.

## Orders
Orders are confirmed with us directly on WhatsApp. An order is accepted once we confirm it and receive payment. We may cancel an order if an item is unavailable or priced in error, with a full refund of any payment made.

## Prices and payment
All prices are in Malaysian Ringgit (MYR). Prices shown in other currencies on the website are estimates only. Payment is made in MYR by DuitNow QR or bank transfer.

## Taxes and duties
Customers outside Malaysia are responsible for any import duties and taxes charged by their country.

## Product information
We try to show colours and prints accurately, but screens vary. Measurements in the size guide may vary by ±2 cm.

## Exchanges and returns
See our Returns and Refund Policy.

## Liability
Nothing in these terms limits your rights under the Consumer Protection Act 1999 or other applicable law.

## Governing law
These terms are governed by the laws of Malaysia.`,
};

export const getSettings = cache(async (): Promise<StoreSettings> => ({ ...DEFAULT_SETTINGS, ...STORE }));

// Before the drop the site talks about the countdown; after it, about ordering.
export const getContent = cache(async (): Promise<SiteContent> => {
  if (!isLaunched()) return DEFAULT_CONTENT;
  const c = DEFAULT_CONTENT;
  return {
    ...c,
    promoBar: { ...c.promoBar, text: "Infernal Chaos is out now. Order on WhatsApp · Free shipping in Malaysia.", href: c.hero.ctaHref },
    hero: { ...c.hero, eyebrow: "Collection 01 — Infernal Chaos · Out now", ctaLabel: "Order now" },
    faq: c.faq.map((f) =>
      f.q === "When does Infernal Chaos drop?"
        ? { q: "How do I order?", a: "Pick your size on the product page and tap Order on WhatsApp. Your order is written out for you; we reply to confirm it and send payment details." }
        : f.q === "How will I know when it's live?"
          ? { q: "How do I hear about restocks and new drops?", a: "Follow us on Telegram, TikTok and Instagram. We announce restocks and new drops there first." }
          : f,
    ),
  };
});

export const getPolicies = cache(async (): Promise<Policies> => {
  const wa = STORE.whatsappNumber.startsWith("60") ? `+60 ${STORE.whatsappNumber.slice(2)}` : `+${STORE.whatsappNumber}`;
  const fill = (t: string) => t.replaceAll("{whatsapp}", wa);
  return {
    shipping: fill(DEFAULT_POLICIES.shipping),
    returns: fill(DEFAULT_POLICIES.returns),
    privacy: fill(DEFAULT_POLICIES.privacy),
    terms: fill(DEFAULT_POLICIES.terms),
  };
});
