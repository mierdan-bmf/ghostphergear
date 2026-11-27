import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatMYR } from "@/lib/money";
import { countryName } from "@/lib/countries";
import { splitList } from "@/lib/utils";
import { Card, Check, PageTitle, Text } from "@/components/admin/fields";
import { AdminForm, ConfirmButton } from "@/components/admin/admin-form";
import { deleteRate, deleteTaxRule, deleteZone, saveRate, saveTaxRule, saveZone } from "../actions";

export const metadata = { title: "Shipping and tax" };

type Zone = Awaited<ReturnType<typeof load>>["zones"][number];
type Rate = Zone["rates"][number];

async function load() {
  const [zones, taxes] = await Promise.all([
    db.shippingZone.findMany({ include: { rates: { orderBy: { sortOrder: "asc" } } }, orderBy: { sortOrder: "asc" } }),
    db.taxRule.findMany(),
  ]);
  return { zones, taxes };
}

function ZoneFields({ z }: { z?: Zone }) {
  return (
    <AdminForm action={saveZone} resetOnSuccess={!z} submitLabel={z ? "Save zone" : "Add zone"}>
      <input type="hidden" name="id" value={z?.id ?? ""} />
      <div className="grid gap-3 md:grid-cols-4">
        <Text label="Zone name" name="name" defaultValue={z?.name} required />
        <Text label="Countries" name="countries" defaultValue={z?.countries} required className="md:col-span-2" hint="2-letter codes, comma separated. * = every other country." />
        <Text label="Sort order" name="sortOrder" type="number" defaultValue={z?.sortOrder ?? 0} />
        <Text label="Only these states (optional)" name="states" defaultValue={z?.states ?? ""} className="md:col-span-4" hint="e.g. Sabah,Sarawak,W.P. Labuan — the most specific matching zone wins." />
      </div>
      <div className="mt-3 flex flex-wrap gap-5">
        <Check label="Active" name="isActive" defaultChecked={z?.isActive ?? true} />
        <Check label="Show import duties notice at checkout" name="dutiesMayApply" defaultChecked={z?.dutiesMayApply} />
      </div>
    </AdminForm>
  );
}

function RateFields({ zoneId, r }: { zoneId: string; r?: Rate }) {
  return (
    <AdminForm action={saveRate} resetOnSuccess={!r} submitLabel={r ? "Save rate" : "Add rate"}>
      <input type="hidden" name="id" value={r?.id ?? ""} />
      <input type="hidden" name="zoneId" value={zoneId} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Text label="Method name" name="name" defaultValue={r?.name ?? "Standard delivery"} required />
        <Text label="Courier" name="carrier" defaultValue={r?.carrier ?? ""} placeholder="Optional" />
        <Text label="Price (MYR)" name="price" inputMode="decimal" defaultValue={r ? (r.priceSen / 100).toFixed(2) : ""} required />
        <Text label="Free over (MYR)" name="freeOver" inputMode="decimal" defaultValue={r?.freeOverSen ? (r.freeOverSen / 100).toFixed(2) : ""} placeholder="Never" />
        <Text label="Sort" name="sortOrder" type="number" defaultValue={r?.sortOrder ?? 0} />
        <Text label="Min weight (g)" name="minWeightG" type="number" min={0} defaultValue={r?.minWeightG ?? 0} />
        <Text label="Max weight (g)" name="maxWeightG" type="number" min={0} defaultValue={r?.maxWeightG ?? ""} placeholder="No limit" />
        <Text label="Min days" name="etaMinDays" type="number" min={0} defaultValue={r?.etaMinDays ?? 3} />
        <Text label="Max days" name="etaMaxDays" type="number" min={0} defaultValue={r?.etaMaxDays ?? 7} />
        <Check label="Active" name="isActive" defaultChecked={r?.isActive ?? true} className="self-end pb-3" />
      </div>
    </AdminForm>
  );
}

