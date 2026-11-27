"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function AdminNav({ items }: { items: { href: string; label: string; badge: number }[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:gap-0 md:pb-6">
      {items.map((i) => {
        const active = i.href === "/admin" ? path === "/admin" : path.startsWith(i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            className={cn(
              "flex shrink-0 items-center justify-between gap-3 whitespace-nowrap px-3 py-2 text-[13px] transition-colors",
              active ? "bg-bone text-void" : "text-chrome hover:bg-forge hover:text-bone",
            )}
          >
            {i.label}
            {i.badge > 0 && <span className={cn("font-mono text-[10px]", active ? "text-void" : "text-ash")}>{i.badge}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
