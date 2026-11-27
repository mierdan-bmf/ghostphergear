import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { Card, Check, PageTitle, Text, td, th } from "@/components/admin/fields";
import { AdminForm } from "@/components/admin/admin-form";
import { addCurrency, refreshCurrencyRates, saveCurrency } from "../actions";

export const metadata = { title: "Currencies" };

export default async function CurrenciesAdmin() {
  await requireAdmin("settings");
  const currencies = await db.currency.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div>
      <PageTitle title="Currencies" sub="Prices are set and charged in MYR. These rates only show estimates while customers browse, with “≈” and a note at checkout." />
      <Card title="Exchange rates" actions={<AdminForm action={refreshCurrencyRates} submitLabel="Refresh now" buttonClass="btn btn-ghost btn-sm">{null}</AdminForm>}>
        <p className="mb-5 text-xs text-ash">Rates come from the European Central Bank (via frankfurter.dev) and refresh automatically every 12 hours. A manual rate overrides the feed.</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr>
                <th className={th}>Currency</th>
                <th className={th}>Feed rate (per 1 MYR)</th>
                <th className={th}>Updated</th>
                <th className={th}>Settings</th>
              </tr>
            </thead>
            <tbody>
              {currencies.map((c) => (
                <tr key={c.code} className="border-t border-steel">
                  <td className={td}>
                    <span className="font-mono">{c.code}</span> <span className="text-ash">{c.name}</span>
                  </td>
                  <td className={`${td} font-mono`}>{c.code === "MYR" ? "1 (base)" : c.rate.toFixed(5)}</td>
                  <td className={`${td} font-mono text-xs text-ash`}>
                    {formatDate(c.updatedAt, true)} · {c.source}
                  </td>
                  <td className={td}>
                    {c.code === "MYR" ? (
                      <span className="text-xs text-ash">Always on</span>
                    ) : (
                      <AdminForm action={saveCurrency} buttonClass="btn btn-ghost btn-sm" className="flex flex-wrap items-center gap-3 [&>div]:mt-0">
                        <input type="hidden" name="code" value={c.code} />
                        <Check label="Shown" name="isEnabled" defaultChecked={c.isEnabled} />
                        <input name="manualRate" defaultValue={c.manualRate ?? ""} placeholder="Manual rate" className="input !min-h-9 w-28 text-sm" aria-label={`Manual rate for ${c.code}`} />
                      </AdminForm>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card title="Add a currency" className="mt-6">
        <AdminForm action={addCurrency} resetOnSuccess submitLabel="Add">
          <div className="grid gap-3 md:grid-cols-3">
            <Text label="ISO code" name="code" placeholder="JPY" maxLength={3} required />
            <Text label="Name" name="name" placeholder="Japanese Yen" />
            <Text label="Symbol" name="symbol" placeholder="¥" />
          </div>
        </AdminForm>
      </Card>
    </div>
  );
}
