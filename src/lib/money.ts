// All prices are stored in MYR sen and every order is charged in MYR.
// Other currencies are display estimates only.

export const BASE_CURRENCY = "MYR";

export type CurrencyInfo = { code: string; symbol: string; rate: number; name: string };

export function senToMyr(sen: number) {
  return sen / 100;
}

export function myrToSen(myr: number) {
  return Math.round(myr * 100);
}

export function formatMYR(sen: number) {
  return "RM " + (sen / 100).toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function convertSen(sen: number, rate: number) {
  return Math.round(sen * rate) / 100;
}

export function formatIn(sen: number, currency: CurrencyInfo) {
  if (currency.code === BASE_CURRENCY) return formatMYR(sen);
  const amount = convertSen(sen, currency.rate);
  const number = amount.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  // Explicit symbols (S$, US$, A$) so "$" is never ambiguous.
  const symbol = currency.symbol || `${currency.code} `;
  return `${symbol}${/[A-Za-z]$/.test(symbol) ? " " : ""}${number}`;
}
