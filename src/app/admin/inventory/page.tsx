import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { PageTitle, td, th } from "@/components/admin/fields";
import { AdminForm } from "@/components/admin/admin-form";
import { setStock } from "../actions";

export const metadata = { title: "Inventory" };

export default async function InventoryAdmin({ searchParams }: { searchParams: Promise<{ low?: string }> }) {
  await requireAdmin("inventory");
  const sp = await searchParams;
  const [variants, reserved] = await Promise.all([
    db.productVariant.findMany({ include: { product: { select: { id: true, name: true, status: true } } }, orderBy: [{ product: { name: "asc" } }, { sortOrder: "asc" }] }),
    db.orderItem.groupBy({ by: ["variantId"], where: { order: { status: "PENDING_PAYMENT" } }, _sum: { quantity: true } }),
  ]);
  const held = new Map(reserved.map((r) => [r.variantId, r._sum.quantity ?? 0]));
  const list = sp.low ? variants.filter((v) => v.stock <= v.lowStockThreshold) : variants;
  return (
    <div>
      <PageTitle title="Inventory" sub="Stock is reserved when an order is placed and returned if it's cancelled or expires unpaid.">
        <Link href={sp.low ? "/admin/inventory" : "/admin/inventory?low=1"} className="btn btn-ghost btn-sm">
          {sp.low ? "Show all" : "Low stock only"}
        </Link>
      </PageTitle>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-sm">
          <thead>
            <tr>
              <th className={th}>Product</th>
              <th className={th}>SKU</th>
              <th className={th}>Variant</th>
              <th className={th}>Available</th>
              <th className={th}>Held (unpaid)</th>
              <th className={th}>Adjust</th>
            </tr>
          </thead>
          <tbody>
            {list.map((v) => (
              <tr key={v.id} className={`border-t border-steel ${!v.isActive || v.product.status !== "ACTIVE" ? "opacity-50" : ""}`}>
                <td className={td}>
                  <Link href={`/admin/products/${v.product.id}`} className="hover:underline">
                    {v.product.name}
                  </Link>
                </td>
                <td className={`${td} font-mono text-xs`}>{v.sku}</td>
                <td className={td}>
                  {v.color} / {v.size}
                </td>
                <td className={`${td} font-mono ${v.stock <= v.lowStockThreshold ? "text-oxblood-hi" : ""}`}>
                  {v.stock}
                  {v.stock <= v.lowStockThreshold && <span className="ml-2 text-[10px] uppercase">{v.stock === 0 ? "sold out" : "low"}</span>}
                </td>
                <td className={`${td} font-mono text-ash`}>{held.get(v.id) ?? 0}</td>
                <td className={td}>
                  <AdminForm action={setStock} submitLabel="Apply" buttonClass="btn btn-ghost btn-sm" className="flex flex-wrap items-center gap-2 [&>div]:mt-0">
                    <input type="hidden" name="id" value={v.id} />
                    <select name="mode" className="input !min-h-9 !w-auto !py-1 text-xs" aria-label="Adjust mode">
                      <option value="add">Add / remove</option>
                      <option value="set">Set to</option>
                    </select>
                    <input name="amount" type="number" className="input !min-h-9 w-20 !py-1 text-sm" placeholder="+10" aria-label="Amount" required />
                  </AdminForm>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
