import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatMYR } from "@/lib/money";
import { countryName } from "@/lib/countries";
import { formatDate, safeJson } from "@/lib/utils";
import { Card, PageTitle, td, th } from "@/components/admin/fields";

export const metadata = { title: "Reports" };

type Row = { key: string; orders: number; paid: number; revenue: number };

export default async function ReportsAdmin() {
  await requireAdmin("reports");
  const [orders, abandoned] = await Promise.all([
    db.order.findMany({ select: { shipCountry: true, displayCurrency: true, totalSen: true, paymentStatus: true, createdAt: true, status: true } }),
    db.cartSnapshot.findMany({ where: { convertedOrderId: null }, orderBy: { updatedAt: "desc" }, take: 30 }),
  ]);
  const group = (keyOf: (o: (typeof orders)[number]) => string) => {
    const map = new Map<string, Row>();
    for (const o of orders) {
      if (o.status === "CANCELLED") continue;
      const k = keyOf(o);
      const r = map.get(k) ?? { key: k, orders: 0, paid: 0, revenue: 0 };
      r.orders++;
      if (o.paymentStatus === "PAID" || o.paymentStatus === "PARTIALLY_REFUNDED") {
        r.paid++;
        r.revenue += o.totalSen;
      }
      map.set(k, r);
    }
    return [...map.values()].sort((a, b) => b.revenue - a.revenue || b.orders - a.orders);
  };
  const byCountry = group((o) => o.shipCountry);
  const byCurrency = group((o) => o.displayCurrency);
  const byMonth = group((o) => o.createdAt.toLocaleDateString("en-CA", { timeZone: "Asia/Kuala_Lumpur" }).slice(0, 7)).sort((a, b) => b.key.localeCompare(a.key));

  const T = ({ rows, label, fmt }: { rows: Row[]; label: string; fmt?: (k: string) => string }) =>
    rows.length === 0 ? (
      <p className="text-sm text-ash">No orders yet.</p>
    ) : (
      <table className="w-full text-sm">
        <thead>
          <tr>
            <th className={th}>{label}</th>
            <th className={th}>Orders</th>
            <th className={th}>Paid</th>
            <th className={th}>Paid revenue (MYR)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-t border-steel">
              <td className={td}>{fmt ? fmt(r.key) : r.key}</td>
              <td className={`${td} font-mono`}>{r.orders}</td>
              <td className={`${td} font-mono`}>{r.paid}</td>
              <td className={`${td} font-mono`}>{formatMYR(r.revenue)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );

  return (
    <div>
      <PageTitle title="Reports" sub="Cancelled orders are excluded. Revenue is the MYR amount charged; refunds are shown on each order.">
        <div className="flex gap-2">
          <a href="/admin/export/orders" className="btn btn-ghost btn-sm">
            Orders CSV
          </a>
          <a href="/admin/export/items" className="btn btn-ghost btn-sm">
            Line items CSV
          </a>
        </div>
      </PageTitle>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="By destination country">
          <T rows={byCountry} label="Country" fmt={countryName} />
        </Card>
        <Card title="By customer's display currency">
          <p className="mb-3 text-xs text-ash">All payments are taken in MYR; this shows which currency shoppers browsed in.</p>
          <T rows={byCurrency} label="Currency" />
        </Card>
        <Card title="By month (MYT)">
          <T rows={byMonth} label="Month" />
        </Card>
        <Card title="Abandoned checkouts">
          <p className="mb-3 text-xs text-ash">Shoppers who entered an email at checkout but didn&apos;t place an order. Only contact people who opted into marketing.</p>
          {abandoned.length === 0 ? (
            <p className="text-sm text-ash">None.</p>
          ) : (
            <table className="w-full text-sm">
              <tbody>
                {abandoned.map((a) => (
                  <tr key={a.id} className="border-t border-steel">
                    <td className={td}>
                      {a.email}
                      <div className="text-xs text-ash">
                        {safeJson<{ name?: string; quantity: number }[]>(a.items, [])
                          .map((i) => `${i.quantity}× ${i.name ?? "item"}`)
                          .join(", ")}
                      </div>
                    </td>
                    <td className={`${td} font-mono text-xs`}>{a.country ?? ""}</td>
                    <td className={`${td} font-mono`}>{formatMYR(a.subtotalSen)}</td>
                    <td className={`${td} font-mono text-xs text-ash`}>{formatDate(a.updatedAt, true)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    </div>
  );
}
