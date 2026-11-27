"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useStore } from "./store-provider";
import { IconMenu, IconSearch, IconUser, IconX } from "./icons";
import { cn } from "@/lib/utils";

type Props = {
  promo: { text: string; href: string } | null;
  categories: { name: string; slug: string }[];
  isAdmin: boolean;
};

export function CurrencySelect({ className }: { className?: string }) {
  const { currencies, currency, setCurrency } = useStore();
  return (
    <label className={cn("relative items-center", className ?? "inline-flex")}>
      <span className="sr-only">Currency</span>
      <select
        value={currency.code}
        onChange={(e) => setCurrency(e.target.value)}
        className="cursor-pointer appearance-none bg-transparent pr-4 font-mono text-[11px] tracking-[0.14em] text-chrome hover:text-bone focus:outline-none"
      >
        {currencies.map((c) => (
          <option key={c.code} value={c.code} className="bg-iron">
            {c.code}
          </option>
        ))}
      </select>
      <span aria-hidden className="pointer-events-none absolute right-0 text-[9px] text-ash">
        ▾
      </span>
    </label>
  );
}

export function Header({ promo, categories, isAdmin }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
  }, [menuOpen]);

  const nav = [
    { href: "/shop", label: "Shop" },
    ...categories.slice(0, 3).map((c) => ({ href: `/shop?category=${c.slug}`, label: c.name })),
    { href: "/about", label: "About" },
  ];

  const transparent = pathname === "/" && !scrolled && !menuOpen && !searchOpen;

  return (
    <>
      {promo && (
        <Link
          href={promo.href || "/shop"}
          className="block border-b border-steel bg-void py-2 text-center font-mono text-[10.5px] uppercase tracking-[0.16em] text-chrome hover:text-bone"
        >
          {promo.text}
        </Link>
      )}
      <header
        className={cn(
          "sticky top-0 z-50 transition-colors duration-300",
          transparent ? "bg-gradient-to-b from-void/80 to-transparent" : "border-b border-steel bg-void/95 backdrop-blur",
        )}
      >
        <div className="container-x grid h-16 grid-cols-[1fr_auto_1fr] items-center md:h-[72px]">
          <div className="flex items-center gap-6">
            <button className="-ml-2 p-2 md:hidden" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
              <IconMenu />
            </button>
            <nav className="hidden items-center gap-7 md:flex" aria-label="Main">
              {nav.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  className="wide text-[11px] text-chrome transition-colors hover:text-bone"
                >
                  {n.label}
                </Link>
              ))}
            </nav>
          </div>

          <Link href="/" aria-label="Ghostphergear home" className="block">
            <Image src="/images/logo-bone.png" alt="Ghostphergear" width={761} height={427} priority className="h-10 w-auto md:h-12" />
          </Link>

          <div className="flex items-center justify-end gap-1 md:gap-3">
            <CurrencySelect className="mr-1 hidden md:inline-flex" />
            <button className="p-2 text-chrome hover:text-bone" aria-label="Search" onClick={() => setSearchOpen((v) => !v)}>
              <IconSearch />
            </button>
            {isAdmin && (
              <Link href="/admin" className="hidden p-2 text-chrome hover:text-bone sm:block" aria-label="Admin">
                <IconUser />
              </Link>
            )}
          </div>
        </div>

        {searchOpen && (
          <div className="animate-fade-in border-t border-steel bg-void">
            <form
              className="container-x flex items-center gap-3 py-4"
              onSubmit={(e) => {
                e.preventDefault();
                const q = new FormData(e.currentTarget).get("q")?.toString().trim();
                router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
              }}
            >
              <IconSearch className="text-ash" />
              <input
                name="q"
                autoFocus
                placeholder="Search the store"
                className="w-full bg-transparent py-2 text-lg text-bone placeholder:text-ash focus:outline-none"
                aria-label="Search products"
              />
              <button type="button" className="p-2 text-ash hover:text-bone" aria-label="Close search" onClick={() => setSearchOpen(false)}>
                <IconX />
              </button>
            </form>
          </div>
        )}
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-[60] md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="animate-fade-in absolute inset-0 bg-black/70" onClick={() => setMenuOpen(false)} />
          <div className="animate-drawer-left absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col border-r border-steel bg-void">
            <div className="flex h-16 items-center justify-between px-5">
              <span className="eyebrow">Menu</span>
              <button className="-mr-2 p-2" aria-label="Close menu" onClick={() => setMenuOpen(false)}>
                <IconX />
              </button>
            </div>
            <nav className="flex flex-col border-t border-steel" aria-label="Mobile">
              {[...nav, { href: "/contact", label: "Contact" }, { href: "/faq", label: "FAQ" }].map(
                (n) => (
                  <Link key={n.href + n.label} href={n.href} className="display border-b border-steel px-5 py-5 text-4xl">
                    {n.label}
                  </Link>
                ),
              )}
              {isAdmin && (
                <Link href="/admin" className="eyebrow px-5 py-4 text-chrome">
                  Admin dashboard
                </Link>
              )}
            </nav>
            <div className="mt-auto flex items-center justify-between border-t border-steel px-5 py-4">
              <span className="eyebrow">Currency</span>
              <CurrencySelect />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
