import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getActiveProducts, getProduct, parseSpecs, sortSizes } from "@/lib/catalog";
import { LAUNCH, SHIPPING, SINGLE_PRODUCT, isLaunched } from "@/lib/store-config";
import { Countdown } from "@/components/countdown";
import { SocialButtons } from "@/components/social-links";
import { ProductGallery } from "@/components/product-gallery";
import { ProductBuy } from "@/components/product-buy";
import { ProductCard } from "@/components/product-card";
import { getSettings } from "@/lib/settings";
import { siteUrl } from "@/lib/utils";

type Params = Promise<{ slug: string }>;

async function load(slug: string) {
  return getProduct(slug);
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
  const sizeChart = product.sizeChart;
  const specs = parseSpecs(product.specs);
  const related = all
    .filter((p) => p.id !== product.id)
    .sort((a, b) => Number(b.categoryId === product.categoryId) - Number(a.categoryId === product.categoryId))
    .slice(0, 4);

  const fmt = (sen: number) => `RM ${(sen / 100).toFixed(sen % 100 ? 2 : 0)}`;
  const my = SHIPPING.malaysiaSen;
  const shippingSummary =
    my === null && SHIPPING.quoteInternational
      ? "Shipping is quoted on WhatsApp for your address before you pay, in Malaysia and overseas."
      : [
          `Malaysia: ${my === null ? "quoted on WhatsApp before you pay" : my === 0 ? "free" : fmt(my)}`,
          ...(SHIPPING.quoteInternational
            ? ["Outside Malaysia: shipping is quoted on WhatsApp for your country before you pay"]
            : SHIPPING.international.map((r) => `${r.region}: ${fmt(r.priceSen)} per pair`)),
        ].join("\n");
  const shippingNote = my === 0 ? "Free shipping in Malaysia" : my === null ? "Shipping quoted on WhatsApp" : `Shipping in Malaysia ${fmt(my)}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    sku: product.variants[0]?.sku,
    image: product.images.map((i) => siteUrl(i.url)),
    brand: { "@type": "Brand", name: "Ghostphergear" },
    offers: product.variants.map((v) => ({
      "@type": "Offer",
      sku: v.sku,
      name: `${product.name} — ${v.color} / ${v.size}`,
      price: (product.priceSen / 100).toFixed(2),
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
      body: `${shippingSummary}\n\nOrders ship from Malaysia once payment is confirmed. International orders may be charged import duties by the destination country.`,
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
          <Link href={SINGLE_PRODUCT ? "/" : "/shop"} className="hover:text-bone">
            {SINGLE_PRODUCT ? "Home" : "Shop"}
          </Link>
          {SINGLE_PRODUCT ? (
            <>
              {" / "}
              <span className="text-chrome">Collection 01</span>
            </>
          ) : product.category && (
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
                shippingNote={shippingNote}
                productUrl={siteUrl(`/products/${product.slug}`)}
                initialOpen={isLaunched()}
                opensAt={LAUNCH.ordersOpen === "auto" ? LAUNCH.opensAt : null}
                closedPanel={
                  LAUNCH.ordersOpen === true ? undefined : (
                    <div className="border border-steel bg-iron p-5">
                      <p className="eyebrow">Drops {LAUNCH.label}</p>
                      <Countdown target={LAUNCH.opensAt} size="sm" className="mt-4" doneText="It's live." />
                      <p className="mt-5 text-sm leading-relaxed text-chrome">Not for sale yet. Follow us to get the drop first.</p>
                      <div className="mt-4">
                        <SocialButtons settings={settings} />
                      </div>
                    </div>
                  )
                }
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
