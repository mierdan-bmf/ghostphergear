import "server-only";
import { db } from "./db";
import type { CurrencyInfo } from "./money";

// Rates come from the European Central Bank via frankfurter.dev (free, no key),
// refreshed at most every 12 hours. An admin "manual rate" always wins.
const FEED = "https://api.frankfurter.dev/v1/latest?base=MYR";
const MAX_AGE_MS = 12 * 60 * 60 * 1000;
let inflight: Promise<void> | null = null;

export async function refreshRates(force = false) {
  const currencies = await db.currency.findMany();
  const foreign = currencies.filter((c) => c.code !== "MYR");
  if (!foreign.length) return { ok: true, updated: 0 };
  const oldest = Math.min(...foreign.map((c) => (c.source === "ecb" ? c.updatedAt.getTime() : 0)));
  if (!force && Date.now() - oldest < MAX_AGE_MS) return { ok: true, updated: 0 };
  try {
    const res = await fetch(`${FEED}&symbols=${foreign.map((c) => c.code).join(",")}`, {
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`rate feed ${res.status}`);
    const data = (await res.json()) as { rates: Record<string, number> };
    let updated = 0;
    for (const c of foreign) {
      const rate = data.rates[c.code];
      if (typeof rate === "number" && rate > 0) {
        await db.currency.update({ where: { code: c.code }, data: { rate, source: "ecb" } });
        updated++;
      }
    }
    return { ok: true, updated };
  } catch (err) {
    console.warn("[currency] rate refresh failed, keeping stored rates", err);
    return { ok: false, updated: 0 };
  }
}

/** Enabled currencies with their effective rate. Kicks off a background refresh when stale. */
export async function getCurrencies(): Promise<CurrencyInfo[]> {
  if (!inflight) inflight = refreshRates().then(() => undefined).finally(() => (inflight = null));
  const rows = await db.currency.findMany({ where: { isEnabled: true }, orderBy: { sortOrder: "asc" } });
  return rows.map((r) => ({
    code: r.code,
    name: r.name,
    symbol: r.symbol,
    rate: r.code === "MYR" ? 1 : r.manualRate ?? r.rate,
  }));
}
