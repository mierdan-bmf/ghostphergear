import Image from "next/image";
import Link from "next/link";
import { getContent, getSettings } from "@/lib/settings";
import { getActiveProducts } from "@/lib/catalog";
import { db } from "@/lib/db";
import { ProductCard } from "@/components/product-card";
import { Price } from "@/components/store-provider";
import { NewsletterForm } from "@/components/newsletter-form";
import { Sigil } from "@/components/sigil";
import { IconArrow, IconInstagram } from "@/components/icons";

export default async function HomePage() {
  const [content, settings, products, collections, reviews] = await Promise.all([
    getContent(),
    getSettings(),
    getActiveProducts(),
    db.category.findMany({ where: { isActive: true, isFeatured: true }, orderBy: { sortOrder: "asc" } }),
    db.review.findMany({
      where: { status: "APPROVED", rating: { gte: 4 } },
      include: { user: { select: { name: true } }, product: { select: { name: true, slug: true } } },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
  ]);
  const { hero, campaign, story, pillars } = content;
  const featured = products.find((p) => p.isFeatured) ?? products[0];
  const newArrivals = products.filter((p) => p.isNewArrival);
  const bestSellers = products.filter((p) => p.isBestSeller);
  const lookbook = ["/images/street-stairs-1.jpg", "/images/campaign-ivy-stride.jpg", "/images/street-stairs-3.jpg", "/images/campaign-ivy-side.jpg"];
  const gymShots = [
    { src: "/images/gym-stance.jpg", alt: "Infernal Chaos sweatpants worn in the gym, hands on hips" },
    { src: "/images/gym-mirror-duo.jpg", alt: "Two lifters in Infernal Chaos sweatpants, mirror shot" },
    { src: "/images/gym-curls.jpg", alt: "Infernal Chaos sweatpants worn between sets at the dumbbell rack" },
    { src: "/images/gym-flex.jpg", alt: "Front sigil print on the leg, worn in the gym" },
    { src: "/images/gym-side.jpg", alt: "Side view of the sweatpants at the dumbbell rack" },
  ];

  return (
    <>
      {/* HERO */}
      <section className="relative -mt-16 h-[92svh] min-h-[560px] overflow-hidden md:-mt-[72px] md:h-[100svh] md:max-h-[1000px]">
        <div className="absolute inset-0 grid grid-cols-1 md:grid-cols-3">
          {[hero.sideImages[0], hero.image, hero.sideImages[1]].map((src, i) =>
            i === 1 && hero.videoUrl ? (
              <video
                key="video"
                className="h-full w-full object-cover"
                src={hero.videoUrl}
                poster={hero.image}
                autoPlay
                muted
                loop
                playsInline
                aria-hidden
              />
            ) : (
              <div key={i} className={`relative h-full ${i !== 1 ? "hidden md:block" : ""}`}>
                {src && (
                  <Image
                    src={src}
                    alt=""
                    fill
                    priority
                    sizes="(min-width: 768px) 34vw, 100vw"
                    className={`object-cover ${i !== 1 ? "opacity-70" : ""}`}
                  />
                )}
              </div>
            ),
          )}
        </div>
        <div className="grain absolute inset-0 bg-gradient-to-t from-void via-void/30 to-void/40" />
        <div className="container-x relative flex h-full flex-col justify-end pb-14 md:pb-20">
          <p className="eyebrow animate-fade-up text-chrome">{hero.eyebrow}</p>
          <h1 className="display animate-fade-up mt-4 max-w-[12ch] text-[clamp(4rem,13vw,11.5rem)] [animation-delay:80ms]">{hero.title}</h1>
          <p className="wide animate-fade-up mt-5 text-[13px] text-chrome [animation-delay:160ms] md:text-[15px]">{hero.subtitle}</p>
          <div className="animate-fade-up mt-9 flex flex-wrap gap-3 [animation-delay:240ms]">
            <Link href={hero.ctaHref} className="btn btn-primary">
              {hero.ctaLabel} <IconArrow size={16} />
            </Link>
            {hero.secondaryLabel && (
              <Link href={hero.secondaryHref} className="btn btn-outline">
                {hero.secondaryLabel}
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* MANIFESTO STRIP */}
      <div className="overflow-hidden border-y border-steel bg-iron py-4">
        <p className="wide flex items-center justify-center gap-6 whitespace-nowrap text-[11px] text-chrome md:gap-10 md:text-[13px]">
          <span>Forge your shadows</span>
          <span className="text-concrete">✕</span>
          <span>Haunt the weights</span>
          <span className="hidden text-concrete sm:inline">✕</span>
          <span className="hidden sm:inline">Unleash your spirit</span>
        </p>
      </div>

      {/* FEATURED DROP */}
      {featured && (
        <section className="container-x py-20 md:py-28" aria-labelledby="drop-title">
          <div className="grid items-center gap-10 md:grid-cols-[1.15fr_1fr] md:gap-16">
            <Link href={`/products/${featured.slug}`} className="group grid grid-cols-2 gap-2">
              {featured.images.slice(0, 2).map((img, i) => (
                <div key={img.id} className="relative aspect-[3/4] overflow-hidden bg-iron">
                  <Image
                    src={img.url}
                    alt={img.alt || featured.name}
                    fill
                    sizes="(min-width: 768px) 28vw, 50vw"
                    className="object-cover transition duration-700 group-hover:scale-[1.03]"
                    priority={i === 0}
                  />
                </div>
              ))}
            </Link>
            <div>
              <p className="eyebrow">The drop · {featured.category?.name ?? "Collection 01"}</p>
              <h2 id="drop-title" className="display mt-4 text-[clamp(3rem,6vw,5.5rem)]">
                {featured.name}
              </h2>
              {featured.tagline && <p className="wide mt-5 text-xs leading-relaxed text-chrome">{featured.tagline}</p>}
              <p className="mt-6 max-w-md text-[15px] leading-relaxed text-chrome">{featured.description}</p>
              <div className="mt-8 flex items-center gap-6">
                <Price sen={featured.priceSen} compareAt={featured.compareAtSen} className="font-mono text-xl" />
                <span className="font-mono text-[11px] uppercase tracking-wider text-ash">
                  {featured.inStock ? `Sizes ${featured.sizes.join(" · ")}` : "Sold out"}
                </span>
              </div>
              <Link href={`/products/${featured.slug}`} className="btn btn-primary mt-8">
                {featured.inStock ? "Choose your size" : "View product"} <IconArrow size={16} />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* PRODUCT GRIDS — shown once there's enough product to fill them */}
      {[
        { id: "new", title: "New arrivals", items: newArrivals },
        { id: "best", title: "Best sellers", items: bestSellers },
      ]
        .filter((s) => s.items.length >= 2)
        .map((s) => (
          <section key={s.id} className="container-x py-12" aria-labelledby={`${s.id}-title`}>
            <div className="mb-8 flex items-end justify-between">
              <h2 id={`${s.id}-title`} className="display text-5xl md:text-6xl">
                {s.title}
              </h2>
              <Link href="/shop" className="eyebrow link hover:text-bone">
                View all
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-4 md:gap-x-5">
              {s.items.slice(0, 8).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        ))}

      {/* CAMPAIGN BANNER */}
      <section className="relative overflow-hidden border-y border-steel">
        <div className="grid md:grid-cols-2">
          <div className="relative aspect-[4/5] md:aspect-auto md:min-h-[720px]">
            <Image src={campaign.image} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
          </div>
          <div className="grain relative flex flex-col justify-center bg-iron px-6 py-16 md:px-16">
            <p className="eyebrow">{campaign.eyebrow}</p>
            <h2 className="display mt-4 text-[clamp(3rem,6vw,6rem)]">{campaign.title}</h2>
            <p className="mt-6 max-w-md text-[15px] leading-relaxed text-chrome">{campaign.body}</p>
            <Link href={campaign.ctaHref} className="btn btn-outline mt-9 self-start">
              {campaign.ctaLabel}
            </Link>
          </div>
        </div>
      </section>

      {/* GYM FLOOR — worn where it's made for */}
      <section className="container-x py-20 md:py-28" aria-labelledby="gym-title">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">On the gym floor</p>
            <h2 id="gym-title" className="display mt-3 text-5xl md:text-6xl">
              Haunt the weights
            </h2>
          </div>
          <Link href="/products/infernal-chaos-wide-leg-sweatpants" className="eyebrow link hover:text-bone">
            Pre-order the pant
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
          {gymShots.map((g, i) => (
            <div key={g.src} className={`group relative aspect-[9/16] overflow-hidden bg-iron ${i === 4 ? "hidden md:block" : ""}`}>
              <Image src={g.src} alt={g.alt} fill sizes="(min-width: 768px) 20vw, 50vw" className="object-cover transition duration-700 group-hover:scale-[1.03]" />
            </div>
          ))}
        </div>
      </section>

      {/* COLLECTIONS */}
      {collections.length > 0 && (
        <section className="container-x py-20 md:py-28" aria-labelledby="collections-title">
          <h2 id="collections-title" className="display mb-8 text-5xl md:text-6xl">
            Collections
          </h2>
          <div className={`grid gap-3 ${collections.length > 1 ? "md:grid-cols-2 lg:grid-cols-3" : ""}`}>
            {collections.map((c) => (
              <Link
                key={c.id}
                href={`/shop?category=${c.slug}`}
                className={`group relative block overflow-hidden bg-iron ${collections.length > 1 ? "aspect-[4/5]" : "aspect-[4/5] md:aspect-[21/9]"}`}
              >
                {c.image && (
                  <Image src={c.image} alt="" fill sizes="(min-width: 768px) 60vw, 100vw" className="object-cover object-[50%_35%] opacity-80 transition duration-700 group-hover:scale-[1.03] group-hover:opacity-100" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-void/90 via-transparent to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-6 md:p-10">
                  <div>
                    <h3 className="display text-5xl md:text-7xl">{c.name}</h3>
                    {c.description && <p className="mt-3 max-w-md text-sm text-chrome">{c.description}</p>}
                  </div>
                  <span className="btn btn-outline btn-sm hidden md:inline-flex">Shop</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* PILLARS */}
      <section className="border-y border-steel">
        <div className="container-x grid divide-y divide-steel md:grid-cols-3 md:divide-x md:divide-y-0">
          {pillars.map((p, i) => (
            <div key={p.title} className="py-10 md:px-10 md:py-16 md:first:pl-0 md:last:pr-0">
              <span className="font-mono text-xs text-ash">0{i + 1}</span>
              <h3 className="display mt-3 text-4xl">{p.title}</h3>
              <p className="mt-3 max-w-xs text-sm leading-relaxed text-chrome">{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* STORY */}
      <section className="relative min-h-[80svh] overflow-hidden">
        <Image src={story.image} alt="" fill sizes="100vw" className="object-cover object-[50%_40%]" />
        <div className="grain absolute inset-0 bg-void/65" />
        <div className="container-x relative flex min-h-[80svh] flex-col items-center justify-center py-24 text-center">
          <Sigil className="text-chrome" />
          <p className="eyebrow mt-8 text-chrome">{story.eyebrow}</p>
          <h2 className="display mt-4 max-w-4xl text-[clamp(3rem,8vw,7.5rem)]">{story.title}</h2>
          <p className="mt-7 max-w-xl text-base leading-relaxed text-chrome">{story.body}</p>
          <Link href="/about" className="btn btn-outline mt-10">
            Read our story
          </Link>
        </div>
      </section>

      {/* REVIEWS — real, approved reviews only */}
      {reviews.length > 0 && (
        <section className="container-x py-20 md:py-28" aria-labelledby="reviews-title">
          <h2 id="reviews-title" className="display mb-10 text-5xl md:text-6xl">
            From the floor
          </h2>
          <div className="grid gap-3 md:grid-cols-3">
            {reviews.map((r) => (
              <figure key={r.id} className="panel flex flex-col p-6">
                <p className="font-mono text-sm tracking-widest text-bone" aria-label={`${r.rating} out of 5`}>
                  {"■".repeat(r.rating)}
                  <span className="text-steel">{"■".repeat(5 - r.rating)}</span>
                </p>
                {r.title && <p className="mt-4 font-semibold">{r.title}</p>}
                <blockquote className="mt-2 flex-1 text-sm leading-relaxed text-chrome">“{r.body}”</blockquote>
                <figcaption className="mt-5 font-mono text-[11px] uppercase tracking-wider text-ash">
                  {r.user.name.split(" ")[0]} · <Link href={`/products/${r.product.slug}`} className="link">{r.product.name}</Link>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* LOOKBOOK / SOCIAL */}
      <section className="container-x py-20 md:py-28" aria-labelledby="social-title">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <h2 id="social-title" className="display text-5xl md:text-6xl">
            In the wild
          </h2>
          {settings.instagramUrl && (
            <a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer" className="eyebrow flex items-center gap-2 hover:text-bone">
              <IconInstagram size={16} /> {settings.instagramHandle ? `@${settings.instagramHandle.replace(/^@/, "")}` : "Instagram"}
            </a>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {lookbook.map((src) => {
            const tile = (
              <div className="group relative aspect-[3/4] overflow-hidden bg-iron">
                <Image src={src} alt="" fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover grayscale-[30%] transition duration-700 group-hover:scale-[1.04] group-hover:grayscale-0" />
              </div>
            );
            return settings.instagramUrl ? (
              <a key={src} href={settings.instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Ghostphergear on Instagram">
                {tile}
              </a>
            ) : (
              <div key={src}>{tile}</div>
            );
          })}
        </div>
      </section>

      {/* NEWSLETTER */}
      <section className="container-x">
        <div className="grain relative grid gap-8 border border-steel bg-iron px-6 py-14 md:grid-cols-2 md:items-end md:px-14 md:py-20">
          <div>
            <p className="eyebrow">Newsletter</p>
            <h2 className="display mt-4 text-5xl md:text-7xl">Hear it first</h2>
            <p className="mt-4 max-w-sm text-sm text-chrome">Drops sell through in small runs. Get the date before everyone else.</p>
          </div>
          <NewsletterForm source="home" large />
        </div>
      </section>
    </>
  );
}
