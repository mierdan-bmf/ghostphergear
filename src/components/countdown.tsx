"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

// Countdown to `target` (an ISO time with a timezone, so it's correct for visitors
// anywhere). Renders placeholders on the server and fills in after the page loads.
// Chrome digits roll in as they change, the colons flicker, a bar fills with each
// minute, the block glitches when a minute ticks over, and the final hour turns red.
export function Countdown({
  target,
  className,
  size = "lg",
  doneText = "Out now",
}: {
  target: string;
  className?: string;
  size?: "lg" | "sm";
  doneText?: string;
}) {
  const end = new Date(target).getTime();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    // Tick on the second boundary so every unit changes in sync.
    let t: ReturnType<typeof setTimeout>;
    const loop = () => {
      setNow(Date.now());
      t = setTimeout(loop, 1000 - (Date.now() % 1000));
    };
    t = setTimeout(loop, 1000 - (Date.now() % 1000));
    return () => clearTimeout(t);
  }, []);

  const left = now === null ? null : Math.max(0, end - now);
  const lg = size === "lg";

  if (left === 0) {
    return (
      <div className={cn("cd-glitch-once", className)}>
        <p className={cn("display cd-chrome", lg ? "text-6xl md:text-8xl" : "text-3xl")}>{doneText}</p>
      </div>
    );
  }

  const secs = left === null ? null : Math.floor(left / 1000);
  const units = [
    { label: "Days", value: secs === null ? null : Math.floor(secs / 86_400) },
    { label: "Hours", value: secs === null ? null : Math.floor(secs / 3600) % 24 },
    { label: "Mins", value: secs === null ? null : Math.floor(secs / 60) % 60 },
    { label: "Secs", value: secs === null ? null : secs % 60 },
  ];
  const finalHour = secs !== null && secs < 3600;
  const finalTen = secs !== null && secs <= 10;
  const minuteKey = secs === null ? "x" : Math.floor(secs / 60);
  const secondsIntoMinute = secs === null ? 0 : 59 - (secs % 60);

  return (
    <div className={cn("cd w-fit", finalHour && "cd-final", finalTen && "cd-last-ten", className)} role="timer" aria-label="Time until the drop">
      {/* re-keyed every minute so the glitch plays once per minute */}
      <div key={minuteKey} className={cn("flex items-stretch", lg ? "gap-1.5 md:gap-2.5" : "gap-1", secs !== null && "cd-glitch-once")}>
        {units.map((u, i) => (
          <div key={u.label} className="flex items-stretch">
            {i > 0 && (
              <span className={cn("cd-colon self-center font-mono", lg ? "px-0.5 text-2xl md:px-1 md:text-4xl" : "text-lg")} aria-hidden>
                :
              </span>
            )}
            <div className={cn("cd-tile relative border border-steel bg-void/70 text-center backdrop-blur-sm", lg ? "min-w-[4.25rem] px-2.5 pb-2.5 pt-3 md:min-w-[6.5rem] md:px-4 md:pb-3 md:pt-4" : "min-w-[3.2rem] px-1.5 pb-1.5 pt-2", i === 3 && "cd-tile-secs")}>
              <Digits value={u.value} className={lg ? "text-4xl md:text-7xl" : "text-2xl"} />
              <span className={cn("mt-1 block font-mono uppercase tracking-[0.2em] text-ash", lg ? "text-[9px] md:text-[10px]" : "text-[8px]")}>{u.label}</span>
            </div>
          </div>
        ))}
      </div>

      {/* seconds heartbeat: fills across each minute */}
      <div className={cn("cd-track relative overflow-hidden bg-steel", lg ? "mt-3 h-[2px]" : "mt-2 h-px")} aria-hidden>
        <div key={minuteKey} className="cd-fill absolute inset-y-0 left-0" style={{ width: `${((secondsIntoMinute + 1) / 60) * 100}%` }} />
      </div>

      {lg && (
        <p className="mt-3 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.25em] text-ash">
          <span className="cd-dot inline-block h-1.5 w-1.5 rounded-full" aria-hidden />
          {finalHour ? "Final hour" : "Counting down"}
        </p>
      )}
    </div>
  );
}

/** Two digits; each one rolls in separately when it changes. */
function Digits({ value, className }: { value: number | null; className?: string }) {
  const text = value === null ? "--" : String(value).padStart(2, "0");
  return (
    <span className={cn("display cd-digits block overflow-hidden leading-none tabular-nums", className)}>
      {text.split("").map((ch, i) => (
        <span key={`${i}-${ch}`} className="cd-chrome cd-roll inline-block">
          {ch}
        </span>
      ))}
    </span>
  );
}
