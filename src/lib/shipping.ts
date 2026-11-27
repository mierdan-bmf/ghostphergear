import "server-only";
import { db } from "./db";
import { splitList } from "./utils";

export type ShippingOption = {
  id: string;
  name: string;
  carrier: string | null;
  zone: string;
  priceSen: number;
  originalPriceSen: number;
  isFree: boolean;
  freeOverSen: number | null;
  etaMinDays: number;
  etaMaxDays: number;
  eta: string;
  dutiesMayApply: boolean;
};

type Zone = Awaited<ReturnType<typeof loadZones>>[number];

async function loadZones() {
  return db.shippingZone.findMany({
    where: { isActive: true },
    include: { rates: { where: { isActive: true }, orderBy: { sortOrder: "asc" } } },
    orderBy: { sortOrder: "asc" },
  });
}

function zoneMatches(zone: Zone, country: string, state?: string | null) {
  const countries = splitList(zone.countries);
  const states = splitList(zone.states);
  if (!countries.includes(country) && !countries.includes("*")) return false;
  if (states.length) return Boolean(state && states.map((s) => s.toLowerCase()).includes(state.toLowerCase()));
  return true;
}

function specificity(zone: Zone, country: string) {
  const countries = splitList(zone.countries);
  const hasStates = splitList(zone.states).length > 0;
  if (countries.includes(country)) return hasStates ? 3 : 2;
  return 1; // "*" rest of world
}

/** Picks the most specific matching zone: country+state, then country, then "*". */
export async function findZone(country: string, state?: string | null) {
  const zones = await loadZones();
  const matching = zones.filter((z) => zoneMatches(z, country, state));
  matching.sort((a, b) => specificity(b, country) - specificity(a, country) || a.sortOrder - b.sortOrder);
  return matching[0] ?? null;
}

export async function shippableCountries() {
  const zones = await loadZones();
  const set = new Set<string>();
  let restOfWorld = false;
  for (const z of zones) {
    if (!z.rates.length) continue;
    for (const c of splitList(z.countries)) {
      if (c === "*") restOfWorld = true;
      else set.add(c);
    }
  }
  return { countries: set, restOfWorld };
}

function etaText(min: number, max: number) {
  return min === max ? `${min} business day${min === 1 ? "" : "s"}` : `${min}–${max} business days`;
}

export async function shippingOptions(params: {
  country: string;
  state?: string | null;
  weightGrams: number;
  subtotalAfterDiscountSen: number;
}): Promise<ShippingOption[]> {
  const zone = await findZone(params.country, params.state);
  if (!zone) return [];
  return zone.rates
    .filter((r) => params.weightGrams >= r.minWeightG && (r.maxWeightG == null || params.weightGrams <= r.maxWeightG))
    .map((r) => {
      const isFree = r.freeOverSen != null && params.subtotalAfterDiscountSen >= r.freeOverSen;
      return {
        id: r.id,
        name: r.name,
        carrier: r.carrier,
        zone: zone.name,
        priceSen: isFree ? 0 : r.priceSen,
        originalPriceSen: r.priceSen,
        isFree,
        freeOverSen: r.freeOverSen,
        etaMinDays: r.etaMinDays,
        etaMaxDays: r.etaMaxDays,
        eta: etaText(r.etaMinDays, r.etaMaxDays),
        dutiesMayApply: zone.dutiesMayApply,
      };
    });
}
