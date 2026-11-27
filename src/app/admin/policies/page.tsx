import { requireAdmin } from "@/lib/auth";
import { getPolicies } from "@/lib/settings";
import { Area, Card, PageTitle } from "@/components/admin/fields";
import { AdminForm } from "@/components/admin/admin-form";
import { savePolicies } from "../actions";

export const metadata = { title: "Policies" };

export default async function PoliciesAdmin() {
  await requireAdmin("content");
  const p = await getPolicies();
  const fields = [
    { name: "shipping", label: "Shipping policy" },
    { name: "returns", label: "Returns and refund policy" },
    { name: "privacy", label: "Privacy policy (PDPA)" },
    { name: "terms", label: "Terms and conditions" },
  ] as const;
  return (
    <div>
      <PageTitle title="Policies" sub="These are placeholders, not legal advice. Have them reviewed for your business before launch." />
      <AdminForm action={savePolicies} submitLabel="Publish policies" buttonClass="btn btn-primary">
        <p className="mb-6 text-sm text-ash">
          Formatting: start a line with <code className="font-mono text-chrome">## </code> for a heading, <code className="font-mono text-chrome">- </code> for a list item,{" "}
          <code className="font-mono text-chrome">&gt; </code> for a highlighted note, and wrap text in <code className="font-mono text-chrome">**double asterisks**</code> for bold. Leave a blank
          line between paragraphs.
        </p>
        <div className="space-y-6">
          {fields.map((f) => (
            <Card key={f.name} title={f.label}>
              <Area label="Text" name={f.name} defaultValue={p[f.name]} rows={18} className="[&_textarea]:font-mono [&_textarea]:text-xs" />
            </Card>
          ))}
        </div>
      </AdminForm>
    </div>
  );
}
