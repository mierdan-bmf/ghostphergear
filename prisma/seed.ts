/* Seeds the real Ghostphergear catalogue plus editable defaults.
 * Values marked PLACEHOLDER must be confirmed in the admin before launch
 * (the admin overview shows a launch checklist for them). */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

const SIZE_CHART = {
  unit: "cm",
  columns: ["M", "L", "XL"],
  rows: [
    { label: "Length", values: ["102", "104", "106"] },
    { label: "Waist", values: ["70", "73", "76"] },
    { label: "Hip", values: ["99", "103", "107"] },
    { label: "Leg opening", values: ["57", "58", "59"] },
  ],
};

async function main() {
  // ---- Currencies (rates refresh automatically from the ECB feed) ----
  const currencies = [
    { code: "MYR", name: "Malaysian Ringgit", symbol: "RM", rate: 1, sortOrder: 0 },
    { code: "SGD", name: "Singapore Dollar", symbol: "S$", rate: 0.31341, sortOrder: 1 },
    { code: "USD", name: "US Dollar", symbol: "US$", rate: 0.24286, sortOrder: 2 },
    { code: "GBP", name: "British Pound", symbol: "£", rate: 0.18534, sortOrder: 3 },
    { code: "AUD", name: "Australian Dollar", symbol: "A$", rate: 0.36601, sortOrder: 4 },
    { code: "EUR", name: "Euro", symbol: "€", rate: 0.22129, sortOrder: 5 },
  ];
  for (const c of currencies) {
    await db.currency.upsert({ where: { code: c.code }, update: {}, create: { ...c, source: "seed" } });
  }

  // ---- Category ----
  const bottoms = await db.category.upsert({
    where: { slug: "bottoms" },
    update: {},
    create: {
      name: "Bottoms",
      slug: "bottoms",
      description: "Wide-leg sweatpants with original Ghostphergear artwork.",
      image: "/images/campaign-ivy-stride.jpg",
      isFeatured: true,
      sortOrder: 0,
    },
  });

  // ---- Product: Infernal Chaos ----
  const slug = "infernal-chaos-wide-leg-sweatpants";
  const existing = await db.product.findUnique({ where: { slug } });
  if (!existing) {
    await db.product.create({
      data: {
        name: "Infernal Chaos Wide-Leg Sweatpants",
        slug,
        tagline: "Forge your shadows. Haunt the weights. Unleash your spirit.",
        description:
          "The first Ghostphergear piece. Black wide-leg sweatpants with chrome-white sigil artwork wrapping the front, hip and back, layered over a grey underprint. An elastic waistband with drawcord keeps them in place under load, and a zip pocket at the back holds your keys and card through a session.",
        fit: "Wide, straight leg with a relaxed drop. See the size guide for measurements.",
        material: null, // PLACEHOLDER: add fabric composition and weight
        care: null, // PLACEHOLDER: add care instructions
        specs: "Colour: Black\nWaistband: Elastic with drawcord\nPockets: Zip pocket at the back\nPrint: Front leg, side hip and back leg\nLogo: Ghostphergear wordmark on the front",
        sizeChart: JSON.stringify(SIZE_CHART),
        priceSen: 10000, // RM 100
        weightGrams: 700, // PLACEHOLDER shipping weight
        status: "ACTIVE",
        isFeatured: true,
        isBestSeller: false,
        isNewArrival: true,
        seoTitle: "Infernal Chaos Wide-Leg Sweatpants",
        seoDescription:
          "Black wide-leg sweatpants with chrome sigil artwork. Ghostphergear Collection 01 — Infernal Chaos. Ships from Malaysia worldwide.",
        categoryId: bottoms.id,
        images: {
          create: [
            { url: "/images/product-infernal-front.jpg", alt: "Infernal Chaos sweatpants, front", sortOrder: 0 },
            { url: "/images/product-infernal-back.jpg", alt: "Infernal Chaos sweatpants, back with zip pocket", sortOrder: 1 },
            { url: "/images/campaign-ivy-front.jpg", alt: "Worn from a low angle against dark leaves", sortOrder: 2 },
            { url: "/images/campaign-ivy-lowangle.jpg", alt: "Side print detail, worn", sortOrder: 3 },
            { url: "/images/campaign-ivy-stride.jpg", alt: "Front and hip prints in motion", sortOrder: 4 },
            { url: "/images/street-stairs-1.jpg", alt: "Worn on a stairwell with white sneakers", sortOrder: 5 },
            { url: "/images/gym-stance.jpg", alt: "Worn in the gym, front print", sortOrder: 6 },
            { url: "/images/gym-mirror-duo.jpg", alt: "Two lifters wearing the sweatpants, mirror shot", sortOrder: 7 },
          ],
        },
        variants: {
          create: ["M", "L", "XL"].map((size, i) => ({
            sku: `GPG-IC-PNT-BLK-${size}`,
            size,
            color: "Black",
            colorHex: "#0A0A0A",
            stock: 10,
            lowStockThreshold: 3,
            sortOrder: i,
          })),
        },
      },
    });
  }

  // ---- Shipping zones: free in Malaysia, RM 15 everywhere else ----
  if ((await db.shippingZone.count()) === 0) {
    const zones = [
      { name: "Peninsular Malaysia", countries: "MY", states: null, duties: false, rate: [0, null, 2, 4] },
      { name: "East Malaysia", countries: "MY", states: "Sabah,Sarawak,W.P. Labuan", duties: false, rate: [0, null, 3, 7] },
      { name: "Singapore & Brunei", countries: "SG,BN", states: null, duties: true, rate: [1500, null, 5, 8] },
      { name: "Southeast Asia", countries: "TH,ID,PH,VN,KH,LA,MM", states: null, duties: true, rate: [1500, null, 7, 14] },
      { name: "Australia & New Zealand", countries: "AU,NZ", states: null, duties: true, rate: [1500, null, 7, 14] },
      { name: "United Kingdom & Europe", countries: "GB,IE,DE,FR,NL,BE,LU,ES,PT,IT,AT,CH,SE,NO,DK,FI,PL,CZ,GR", states: null, duties: true, rate: [1500, null, 7, 15] },
      { name: "United States & Canada", countries: "US,CA", states: null, duties: true, rate: [1500, null, 8, 15] },
      { name: "Rest of world", countries: "*", states: null, duties: true, rate: [1500, null, 10, 20] },
    ] as const;
    for (const [i, z] of zones.entries()) {
      const [price, freeOver, min, max] = z.rate;
      await db.shippingZone.create({
        data: {
          name: z.name,
          countries: z.countries,
          states: z.states,
          dutiesMayApply: z.duties,
          sortOrder: i,
          rates: {
            create: [
              {
                name: z.countries === "MY" ? "Standard delivery" : "International tracked",
                priceSen: price,
                freeOverSen: freeOver,
                etaMinDays: min,
                etaMaxDays: max,
              },
            ],
          },
        },
      });
    }
  }

  // ---- Example discount code (inactive) ----
  await db.discountCode.upsert({
    where: { code: "LAUNCH10" },
    update: {},
    create: { code: "LAUNCH10", description: "10% off launch offer (example — inactive)", type: "PERCENT", value: 10, isActive: false },
  });

  // ---- First admin account, from .env ----
  const email = process.env.SEED_ADMIN_EMAIL?.toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (email && password) {
    await db.user.upsert({
      where: { email },
      update: { role: "ADMIN" },
      create: { email, name: "Store admin", role: "ADMIN", passwordHash: await bcrypt.hash(password, 12) },
    });
    console.log(`Admin account ready: ${email}`);
  } else {
    console.log("No SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD set — create an admin with `npm run admin:create`.");
  }
  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
