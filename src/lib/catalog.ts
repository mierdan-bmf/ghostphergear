import { CATEGORIES, PRODUCTS } from "./store-config";

export type SizeChart = {
  unit: string;
  columns: string[];
  rows: { label: string; values: string[] }[];
  // Body height and weight each size usually fits (an estimate, not a measurement).
  fits?: { label: string; values: string[] }[];
};

function build(p: (typeof PRODUCTS)[number]) {
  const category = CATEGORIES.find((c) => c.id === p.categoryId) ?? null;
  const images = p.images.map((img, i) => ({ id: `${p.id}-img-${i}`, url: img.url, alt: img.alt as string | null, sortOrder: i }));
  const variants = p.variants.map((v) => ({
    ...v,
    id: v.sku,
    colorHex: v.colorHex as string | null,
    priceSen: null as number | null,
    lowStockThreshold: 3,
  }));
  const stock = variants.reduce((s, v) => s + Math.max(0, v.stock), 0);
  const sizes = [...new Set(variants.map((v) => v.size))];
  const colors = [...new Map(variants.map((v) => [v.color, { name: v.color, hex: v.colorHex }])).values()];
  return { ...p, category, images, variants, stock, inStock: stock > 0, sizes, colors };
}

export type CatalogProduct = ReturnType<typeof build>;

export async function getActiveProducts(): Promise<CatalogProduct[]> {
  return PRODUCTS.map(build);
}

export async function getProduct(slug: string): Promise<CatalogProduct | null> {
  const p = PRODUCTS.find((x) => x.slug === slug);
  return p ? build(p) : null;
}

export async function getCategories() {
  return CATEGORIES;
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
