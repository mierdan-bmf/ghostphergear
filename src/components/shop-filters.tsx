"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { cn } from "@/lib/utils";
import { IconX } from "./icons";

type Props = {
  categories: { name: string; slug: string }[];
  sizes: string[];
  colors: { name: string; hex: string | null }[];
  count: number;
};

const SORTS = [
  { value: "featured", label: "Featured" },
  { value: "new", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
];

export function ShopFilters({ categories, sizes, colors, count }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [min, setMin] = useState(params.get("min") ?? "");
  const [max, setMax] = useState(params.get("max") ?? "");

  useEffect(() => {
    setMin(params.get("min") ?? "");
    setMax(params.get("max") ?? "");
  }, [params]);

  const update = (mutate: (p: URLSearchParams) => void) => {
    const next = new URLSearchParams(params.toString());
    mutate(next);
    next.delete("page");
    start(() => router.push(`${pathname}?${next.toString()}`, { scroll: false }));
  };

  const toggleList = (key: string, value: string) =>
    update((p) => {
      const cur = (p.get(key) || "").split(",").filter(Boolean);
      const next = cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value];
      if (next.length) p.set(key, next.join(","));
      else p.delete(key);
    });

  const selSizes = (params.get("size") || "").split(",").filter(Boolean);
  const selColors = (params.get("color") || "").split(",").filter(Boolean);
  const category = params.get("category") || "";
  const activeCount = selSizes.length + selColors.length + (category ? 1 : 0) + (params.get("min") || params.get("max") ? 1 : 0) + (params.get("avail") ? 1 : 0);

  const panel = (
    <div className="grid gap-8 md:grid-cols-5 md:gap-10">
      <fieldset>
        <legend className="eyebrow mb-3">Category</legend>
        <div className="flex flex-wrap gap-2">
          <Chip active={!category} onClick={() => update((p) => p.delete("category"))}>
            All
          </Chip>
          {categories.map((c) => (
            <Chip key={c.slug} active={category === c.slug} onClick={() => update((p) => p.set("category", c.slug))}>
              {c.name}
            </Chip>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="eyebrow mb-3">Size</legend>
        <div className="flex flex-wrap gap-2">
          {sizes.map((s) => (
            <Chip key={s} active={selSizes.includes(s)} onClick={() => toggleList("size", s)}>
              {s}
            </Chip>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="eyebrow mb-3">Colour</legend>
        <div className="flex flex-wrap gap-2">
          {colors.map((c) => (
            <Chip key={c.name} active={selColors.includes(c.name)} onClick={() => toggleList("color", c.name)}>
              <span className="mr-2 inline-block h-2.5 w-2.5 border border-concrete" style={{ background: c.hex ?? undefined }} />
              {c.name}
            </Chip>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="eyebrow mb-3">Price (MYR)</legend>
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            update((p) => {
              if (min) p.set("min", min);
              else p.delete("min");
              if (max) p.set("max", max);
              else p.delete("max");
            });
          }}
        >
          <input className="input !min-h-9 w-20 !py-1 text-sm" inputMode="numeric" placeholder="Min" aria-label="Minimum price" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} />
          <span className="text-ash">–</span>
          <input className="input !min-h-9 w-20 !py-1 text-sm" inputMode="numeric" placeholder="Max" aria-label="Maximum price" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))} />
          <button className="btn btn-ghost btn-sm">Go</button>
        </form>
      </fieldset>
      <fieldset>
        <legend className="eyebrow mb-3">Availability</legend>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-chrome">
          <input
            type="checkbox"
            className="h-4 w-4 accent-bone"
            checked={params.get("avail") === "in"}
            onChange={(e) => update((p) => (e.target.checked ? p.set("avail", "in") : p.delete("avail")))}
          />
          In stock only
        </label>
      </fieldset>
    </div>
  );

  return (
    <div className={cn("mb-10 transition-opacity", pending && "opacity-60")}>
      <div className="flex items-center justify-between gap-4">
        <button className="btn btn-ghost btn-sm" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          Filter{activeCount ? ` (${activeCount})` : ""}
        </button>
        <span className="hidden font-mono text-xs text-ash sm:block">
          {count} product{count === 1 ? "" : "s"}
        </span>
        <label className="flex items-center gap-2">
          <span className="eyebrow hidden sm:inline">Sort</span>
          <select
            className="input !min-h-9 !w-auto !py-1 text-sm"
            value={params.get("sort") || "featured"}
            onChange={(e) => update((p) => (e.target.value === "featured" ? p.delete("sort") : p.set("sort", e.target.value)))}
            aria-label="Sort products"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {open && (
        <>
          {/* Desktop: inline panel */}
          <div className="animate-fade-in mt-6 hidden border-y border-steel py-8 md:block">{panel}</div>
          {/* Mobile: bottom sheet */}
          <div className="fixed inset-0 z-[60] md:hidden" role="dialog" aria-modal="true" aria-label="Filters">
            <div className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} />
            <div className="animate-fade-up absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto border-t border-steel bg-void p-5">
              <div className="mb-6 flex items-center justify-between">
                <span className="wide text-sm">Filter</span>
                <button className="-mr-2 p-2" aria-label="Close filters" onClick={() => setOpen(false)}>
                  <IconX />
                </button>
              </div>
              {panel}
              <div className="mt-8 grid grid-cols-2 gap-2">
                <button className="btn btn-ghost" onClick={() => start(() => router.push(pathname))}>
                  Clear
                </button>
                <button className="btn btn-primary" onClick={() => setOpen(false)}>
                  Show {count}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex min-h-9 items-center border px-3 font-mono text-[11px] uppercase tracking-wider transition-colors",
        active ? "border-bone bg-bone text-void" : "border-steel text-chrome hover:border-chrome",
      )}
    >
      {children}
    </button>
  );
}
