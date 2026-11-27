import "server-only";
import { db } from "./db";
import { safeJson } from "./utils";

export const productInclude = {
  images: { orderBy: { sortOrder: "asc" as const } },
  variants: { where: { isActive: true }, orderBy: { sortOrder: "asc" as const } },
  category: true,
};

export type CatalogProduct = Awaited<ReturnType<typeof getActiveProducts>>[number];

export async function getActiveProducts() {
  const products = await db.product.findMany({
    where: { status: "ACTIVE" },
    include: { ...productInclude, reviews: { where: { status: "APPROVED" }, select: { rating: true } } },
    orderBy: { createdAt: "desc" },
  });
  return products.map(withDerived);
}

export function withDerived<
  T extends { variants: { stock: number; size: string; color: string; colorHex: string | null }[]; reviews?: { rating: number }[]; createdAt: Date },
>(p: T) {
  const stock = p.variants.reduce((s, v) => s + Math.max(0, v.stock), 0);
  const sizes = [...new Set(p.variants.map((v) => v.size))];
  const colors = [...new Map(p.variants.map((v) => [v.color, { name: v.color, hex: v.colorHex }])).values()];
  const ratings = p.reviews ?? [];
  const avgRating = ratings.length ? ratings.reduce((s, r) => s + r.rating, 0) / ratings.length : null;
  return { ...p, stock, inStock: stock > 0, sizes, colors, avgRating, reviewCount: ratings.length };
}

export type SizeChart = { unit: string; columns: string[]; rows: { label: string; values: string[] }[] };

export function parseSizeChart(raw: string | null | undefined) {
  const chart = safeJson<SizeChart | null>(raw, null);
  if (!chart || !Array.isArray(chart.columns) || !Array.isArray(chart.rows)) return null;
  return chart;
}

export function parseSpecs(raw: string | null | undefined) {
  return (raw || "")
    .split("\n")
    .map((line) => {
      const i = line.indexOf(":");
      return i > 0 ? { label: line.slice(0, i).trim(), value: line.slice(i + 1).trim() } : null;
    })
    .filter((x): x is { label: string; value: string } => Boolean(x && x.label && x.value));
}

const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "2XL", "3XL", "4XL", "OS"];
export function sortSizes(sizes: string[]) {
  return [...sizes].sort((a, b) => {
    const ia = SIZE_ORDER.indexOf(a.toUpperCase());
    const ib = SIZE_ORDER.indexOf(b.toUpperCase());
    if (ia === -1 && ib === -1) return a.localeCompare(b, undefined, { numeric: true });
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
}
