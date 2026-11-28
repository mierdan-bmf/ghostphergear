import type { MetadataRoute } from "next";
import { CATEGORIES, PRODUCTS } from "@/lib/store-config";
import { siteUrl } from "@/lib/utils";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = PRODUCTS;
  const categories = CATEGORIES;
  const staticPaths = ["", "/shop", "/about", "/contact", "/faq", "/policies/shipping", "/policies/returns", "/policies/privacy", "/policies/terms"];
  return [
    ...staticPaths.map((p) => ({ url: siteUrl(p || "/"), changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.6 })),
    ...categories.map((c) => ({ url: siteUrl(`/shop?category=${c.slug}`), changeFrequency: "weekly" as const, priority: 0.7 })),
    ...products.map((p) => ({ url: siteUrl(`/products/${p.slug}`), changeFrequency: "weekly" as const, priority: 0.9 })),
  ];
}
