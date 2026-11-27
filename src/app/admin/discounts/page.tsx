import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatMYR } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { Card, Check, PageTitle, Select, Text } from "@/components/admin/fields";
import { AdminForm, ConfirmButton } from "@/components/admin/admin-form";
import { deleteDiscount, saveDiscount } from "../actions";

export const metadata = { title: "Discounts" };

type D = Awaited<ReturnType<typeof db.discountCode.findMany>>[number];
const dt = (d: Date | null) => (d ? new Date(d.getTime() + 8 * 3600_000).toISOString().slice(0, 16) : "");

function DiscountFields({ d }: { d?: D }) {
  return (
    <AdminForm action={saveDiscount} resetOnSuccess={!d} submitLabel={d ? "Save" : "Create code"}>
      <input type="hidden" name="id" value={d?.id ?? ""} />
      <div className="grid gap-3 md:grid-cols-4">
        <Text label="Code" name="code" defaultValue={d?.code} required className="md:col-span-2" />
        <Select label="Type" name="type" defaultValue={d?.type ?? "PERCENT"}>
          <option value="PERCENT">Percent off</option>
          <option value="FIXED">Fixed amount off (MYR)</option>
        </Select>
        <Text label="Value" name="value" inputMode="decimal" defaultValue={d ? (d.type === "PERCENT" ? d.value : (d.value / 100).toFixed(2)) : ""} required />
        <Text label="Description" name="description" defaultValue={d?.description ?? ""} className="md:col-span-2" />
        <Text label="Minimum spend (MYR)" name="minSpend" inputMode="decimal" defaultValue={d?.minSpendSen ? (d.minSpendSen / 100).toFixed(2) : ""} />
        <Text label="Countries" name="countries" defaultValue={d?.countries ?? ""} placeholder="All" hint="e.g. MY,SG" />
        <Text label="Total uses" name="maxUses" type="number" min={1} defaultValue={d?.maxUses ?? ""} placeholder="Unlimited" />
        <Text label="Uses per customer" name="perCustomerLimit" type="number" min={1} defaultValue={d?.perCustomerLimit ?? ""} placeholder="Unlimited" />
        <Text label="Starts (MYT)" name="startsAt" type="datetime-local" defaultValue={dt(d?.startsAt ?? null)} />
        <Text label="Expires (MYT)" name="expiresAt" type="datetime-local" defaultValue={dt(d?.expiresAt ?? null)} />
      </div>
      <Check label="Active" name="isActive" defaultChecked={d?.isActive ?? true} className="mt-3" />
    </AdminForm>
  );
}

export default async function DiscountsAdmin() {
  await requireAdmin("discounts");
  const codes = await db.discountCode.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <div>
      <PageTitle title="Discounts" sub="Codes apply to the product subtotal. Times are Malaysia time (GMT+8)." />
      <div className="space-y-4">
        <Card title="New code">
          <DiscountFields />
        </Card>
        {codes.map((d) => (
          <Card
            key={d.id}
            title={`${d.code} — ${d.type === "PERCENT" ? `${d.value}% off` : `${formatMYR(d.value)} off`} · used ${d.usedCount}${d.maxUses ? `/${d.maxUses}` : ""}${d.expiresAt ? ` · expires ${formatDate(d.expiresAt)}` : ""}${d.isActive ? "" : " · inactive"}`}
            actions={
              <form action={deleteDiscount}>
                <input type="hidden" name="id" value={d.id} />
                <ConfirmButton message={`Delete ${d.code}?`}>Delete</ConfirmButton>
              </form>
            }
          >
            <DiscountFields d={d} />
          </Card>
        ))}
      </div>
    </div>
  );
}
