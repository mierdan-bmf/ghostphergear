import Link from "next/link";
import Image from "next/image";
import type { StoreSettings } from "@/lib/settings";
import { IconFacebook, IconInstagram, IconTelegram, IconTikTok, IconWhatsApp } from "./icons";
import { whatsappLink } from "@/lib/whatsapp";
import { SINGLE_PRODUCT } from "@/lib/store-config";

export function Footer({ settings, categories }: { settings: StoreSettings; categories: { name: string; slug: string }[] }) {
  const wa = whatsappLink(settings.whatsappNumber);
  const socials = [
    { href: settings.telegramUrl, label: "Telegram", Icon: IconTelegram },
    { href: settings.instagramUrl, label: "Instagram", Icon: IconInstagram },
    { href: settings.tiktokUrl, label: "TikTok", Icon: IconTikTok },
    { href: settings.facebookUrl, label: "Facebook", Icon: IconFacebook },
    { href: wa, label: "WhatsApp", Icon: IconWhatsApp },
  ].filter((s) => s.href);

  const cols = [
    {
      title: "Shop",
      links: SINGLE_PRODUCT
        ? [{ href: SINGLE_PRODUCT.href, label: "Infernal Chaos" }, { href: "/#follow", label: "Follow the drop" }]
        : [{ href: "/shop", label: "All products" }, ...categories.map((c) => ({ href: `/shop?category=${c.slug}`, label: c.name }))],
    },
    {
      title: "Help",
      links: [
        { href: "/contact", label: "Contact us" },
        { href: "/faq", label: "FAQ" },
        { href: "/policies/shipping", label: "Shipping" },
        { href: "/policies/returns", label: "Returns and refunds" },
      ],
    },
    {
      title: "Brand",
      links: [
        { href: "/about", label: "About" },
        { href: "/policies/privacy", label: "Privacy policy" },
        { href: "/policies/terms", label: "Terms and conditions" },
      ],
    },
  ];

  return (
    <footer className="mt-24 border-t border-steel bg-void">
      <div className="container-x grid gap-14 py-16 md:grid-cols-[1.3fr_2fr] md:py-20">
        <div className="max-w-sm">
          <Image src="/images/logo-bone.png" alt="Ghostphergear" width={761} height={427} className="h-16 w-auto" />
          <p className="wide mt-6 text-[13px]">Forge your shadows</p>
          <p className="mt-3 text-sm text-ash">Follow us for drop dates and restocks.</p>
          {socials.length > 0 && (
            <div className="mt-8 flex gap-4">
              {socials.map(({ href, label, Icon }) => (
                <a key={label} href={href!} target="_blank" rel="noopener noreferrer" aria-label={label} className="text-chrome hover:text-bone">
                  <Icon />
                </a>
              ))}
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
          {cols.map((col) => (
            <div key={col.title}>
              <h2 className="eyebrow mb-4">{col.title}</h2>
              <ul className="space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.href + l.label}>
                    <Link href={l.href} className="text-sm text-chrome transition-colors hover:text-bone">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-steel">
        <div className="container-x flex flex-col gap-2 py-5 font-mono text-[11px] text-ash md:flex-row md:items-center md:justify-between">
          <p>
            © {new Date().getFullYear()} {settings.businessName}. Based in Malaysia, shipping worldwide.
          </p>
          <p>Prices in MYR. Other currencies are estimates.</p>
        </div>
      </div>
    </footer>
  );
}
