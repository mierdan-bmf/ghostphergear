"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Price } from "./store-provider";
import { IconMinus, IconPlus, IconWhatsApp, IconX } from "./icons";
import { track } from "./analytics";
import { cn } from "@/lib/utils";
import { formatMYR } from "@/lib/money";
import { whatsappLink } from "@/lib/whatsapp";
import type { SizeChart } from "@/lib/catalog";

type Variant = { id: string; size: string; color: string; colorHex: string | null; stock: number; priceSen: number | null; lowStockThreshold: number };

type Props = {
  product: { id: string; slug: string; name: string; priceSen: number; compareAtSen: number | null; image: string | null };
  variants: Variant[];
  sizeOrder: string[];
  sizeChart: SizeChart | null;
  whatsappNumber: string;
  /** Short shipping line under the price. */
  shippingNote?: string;
  productUrl: string;
  /** Shown instead of the quantity and order button until orders open. */
  closedPanel?: React.ReactNode;
  /** Whether orders were open when the page was made. */
  initialOpen?: boolean;
  /** When orders open (ISO time). The panel switches by itself at this moment. */
  opensAt?: string | null;
};

// Nothing is bought on the website. The customer picks a size and quantity, and
// WhatsApp opens with the order already written out.
export function ProductBuy({ product, variants, sizeOrder, sizeChart, whatsappNumber, productUrl, closedPanel, initialOpen = true, opensAt = null, shippingNote = "" }: Props) {
  const [open, setOpen] = useState(initialOpen);
  // Open orders the moment the countdown reaches 0, without a page reload.
  useEffect(() => {
    if (open || !opensAt) return;
    const ms = Date.parse(opensAt) - Date.now();
    if (ms <= 0) {
      setOpen(true);
      return;
    }
    const t = setTimeout(() => setOpen(true), Math.min(ms + 500, 2_147_483_647));
    return () => clearTimeout(t);
  }, [open, opensAt]);
  const closed = !open && closedPanel;
  const colors = useMemo(() => [...new Map(variants.map((v) => [v.color, v.colorHex])).entries()], [variants]);
  const [color, setColor] = useState(colors[0]?.[0] ?? "");
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [guide, setGuide] = useState(false);
  const [sizeError, setSizeError] = useState(false);

  const forColor = variants.filter((v) => v.color === color);
  const selected = forColor.find((v) => v.size === size) ?? null;
  const price = selected?.priceSen ?? product.priceSen;

  useEffect(() => {
    track("view_item", { currency: "MYR", value: product.priceSen / 100, items: [{ item_id: product.id, item_name: product.name }] });
  }, [product]);

  const message = selected
    ? [
        "Hi Ghostphergear, I'd like to order:",
        "",
        `${product.name}`,
        `Colour: ${selected.color}`,
        `Size: ${selected.size}`,
        `Quantity: ${qty}`,
        `Price: ${formatMYR(price)} each (${formatMYR(price * qty)} total, before shipping)`,
        "",
        productUrl,
      ].join("\n")
    : "";
  const preorderHref = whatsappLink(whatsappNumber, message);

  return (
    <div>
      <Price sen={price} compareAt={product.compareAtSen} className="font-mono text-xl" />
      <p className="mt-2 font-mono text-xs uppercase tracking-wider text-chrome">{[closed ? null : "Order now", shippingNote || null].filter(Boolean).join(" · ")}</p>

      {colors.length > 0 && (
        <fieldset className="mt-8">
          <legend className="eyebrow mb-3">
            Colour — <span className="text-bone">{color}</span>
          </legend>
          <div className="flex gap-2">
            {colors.map(([name, hex]) => (
              <button
                key={name}
                type="button"
                onClick={() => {
                  setColor(name);
                  setSize(null);
                }}
                aria-pressed={color === name}
                aria-label={name}
                className={cn("h-10 w-10 border p-1 transition-colors", color === name ? "border-bone" : "border-steel hover:border-chrome")}
              >
                <span className="block h-full w-full border border-concrete" style={{ background: hex ?? "#333" }} />
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset className="mt-7">
        <div className="mb-3 flex items-center justify-between">
          <legend className="eyebrow">
            Size{size ? <> — <span className="text-bone">{size}</span></> : null}
          </legend>
          {sizeChart && (
            <button type="button" className="eyebrow link hover:text-bone" onClick={() => setGuide(true)}>
              Size guide
            </button>
          )}
        </div>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
          {sizeOrder
            .filter((s) => forColor.some((v) => v.size === s))
            .map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setSize(s);
                  setSizeError(false);
                }}
                aria-pressed={size === s}
                className={cn(
                  "relative h-12 border font-mono text-sm transition-colors",
                  size === s ? "border-bone bg-bone text-void" : "border-steel text-bone hover:border-chrome",
                )}
              >
                {s}
              </button>
            ))}
        </div>
        {sizeError && <p className="field-error">Choose a size first.</p>}
      </fieldset>

      {closed ? (
        <div className="mt-7">{closedPanel}</div>
      ) : (
      <>
      <div className="mt-7 flex items-center border border-steel self-start w-fit" role="group" aria-label="Quantity">
        <button type="button" className="h-12 px-3 text-chrome hover:text-bone disabled:opacity-30" aria-label="Decrease quantity" disabled={qty <= 1} onClick={() => setQty(qty - 1)}>
          <IconMinus size={14} />
        </button>
        <span className="w-8 text-center font-mono" aria-live="polite">
          {qty}
        </span>
        <button type="button" className="h-12 px-3 text-chrome hover:text-bone disabled:opacity-30" aria-label="Increase quantity" disabled={qty >= 10} onClick={() => setQty(qty + 1)}>
          <IconPlus size={14} />
        </button>
      </div>

      {whatsappNumber ? (
        <a
          href={selected && preorderHref ? preorderHref : undefined}
          target="_blank"
          rel="noopener noreferrer"
          role="button"
          className="btn btn-primary mt-3 w-full"
          onClick={(e) => {
            if (!selected) {
              e.preventDefault();
              setSizeError(true);
              return;
            }
            track("place_order", { currency: "MYR", value: (price * qty) / 100, items: [{ item_id: selected.id, item_name: product.name, item_variant: selected.size, quantity: qty }] });
          }}
        >
          <IconWhatsApp size={18} /> Order on WhatsApp
        </a>
      ) : (
        <p className="mt-3 border border-steel p-3 text-sm text-chrome">Orders open soon.</p>
      )}
      <p className="mt-3 text-xs leading-relaxed text-ash">
        Opens WhatsApp with your size and quantity filled in. We&apos;ll reply to confirm your order, shipping and payment.
      </p>
      </>
      )}

      {/* Rendered on <body> so the sticky product column can't trap it under the header. */}
      {guide && sizeChart && createPortal(<SizeGuide chart={sizeChart} onClose={() => setGuide(false)} highlight={size} />, document.body)}
    </div>
  );
}

export function SizeGuide({ chart, onClose, highlight }: { chart: SizeChart; onClose: () => void; highlight?: string | null }) {
  const [unit, setUnit] = useState<"cm" | "in">("cm");
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);
  const fmt = (v: string) => (unit === "cm" || isNaN(Number(v)) ? v : (Number(v) / 2.54).toFixed(1));
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center md:items-center" role="dialog" aria-modal="true" aria-labelledby="size-guide-title">
      <div className="animate-fade-in absolute inset-0 bg-black/75" onClick={onClose} />
      <div className="animate-fade-up relative max-h-[92svh] w-full max-w-lg overflow-y-auto border border-steel bg-void p-6 md:p-8">
        <div className="flex items-start justify-between">
          <h2 id="size-guide-title" className="display text-5xl">
            Size guide
          </h2>
          <button className="-mr-2 -mt-1 p-2" onClick={onClose} aria-label="Close size guide">
            <IconX />
          </button>
        </div>
        <div className="mt-4 flex gap-1">
          {(["cm", "in"] as const).map((u) => (
            <button key={u} onClick={() => setUnit(u)} aria-pressed={unit === u} className={cn("border px-3 py-1 font-mono text-xs uppercase", unit === u ? "border-bone bg-bone text-void" : "border-steel text-chrome")}>
              {u}
            </button>
          ))}
        </div>
        <table className="mt-6 w-full border-collapse font-mono text-sm">
          <thead>
            <tr>
              <th className="py-3 pr-2 text-left text-[11px] uppercase tracking-wider text-ash">Size ({unit})</th>
              {chart.columns.map((c) => (
                <th key={c} className={cn("py-3 text-right", highlight === c ? "text-bone" : "text-chrome")}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {chart.rows.map((r) => (
              <tr key={r.label} className="border-t border-steel">
                <th className="py-3.5 pr-2 text-left font-sans text-[13px] font-bold uppercase tracking-wide">{r.label}</th>
                {r.values.map((v, i) => (
                  <td key={i} className={cn("py-3.5 text-right", highlight === chart.columns[i] ? "text-bone" : "text-chrome")}>
                    {fmt(v)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-5 text-xs leading-relaxed text-ash">Garment measurements. Small variations between pieces are normal.</p>
        {chart.fits && chart.fits.length > 0 && (
          <>
            <h3 className="eyebrow mt-7">Recommended fit</h3>
            <table className="mt-2 w-full border-collapse font-mono text-sm">
              <thead className="sr-only">
                <tr>
                  <th>Body</th>
                  {chart.columns.map((c) => (
                    <th key={c}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {chart.fits.map((r) => (
                  <tr key={r.label} className="border-t border-steel">
                    <th className="py-3.5 pr-2 text-left font-sans text-[13px] font-bold uppercase tracking-wide">{r.label}</th>
                    {r.values.map((v, i) => (
                      <td key={i} className={cn("py-3.5 text-right", highlight === chart.columns[i] ? "text-bone" : "text-chrome")}>
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs leading-relaxed text-ash">An estimate. Where you fit two sizes, size down for a closer fit or up for a looser, wider drop.</p>
          </>
        )}
        <p className="mt-5 text-xs leading-relaxed text-ash">Between sizes? Message us and we&apos;ll help.</p>
      </div>
    </div>
  );
}
