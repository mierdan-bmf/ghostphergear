"use server";

// Every action here starts with requireAdmin(section): the admin UI being hidden
// is not security, this check is.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { saveImage } from "@/lib/storage";
import { slugify, splitList } from "@/lib/utils";
import { myrToSen } from "@/lib/money";
import { getContent, getPolicies, getSettings, saveSetting } from "@/lib/settings";
import { recordPayment, refundOrder, updateOrderStatus, OrderError, ORDER_STATUSES } from "@/lib/orders";
import { refreshRates } from "@/lib/currency";

export type AdminState = { ok: boolean; message: string } | null;

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const optStr = (fd: FormData, k: string) => str(fd, k) || null;
const bool = (fd: FormData, k: string) => fd.get(k) === "on" || fd.get(k) === "true";
const money = (fd: FormData, k: string) => {
  const v = str(fd, k);
  if (!v) return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) throw new Error(`"${k}" must be a positive amount.`);
  return myrToSen(n);
};
const int = (fd: FormData, k: string, fallback = 0) => {
  const v = str(fd, k);
  if (!v) return fallback;
  const n = Math.floor(Number(v));
  if (!Number.isFinite(n)) throw new Error(`"${k}" must be a number.`);
  return n;
};
const optInt = (fd: FormData, k: string) => (str(fd, k) ? int(fd, k) : null);
// datetime-local inputs are entered in Malaysia time (GMT+8).
const optDate = (fd: FormData, k: string) => {
  const v = str(fd, k);
  if (!v) return null;
  const d = new Date(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v) ? `${v}:00+08:00` : v);
  if (isNaN(d.getTime())) throw new Error(`"${k}" isn't a valid date.`);
  return d;
};

function fail(err: unknown): AdminState {
  if (err instanceof OrderError) return { ok: false, message: err.message };
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002")
    return { ok: false, message: `That ${String(err.meta?.target ?? "value")} is already in use.` };
  if (err instanceof Error && !("digest" in err)) return { ok: false, message: err.message };
  throw err; // re-throw redirects / unknown errors
}

// ---------------- Products ----------------

export async function saveProduct(_: AdminState, fd: FormData): Promise<AdminState> {
  await requireAdmin("products");
  let id = str(fd, "id");
  try {
    const name = str(fd, "name");
    if (!name) return { ok: false, message: "Enter a product name." };
    const priceSen = money(fd, "price");
    if (priceSen == null || priceSen <= 0) return { ok: false, message: "Enter a price above zero." };
    const compareAtSen = money(fd, "compareAt");
    if (compareAtSen != null && compareAtSen <= priceSen) return { ok: false, message: "The original price must be higher than the sale price, or left empty." };
    const sizeChartRaw = str(fd, "sizeChart");
    if (sizeChartRaw) {
      try {
        const c = JSON.parse(sizeChartRaw);
        if (!Array.isArray(c.columns) || !Array.isArray(c.rows)) throw new Error();
      } catch {
        return { ok: false, message: "The size chart isn't valid. Use the size chart editor." };
      }
    }
    const data = {
      name,
      slug: slugify(str(fd, "slug") || name),
      tagline: optStr(fd, "tagline"),
      description: str(fd, "description"),
      fit: optStr(fd, "fit"),
      material: optStr(fd, "material"),
      care: optStr(fd, "care"),
      specs: optStr(fd, "specs"),
      sizeChart: sizeChartRaw || null,
      priceSen,
      compareAtSen,
      weightGrams: int(fd, "weightGrams", 600),
      status: ["DRAFT", "ACTIVE", "ARCHIVED"].includes(str(fd, "status")) ? str(fd, "status") : "DRAFT",
      isFeatured: bool(fd, "isFeatured"),
      isBestSeller: bool(fd, "isBestSeller"),
      isNewArrival: bool(fd, "isNewArrival"),
      seoTitle: optStr(fd, "seoTitle"),
      seoDescription: optStr(fd, "seoDescription"),
      categoryId: optStr(fd, "categoryId"),
    };
    if (!data.description) return { ok: false, message: "Add a description." };
    if (id) await db.product.update({ where: { id }, data });
    else id = (await db.product.create({ data })).id;

    // New image uploads
    const files = fd.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
    if (files.length) {
      const count = await db.productImage.count({ where: { productId: id } });
      for (const [i, f] of files.entries()) {
        const url = await saveImage(f);
        await db.productImage.create({ data: { productId: id, url, alt: name, sortOrder: count + i } });
      }
    }
  } catch (err) {
    return fail(err);
  }
  revalidatePath("/", "layout");
  if (!str(fd, "id")) redirect(`/admin/products/${id}?created=1`);
  return { ok: true, message: "Product saved." };
}

