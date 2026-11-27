"use client";

import { useState } from "react";
import { formatMYR } from "@/lib/money";

// Single-series bar chart: one brand colour, no legend (the card title names
// the series), recessive axis, hover/focus tooltip per bar, table fallback.
export function RevenueChart({ days }: { days: { label: string; sen: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const max = Math.max(...days.map((d) => d.sen), 0);
  const total = days.reduce((s, d) => s + d.sen, 0);
  const H = 180;

  if (max <= 0)
    return <p className="py-10 text-center text-sm text-ash">No recorded payments in the last 30 days. Revenue appears here once you mark orders as paid.</p>;

  const niceMax = Math.ceil(max / 100 / 50) * 50 * 100 || max;

  return (
    <div>
      <div className="mb-4 flex items-baseline justify-between">
        <p className="font-mono text-xl">{formatMYR(total)}</p>
        <button className="eyebrow link" onClick={() => setTable((t) => !t)}>
          {table ? "Show chart" : "Show table"}
        </button>
      </div>
      {table ? (
        <table className="w-full font-mono text-xs">
          <tbody>
            {days.filter((d) => d.sen !== 0).map((d) => (
              <tr key={d.label} className="border-t border-steel">
                <td className="py-1.5 text-ash">{d.label}</td>
                <td className="py-1.5 text-right">{formatMYR(d.sen)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="relative" role="img" aria-label={`Daily revenue for the last 30 days, total ${formatMYR(total)}`}>
          <div className="absolute inset-x-0 top-0 border-t border-dashed border-steel" />
          <span className="absolute right-0 top-1 font-mono text-[10px] text-ash">{formatMYR(niceMax)}</span>
          <div className="flex items-end gap-[2px]" style={{ height: H }}>
            {days.map((d, i) => {
              const h = d.sen > 0 ? Math.max(3, (d.sen / niceMax) * H) : 0;
              return (
                <button
                  key={d.label}
                  type="button"
                  className="relative flex h-full flex-1 items-end focus:outline-none"
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  aria-label={`${d.label}: ${formatMYR(d.sen)}`}
                >
                  <span
                    className={`block w-full rounded-t-[4px] transition-colors ${hover === i ? "bg-white" : "bg-bone/80"}`}
                    style={{ height: h }}
                  />
                  {hover === i && (
                    <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap border border-steel bg-void px-2 py-1 font-mono text-[11px] text-bone">
                      {d.label} · {formatMYR(d.sen)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex justify-between border-t border-steel pt-2 font-mono text-[10px] text-ash">
            <span>{days[0].label}</span>
            <span>{days[days.length - 1].label}</span>
          </div>
        </div>
      )}
    </div>
  );
}
