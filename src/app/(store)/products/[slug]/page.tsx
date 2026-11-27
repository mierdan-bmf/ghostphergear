import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getActiveProducts, parseSizeChart, parseSpecs, productInclude, sortSizes, withDerived } from "@/lib/catalog";
import { ProductGallery } from "@/components/product-gallery";
import { ProductBuy } from "@/components/product-buy";
import { ProductCard } from "@/components/product-card";
import { getSettings } from "@/lib/settings";
import { siteUrl, formatDate } from "@/lib/utils";

type Params = Promise<{ slug: string }>;

async function load(slug: string) {
  const p = await db.product.findUnique({
    where: { slug },
    include: {
      ...productInclude,
      reviews: { where: { status: "APPROVED" }, include: { user: { select: { name: true } } }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!p || p.status !== "ACTIVE") return null;
  return withDerived(p);
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = await load((await params).slug);
  if (!p) return { title: "Not found" };
  const title = p.seoTitle || p.name;
  const description = p.seoDescription || p.description.slice(0, 160);
  return {
    title,
    description,
    alternates: { canonical: `/products/${p.slug}` },
    openGraph: { title, description, images: p.images.slice(0, 1).map((i) => ({ url: i.url, alt: i.alt ?? p.name })) },
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const product = await load(slug);
  if (!product) notFound();

  const [settings, all] = await Promise.all([getSettings(), getActiveProducts()]);
  const sizeChart = parseSizeChart(product.sizeChart);
  const specs = parseSpecs(product.specs);
  const related = all
    .filter((p) => p.id !== product.id)
    .sort((a, b) => Number(b.categoryId === product.categoryId) - Number(a.categoryId === product.categoryId))
    .slice(0, 4);

  // Shipping prices straight from Admin → Shipping, so this text never goes stale.
  const rates = await db.shippingRate.findMany({ where: { isActive: true, zone: { isActive: true } }, include: { zone: true } });
  const my = rates.filter((r) => r.zone.countries.split(",").includes("MY")).sort((x, y) => x.priceSen - y.priceSen)[0];
  const intl = rates.filter((r) => !r.zone.countries.split(",").includes("MY")).sort((x, y) => x.priceSen - y.priceSen)[0];
  const fmt = (sen: number) => `RM ${(sen / 100).toFixed(sen % 100 ? 2 : 0)}`;
  const shippingSummary = [
    my ? `Malaysia: ${my.priceSen === 0 ? "free" : fmt(my.priceSen)}${my.freeOverSen ? ` (free over ${fmt(my.freeOverSen)})` : ""}.` : "",
    intl ? `Other countries: from ${fmt(intl.priceSen)}.` : "",
  ]
    .filter(Boolean)
    .join(" ");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    sku: product.variants[0]?.sku,
    image: product.images.map((i) => siteUrl(i.url)),
    brand: { "@type": "Brand", name: "Ghostphergear" },
    ...(product.reviewCount
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: product.avgRating?.toFixed(1), reviewCount: product.reviewCount } }
      : {}),
    offers: product.variants.map((v) => ({
      "@type": "Offer",
      sku: v.sku,
      name: `${product.name} — ${v.color} / ${v.size}`,
      price: ((v.priceSen ?? product.priceSen) / 100).toFixed(2),
      priceCurrency: "MYR",
      availability: v.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: siteUrl(`/products/${product.slug}`),
      itemCondition: "https://schema.org/NewCondition",
    })),
  };

  const details = [
    { title: "Details", body: product.fit ? `${product.fit}` : null, list: specs },
    { title: "Material", body: product.material },
    { title: "Care", body: product.care },
    {
      title: "Shipping and returns",
      body: `${shippingSummary} Pre-orders ship from Malaysia once payment is confirmed. International orders may be charged import duties by the destination country.`,
      links: [
        { href: "/policies/shipping", label: "Shipping policy" },
        { href: "/policies/returns", label: "Returns policy" },
      ],
    },
  ].filter((d) => d.body || d.list?.length);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="container-x pt-5 md:pt-8">
        <nav aria-label="Breadcrumb" className="mb-5 font-mono text-[11px] uppercase tracking-wider text-ash">
          <Link href="/shop" className="hover:text-bone">
            Shop
          </Link>
          {product.category && (
            <>
              {" / "}
              <Link href={`/shop?category=${product.category.slug}`} className="hover:text-bone">
                {product.category.name}
              </Link>
            </>
          )}
        </nav>

        <div className="grid gap-10 md:grid-cols-[1.35fr_1fr] md:gap-12 lg:gap-16">
          <ProductGallery images={product.images} name={product.name} />

          <div className="md:sticky md:top-24 md:self-start">
            <div className="flex flex-wrap gap-1.5">
              {product.isNewArrival && <span className="tag">New</span>}
              {product.isBestSeller && <span className="tag">Best seller</span>}
              {product.compareAtSen && product.compareAtSen > product.priceSen && <span className="tag tag-sale">Sale</span>}
            </div>
            <h1 className="display mt-4 text-[clamp(2.75rem,5vw,4.5rem)]">{product.name}</h1>
            {product.reviewCount > 0 && (
              <a href="#reviews" className="mt-3 inline-block font-mono text-xs text-chrome hover:text-bone">
                {product.avgRating!.toFixed(1)} / 5 · {product.reviewCount} review{product.reviewCount === 1 ? "" : "s"}
              </a>
            )}
            {product.tagline && <p className="wide mt-4 text-[11px] leading-relaxed text-ash">{product.tagline}</p>}

            <div className="mt-7">
              <ProductBuy
                product={{
                  id: product.id,
                  slug: product.slug,
                  name: product.name,
                  priceSen: product.priceSen,
                  compareAtSen: product.compareAtSen,
                  image: product.images[0]?.url ?? null,
                }}
                variants={product.variants}
                sizeOrder={sortSizes(product.sizes)}
                sizeChart={sizeChart}
                whatsappNumber={settings.whatsappNumber}
                productUrl={siteUrl(`/products/${product.slug}`)}
              />
            </div>

            <p className="mt-9 text-[15px] leading-relaxed text-chrome">{product.description}</p>

            <div className="mt-8 border-t border-steel">
              {details.map((d, i) => (
                <details key={d.title} className="group border-b border-steel" open={i === 0}>
                  <summary className="flex cursor-pointer list-none items-center justify-between py-4">
                    <span className="wide text-[12px]">{d.title}</span>
                    <span className="font-mono text-ash transition group-open:rotate-45">+</span>
                  </summary>
                  <div className="pb-5 text-sm leading-relaxed text-chrome">
                    {d.body && <p className="whitespace-pre-line">{d.body}</p>}
                    {d.list && d.list.length > 0 && (
                      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 font-mono text-xs">
                        {d.list.map((s) => (
                          <div key={s.label} className="contents">
                            <dt className="uppercase tracking-wider text-ash">{s.label}</dt>
                            <dd className="text-bone">{s.value}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                    {"links" in d && d.links && (
                      <p className="mt-3 flex gap-4">
                        {d.links.map((l) => (
                          <Link key={l.href} href={l.href} className="link text-bone">
                            {l.label}
                          </Link>
                        ))}
                      </p>
                    )}
                  </div>
                </details>
              ))}
            </div>
            <p className="mt-5 font-mono text-[11px] text-ash">SKU {product.variants[0]?.sku.replace(/-[^-]+$/, "")}</p>
          </div>
        </div>

        {/* REVIEWS — only shown if approved reviews exist */}
        {product.reviews.length > 0 && (
          <section id="reviews" className="mt-24 border-t border-steel pt-12" aria-labelledby="reviews-title">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 id="reviews-title" className="display text-5xl">
                Reviews
              </h2>
              <p className="font-mono text-sm text-chrome">
                {product.avgRating!.toFixed(1)} / 5 from {product.reviewCount} review{product.reviewCount === 1 ? "" : "s"}
              </p>
            </div>
            <ul className="mt-8 grid gap-3 md:grid-cols-2">
              {product.reviews.map((r) => (
                <li key={r.id} className="panel p-6">
                  <p className="font-mono text-sm tracking-widest" aria-label={`${r.rating} out of 5`}>
                    {"■".repeat(r.rating)}
                    <span className="text-steel">{"■".repeat(5 - r.rating)}</span>
                  </p>
                  {r.title && <p className="mt-3 font-semibold">{r.title}</p>}
                  <p className="mt-2 text-sm leading-relaxed text-chrome">{r.body}</p>
                  <p className="mt-4 font-mono text-[11px] uppercase tracking-wider text-ash">
                    {r.user.name.split(" ")[0]} · {formatDate(r.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {related.length > 0 && (
          <section className="mt-24" aria-labelledby="related-title">
            <h2 id="related-title" className="display mb-8 text-5xl">
              You may also like
            </h2>
            <div className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-4 md:gap-x-5">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
