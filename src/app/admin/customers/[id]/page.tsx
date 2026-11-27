import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatMYR } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { countryName } from "@/lib/countries";
import { Card, PageTitle, Select, Text, td, th } from "@/components/admin/fields";
import { AdminForm } from "@/components/admin/admin-form";
import { StatusBadge } from "@/components/order-detail";
import { setUserRole, updateCustomer } from "../../actions";

export const metadata = { title: "Customer" };

export default async function CustomerAdmin({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin("customers");
  const { id } = await params;
  const u = await db.user.findUnique({ where: { id }, include: { orders: { orderBy: { createdAt: "desc" } }, addresses: true } });
  if (!u) notFound();
  return (
    <div>
      <PageTitle title={u.name} sub={`${u.email} · joined ${formatDate(u.createdAt)}`} />
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Card title={`Orders (${u.orders.length})`}>
          {u.orders.length === 0 ? (
            <p className="text-sm text-ash">No orders yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className={th}>Order</th>
                  <th className={th}>Date</th>
                  <th className={th}>Status</th>
                  <th className={th}>Total</th>
                </tr>
              </thead>
              <tbody>
                {u.orders.map((o) => (
                  <tr key={o.id} className="border-t border-steel">
                    <td className={td}>
                      <Link href={`/admin/orders/${o.id}`} className="font-mono hover:underline">
                        {o.number}
                      </Link>
                    </td>
                    <td className={`${td} font-mono text-xs`}>{formatDate(o.createdAt)}</td>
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
        <div className="space-y-6">
          <Card title="Details">
            <AdminForm action={updateCustomer}>
              <input type="hidden" name="id" value={u.id} />
              <div className="grid gap-3">
                <Text label="Name" name="name" defaultValue={u.name} />
                <Text label="Phone" name="phone" defaultValue={u.phone ?? ""} />
              </div>
            </AdminForm>
            <p className="mt-4 text-xs text-ash">Marketing emails: {u.marketingOptIn ? "opted in" : "not opted in"}</p>
          </Card>
          {admin.role === "ADMIN" && (
            <Card title="Access">
              <AdminForm action={setUserRole} submitLabel="Change role" confirm="Change this account's access level?">
                <input type="hidden" name="id" value={u.id} />
                <Select label="Role" name="role" defaultValue={u.role} hint="Staff can manage orders, products, inventory, customers, messages and reviews. Admins can do everything.">
                  <option value="CUSTOMER">Customer</option>
                  <option value="STAFF">Staff</option>
                  <option value="ADMIN">Admin</option>
                </Select>
              </AdminForm>
            </Card>
          )}
          <Card title="Saved addresses">
            {u.addresses.length === 0 ? (
              <p className="text-sm text-ash">None.</p>
            ) : (
              <ul className="space-y-3 text-sm text-chrome">
                {u.addresses.map((a) => (
                  <li key={a.id}>
                    {a.fullName}, {a.line1}, {a.postcode} {a.city}, {a.state} {countryName(a.country)}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
