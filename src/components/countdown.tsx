"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

// Counts down to `target` (an ISO time with a timezone, so it's correct for visitors
// anywhere). Renders placeholders on the server and fills in after the page loads.
export function Countdown({ target, className, size = "lg", doneText = "Out now" }: { target: string; className?: string; size?: "lg" | "sm"; doneText?: string }) {
  const end = new Date(target).getTime();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const left = now === null ? null : Math.max(0, end - now);
  if (left === 0) {
    return <p className={cn("display", size === "lg" ? "text-6xl md:text-8xl" : "text-4xl", className)}>{doneText}</p>;
  }

  const parts = [
    { label: "Days", value: left === null ? null : Math.floor(left / 86_400_000) },
    { label: "Hours", value: left === null ? null : Math.floor(left / 3_600_000) % 24 },
    { label: "Mins", value: left === null ? null : Math.floor(left / 60_000) % 60 },
    { label: "Secs", value: left === null ? null : Math.floor(left / 1000) % 60 },
  ];

  return (
    <div className={cn("flex", size === "lg" ? "gap-2.5 md:gap-5" : "gap-2", className)} role="timer" aria-live="off">
      {parts.map((p) => (
        <div key={p.label} className={cn("border border-steel bg-void/60 text-center backdrop-blur-sm", size === "lg" ? "min-w-[4.75rem] px-3 py-4 md:min-w-[8.5rem] md:py-6" : "min-w-[4rem] px-2 py-3")}>
          <span className={cn("block font-mono tabular-nums text-bone", size === "lg" ? "text-4xl md:text-7xl" : "text-2xl")}>
            {p.value === null ? "--" : String(p.value).padStart(2, "0")}
          </span>
          <span className="mt-1 block font-mono text-[10px] uppercase tracking-wider text-ash">{p.label}</span>
        </div>
      ))}
    </div>
  );
}
