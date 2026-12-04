import type { Metadata } from "next";
import Link from "next/link";
import { getContent, getSettings } from "@/lib/settings";
import { Faq } from "@/components/faq";
import { whatsappLink } from "@/lib/whatsapp";
import { IconInstagram, IconTelegram, IconTikTok, IconFacebook, IconWhatsApp } from "@/components/icons";

export const metadata: Metadata = { title: "Contact", description: "Get in touch with Ghostphergear about orders, sizing, shipping or returns." };

export default async function ContactPage() {
  const [settings, content] = await Promise.all([getSettings(), getContent()]);
  const wa = whatsappLink(settings.whatsappNumber, "Hi Ghostphergear, ");
  return (
    <div className="container-x pt-10 md:pt-14">
      <h1 className="display text-[clamp(3.5rem,9vw,8rem)]">Contact</h1>
      <div className="mt-12 grid gap-14 md:grid-cols-[1.3fr_1fr]">
        <aside className="space-y-10 text-sm md:col-span-2 md:grid md:grid-cols-2 md:gap-10 md:space-y-0">
          {wa && (
            <div>
              <h2 className="eyebrow mb-3">Fastest reply</h2>
              <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                <IconWhatsApp size={18} /> WhatsApp us
              </a>
            </div>
          )}
          <div>
            <h2 className="eyebrow mb-3">Customer support</h2>
            <dl className="space-y-2 text-chrome">
              {settings.supportEmail && (
                <div>
                  <dt className="sr-only">Email</dt>
                  <dd>
                    <a href={`mailto:${settings.supportEmail}`} className="link text-bone">
                      {settings.supportEmail}
                    </a>
                  </dd>
                </div>
              )}
              {settings.supportPhone && <dd>{settings.supportPhone}</dd>}
              <dd>{settings.supportHours}</dd>
            </dl>
          </div>
          <div>
            <h2 className="eyebrow mb-3">Business</h2>
            <p className="leading-relaxed text-chrome">
              {settings.businessName}
              <br />
              {settings.businessAddress}
            </p>
          </div>
          {(settings.telegramUrl || settings.instagramUrl || settings.tiktokUrl || settings.facebookUrl) && (
            <div>
              <h2 className="eyebrow mb-3">Follow</h2>
              <div className="flex gap-4 text-chrome">
                {settings.telegramUrl && (
                  <a href={settings.telegramUrl} target="_blank" rel="noopener noreferrer" aria-label="Telegram" className="hover:text-bone">
                    <IconTelegram />
                  </a>
                )}
                {settings.instagramUrl && (
                  <a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="hover:text-bone">
                    <IconInstagram />
                  </a>
                )}
                {settings.tiktokUrl && (
                  <a href={settings.tiktokUrl} target="_blank" rel="noopener noreferrer" aria-label="TikTok" className="hover:text-bone">
                    <IconTikTok />
                  </a>
                )}
                {settings.facebookUrl && (
                  <a href={settings.facebookUrl} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="hover:text-bone">
                    <IconFacebook />
                  </a>
                )}
              </div>
            </div>
          )}
        </aside>
      </div>

      <section className="mt-24 border-t border-steel pt-12" aria-labelledby="faq-title">
        <div className="flex items-end justify-between">
          <h2 id="faq-title" className="display text-5xl">
            Common questions
          </h2>
          <Link href="/faq" className="eyebrow link hover:text-bone">
            All FAQ
          </Link>
        </div>
        <Faq items={content.faq.slice(0, 4)} />
      </section>
    </div>
  );
}
