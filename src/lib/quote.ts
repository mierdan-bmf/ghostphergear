import "server-only";
import { db } from "./db";
import { shippingOptions, type ShippingOption } from "./shipping";
import { splitList } from "./utils";

// The single source of truth for prices. The cart page, checkout and order
// creation all call quoteCart() so the server never trusts client totals.

export type CartInput = { variantId: string; quantity: number }[];

export type QuoteLine = {
  variantId: string;
  productId: string;
  name: string;
  slug: string;
  image: string | null;
  size: string;
  color: string;
  sku: string;
  unitPriceSen: number;
  compareAtSen: number | null;
  quantity: number;
  stock: number;
  lineTotalSen: number;
  weightGrams: number;
  problem: string | null;
  options: { variantId: string; size: string; color: string; stock: number }[];
};

export type Quote = {
  lines: QuoteLine[];
  subtotalSen: number;
  discount: { code: string; amountSen: number; description: string | null } | null;
  discountError: string | null;
  shippingOptions: ShippingOption[];
  shipping: ShippingOption | null;
  shippingAvailable: boolean;
  taxSen: number;
  taxLabel: string | null;
  totalSen: number;
  weightGrams: number;
  dutiesMayApply: boolean;
  canCheckout: boolean;
};

const MAX_QTY = 10;

export async function validateDiscount(params: {
  code: string;
  subtotalSen: number;
  country?: string | null;
  email?: string | null;
}): Promise<{ ok: true; code: string; amountSen: number; description: string | null } | { ok: false; error: string }> {
  const code = params.code.trim().toUpperCase();
  if (!code) return { ok: false, error: "Enter a code." };
  const d = await db.discountCode.findUnique({ where: { code } });
  const now = new Date();
  if (!d || !d.isActive) return { ok: false, error: "That code isn't valid." };
  if (d.startsAt && d.startsAt > now) return { ok: false, error: "That code isn't active yet." };
  if (d.expiresAt && d.expiresAt < now) return { ok: false, error: "That code has expired." };
  if (d.maxUses != null && d.usedCount >= d.maxUses) return { ok: false, error: "That code has been fully redeemed." };
  if (params.subtotalSen < d.minSpendSen)
    return { ok: false, error: `Spend at least RM ${(d.minSpendSen / 100).toFixed(2)} to use this code.` };
  const countries = splitList(d.countries);
  if (countries.length && params.country && !countries.includes(params.country))
    return { ok: false, error: "That code isn't available for your country." };
  if (d.perCustomerLimit != null && params.email) {
    const used = await db.order.count({
      where: { discountCode: code, email: params.email.toLowerCase(), status: { notIn: ["CANCELLED"] } },
    });
    if (used >= d.perCustomerLimit) return { ok: false, error: "You've already used this code." };
  }
  const amount = d.type === "PERCENT" ? Math.round((params.subtotalSen * Math.min(d.value, 100)) / 100) : d.value;
  return { ok: true, code, amountSen: Math.min(amount, params.subtotalSen), description: d.description };
}

export async function quoteCart(params: {
  items: CartInput;
  country?: string | null;
  state?: string | null;
  shippingRateId?: string | null;
  discountCode?: string | null;
  email?: string | null;
}): Promise<Quote> {
  // Merge duplicate variants and clamp quantities.
  const merged = new Map<string, number>();
  for (const item of params.items.slice(0, 50)) {
    const q = Math.max(1, Math.min(MAX_QTY, Math.floor(Number(item.quantity) || 0)));
    merged.set(item.variantId, Math.min(MAX_QTY, (merged.get(item.variantId) || 0) + q));
  }

  const variants = await db.productVariant.findMany({
    where: { id: { in: [...merged.keys()] } },
    include: {
      product: {
        include: {
          images: { orderBy: { sortOrder: "asc" }, take: 1 },
          variants: { where: { isActive: true }, orderBy: { sortOrder: "asc" } },
        },
      },
    },
  });

  const lines: QuoteLine[] = [];
  for (const [variantId, quantity] of merged) {
    const v = variants.find((x) => x.id === variantId);
    if (!v) continue; // deleted variant: silently drop
    const unit = v.priceSen ?? v.product.priceSen;
    let problem: string | null = null;
    if (!v.isActive || v.product.status !== "ACTIVE") problem = "No longer available";
    else if (v.stock <= 0) problem = "Sold out";
    else if (v.stock < quantity) problem = `Only ${v.stock} left`;
    lines.push({
      variantId,
      productId: v.productId,
      name: v.product.name,
      slug: v.product.slug,
      image: v.product.images[0]?.url ?? null,
      size: v.size,
      color: v.color,
      sku: v.sku,
      unitPriceSen: unit,
      compareAtSen: v.product.compareAtSen,
      quantity,
      stock: v.stock,
      lineTotalSen: unit * quantity,
      weightGrams: v.product.weightGrams * quantity,
      problem,
      options: v.product.variants.map((o) => ({ variantId: o.id, size: o.size, color: o.color, stock: o.stock })),
    });
  }

  const subtotalSen = lines.reduce((s, l) => s + l.lineTotalSen, 0);
  const weightGrams = lines.reduce((s, l) => s + l.weightGrams, 0);

  let discount: Quote["discount"] = null;
  let discountError: string | null = null;
  if (params.discountCode && subtotalSen > 0) {
    const r = await validateDiscount({ code: params.discountCode, subtotalSen, country: params.country, email: params.email });
    if (r.ok) discount = { code: r.code, amountSen: r.amountSen, description: r.description };
    else discountError = r.error;
  }
  const afterDiscount = subtotalSen - (discount?.amountSen ?? 0);

  let options: ShippingOption[] = [];
  if (params.country && lines.length) {
    options = await shippingOptions({
      country: params.country,
      state: params.state,
      weightGrams,
      subtotalAfterDiscountSen: afterDiscount,
    });
  }
  const shipping = options.find((o) => o.id === params.shippingRateId) ?? options[0] ?? null;

  // Configurable taxes (none by default). Rates are added on top of prices.
  let taxSen = 0;
  let taxLabel: string | null = null;
  if (params.country && lines.length) {
    const rules = await db.taxRule.findMany({ where: { isActive: true, country: { in: [params.country, "*"] } } });
    const applicable = rules.filter((r) => !r.state || (params.state && r.state.toLowerCase() === params.state.toLowerCase()));
    for (const r of applicable) {
      const base = afterDiscount + (r.appliesToShipping ? shipping?.priceSen ?? 0 : 0);
      taxSen += Math.round((base * r.rateBasisPoints) / 10000);
    }
    if (applicable.length) taxLabel = applicable.map((r) => r.name).join(" + ");
  }

  const totalSen = afterDiscount + (shipping?.priceSen ?? 0) + taxSen;
  const canCheckout =
    lines.length > 0 && lines.every((l) => !l.problem) && Boolean(shipping) && Boolean(params.country);

  return {
    lines,
    subtotalSen,
    discount,
    discountError,
    shippingOptions: options,
    shipping,
    shippingAvailable: !params.country || options.length > 0,
    taxSen,
    taxLabel,
    totalSen,
    weightGrams,
    dutiesMayApply: Boolean(shipping?.dutiesMayApply),
    canCheckout,
  };
}
