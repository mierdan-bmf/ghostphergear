import "server-only";
import { cookies } from "next/headers";
import { getCurrencies } from "./currency";
import { suggestedCurrency } from "./countries";

export async function getCurrencyContext() {
  const currencies = await getCurrencies();
  const jar = await cookies();
  const chosen = jar.get("gpg_currency")?.value;
  const country = jar.get("gpg_country")?.value ?? null;
  const suggested = suggestedCurrency(country);
  const code =
    chosen && currencies.some((c) => c.code === chosen)
      ? chosen
      : currencies.some((c) => c.code === suggested)
        ? suggested
        : "MYR";
  return { currencies, currencyCode: code, country };
}