export default async function ShippingAdmin() {
  await requireAdmin("shipping");
  const { zones, taxes } = await load();
  return (
    <div>
      <PageTitle title="Shipping and tax" sub="Rates are charged in MYR. Use weight bands to price heavier orders. There are no live courier quotes — these rates are what customers pay." />
      <div className="space-y-6">
        {zones.map((z) => (
          <Card
            key={z.id}
            title={`${z.name}${z.isActive ? "" : " (inactive)"}`}
            actions={
              <form action={deleteZone}>
                <input type="hidden" name="id" value={z.id} />
                <ConfirmButton message={`Delete the ${z.name} zone and its rates?`}>Delete zone</ConfirmButton>
              </form>
            }
          >
            <p className="mb-4 text-xs text-ash">
              {splitList(z.countries)
                .map((c) => (c === "*" ? "Rest of world" : countryName(c)))
                .join(", ")}
              {z.states ? ` — only ${z.states}` : ""}
            </p>
            <details>
              <summary className="eyebrow cursor-pointer hover:text-bone">Edit zone</summary>
              <div className="mt-4">
                <ZoneFields z={z} />
              </div>
            </details>
            <div className="mt-5 space-y-4 border-t border-steel pt-4">
              {z.rates.map((r) => (
                <div key={r.id} className="border-b border-steel pb-4">
                  <div className="mb-3 flex items-center justify-between text-sm">
                    <span>
                      <strong>{r.name}</strong> — {formatMYR(r.priceSen)}
                      {r.freeOverSen ? `, free over ${formatMYR(r.freeOverSen)}` : ""} · {r.etaMinDays}–{r.etaMaxDays} days
                    </span>
                    <form action={deleteRate}>
                      <input type="hidden" name="id" value={r.id} />
                      <ConfirmButton message="Delete this rate?" className="eyebrow hover:text-oxblood-hi">
                        Delete
                      </ConfirmButton>
                    </form>
                  </div>
                  <details>
                    <summary className="eyebrow cursor-pointer hover:text-bone">Edit rate</summary>
                    <div className="mt-3">
                      <RateFields zoneId={z.id} r={r} />
                    </div>
                  </details>
                </div>
              ))}
              <details>
                <summary className="eyebrow cursor-pointer hover:text-bone">Add a rate to this zone</summary>
                <div className="mt-3">
                  <RateFields zoneId={z.id} />
                </div>
              </details>
            </div>
          </Card>
        ))}
        <Card title="New zone">
          <ZoneFields />
        </Card>

        <Card title="Tax rules">
          <p className="mb-4 text-sm leading-relaxed text-ash">
            No tax is added unless you create a rule here. Rules add a percentage on top of the product subtotal (and shipping if ticked). Check current Malaysian sales tax / SST rules
            and destination-country rules with your accountant before adding one.
          </p>
          {taxes.map((t) => (
            <div key={t.id} className="mb-4 border-b border-steel pb-4">
              <div className="mb-2 flex items-center justify-between text-sm">
                <span>
                  {t.name}: {(t.rateBasisPoints / 100).toFixed(2)}% · {t.country === "*" ? "All countries" : countryName(t.country)}
                  {t.state ? ` (${t.state})` : ""} {t.isActive ? "" : "· inactive"}
                </span>
                <form action={deleteTaxRule}>
                  <input type="hidden" name="id" value={t.id} />
                  <ConfirmButton message="Delete this tax rule?" className="eyebrow hover:text-oxblood-hi">
                    Delete
                  </ConfirmButton>
                </form>
              </div>
              <TaxFields t={t} />
            </div>
          ))}
          <p className="eyebrow mb-2 mt-4">Add a tax rule</p>
          <TaxFields />
        </Card>
      </div>
    </div>
  );
}

function TaxFields({ t }: { t?: { id: string; name: string; country: string; state: string | null; rateBasisPoints: number; appliesToShipping: boolean; isActive: boolean } }) {
  return (
    <AdminForm action={saveTaxRule} resetOnSuccess={!t} submitLabel={t ? "Save" : "Add rule"}>
      <input type="hidden" name="id" value={t?.id ?? ""} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Text label="Name" name="name" defaultValue={t?.name} required />
        <Text label="Country" name="country" defaultValue={t?.country ?? "MY"} required />
        <Text label="State (optional)" name="state" defaultValue={t?.state ?? ""} />
        <Text label="Rate %" name="rate" inputMode="decimal" defaultValue={t ? (t.rateBasisPoints / 100).toFixed(2) : ""} required />
      </div>
      <div className="mt-3 flex gap-5">
        <Check label="Also tax shipping" name="appliesToShipping" defaultChecked={t?.appliesToShipping} />
        <Check label="Active" name="isActive" defaultChecked={t?.isActive ?? true} />
      </div>
    </AdminForm>
  );
}