export async function deleteProduct(fd: FormData) {
  await requireAdmin("products");
  const id = str(fd, "id");
  const used = await db.orderItem.count({ where: { productId: id } });
  if (used) {
    // Keep order history intact: archive instead of deleting.
    await db.product.update({ where: { id }, data: { status: "ARCHIVED" } });
  } else {
    await db.product.delete({ where: { id } });
  }
  revalidatePath("/", "layout");
  redirect("/admin/products");
}

export async function updateImage(fd: FormData) {
  await requireAdmin("products");
  const id = str(fd, "id");
  const op = str(fd, "op");
  const img = await db.productImage.findUnique({ where: { id } });
  if (!img) return;
  if (op === "delete") await db.productImage.delete({ where: { id } });
  if (op === "alt") await db.productImage.update({ where: { id }, data: { alt: str(fd, "alt").slice(0, 200) || null } });
  if (op === "up" || op === "down") {
    const all = await db.productImage.findMany({ where: { productId: img.productId }, orderBy: { sortOrder: "asc" } });
    const i = all.findIndex((x) => x.id === id);
    const j = op === "up" ? i - 1 : i + 1;
    if (j >= 0 && j < all.length) {
      [all[i], all[j]] = [all[j], all[i]];
      await db.$transaction(all.map((x, k) => db.productImage.update({ where: { id: x.id }, data: { sortOrder: k } })));
    }
  }
  revalidatePath("/", "layout");
}

