import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { expireStaleOrders } from "@/lib/orders";
import { emailConfigured } from "@/lib/email";
import { formatMYR } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { countryName } from "@/lib/countries";
import { Card, PageTitle, td, th } from "@/components/admin/fields";
import { StatusBadge } from "@/components/order-detail";
import { RevenueChart } from "@/components/admin/revenue-chart";

function dayKey(d: Date) {
  return d.toLocaleDateString("en-CA", { timeZone: "Asia/Kuala_Lumpur" });
}

export default async function AdminOverview({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireAdmin("overview");
  const sp = await searchParams;
  await expireStaleOrders();
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [settings, payments, orderCount, awaiting, customers, products, recent, bestRows, variants, paid30] = await Promise.all([
    getSettings(),
    db.payment.aggregate({ _sum: { amountSen: true }, where: { status: { in: ["SUCCEEDED", "REFUNDED"] } } }),
    db.order.count({ where: { status: { not: "CANCELLED" } } }),
    db.order.findMany({ where: { status: "PENDING_PAYMENT" }, orderBy: { createdAt: "asc" }, take: 8 }),
    db.user.count({ where: { role: "CUSTOMER" } }),
    db.product.count({ where: { status: "ACTIVE" } }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    db.orderItem.groupBy({
      by: ["productId", "name"],
      where: { order: { paymentStatus: { in: ["PAID", "PARTIALLY_REFUNDED"] } } },
      _sum: { quantity: true, lineTotalSen: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    }),
    db.productVariant.findMany({ where: { isActive: true, product: { status: "ACTIVE" } }, include: { product: { select: { name: true, id: true } } } }),
    db.payment.findMany({ where: { createdAt: { gte: since }, status: { in: ["SUCCEEDED", "REFUNDED"] } }, select: { amountSen: true, createdAt: true } }),
  ]);
  const lowStock = variants.filter((v) => v.stock <= v.lowStockThreshold).sort((a, b) => a.stock - b.stock);

  const days: { key: string; label: string; sen: number }[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    days.push({ key: dayKey(d), label: d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "Asia/Kuala_Lumpur" }), sen: 0 });
  }
  for (const p of paid30) {
    const day = days.find((d) => d.key === dayKey(p.createdAt));
    if (day) day.sen += p.amountSen;
  }

  const checklist = [
    { done: Boolean(settings.whatsappNumber), label: "WhatsApp number set (customers send their orders here)", href: "/admin/settings" },
    { done: settings.launch.priceConfirmed, label: "Product price confirmed (seeded at a placeholder RM 149)", href: "/admin/products" },
    { done: settings.launch.stockConfirmed, label: "Real stock counts entered (seeded at 10 per size)", href: "/admin/inventory" },
    { done: settings.launch.shippingRatesConfirmed, label: "Shipping rates replaced with your courier's real rates", href: "/admin/shipping" },
    { done: settings.launch.businessDetailsComplete && !settings.businessAddress.startsWith("["), label: "Business name and address filled in", href: "/admin/settings" },
    { done: Boolean(settings.supportEmail), label: "Support email set", href: "/admin/settings" },
    { done: settings.launch.policiesReviewed, label: "Policies reviewed and placeholders replaced", href: "/admin/policies" },
    { done: emailConfigured(), label: "Email sending configured (SMTP in .env)", href: "/admin/settings" },
  ];
  const outstanding = checklist.filter((c) => !c.done);

  return (
    <div>
      <PageTitle title="Overview" sub={`Signed in as ${user.name}. All amounts in MYR.`} />
      {sp.denied && <p className="mb-6 border border-oxblood p-3 text-sm">Your role doesn&apos;t have access to that section.</p>}

      {outstanding.length > 0 && user.role === "ADMIN" && (
        <Card title={`Before launch — ${outstanding.length} of ${checklist.length} to do`} className="mb-6 border-oxblood">
          <ul className="grid gap-2 text-sm md:grid-cols-2">
            {checklist.map((c) => (
              <li key={c.label} className="flex items-start gap-2">
                <span className={`mt-0.5 font-mono text-xs ${c.done ? "text-ok" : "text-oxblood-hi"}`}>{c.done ? "[x]" : "[ ]"}</span>
                <Link href={c.href} className={c.done ? "text-ash line-through" : "text-chrome hover:text-bone"}>
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { k: "Net revenue (recorded payments)", v: formatMYR(payments._sum.amountSen ?? 0) },
          { k: "Orders", v: String(orderCount) },
          { k: "Registered customers", v: String(customers) },
          { k: "Active products", v: String(products) },
        ].map((m) => (
          <div key={m.k} className="panel p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ash">{m.k}</p>
            <p className="mt-2 font-mono text-2xl">{m.v}</p>
          </div>
        ))}
      </div>

      <Card title="Revenue — last 30 days" className="mt-6">
        <RevenueChart days={days.map((d) => ({ label: d.label, sen: d.sen }))} />
      </Card>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card title={`Awaiting payment (${awaiting.length})`} actions={<Link href="/admin/orders?status=PENDING_PAYMENT" className="eyebrow link">All</Link>}>
          {awaiting.length === 0 ? (
            <p className="text-sm text-ash">No orders waiting for payment.</p>
          ) : (
            <table className="w-full text-sm">
              <tbody>
                {awaiting.map((o) => (
                  <tr key={o.id} className="border-t border-steel">
                    <td className={td}>
                      <Link href={`/admin/orders/${o.id}`} className="font-mono hover:underline">
                        {o.number}
                      </Link>
                    </td>
                    <td className={td}>{o.shipName}</td>
                    <td className={`${td} font-mono`}>{formatMYR(o.totalSen)}</td>
                    <td className={`${td} font-mono text-xs text-ash`}>{o.expiresAt ? `expires ${formatDate(o.expiresAt, true)}` : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <Card title="Low stock" actions={<Link href="/admin/inventory?low=1" className="eyebrow link">Inventory</Link>}>
          {lowStock.length === 0 ? (
            <p className="text-sm text-ash">Every size is above its low-stock threshold.</p>
          ) : (
            <table className="w-full text-sm">
              <tbody>
                {lowStock.slice(0, 8).map((v) => (
                  <tr key={v.id} className="border-t border-steel">
                    <td className={td}>{v.product.name}</td>
                    <td className={`${td} font-mono text-xs`}>
                      {v.color} / {v.size}
                    </td>
                    <td className={`${td} font-mono ${v.stock === 0 ? "text-oxblood-hi" : ""}`}>{v.stock === 0 ? "Sold out" : `${v.stock} left`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <Card title="Recent orders" actions={<Link href="/admin/orders" className="eyebrow link">All orders</Link>}>
          {recent.length === 0 ? (
            <p className="text-sm text-ash">No orders yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className={th}>Order</th>
                  <th className={th}>Destination</th>
                  <th className={th}>Status</th>
                  <th className={th}>Total</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((o) => (
                  <tr key={o.id} className="border-t border-steel">
                    <td className={td}>
                      <Link href={`/admin/orders/${o.id}`} className="font-mono hover:underline">
                        {o.number}
                      </Link>
                      <div className="font-mono text-[11px] text-ash">{formatDate(o.createdAt, true)}</div>
                    </td>
                    <td className={td}>{countryName(o.shipCountry)}</td>
                    <td className={td}>
                      <StatusBadge status={o.status} />
                    </td>
                    <td className={`${td} font-mono`}>{formatMYR(o.totalSen)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <Card title="Best sellers (paid orders)">
          {bestRows.length === 0 ? (
            <p className="text-sm text-ash">Best sellers appear once orders are paid.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className={th}>Product</th>
                  <th className={th}>Units</th>
                  <th className={th}>Revenue</th>
                </tr>
              </thead>
              <tbody>
                {bestRows.map((b) => (
                  <tr key={`${b.productId}-${b.name}`} className="border-t border-steel">
                    <td className={td}>{b.name}</td>
                    <td className={`${td} font-mono`}>{b._sum.quantity}</td>
                    <td className={`${td} font-mono`}>{formatMYR(b._sum.lineTotalSen ?? 0)}</td>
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
