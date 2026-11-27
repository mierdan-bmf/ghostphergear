import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatMYR } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { PageTitle, td, th } from "@/components/admin/fields";

export const metadata = { title: "Customers" };

export default async function CustomersAdmin({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin("customers");
  const { q } = await searchParams;
  const users = await db.user.findMany({
    where: q ? { OR: [{ email: { contains: q.toLowerCase() } }, { name: { contains: q } }] } : {},
    include: { orders: { select: { totalSen: true, paymentStatus: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return (
    <div>
      <PageTitle title="Customers" sub="Registered accounts. Guest orders are listed under Orders.">
        <a href="/admin/export/customers" className="btn btn-ghost btn-sm">
          Export CSV
        </a>
      </PageTitle>
      <form className="mb-6 flex gap-2">
        <input name="q" defaultValue={q} placeholder="Name or email" className="input !min-h-10 max-w-xs text-sm" />
        <button className="btn btn-ghost btn-sm">Search</button>
      </form>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr>
              <th className={th}>Customer</th>
              <th className={th}>Role</th>
              <th className={th}>Joined</th>
              <th className={th}>Orders</th>
              <th className={th}>Paid spend</th>
              <th className={th}>Marketing</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t border-steel hover:bg-iron">
                <td className={td}>
                  <Link href={`/admin/customers/${u.id}`} className="font-semibold hover:underline">
                    {u.name}
                  </Link>
                  <div className="text-xs text-ash">{u.email}</div>
                </td>
                <td className={td}>
                  <span className="tag">{u.role}</span>
                </td>
                <td className={`${td} font-mono text-xs`}>{formatDate(u.createdAt)}</td>
                <td className={`${td} font-mono`}>{u.orders.length}</td>
                <td className={`${td} font-mono`}>{formatMYR(u.orders.filter((o) => o.paymentStatus === "PAID").reduce((s, o) => s + o.totalSen, 0))}</td>
                <td className={td}>{u.marketingOptIn ? "Yes" : "No"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
