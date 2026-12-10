// ─────────────────────────────────────────────────────────────────────────────
// Ghostphergear store settings. Everything the site shows about the product,
// prices, stock, shipping and contact details lives in this one file.
// Change a value here, push to GitHub, and Vercel updates the live site.
// Money is in sen: RM 100 = 10000.
// ─────────────────────────────────────────────────────────────────────────────

export const STORE = {
  businessName: "Ghostphergear",
  businessAddress: "Malaysia",
  supportEmail: "", // leave empty to hide email on the site
  supportPhone: "",
  supportHours: "Mon–Fri, 10:00–18:00 (GMT+8)",
  whatsappNumber: "601153111215", // digits with country code (011-5311 1215)
  instagramUrl: "https://www.instagram.com/ghostpher.gear",
  instagramHandle: "ghostpher.gear",
  tiktokUrl: "https://www.tiktok.com/@ghostpher.gear",
  tiktokHandle: "ghostpher.gear",
  telegramUrl: "https://t.me/+YMF5Jji2EYM1Y2Jl",
  telegramHandle: "",
  facebookUrl: "",
};

// The drop. Until it opens, products can be viewed but not bought, and the site
// shows a countdown. Times are Malaysia time (+08:00).
export const LAUNCH = {
  opensAt: "2026-12-08T00:00:00+08:00", // 8 December, 12am
  label: "8 December, 12am",
  // "auto": orders open by themselves when the countdown reaches 0.
  // true: open now. false: keep closed (e.g. sold out or paused).
  ordersOpen: "auto" as "auto" | boolean,
};

// Whether the WhatsApp order button is showing right now.
export function isLaunched(now = Date.now()) {
  return LAUNCH.ordersOpen === "auto" ? now >= Date.parse(LAUNCH.opensAt) : LAUNCH.ordersOpen;
}

// Shipping, shown on the product page. Orders are confirmed on WhatsApp.
// Overseas prices are PER PAIR (one pair packed is about 0.8–1 kg). Each is set above
// the highest budget-courier rate found for 1 kg (Pos Malaysia / Ninja Van / J&T via
// EasyParcel, Dec 2026) plus a buffer for packaging and surcharges, so you never lose
// on postage. Rate found → charged:
export const SHIPPING = {
  // null: Malaysia shipping is quoted on WhatsApp. 0: free. Or a flat price in sen
  // (e.g. 800 = RM 8). FAQ and policy text in settings.ts say it is quoted on WhatsApp.
  malaysiaSen: null as number | null,
  // true: the site says overseas shipping is quoted on WhatsApp and hides the
  // prices below. Keep them as your guide when quoting. false: show them.
  quoteInternational: true,
  international: [
    { region: "Singapore", priceSen: 4500 }, // RM 20–36 → RM 45
    { region: "Brunei & rest of Southeast Asia", priceSen: 6500 }, // RM 40–55 → RM 65
    { region: "Australia, New Zealand & East Asia", priceSen: 11000 }, // RM 65–95 → RM 110
    { region: "UK & Europe", priceSen: 12500 }, // RM 95–110 → RM 125
    { region: "USA & Canada", priceSen: 16000 }, // RM 110–145 → RM 160
    { region: "Rest of world", priceSen: 18000 }, // not well covered → RM 180
  ],
};

export const CATEGORIES = [
  {
    id: "bottoms",
    name: "Bottoms",
    slug: "bottoms",
    description: "Wide-leg sweatpants with original Ghostphergear artwork.",
    image: "/images/campaign-ivy-stride.jpg",
    isFeatured: true,
  },
];

const sizeChart = {
  unit: "cm",
  columns: ["M", "L", "XL"],
  rows: [
    { label: "Length", values: ["102", "104", "106"] },
    { label: "Waist", values: ["70", "73", "76"] },
    { label: "Hip", values: ["99", "103", "107"] },
    { label: "Leg opening", values: ["57", "58", "59"] },
  ],
  // Recommended fit by body height and weight (an estimate)
  fits: [
    { label: "Height (cm)", values: ["160–173", "173–177", "178–185"] },
    { label: "Weight (kg)", values: ["45–70", "60–80", "65–90"] },
  ],
};

