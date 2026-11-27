import type { Metadata } from "next";
import Link from "next/link";
import { getContent } from "@/lib/settings";
import { Faq } from "@/components/faq";

export const metadata: Metadata = { title: "FAQ", description: "Answers about ordering, payment, sizing, shipping and returns at Ghostphergear." };

export default async function FaqPage() {
  const { faq } = await getContent();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <div className="container-x pt-10 md:pt-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <h1 className="display text-[clamp(3.5rem,9vw,8rem)]">FAQ</h1>
      <Faq items={faq} />
      <p className="mt-10 text-sm text-chrome">
        Still stuck?{" "}
        <Link href="/contact" className="link text-bone">
          Contact us
        </Link>
        .
      </p>
    </div>
  );
}
