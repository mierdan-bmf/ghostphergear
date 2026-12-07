import { LAUNCH, isLaunched } from "@/lib/store-config";
import Image from "next/image";
import Link from "next/link";
import { Price } from "./store-provider";

export type CardProduct = {
  slug: string;
  name: string;
  priceSen: number;
  compareAtSen: number | null;
  images: { url: string; alt: string | null }[];
  isNewArrival: boolean;
  isBestSeller: boolean;
  inStock: boolean;
  sizes: string[];
  colors: { name: string; hex: string | null }[];
};

export function ProductCard({ product, priority = false, sizesHint = "(min-width: 1024px) 25vw, 50vw" }: { product: CardProduct; priority?: boolean; sizesHint?: string }) {
  const [first, second] = product.images;
  const onSale = product.compareAtSen != null && product.compareAtSen > product.priceSen;
  return (
    <Link href={`/products/${product.slug}`} className="group block">
      <div className="relative aspect-[3/4] overflow-hidden bg-iron">
        {first && (
          <Image
            src={first.url}
            alt={first.alt || product.name}
            fill
            priority={priority}
            sizes={sizesHint}
            className={`object-cover transition duration-700 ease-[var(--ease-out-quint)] group-hover:scale-[1.03] ${second ? "group-hover:opacity-0" : ""}`}
          />
        )}
        {second && (
          <Image src={second.url} alt="" fill sizes={sizesHint} className="object-cover opacity-0 transition duration-700 group-hover:opacity-100" />
        )}
        <div className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5">
          {!isLaunched() && <span className="tag">Drops {LAUNCH.label.split(",")[0]}</span>}
          {!product.inStock && <span className="tag">Sold out</span>}
          {onSale && product.inStock && <span className="tag tag-sale">Sale</span>}
          {product.isNewArrival && <span className="tag">New</span>}
          {product.isBestSeller && <span className="tag">Best seller</span>}
        </div>
      </div>
      <div className="mt-3.5 flex items-start justify-between gap-3">
        <h3 className="text-[14px] font-semibold leading-snug text-bone group-hover:underline group-hover:underline-offset-4">{product.name}</h3>
        <Price sen={product.priceSen} compareAt={product.compareAtSen} className="shrink-0 text-right font-mono text-[13px]" />
      </div>
      <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-ash">
        {product.colors.map((c) => c.name).join(" / ")} · {product.sizes.join(" ")}
      </p>
    </Link>
  );
}
