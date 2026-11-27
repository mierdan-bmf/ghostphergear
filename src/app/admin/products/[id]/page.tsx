import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { Card, PageTitle, Text, Check, td, th } from "@/components/admin/fields";
import { ProductForm } from "@/components/admin/product-form";
import { AdminForm, ConfirmButton } from "@/components/admin/admin-form";
import { deleteProduct, deleteVariant, saveVariant, updateImage } from "../../actions";
import { formatMYR } from "@/lib/money";

export const metadata = { title: "Edit product" };

export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  await requireAdmin("products");
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const [product, categories] = await Promise.all([
    db.product.findUnique({
      where: { id },
      include: { images: { orderBy: { sortOrder: "asc" } }, variants: { orderBy: { sortOrder: "asc" } } },
    }),
    db.category.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  if (!product) notFound();

  return (
    <div>
      <PageTitle title={product.name} sub={`Last updated ${product.updatedAt.toLocaleString("en-GB", { timeZone: "Asia/Kuala_Lumpur" })}`}>
        <div className="flex gap-2">
          {product.status === "ACTIVE" && (
            <Link href={`/products/${product.slug}`} target="_blank" className="btn btn-ghost btn-sm">
              View on store
            </Link>
          )}
          <form action={deleteProduct}>
            <input type="hidden" name="id" value={product.id} />
            <ConfirmButton message="Delete this product? Products with orders are archived instead, so order history stays intact.">Delete</ConfirmButton>
          </form>
        </div>
      </PageTitle>
      {sp.created && <p className="mb-6 border border-steel p-3 text-sm text-ok">Product created. Now add images and variants.</p>}

      <div className="grid gap-6 2xl:grid-cols-[1.4fr_1fr]">
        <ProductForm
          categories={categories.map((c) => ({ id: c.id, name: c.name }))}
          product={{
            ...product,
            price: (product.priceSen / 100).toFixed(2),
            compareAt: product.compareAtSen ? (product.compareAtSen / 100).toFixed(2) : "",
          }}
        />

        <div className="space-y-6">
          <Card title={`Images (${product.images.length})`}>
            {product.images.length === 0 && <p className="text-sm text-ash">No images yet. Upload them in the product form.</p>}
            <ul className="space-y-3">
              {product.images.map((img, i) => (
                <li key={img.id} className="flex gap-3 border-t border-steel pt-3">
                  <div className="relative h-24 w-[72px] shrink-0 bg-forge">
                    <Image src={img.url} alt={img.alt ?? ""} fill sizes="72px" className="object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <form action={updateImage} className="flex gap-2">
                      <input type="hidden" name="id" value={img.id} />
                      <input type="hidden" name="op" value="alt" />
                      <input name="alt" defaultValue={img.alt ?? ""} placeholder="Alt text (describe the image)" className="input !min-h-9 flex-1 text-xs" />
                      <button className="btn btn-ghost btn-sm">Save</button>
                    </form>
                    <div className="mt-2 flex gap-3">
                      {i === 0 && <span className="tag">Main image</span>}
                      {(["up", "down"] as const).map((op) => (
                        <form key={op} action={updateImage}>
                          <input type="hidden" name="id" value={img.id} />
                          <input type="hidden" name="op" value={op} />
                          <button className="eyebrow hover:text-bone" disabled={(op === "up" && i === 0) || (op === "down" && i === product.images.length - 1)}>
                            {op === "up" ? "Move up" : "Move down"}
                          </button>
                        </form>
                      ))}
                      <form action={updateImage}>
                        <input type="hidden" name="id" value={img.id} />
                        <input type="hidden" name="op" value="delete" />
                        <ConfirmButton message="Remove this image?" className="eyebrow hover:text-oxblood-hi">
                          Remove
                        </ConfirmButton>
                      </form>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <Card title="Variants and stock">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead>
                  <tr>
                    <th className={th}>SKU</th>
                    <th className={th}>Colour / size</th>
                    <th className={th}>Price</th>
                    <th className={th}>Stock</th>
                    <th className={th} />
                  </tr>
                </thead>
                <tbody>
                  {product.variants.map((v) => (
                    <tr key={v.id} className={`border-t border-steel ${v.isActive ? "" : "opacity-50"}`}>
                      <td className={`${td} font-mono text-xs`}>{v.sku}</td>
                      <td className={td}>
                        {v.color} / {v.size}
                      </td>
                      <td className={`${td} font-mono text-xs`}>{v.priceSen ? formatMYR(v.priceSen) : "Product price"}</td>
                      <td className={`${td} font-mono ${v.stock <= v.lowStockThreshold ? "text-oxblood-hi" : ""}`}>{v.stock}</td>
                      <td className={`${td} text-right`}>
                        <details className="inline-block text-left">
                          <summary className="eyebrow cursor-pointer hover:text-bone">Edit</summary>
                          <div className="mt-3 w-72">
                            <VariantFields productId={product.id} v={v} />
                            <form action={deleteVariant} className="mt-3">
                              <input type="hidden" name="id" value={v.id} />
                              <ConfirmButton message="Delete this variant? Variants with orders are deactivated instead." className="eyebrow hover:text-oxblood-hi">
                                Delete variant
                              </ConfirmButton>
                            </form>
                          </div>
                        </details>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <details className="mt-5 border-t border-steel pt-4" open={product.variants.length === 0}>
              <summary className="eyebrow cursor-pointer hover:text-bone">Add a variant</summary>
              <div className="mt-4 max-w-md">
                <VariantFields productId={product.id} />
              </div>
            </details>
          </Card>
        </div>
      </div>
    </div>
  );
}

function VariantFields({
  productId,
  v,
}: {
  productId: string;
  v?: { id: string; sku: string; size: string; color: string; colorHex: string | null; stock: number; lowStockThreshold: number; priceSen: number | null; isActive: boolean; sortOrder: number };
}) {
  return (
    <AdminForm action={saveVariant} resetOnSuccess={!v} submitLabel={v ? "Save variant" : "Add variant"}>
      <input type="hidden" name="id" value={v?.id ?? ""} />
      <input type="hidden" name="productId" value={productId} />
      <div className="grid grid-cols-2 gap-3">
        <Text label="Size" name="size" defaultValue={v?.size} placeholder="M" required />
        <Text label="Colour" name="color" defaultValue={v?.color ?? "Black"} required />
        <Text label="Colour hex" name="colorHex" defaultValue={v?.colorHex ?? "#0A0A0A"} placeholder="#0A0A0A" />
        <Text label="SKU" name="sku" defaultValue={v?.sku} placeholder="Auto" />
        <Text label="Stock" name="stock" type="number" min={0} defaultValue={v?.stock ?? 0} />
        <Text label="Low-stock alert at" name="lowStockThreshold" type="number" min={0} defaultValue={v?.lowStockThreshold ?? 3} />
        <Text label="Price override (MYR)" name="price" inputMode="decimal" defaultValue={v?.priceSen ? (v.priceSen / 100).toFixed(2) : ""} placeholder="Use product price" />
        <Text label="Sort order" name="sortOrder" type="number" defaultValue={v?.sortOrder ?? 0} />
      </div>
      {v && <input type="hidden" name="_hasActive" value="1" />}
      {v && <Check label="Active (can be bought)" name="isActive" defaultChecked={v.isActive} className="mt-3" />}
    </AdminForm>
  );
}
