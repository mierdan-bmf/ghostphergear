import "server-only";
import { CURRENCIES } from "./store-config";
import type { CurrencyInfo } from "./money";

// Rates from the European Central Bank via frankfurter.dev (free, no key), cached
// for 12 hours. If the feed is down, the fallback rates in store-config.ts are used.
const FEED = "https://api.frankfurter.dev/v1/latest?base=MYR";

export async function getCurrencies(): Promise<CurrencyInfo[]> {
  let live: Record<string, number> = {};
  try {
    const symbols = CURRENCIES.filter((c) => c.code !== "MYR").map((c) => c.code).join(",");
    const res = await fetch(`${FEED}&symbols=${symbols}`, { next: { revalidate: 43200 }, signal: AbortSignal.timeout(4000) });
    if (res.ok) live = ((await res.json()) as { rates: Record<string, number> }).rates ?? {};
  } catch {
    // keep fallback rates
  }
  return CURRENCIES.map((c) => ({ ...c, rate: c.code === "MYR" ? 1 : live[c.code] > 0 ? live[c.code] : c.rate }));
}
