import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getContent } from "@/lib/settings";
import { Sigil } from "@/components/sigil";

export const metadata: Metadata = {
  title: "About",
  description: "Ghostphergear is a Malaysian gym and streetwear label built for the ones who train in the dark.",
};

export default async function AboutPage() {
  const { about, pillars } = await getContent();
  const blocks = [
    { k: "Philosophy", v: about.philosophy },
    { k: "Mission", v: about.mission },
    { k: "Vision", v: about.vision },
  ];
  return (
    <>
      <section className="relative -mt-16 h-[80svh] min-h-[520px] overflow-hidden md:-mt-[72px]">
        <Image src="/images/street-stairs-night.jpg" alt="" fill priority sizes="100vw" className="object-cover object-[50%_35%]" />
        <div className="grain absolute inset-0 bg-gradient-to-t from-void via-void/40 to-void/50" />
        <div className="container-x relative flex h-full flex-col justify-end pb-16">
          <p className="eyebrow text-chrome">About Ghostphergear</p>
          <h1 className="display mt-4 max-w-[14ch] text-[clamp(4rem,12vw,10rem)]">{about.title}</h1>
        </div>
      </section>

      <section className="container-x py-20 md:py-28">
        <p className="max-w-4xl text-[clamp(1.4rem,3vw,2.4rem)] font-semibold leading-tight">{about.intro}</p>
        <div className="mt-16 grid gap-10 border-t border-steel pt-12 md:grid-cols-3">
          {blocks.map((b) => (
            <div key={b.k}>
              <h2 className="eyebrow">{b.k}</h2>
              <p className="mt-4 leading-relaxed text-chrome">{b.v}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid md:grid-cols-2">
        <div className="relative aspect-[4/5]">
          <Image src="/images/campaign-ivy-front.jpg" alt="Infernal Chaos sweatpants worn against dark leaves" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
        </div>
        <div className="flex flex-col justify-center bg-iron px-6 py-16 md:px-16">
          <h2 className="display text-6xl md:text-7xl">What makes us different</h2>
          <p className="mt-6 max-w-md leading-relaxed text-chrome">{about.difference}</p>
          <h3 className="wide mt-12 text-sm">Quality commitment</h3>
          <p className="mt-3 max-w-md leading-relaxed text-chrome">{about.quality}</p>
        </div>
      </section>

      <section className="container-x py-20 md:py-28">
        <div className="grid gap-2 md:grid-cols-3">
          {["/images/gym-curls.jpg", "/images/gym-mirror-duo.jpg", "/images/gym-flex.jpg"].map((src) => (
            <div key={src} className="relative aspect-[3/4] bg-iron">
              <Image src={src} alt="" fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
            </div>
          ))}
        </div>
        <div className="mt-20 grid gap-10 md:grid-cols-3">
          {pillars.map((p, i) => (
            <div key={p.title}>
              <span className="font-mono text-xs text-ash">0{i + 1}</span>
              <h3 className="display mt-2 text-4xl">{p.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-chrome">{p.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-24 flex flex-col items-center text-center">
          <Sigil className="text-concrete" />
          <Link href="/shop" className="btn btn-primary mt-10">
            Shop the drop
          </Link>
        </div>
      </section>
    </>
  );
}
