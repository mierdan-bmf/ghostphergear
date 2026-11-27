"use client";

import { useState } from "react";
import { AdminForm } from "./admin-form";
import { Area, Card, Check, Select, Text } from "./fields";
import { saveProduct } from "@/app/admin/actions";
import { safeJson } from "@/lib/utils";

type P = {
  id: string;
  name: string;
  slug: string;
  tagline: string | null;
  description: string;
  fit: string | null;
  material: string | null;
  care: string | null;
  specs: string | null;
  sizeChart: string | null;
  price: string;
  compareAt: string;
  weightGrams: number;
  status: string;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  categoryId: string | null;
};

type Chart = { unit: string; columns: string[]; rows: { label: string; values: string[] }[] };

export function ProductForm({ product, categories }: { product?: P; categories: { id: string; name: string }[] }) {
  const [chart, setChart] = useState<Chart>(() =>
    safeJson<Chart>(product?.sizeChart, { unit: "cm", columns: ["S", "M", "L"], rows: [{ label: "Length", values: ["", "", ""] }] }),
  );
  const [chartOn, setChartOn] = useState(Boolean(product?.sizeChart));

  const setCols = (cols: string[]) => setChart((c) => ({ ...c, columns: cols, rows: c.rows.map((r) => ({ ...r, values: cols.map((_, i) => r.values[i] ?? "") })) }));

  return (
    <AdminForm action={saveProduct} submitLabel={product ? "Save product" : "Create product"} buttonClass="btn btn-primary">
      <input type="hidden" name="id" value={product?.id ?? ""} />
      <input type="hidden" name="sizeChart" value={chartOn ? JSON.stringify(chart) : ""} />
      <div className="space-y-6">
        <Card title="Basics">
          <div className="grid gap-4 md:grid-cols-2">
            <Text label="Name" name="name" defaultValue={product?.name} required className="md:col-span-2" />
            <Text label="URL slug" name="slug" defaultValue={product?.slug} hint="Leave empty to generate from the name." />
            <Select label="Status" name="status" defaultValue={product?.status ?? "DRAFT"} hint="Only Active products appear in the store.">
              <option value="DRAFT">Draft</option>
              <option value="ACTIVE">Active</option>
              <option value="ARCHIVED">Archived</option>
            </Select>
            <Select label="Category" name="categoryId" defaultValue={product?.categoryId ?? ""}>
              <option value="">None</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Text label="Tagline" name="tagline" defaultValue={product?.tagline ?? ""} />
            <Area label="Description" name="description" defaultValue={product?.description} required className="md:col-span-2" rows={5} />
          </div>
          <div className="mt-4 flex flex-wrap gap-5">
            <Check label="Featured on homepage" name="isFeatured" defaultChecked={product?.isFeatured} />
            <Check label="New arrival" name="isNewArrival" defaultChecked={product?.isNewArrival} />
            <Check label="Best seller" name="isBestSeller" defaultChecked={product?.isBestSeller} />
          </div>
        </Card>

        <Card title="Pricing and shipping">
          <div className="grid gap-4 md:grid-cols-3">
            <Text label="Price (MYR)" name="price" inputMode="decimal" defaultValue={product?.price} required hint="MYR is the base price. Other currencies are converted for display." />
            <Text label="Original price (MYR)" name="compareAt" inputMode="decimal" defaultValue={product?.compareAt} hint="Set to show a sale. Must be higher than the price." />
            <Text label="Shipping weight (grams)" name="weightGrams" type="number" min={0} defaultValue={product?.weightGrams ?? 600} hint="Used for weight-based shipping rates." />
          </div>
        </Card>

        <Card title="Images">
          <label className="block">
            <span className="field-label">Upload images</span>
            <input type="file" name="images" accept="image/jpeg,image/png,image/webp,image/avif" multiple className="block w-full text-sm text-chrome file:mr-3 file:border file:border-steel file:bg-forge file:px-3 file:py-2 file:text-bone" />
            <span className="mt-1 block text-xs text-ash">JPG, PNG, WebP or AVIF up to 4 MB each. Portrait 3:4 works best. Reorder and add alt text after saving.</span>
          </label>
        </Card>

        <Card title="Details">
          <div className="grid gap-4 md:grid-cols-2">
            <Area label="Fit" name="fit" defaultValue={product?.fit ?? ""} rows={3} />
            <Area label="Material and fabric" name="material" defaultValue={product?.material ?? ""} rows={3} hint="e.g. composition and fabric weight. Hidden on the store when empty." />
            <Area label="Care instructions" name="care" defaultValue={product?.care ?? ""} rows={3} />
            <Area label="Specifications" name="specs" defaultValue={product?.specs ?? ""} rows={4} hint="One per line, as Label: value" />
          </div>
        </Card>

        <Card title="Size guide" actions={<Check label="Show a size guide" checked={chartOn} onChange={(e) => setChartOn(e.target.checked)} />}>
          {chartOn ? (
            <div className="overflow-x-auto">
              <div className="mb-3 flex flex-wrap items-center gap-3">
                <Text label="Sizes (comma separated)" value={chart.columns.join(",")} onChange={(e) => setCols(e.target.value.split(",").map((s) => s.trim()))} className="min-w-64" />
                <Select label="Unit" value={chart.unit} onChange={(e) => setChart({ ...chart, unit: e.target.value })}>
                  <option value="cm">cm</option>
                  <option value="in">in</option>
                </Select>
              </div>
              <table className="text-sm">
                <thead>
                  <tr>
                    <th className="pb-2 pr-2 text-left font-mono text-[10px] uppercase text-ash">Measurement</th>
                    {chart.columns.map((c, i) => (
                      <th key={i} className="pb-2 pr-2 text-left font-mono text-[10px] uppercase text-ash">
                        {c || "—"}
                      </th>
                    ))}
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {chart.rows.map((r, ri) => (
                    <tr key={ri}>
                      <td className="pb-2 pr-2">
                        <input
                          className="input !min-h-9 w-36 text-sm"
                          value={r.label}
                          aria-label="Measurement name"
                          onChange={(e) => setChart({ ...chart, rows: chart.rows.map((x, j) => (j === ri ? { ...x, label: e.target.value } : x)) })}
                        />
                      </td>
                      {chart.columns.map((_, ci) => (
                        <td key={ci} className="pb-2 pr-2">
                          <input
                            className="input !min-h-9 w-20 text-sm"
                            value={r.values[ci] ?? ""}
                            aria-label={`${r.label} ${chart.columns[ci]}`}
                            onChange={(e) =>
                              setChart({
                                ...chart,
                                rows: chart.rows.map((x, j) => (j === ri ? { ...x, values: chart.columns.map((__, k) => (k === ci ? e.target.value : x.values[k] ?? "")) } : x)),
                              })
                            }
                          />
                        </td>
                      ))}
                      <td className="pb-2">
                        <button type="button" className="eyebrow hover:text-oxblood-hi" onClick={() => setChart({ ...chart, rows: chart.rows.filter((_, j) => j !== ri) })}>
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button type="button" className="btn btn-ghost btn-sm mt-2" onClick={() => setChart({ ...chart, rows: [...chart.rows, { label: "", values: chart.columns.map(() => "") }] })}>
                Add measurement
              </button>
            </div>
          ) : (
            <p className="text-sm text-ash">No size guide on this product.</p>
          )}
        </Card>

        <Card title="Search engines">
          <div className="grid gap-4 md:grid-cols-2">
            <Text label="SEO title" name="seoTitle" defaultValue={product?.seoTitle ?? ""} maxLength={70} hint="Defaults to the product name." />
            <Area label="Meta description" name="seoDescription" defaultValue={product?.seoDescription ?? ""} maxLength={170} rows={2} hint="Up to about 160 characters." />
          </div>
        </Card>
      </div>
    </AdminForm>
  );
}
