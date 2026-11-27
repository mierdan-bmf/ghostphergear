import Image from "next/image";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { Card, Check, PageTitle, Text, Area } from "@/components/admin/fields";
import { AdminForm, ConfirmButton } from "@/components/admin/admin-form";
import { deleteCategory, saveCategory } from "../actions";

export const metadata = { title: "Categories" };

type Cat = { id: string; name: string; slug: string; description: string | null; image: string | null; isFeatured: boolean; isActive: boolean; sortOrder: number };

function CategoryFields({ c }: { c?: Cat }) {
  return (
    <AdminForm action={saveCategory} resetOnSuccess={!c} submitLabel={c ? "Save" : "Add category"}>
      <input type="hidden" name="id" value={c?.id ?? ""} />
      <input type="hidden" name="imageUrl" value={c?.image ?? ""} />
      <div className="grid gap-3 md:grid-cols-2">
        <Text label="Name" name="name" defaultValue={c?.name} required />
        <Text label="Slug" name="slug" defaultValue={c?.slug} hint="Leave empty to generate." />
        <Area label="Description" name="description" defaultValue={c?.description ?? ""} rows={2} className="md:col-span-2" />
        <label className="block">
          <span className="field-label">Banner image</span>
          <input type="file" name="image" accept="image/*" className="text-sm text-chrome" />
        </label>
        <Text label="Sort order" name="sortOrder" type="number" defaultValue={c?.sortOrder ?? 0} />
      </div>
      <div className="mt-3 flex gap-5">
        <Check label="Active" name="isActive" defaultChecked={c?.isActive ?? true} />
        <Check label="Show as a collection on the homepage" name="isFeatured" defaultChecked={c?.isFeatured} />
      </div>
    </AdminForm>
  );
}

export default async function CategoriesAdmin() {
  await requireAdmin("products");
  const cats = await db.category.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { products: true } } } });
  return (
    <div>
      <PageTitle title="Categories" sub="Categories organise the shop. Featured categories appear as collections on the homepage." />
      <div className="space-y-4">
        {cats.map((c) => (
          <Card key={c.id} title={`${c.name} · ${c._count.products} product(s)`} actions={
            <form action={deleteCategory}>
              <input type="hidden" name="id" value={c.id} />
              <ConfirmButton message="Delete this category? Its products stay, without a category.">Delete</ConfirmButton>
            </form>
          }>
            <div className="flex gap-5">
              {c.image && (
                <div className="relative hidden h-28 w-24 shrink-0 bg-forge sm:block">
                  <Image src={c.image} alt="" fill sizes="96px" className="object-cover" />
                </div>
              )}
              <div className="flex-1">
                <CategoryFields c={c} />
              </div>
            </div>
          </Card>
        ))}
        <Card title="New category">
          <CategoryFields />
        </Card>
      </div>
    </div>
  );
}