export const PRODUCTS = [
  {
    id: "infernal-chaos",
    slug: "infernal-chaos-wide-leg-sweatpants",
    name: "Infernal Chaos Wide-Leg Sweatpants",
    tagline: "Forge your shadows. Haunt the weights. Unleash your spirit.",
    description:
      "The first Ghostphergear piece. Black wide-leg sweatpants with chrome-white sigil artwork wrapping the front, hip and back, layered over a grey underprint. An elastic waistband with drawcord keeps them in place under load, and a pocket at the back holds your keys and card through a session.",
    fit: "Wide, straight leg with a relaxed drop. See the size guide for measurements.",
    material: "95% performance polyester, 5% cotton." as string | null,
    care: [
      "Machine wash cold (30°C).",
      "Air dry only. Don't tumble dry: synthetic fibres can shrink.",
      "Don't iron the print. If needed, use a cool iron, inside out only.",
      "Don't bleach.",
    ].join("\n") as string | null,
    specs: "Colour: Black\nStyle: Streetwear\nFabric: 95% polyester, 5% cotton\nWaistband: Elastic with drawcord\nPockets: Zip pocket at the back\nPrint: Front leg, side hip and back leg\nLogo: Ghostphergear wordmark on the front",
    sizeChart,
    priceSen: 10000, // RM 100
    compareAtSen: null as number | null, // a crossed-out "was" price, or null
    isFeatured: true,
    isBestSeller: false,
    isNewArrival: true,
    seoTitle: "Infernal Chaos Wide-Leg Sweatpants",
    seoDescription: "Black wide-leg sweatpants with chrome sigil artwork. Ghostphergear Collection 01 — Infernal Chaos. Ships from Malaysia worldwide.",
    categoryId: "bottoms",
    createdAt: new Date("2026-11-27"),
    images: [
      { url: "/images/infernal-flat-front.jpg", alt: "Infernal Chaos sweatpants, front" },
      { url: "/images/infernal-flat-back.jpg", alt: "Infernal Chaos sweatpants, back with zip pocket" },
      { url: "/images/infernal-worn-front.jpg", alt: "Worn, front view with drawcord and wordmark" },
      { url: "/images/infernal-worn-back.jpg", alt: "Worn, back view with leg print" },
      { url: "/images/campaign-ivy-stride.jpg", alt: "Hip and leg prints in motion against dark leaves" },
      { url: "/images/campaign-ivy-front.jpg", alt: "Worn from a low angle, front print and wordmark" },
      { url: "/images/campaign-ivy-side.jpg", alt: "Side view, leg print running to the hem" },
      { url: "/images/campaign-ivy-lowangle-hd.jpg", alt: "Low angle, hip print and wide leg" },
    ],
    // stock: how many are left in each size (0 = sold out)
    variants: [
      { size: "M", color: "Black", colorHex: "#0A0A0A", stock: 10, sku: "GPG-IC-PNT-BLK-M" },
      { size: "L", color: "Black", colorHex: "#0A0A0A", stock: 10, sku: "GPG-IC-PNT-BLK-L" },
      { size: "XL", color: "Black", colorHex: "#0A0A0A", stock: 10, sku: "GPG-IC-PNT-BLK-XL" },
    ],
  },
];

// Currencies shown as estimates (prices are always charged in MYR).
// Rates refresh daily from the European Central Bank; these are the fallback.
export const CURRENCIES = [
  { code: "MYR", name: "Malaysian Ringgit", symbol: "RM", rate: 1 },
  { code: "SGD", name: "Singapore Dollar", symbol: "S$", rate: 0.31341 },
  { code: "USD", name: "US Dollar", symbol: "US$", rate: 0.24286 },
  { code: "GBP", name: "British Pound", symbol: "£", rate: 0.18534 },
  { code: "AUD", name: "Australian Dollar", symbol: "A$", rate: 0.36601 },
  { code: "EUR", name: "Euro", symbol: "€", rate: 0.22129 },
];

// With a single product, "Shop" links go straight to it and the shop page,
// search, filters and category links are hidden. They return automatically
// when a second product is added above.
export const SINGLE_PRODUCT = PRODUCTS.length === 1 ? { slug: PRODUCTS[0].slug, href: `/products/${PRODUCTS[0].slug}` } : null;
