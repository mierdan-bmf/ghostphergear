import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPolicies } from "@/lib/settings";
import { Markdown } from "@/lib/markdown";

const POLICIES = {
  shipping: "Shipping Policy",
  returns: "Returns and Refund Policy",
  privacy: "Privacy Policy",
  terms: "Terms and Conditions",
} as const;
type Slug = keyof typeof POLICIES;

// Rebuilt every minute so the promo bar switches when the drop opens.
export const revalidate = 60;

export function generateStaticParams() {
  return Object.keys(POLICIES).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return { title: POLICIES[slug as Slug] ?? "Policy" };
}

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!(slug in POLICIES)) notFound();
  const policies = await getPolicies();
  return (
    <div className="container-x grid gap-12 pt-10 md:grid-cols-[220px_1fr] md:pt-14">
      <nav className="flex flex-wrap gap-4 md:flex-col md:gap-3" aria-label="Policies">
        {(Object.keys(POLICIES) as Slug[]).map((s) => (
          <Link key={s} href={`/policies/${s}`} className={`wide text-[11px] ${s === slug ? "text-bone" : "text-ash hover:text-chrome"}`}>
            {POLICIES[s].replace(" Policy", "").replace(" and Conditions", "")}
          </Link>
        ))}
        <Link href="/faq" className="wide text-[11px] text-ash hover:text-chrome">
          FAQ
        </Link>
      </nav>
      <article>
        <h1 className="display mb-10 text-[clamp(3rem,7vw,6rem)]">{POLICIES[slug as Slug]}</h1>
        <Markdown source={policies[slug as Slug]} />
      </article>
    </div>
  );
}
