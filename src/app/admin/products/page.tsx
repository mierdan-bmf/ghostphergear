import Link from "next/link";
import Image from "next/image";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatMYR } from "@/lib/money";
import { PageTitle, td, th } from "@/components/admin/fields";

export const metadata = { title: "Products" };

export default async function ProductsAdmin({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  await requireAdmin("products");
  const sp = await searchParams;
  const products = await db.product.findMany({
    where: { ...(sp.status ? { status: sp.status } : {}) },
    include: { images: { orderBy: { sortOrder: "asc" }, take: 1 }, variants: true, category: true },
    orderBy: { updatedAt: "desc" },
  });
  const q = (sp.q || "").toLowerCase();
  const list = q ? products.filter((p) => `${p.name} ${p.variants.map((v) => v.sku).join(" ")}`.toLowerCase().includes(q)) : products;
  return (
    <div>
      <PageTitle title="Products" sub={`${products.length} total`}>
        <Link href="/admin/products/new" className="btn btn-primary btn-sm">
          Add product
        </Link>
      </PageTitle>
      <form className="mb-6 flex flex-wrap gap-2">
        <input name="q" defaultValue={sp.q} placeholder="Search name or SKU" className="input !min-h-10 max-w-xs text-sm" />
        <select name="status" defaultValue={sp.status ?? ""} className="input !min-h-10 !w-auto text-sm">
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="DRAFT">Draft</option>
          <option value="ARCHIVED">Archived</option>
        </select>
        <button className="btn btn-ghost btn-sm">Filter</button>
      </form>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr>
              <th className={th} />
              <th className={th}>Product</th>
              <th className={th}>Status</th>
              <th className={th}>Price</th>
              <th className={th}>Stock</th>
              <th className={th}>Category</th>
            </tr>
          </thead>
          <tbody>
            {list.map((p) => {
              const stock = p.variants.filter((v) => v.isActive).reduce((s, v) => s + v.stock, 0);
              return (
                <tr key={p.id} className="border-t border-steel hover:bg-iron">
                  <td className={`${td} w-14`}>
                    <div className="relative h-16 w-12 bg-forge">{p.images[0] && <Image src={p.images[0].url} alt="" fill sizes="48px" className="object-cover" />}</div>
                  </td>
                  <td className={td}>
                    <Link href={`/admin/products/${p.id}`} className="font-semibold hover:underline">
                      {p.name}
                    </Link>
                    <div className="font-mono text-[11px] text-ash">{p.variants.length} variant(s)</div>
                  </td>
                  <td className={td}>
                    <span className="tag">{p.status}</span>
                  </td>
                  <td className={`${td} font-mono`}>
                    {formatMYR(p.priceSen)}
                    {p.compareAtSen && <div className="text-[11px] text-ash line-through">{formatMYR(p.compareAtSen)}</div>}
                  </td>
                  <td className={`${td} font-mono ${stock === 0 ? "text-oxblood-hi" : ""}`}>{stock}</td>
                  <td className={td}>{p.category?.name ?? "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {list.length === 0 && <p className="py-10 text-center text-sm text-ash">No products match.</p>}
      </div>
    </div>
  );
}
