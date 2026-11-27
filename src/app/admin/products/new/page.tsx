import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { PageTitle } from "@/components/admin/fields";
import { ProductForm } from "@/components/admin/product-form";

export const metadata = { title: "New product" };

export default async function NewProduct() {
  await requireAdmin("products");
  const categories = await db.category.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div>
      <PageTitle title="New product" sub="Save the product first, then add sizes, colours and stock." />
      <ProductForm categories={categories.map((c) => ({ id: c.id, name: c.name }))} />
    </div>
  );
}
