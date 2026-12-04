import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SINGLE_PRODUCT } from "@/lib/store-config";
import { getActiveProducts, getCategories, sortSizes } from "@/lib/catalog";
import { ProductCard } from "@/components/product-card";
import { ShopFilters } from "@/components/shop-filters";
import { Sigil } from "@/components/sigil";

type SP = Promise<Record<string, string | string[] | undefined>>;
const PAGE_SIZE = 12;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const sp = await searchParams;
  const slug = typeof sp.category === "string" ? sp.category : null;
  const cat = slug ? ((await getCategories()).find((c) => c.slug === slug) ?? null) : null;
  return {
    title: cat ? cat.name : "Shop",
    description: cat?.description ?? "Shop Ghostphergear gym and streetwear. Ships from Malaysia worldwide.",
    alternates: { canonical: cat ? `/shop?category=${cat.slug}` : "/shop" },
  };
}

function list(v: string | string[] | undefined) {
  return (Array.isArray(v) ? v.join(",") : v || "").split(",").filter(Boolean);
}

export default async function ShopPage({ searchParams }: { searchParams: SP }) {
  // One product: skip the empty-looking shop grid and go straight to it.
  if (SINGLE_PRODUCT) redirect(SINGLE_PRODUCT.href);
  const sp = await searchParams;
  const [all, categories] = await Promise.all([
    getActiveProducts(),
    getCategories(),
  ]);

  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";
  const category = typeof sp.category === "string" ? sp.category : "";
  const sizes = list(sp.size);
  const colors = list(sp.color);
  const min = Number(sp.min) || 0;
  const max = Number(sp.max) || 0;
  const inStockOnly = sp.avail === "in";
  const sort = typeof sp.sort === "string" ? sp.sort : "featured";
  const page = Math.max(1, Number(sp.page) || 1);

  let products = all.filter((p) => {
    if (q && !`${p.name} ${p.description} ${p.category?.name ?? ""} ${p.tagline ?? ""}`.toLowerCase().includes(q)) return false;
    if (category && p.category?.slug !== category) return false;
    if (sizes.length && !p.variants.some((v) => sizes.includes(v.size) && v.stock > 0)) return false;
    if (colors.length && !p.colors.some((c) => colors.includes(c.name))) return false;
    if (min && p.priceSen < min * 100) return false;
    if (max && p.priceSen > max * 100) return false;
    if (inStockOnly && !p.inStock) return false;
    return true;
  });

  products = [...products].sort((a, b) => {
    switch (sort) {
      case "price-asc":
        return a.priceSen - b.priceSen;
      case "price-desc":
        return b.priceSen - a.priceSen;
      case "new":
        return b.createdAt.getTime() - a.createdAt.getTime();
      default:
        return Number(b.isFeatured) - Number(a.isFeatured) || Number(b.isBestSeller) - Number(a.isBestSeller) || b.createdAt.getTime() - a.createdAt.getTime();
    }
  });

  const shown = products.slice(0, page * PAGE_SIZE);
  const activeCategory = categories.find((c) => c.slug === category);
  const facetSizes = sortSizes([...new Set(all.flatMap((p) => p.sizes))]);
  const facetColors = [...new Map(all.flatMap((p) => p.colors).map((c) => [c.name, c])).values()];
  const nextParams = new URLSearchParams(
    Object.entries(sp).flatMap(([k, v]) => (typeof v === "string" ? [[k, v]] : [])) as [string, string][],
  );
  nextParams.set("page", String(page + 1));

  return (
    <div className="container-x pt-10 md:pt-14">
      <header className="mb-10 border-b border-steel pb-8">
        <p className="eyebrow">{q ? "Search" : activeCategory ? "Category" : "Shop"}</p>
        <h1 className="display mt-3 text-[clamp(3.5rem,9vw,8rem)]">{q ? `“${q}”` : activeCategory?.name ?? "All products"}</h1>
        {activeCategory?.description && !q && <p className="mt-4 max-w-xl text-chrome">{activeCategory.description}</p>}
      </header>

      <ShopFilters
        categories={categories.map((c) => ({ name: c.name, slug: c.slug }))}
        sizes={facetSizes}
        colors={facetColors}
        count={products.length}
      />

      {products.length === 0 ? (
        <div className="flex flex-col items-center py-24 text-center">
          <Sigil className="text-concrete" />
          <h2 className="display mt-8 text-5xl">Nothing matches</h2>
          <p className="mt-3 max-w-sm text-sm text-ash">Try removing a filter or searching for something else.</p>
          <Link href="/shop" className="btn btn-outline mt-8">
            Clear filters
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-x-3 gap-y-12 md:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
            {shown.map((p, i) => (
              <ProductCard key={p.id} product={p} priority={i < 4} />
            ))}
          </div>
          <div className="mt-16 flex flex-col items-center gap-4">
            <p className="font-mono text-xs text-ash">
              Showing {shown.length} of {products.length}
            </p>
            {shown.length < products.length && (
              <Link href={`/shop?${nextParams}`} scroll={false} className="btn btn-outline">
                Load more
              </Link>
            )}
          </div>
        </>
      )}
    </div>
  );
}
