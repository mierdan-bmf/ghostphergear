import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { PageTitle, td, th } from "@/components/admin/fields";
import { unsubscribe } from "../actions";

export const metadata = { title: "Newsletter" };

export default async function NewsletterAdmin() {
  await requireAdmin("marketing");
  const subs = await db.newsletterSubscriber.findMany({ orderBy: { createdAt: "desc" } });
  const active = subs.filter((s) => !s.unsubscribedAt);
  return (
    <div>
      <PageTitle title="Newsletter" sub={`${active.length} active subscriber(s). Export to import into your email tool (Mailchimp, Klaviyo, Brevo…).`}>
        <a href="/admin/export/newsletter" className="btn btn-ghost btn-sm">
          Export CSV
        </a>
      </PageTitle>
      <table className="w-full text-sm">
        <thead>
          <tr>
            <th className={th}>Email</th>
            <th className={th}>Source</th>
            <th className={th}>Subscribed</th>
            <th className={th} />
          </tr>
        </thead>
        <tbody>
          {subs.map((s) => (
            <tr key={s.id} className={`border-t border-steel ${s.unsubscribedAt ? "opacity-50" : ""}`}>
              <td className={td}>{s.email}</td>
              <td className={`${td} font-mono text-xs`}>{s.source}</td>
              <td className={`${td} font-mono text-xs`}>{formatDate(s.createdAt)}</td>
              <td className={`${td} text-right`}>
                {s.unsubscribedAt ? (
                  <span className="text-xs text-ash">Unsubscribed</span>
                ) : (
                  <form action={unsubscribe}>
                    <input type="hidden" name="id" value={s.id} />
                    <button className="eyebrow hover:text-oxblood-hi">Unsubscribe</button>
                  </form>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