export async function saveVariant(_: AdminState, fd: FormData): Promise<AdminState> {
  await requireAdmin("products");
  try {
    const id = str(fd, "id");
    const productId = str(fd, "productId");
    const size = str(fd, "size").toUpperCase();
    const color = str(fd, "color");
    if (!size || !color) return { ok: false, message: "Enter a size and colour." };
    const product = await db.product.findUniqueOrThrow({ where: { id: productId } });
    const sku = (str(fd, "sku") || `${slugify(product.name).toUpperCase().slice(0, 12)}-${color.slice(0, 3).toUpperCase()}-${size}`).toUpperCase();
    const data = {
      size,
      color,
      colorHex: optStr(fd, "colorHex"),
      sku,
      stock: Math.max(0, int(fd, "stock")),
      lowStockThreshold: Math.max(0, int(fd, "lowStockThreshold", 3)),
      priceSen: money(fd, "price"),
      isActive: fd.has("_hasActive") ? bool(fd, "isActive") : true,
      sortOrder: int(fd, "sortOrder"),
    };
    if (id) await db.productVariant.update({ where: { id }, data });
    else await db.productVariant.create({ data: { ...data, productId } });
  } catch (err) {
    return fail(err);
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Variant saved." };
}

export async function deleteVariant(fd: FormData) {
  await requireAdmin("products");
  const id = str(fd, "id");
  const used = await db.orderItem.count({ where: { variantId: id } });
  if (used) await db.productVariant.update({ where: { id }, data: { isActive: false } });
  else await db.productVariant.delete({ where: { id } });
  revalidatePath("/", "layout");
}

export async function setStock(_: AdminState, fd: FormData): Promise<AdminState> {
  await requireAdmin("inventory");
  const id = str(fd, "id");
  const mode = str(fd, "mode"); // set | add
  try {
    const n = int(fd, "amount");
    if (mode === "add") {
      const v = await db.productVariant.findUniqueOrThrow({ where: { id } });
      if (v.stock + n < 0) return { ok: false, message: "Stock can't go below zero." };
      await db.productVariant.update({ where: { id }, data: { stock: { increment: n } } });
    } else {
      if (n < 0) return { ok: false, message: "Stock can't be negative." };
      await db.productVariant.update({ where: { id }, data: { stock: n } });
    }
  } catch (err) {
    return fail(err);
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Stock updated." };
}

// ---------------- Categories ----------------

export async function saveCategory(_: AdminState, fd: FormData): Promise<AdminState> {
  await requireAdmin("products");
  try {
    const id = str(fd, "id");
    const name = str(fd, "name");
    if (!name) return { ok: false, message: "Enter a name." };
    let image = optStr(fd, "imageUrl");
    const file = fd.get("image");
    if (file instanceof File && file.size > 0) image = await saveImage(file);
    const data = {
      name,
      slug: slugify(str(fd, "slug") || name),
      description: optStr(fd, "description"),
      image,
      isFeatured: bool(fd, "isFeatured"),
      isActive: bool(fd, "isActive"),
      sortOrder: int(fd, "sortOrder"),
    };
    if (id) await db.category.update({ where: { id }, data });
    else await db.category.create({ data });
  } catch (err) {
    return fail(err);
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Category saved." };
}

export async function deleteCategory(fd: FormData) {
  await requireAdmin("products");
  await db.category.delete({ where: { id: str(fd, "id") } }); // products keep existing (category set to null)
  revalidatePath("/", "layout");
}

// ---------------- Orders ----------------

export async function adminRecordPayment(_: AdminState, fd: FormData): Promise<AdminState> {
  const admin = await requireAdmin("orders");
  try {
    const amount = money(fd, "amount");
    if (!amount) return { ok: false, message: "Enter the amount received." };
    if (!bool(fd, "confirm")) return { ok: false, message: "Tick the box to confirm the money has arrived in your account." };
    await recordPayment({
      orderId: str(fd, "orderId"),
      method: str(fd, "method") || "Bank transfer",
      amountSen: amount,
      reference: str(fd, "reference"),
      note: str(fd, "note"),
      actor: admin.email,
    });
  } catch (err) {
    return fail(err);
  }
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Payment recorded. Order marked as paid." };
}

export async function adminUpdateStatus(_: AdminState, fd: FormData): Promise<AdminState> {
  const admin = await requireAdmin("orders");
  try {
    const status = str(fd, "status") as (typeof ORDER_STATUSES)[number];
    if (!ORDER_STATUSES.includes(status)) return { ok: false, message: "Choose a status." };
    await updateOrderStatus({
      orderId: str(fd, "orderId"),
      status,
      actor: admin.email,
      message: str(fd, "message") || undefined,
      tracking: { carrier: str(fd, "carrier"), number: str(fd, "trackingNumber"), url: str(fd, "trackingUrl") },
    });
  } catch (err) {
    return fail(err);
  }
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Order updated." };
}

export async function adminUpdateTracking(_: AdminState, fd: FormData): Promise<AdminState> {
  const admin = await requireAdmin("orders");
  const orderId = str(fd, "orderId");
  const trackingUrl = str(fd, "trackingUrl");
  if (trackingUrl && !/^https:\/\//.test(trackingUrl)) return { ok: false, message: "Tracking links must start with https://" };
  await db.order.update({
    where: { id: orderId },
    data: { trackingCarrier: optStr(fd, "carrier"), trackingNumber: optStr(fd, "trackingNumber"), trackingUrl: trackingUrl || null, adminNote: optStr(fd, "adminNote") },
  });
  await db.orderEvent.create({ data: { orderId, message: "Order details updated.", isPublic: false, actor: admin.email } });
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Saved." };
}

export async function adminRefund(_: AdminState, fd: FormData): Promise<AdminState> {
  const admin = await requireAdmin("orders");
  try {
    const amount = money(fd, "amount");
    const orderId = str(fd, "orderId");
    if (!amount) return { ok: false, message: "Enter the refund amount." };
    if (!bool(fd, "confirm")) return { ok: false, message: "Tick the box to confirm you've sent the refund to the customer." };
    const payments = await db.payment.findMany({ where: { orderId } });
    const refundable = payments.filter((p) => p.status === "SUCCEEDED" || p.status === "REFUNDED").reduce((s, p) => s + p.amountSen, 0);
    if (amount > refundable) return { ok: false, message: `You can refund at most RM ${(refundable / 100).toFixed(2)}.` };
    // You send the money back yourself (bank transfer / DuitNow); this records it.
    await refundOrder({ orderId, amountSen: amount, restock: bool(fd, "restock"), reason: str(fd, "reason"), actor: admin.email });
  } catch (err) {
    return fail(err);
  }
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Refund recorded." };
}

// ---------------- Customers ----------------

export async function setUserRole(_: AdminState, fd: FormData): Promise<AdminState> {
  const admin = await requireAdmin("settings"); // ADMIN only
  const id = str(fd, "id");
  const role = str(fd, "role");
  if (!["CUSTOMER", "STAFF", "ADMIN"].includes(role)) return { ok: false, message: "Invalid role." };
  if (id === admin.id && role !== "ADMIN") return { ok: false, message: "You can't remove your own admin access." };
  await db.user.update({ where: { id }, data: { role } });
  if (role === "CUSTOMER") await db.session.deleteMany({ where: { userId: id } });
  revalidatePath("/admin/customers");
  return { ok: true, message: "Role updated." };
}

export async function updateCustomer(_: AdminState, fd: FormData): Promise<AdminState> {
  await requireAdmin("customers");
  await db.user.update({ where: { id: str(fd, "id") }, data: { name: str(fd, "name") || "Customer", phone: optStr(fd, "phone") } });
  revalidatePath("/admin/customers");
  return { ok: true, message: "Customer saved." };
}

// ---------------- Discounts ----------------

export async function saveDiscount(_: AdminState, fd: FormData): Promise<AdminState> {
  await requireAdmin("discounts");
  try {
    const id = str(fd, "id");
    const code = str(fd, "code").toUpperCase().replace(/\s+/g, "");
    if (!/^[A-Z0-9_-]{3,40}$/.test(code)) return { ok: false, message: "Codes use 3–40 letters, numbers, - or _." };
    const type = str(fd, "type") === "FIXED" ? "FIXED" : "PERCENT";
    const value = type === "PERCENT" ? int(fd, "value") : money(fd, "value") ?? 0;
    if (type === "PERCENT" && (value < 1 || value > 100)) return { ok: false, message: "Percent must be between 1 and 100." };
    if (type === "FIXED" && value <= 0) return { ok: false, message: "Enter a discount amount." };
    const data = {
      code,
      description: optStr(fd, "description"),
      type,
      value,
      minSpendSen: money(fd, "minSpend") ?? 0,
      maxUses: optInt(fd, "maxUses"),
      perCustomerLimit: optInt(fd, "perCustomerLimit"),
      countries: splitList(str(fd, "countries").toUpperCase()).join(",") || null,
      startsAt: optDate(fd, "startsAt"),
      expiresAt: optDate(fd, "expiresAt"),
      isActive: bool(fd, "isActive"),
    };
    if (id) await db.discountCode.update({ where: { id }, data });
    else await db.discountCode.create({ data });
  } catch (err) {
    return fail(err);
  }
  revalidatePath("/admin/discounts");
  return { ok: true, message: "Discount saved." };
}

export async function deleteDiscount(fd: FormData) {
  await requireAdmin("discounts");
  await db.discountCode.delete({ where: { id: str(fd, "id") } });
  revalidatePath("/admin/discounts");
}

// ---------------- Shipping & tax ----------------

export async function saveZone(_: AdminState, fd: FormData): Promise<AdminState> {
  await requireAdmin("shipping");
  try {
    const id = str(fd, "id");
    const countries = splitList(str(fd, "countries").toUpperCase());
    if (!countries.length || countries.some((c) => c !== "*" && !/^[A-Z]{2}$/.test(c)))
      return { ok: false, message: "Countries must be 2-letter codes separated by commas (or * for rest of world)." };
    const data = {
      name: str(fd, "name") || "Zone",
      countries: countries.join(","),
      states: splitList(str(fd, "states")).join(",") || null,
      dutiesMayApply: bool(fd, "dutiesMayApply"),
      isActive: bool(fd, "isActive"),
      sortOrder: int(fd, "sortOrder"),
    };
    if (id) await db.shippingZone.update({ where: { id }, data });
    else await db.shippingZone.create({ data });
  } catch (err) {
    return fail(err);
  }
  revalidatePath("/admin/shipping");
  return { ok: true, message: "Zone saved." };
}

export async function deleteZone(fd: FormData) {
  await requireAdmin("shipping");
  await db.shippingZone.delete({ where: { id: str(fd, "id") } });
  revalidatePath("/admin/shipping");
}

export async function saveRate(_: AdminState, fd: FormData): Promise<AdminState> {
  await requireAdmin("shipping");
  try {
    const id = str(fd, "id");
    const etaMin = int(fd, "etaMinDays", 1);
    const etaMax = int(fd, "etaMaxDays", etaMin);
    if (etaMax < etaMin) return { ok: false, message: "Maximum days must be at least the minimum." };
    const data = {
      zoneId: str(fd, "zoneId"),
      name: str(fd, "name") || "Standard",
      carrier: optStr(fd, "carrier"),
      priceSen: money(fd, "price") ?? 0,
      freeOverSen: money(fd, "freeOver"),
      minWeightG: int(fd, "minWeightG"),
      maxWeightG: optInt(fd, "maxWeightG"),
      etaMinDays: etaMin,
      etaMaxDays: etaMax,
      isActive: bool(fd, "isActive"),
      sortOrder: int(fd, "sortOrder"),
    };
    if (id) await db.shippingRate.update({ where: { id }, data });
    else await db.shippingRate.create({ data });
  } catch (err) {
    return fail(err);
  }
  revalidatePath("/admin/shipping");
  return { ok: true, message: "Rate saved." };
}

export async function deleteRate(fd: FormData) {
  await requireAdmin("shipping");
  await db.shippingRate.delete({ where: { id: str(fd, "id") } });
  revalidatePath("/admin/shipping");
}

export async function saveTaxRule(_: AdminState, fd: FormData): Promise<AdminState> {
  await requireAdmin("shipping");
  try {
    const id = str(fd, "id");
    const pct = Number(str(fd, "rate"));
    if (!Number.isFinite(pct) || pct < 0 || pct > 100) return { ok: false, message: "Enter a rate between 0 and 100." };
    const country = str(fd, "country").toUpperCase();
    if (country !== "*" && !/^[A-Z]{2}$/.test(country)) return { ok: false, message: "Country must be a 2-letter code or *." };
    const data = {
      name: str(fd, "name") || "Tax",
      country,
      state: optStr(fd, "state"),
      rateBasisPoints: Math.round(pct * 100),
      appliesToShipping: bool(fd, "appliesToShipping"),
      isActive: bool(fd, "isActive"),
    };
    if (id) await db.taxRule.update({ where: { id }, data });
    else await db.taxRule.create({ data });
  } catch (err) {
    return fail(err);
  }
  revalidatePath("/admin/shipping");
  return { ok: true, message: "Tax rule saved." };
}

export async function deleteTaxRule(fd: FormData) {
  await requireAdmin("shipping");
  await db.taxRule.delete({ where: { id: str(fd, "id") } });
  revalidatePath("/admin/shipping");
}

// ---------------- Currencies ----------------

export async function saveCurrency(_: AdminState, fd: FormData): Promise<AdminState> {
  await requireAdmin("settings");
  const code = str(fd, "code");
  if (code === "MYR") return { ok: false, message: "MYR is the base currency and is always on." };
  const manual = str(fd, "manualRate");
  const n = manual ? Number(manual) : null;
  if (n != null && (!Number.isFinite(n) || n <= 0)) return { ok: false, message: "Manual rate must be a positive number." };
  await db.currency.update({ where: { code }, data: { isEnabled: bool(fd, "isEnabled"), manualRate: n } });
  revalidatePath("/", "layout");
  return { ok: true, message: `${code} saved.` };
}

export async function addCurrency(_: AdminState, fd: FormData): Promise<AdminState> {
  await requireAdmin("settings");
  const code = str(fd, "code").toUpperCase();
  if (!/^[A-Z]{3}$/.test(code)) return { ok: false, message: "Use a 3-letter ISO currency code." };
  try {
    await db.currency.create({ data: { code, name: str(fd, "name") || code, symbol: str(fd, "symbol") || code, rate: 1, source: "pending", sortOrder: 50 } });
  } catch (err) {
    return fail(err);
  }
  const r = await refreshRates(true);
  revalidatePath("/", "layout");
  return { ok: true, message: r.ok ? `${code} added with a live rate.` : `${code} added. Rate feed unavailable — set a manual rate.` };
}

export async function refreshCurrencyRates(_: AdminState): Promise<AdminState> {
  await requireAdmin("settings");
  const r = await refreshRates(true);
  revalidatePath("/", "layout");
  return r.ok ? { ok: true, message: `Updated ${r.updated} rate(s) from the European Central Bank feed.` } : { ok: false, message: "The rate feed couldn't be reached. Stored rates kept." };
}

// ---------------- Content, settings, policies ----------------

export async function saveContent(_: AdminState, fd: FormData): Promise<AdminState> {
  await requireAdmin("content");
  try {
    const c = await getContent();
    const up = async (key: string, current: string) => {
      const f = fd.get(`${key}File`);
      if (f instanceof File && f.size > 0) return saveImage(f);
      return str(fd, key) || current;
    };
    const lines = (k: string) =>
      str(fd, k)
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
    const next = {
      ...c,
      promoBar: { enabled: bool(fd, "promoEnabled"), text: str(fd, "promoText"), href: str(fd, "promoHref") || "/shop" },
      hero: {
        eyebrow: str(fd, "heroEyebrow"),
        title: str(fd, "heroTitle") || c.hero.title,
        subtitle: str(fd, "heroSubtitle"),
        image: await up("heroImage", c.hero.image),
        videoUrl: str(fd, "heroVideoUrl"),
        ctaLabel: str(fd, "heroCtaLabel") || "Shop now",
        ctaHref: str(fd, "heroCtaHref") || "/shop",
        secondaryLabel: str(fd, "heroSecondaryLabel"),
        secondaryHref: str(fd, "heroSecondaryHref") || "/about",
        sideImages: [await up("heroSide1", c.hero.sideImages[0] ?? ""), await up("heroSide2", c.hero.sideImages[1] ?? "")],
      },
      campaign: {
        eyebrow: str(fd, "campaignEyebrow"),
        title: str(fd, "campaignTitle"),
        body: str(fd, "campaignBody"),
        image: await up("campaignImage", c.campaign.image),
        ctaLabel: str(fd, "campaignCtaLabel") || "Shop",
        ctaHref: str(fd, "campaignCtaHref") || "/shop",
      },
      story: { eyebrow: str(fd, "storyEyebrow"), title: str(fd, "storyTitle"), body: str(fd, "storyBody"), image: await up("storyImage", c.story.image) },
      pillars: [0, 1, 2].map((i) => ({ title: str(fd, `pillarTitle${i}`), body: str(fd, `pillarBody${i}`) })).filter((p) => p.title),
      about: {
        title: str(fd, "aboutTitle"),
        intro: str(fd, "aboutIntro"),
        philosophy: str(fd, "aboutPhilosophy"),
        mission: str(fd, "aboutMission"),
        vision: str(fd, "aboutVision"),
        difference: str(fd, "aboutDifference"),
        quality: str(fd, "aboutQuality"),
      },
      faq: lines("faq")
        .join("\n")
        .split(/\n(?=Q:)/)
        .map((block) => {
          const m = block.match(/^Q:\s*([\s\S]*?)\nA:\s*([\s\S]*)$/);
          return m ? { q: m[1].trim(), a: m[2].trim().replace(/\n/g, " ") } : null;
        })
        .filter((x): x is { q: string; a: string } => Boolean(x)),
    };
    await saveSetting("content", next);
  } catch (err) {
    return fail(err);
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Content published." };
}

export async function saveSettings(_: AdminState, fd: FormData): Promise<AdminState> {
  await requireAdmin("settings");
  const s = await getSettings();
  const wa = str(fd, "whatsappNumber").replace(/\D/g, "");
  if (wa && (wa.length < 8 || wa.length > 15)) return { ok: false, message: "Enter the WhatsApp number with country code, e.g. 60123456789." };
  const url = (k: string) => {
    const v = str(fd, k);
    const label = { instagramUrl: "Instagram URL", tiktokUrl: "TikTok URL", facebookUrl: "Facebook URL" }[k] ?? k;
    if (v && !/^https:\/\//.test(v)) throw new Error(`${label} must start with https://`);
    return v;
  };
  try {
    await saveSetting("store", {
      ...s,
      whatsappHoldHours: Math.min(168, Math.max(1, int(fd, "whatsappHoldHours", 48))),
      paymentInstructions: str(fd, "paymentInstructions") || s.paymentInstructions,
      businessName: str(fd, "businessName") || "Ghostphergear",
      businessAddress: str(fd, "businessAddress"),
      supportEmail: str(fd, "supportEmail"),
      supportPhone: str(fd, "supportPhone"),
      supportHours: str(fd, "supportHours"),
      whatsappNumber: wa,
      instagramUrl: url("instagramUrl"),
      instagramHandle: str(fd, "instagramHandle").replace(/^@/, ""),
      tiktokUrl: url("tiktokUrl"),
      facebookUrl: url("facebookUrl"),
      launch: {
        priceConfirmed: bool(fd, "launch_priceConfirmed"),
        stockConfirmed: bool(fd, "launch_stockConfirmed"),
        shippingRatesConfirmed: bool(fd, "launch_shippingRatesConfirmed"),
        policiesReviewed: bool(fd, "launch_policiesReviewed"),
        businessDetailsComplete: bool(fd, "launch_businessDetailsComplete"),
      },
    });
  } catch (err) {
    return fail(err);
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Settings saved." };
}

export async function savePolicies(_: AdminState, fd: FormData): Promise<AdminState> {
  await requireAdmin("content");
  const p = await getPolicies();
  await saveSetting("policies", {
    shipping: str(fd, "shipping") || p.shipping,
    returns: str(fd, "returns") || p.returns,
    privacy: str(fd, "privacy") || p.privacy,
    terms: str(fd, "terms") || p.terms,
  });
  revalidatePath("/policies/[slug]", "page");
  return { ok: true, message: "Policies published." };
}

// ---------------- Inbox, reviews, newsletter ----------------

export async function setMessageStatus(fd: FormData) {
  await requireAdmin("messages");
  const status = str(fd, "status");
  if (!["NEW", "READ", "ARCHIVED"].includes(status)) return;
  await db.contactMessage.update({ where: { id: str(fd, "id") }, data: { status } });
  revalidatePath("/admin/messages");
}

export async function moderateReview(fd: FormData) {
  await requireAdmin("reviews");
  const status = str(fd, "status");
  if (status === "DELETE") await db.review.delete({ where: { id: str(fd, "id") } });
  else if (["APPROVED", "REJECTED", "PENDING"].includes(status)) await db.review.update({ where: { id: str(fd, "id") }, data: { status } });
  revalidatePath("/", "layout");
}

export async function unsubscribe(fd: FormData) {
  await requireAdmin("marketing");
  await db.newsletterSubscriber.update({ where: { id: str(fd, "id") }, data: { unsubscribedAt: new Date() } });
  revalidatePath("/admin/newsletter");
}
