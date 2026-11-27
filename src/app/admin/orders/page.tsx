import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { expireStaleOrders, ORDER_STATUSES, STATUS_LABEL } from "@/lib/orders";
import { formatMYR } from "@/lib/money";
import { countryName } from "@/lib/countries";
import { formatDate } from "@/lib/utils";
import { PageTitle, td, th } from "@/components/admin/fields";
import { StatusBadge } from "@/components/order-detail";

export const metadata = { title: "Orders" };

export default async function OrdersAdmin({ searchParams }: { searchParams: Promise<{ status?: string; country?: string; q?: string; page?: string }> }) {
  await requireAdmin("orders");
  await expireStaleOrders();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const q = sp.q?.trim();
  const where = {
    ...(sp.status ? { status: sp.status } : {}),
    ...(sp.country ? { shipCountry: sp.country } : {}),
    ...(q ? { OR: [{ number: { contains: q.toUpperCase() } }, { email: { contains: q.toLowerCase() } }, { shipName: { contains: q } }] } : {}),
  };
  const [orders, total, countries] = await Promise.all([
    db.order.findMany({ where, orderBy: { createdAt: "desc" }, take: 50, skip: (page - 1) * 50, include: { items: { select: { quantity: true } } } }),
    db.order.count({ where }),
    db.order.groupBy({ by: ["shipCountry"], _count: true }),
  ]);
  const qs = (p: number) => new URLSearchParams({ ...(sp as Record<string, string>), page: String(p) }).toString();
  return (
    <div>
      <PageTitle title="Orders" sub={`${total} order(s)`}>
        <a href={`/admin/export/orders?${new URLSearchParams(sp as Record<string, string>)}`} className="btn btn-ghost btn-sm">
          Export CSV
        </a>
      </PageTitle>
      <form className="mb-6 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Order no., email or name" className="input !min-h-10 max-w-xs text-sm" />
        <select name="status" defaultValue={sp.status ?? ""} className="input !min-h-10 !w-auto text-sm" aria-label="Status">
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <select name="country" defaultValue={sp.country ?? ""} className="input !min-h-10 !w-auto text-sm" aria-label="Destination country">
          <option value="">All destinations</option>
          {countries.map((c) => (
            <option key={c.shipCountry} value={c.shipCountry}>
              {countryName(c.shipCountry)} ({c._count})
            </option>
          ))}
        </select>
        <button className="btn btn-ghost btn-sm">Filter</button>
      </form>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-sm">
          <thead>
            <tr>
              <th className={th}>Order</th>
              <th className={th}>Customer</th>
              <th className={th}>Destination</th>
              <th className={th}>Status</th>
              <th className={th}>Payment</th>
              <th className={th}>Total (MYR)</th>
              <th className={th}>Browsed in</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-t border-steel hover:bg-iron">
                <td className={td}>
                  <Link href={`/admin/orders/${o.id}`} className="font-mono hover:underline">
                    {o.number}
                  </Link>
                  <div className="font-mono text-[11px] text-ash">{formatDate(o.createdAt, true)}</div>
                </td>
                <td className={td}>
                  {o.shipName}
                  <div className="text-xs text-ash">{o.email}</div>
                </td>
                <td className={td}>{countryName(o.shipCountry)}</td>
                <td className={td}>
                  <StatusBadge status={o.status} />
                </td>
                <td className={`${td} font-mono text-xs`}>{o.paymentStatus}</td>
                <td className={`${td} font-mono`}>
                  {formatMYR(o.totalSen)}
                  <div className="text-[11px] text-ash">{o.items.reduce((s, i) => s + i.quantity, 0)} item(s)</div>
                </td>
                <td className={`${td} font-mono text-xs`}>{o.displayCurrency}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.length === 0 && <p className="py-12 text-center text-sm text-ash">No orders match.</p>}
      </div>
      {total > 50 && (
        <div className="mt-6 flex gap-2">
          {page > 1 && <Link className="btn btn-ghost btn-sm" href={`?${qs(page - 1)}`}>Previous</Link>}
          {page * 50 < total && <Link className="btn btn-ghost btn-sm" href={`?${qs(page + 1)}`}>Next</Link>}
        </div>
      )}
    </div>
  );
}
