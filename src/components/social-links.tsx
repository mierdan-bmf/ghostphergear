import { IconInstagram, IconTelegram, IconTikTok } from "./icons";
import { cn } from "@/lib/utils";

type Settings = {
  telegramUrl: string;
  telegramHandle: string;
  tiktokUrl: string;
  tiktokHandle: string;
  instagramUrl: string;
  instagramHandle: string;
};

export function socialList(s: Settings) {
  return [
    { name: "Telegram", href: s.telegramUrl, handle: s.telegramHandle, note: "Drop alerts first", Icon: IconTelegram },
    { name: "TikTok", href: s.tiktokUrl, handle: s.tiktokHandle, note: "Fits and behind the scenes", Icon: IconTikTok },
    { name: "Instagram", href: s.instagramUrl, handle: s.instagramHandle, note: "Lookbook and updates", Icon: IconInstagram },
  ].filter((x) => x.href);
}

/** Big tiles for the homepage. */
export function SocialTiles({ settings }: { settings: Settings }) {
  const items = socialList(settings);
  return (
    <div className={cn("grid gap-3", items.length === 3 ? "md:grid-cols-3" : items.length === 2 ? "md:grid-cols-2" : "")}>
      {items.map(({ name, href, handle, note, Icon }) => (
        <a
          key={name}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex items-center justify-between gap-6 border border-steel bg-iron p-6 transition-colors hover:border-bone md:p-8"
        >
          <div className="flex items-center gap-5">
            <Icon size={36} className="text-bone" />
            <div>
              <p className="display text-4xl">{name}</p>
              <p className="mt-1 font-mono text-xs text-chrome">{handle ? `@${handle.replace(/^@/, "")}` : note}</p>
            </div>
          </div>
          <span className="eyebrow text-chrome group-hover:text-bone">Follow</span>
        </a>
      ))}
    </div>
  );
}

/** Compact row of buttons (product page). */
export function SocialButtons({ settings }: { settings: Settings }) {
  return (
    <div className="flex flex-wrap gap-2">
      {socialList(settings).map(({ name, href, Icon }) => (
        <a key={name} href={href} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
          <Icon size={16} /> {name}
        </a>
      ))}
    </div>
  );
}
