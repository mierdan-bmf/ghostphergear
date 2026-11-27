import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { PageTitle } from "@/components/admin/fields";
import { setMessageStatus } from "../actions";

export const metadata = { title: "Messages" };

export default async function MessagesAdmin({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  await requireAdmin("messages");
  const { show } = await searchParams;
  const messages = await db.contactMessage.findMany({
    where: show === "archived" ? { status: "ARCHIVED" } : { status: { not: "ARCHIVED" } },
    orderBy: { createdAt: "desc" },
  });
  return (
    <div>
      <PageTitle title="Messages" sub="From the contact form.">
        <a href={show === "archived" ? "/admin/messages" : "/admin/messages?show=archived"} className="btn btn-ghost btn-sm">
          {show === "archived" ? "Inbox" : "Archived"}
        </a>
      </PageTitle>
      {messages.length === 0 && <p className="text-sm text-ash">No messages.</p>}
      <ul className="space-y-3">
        {messages.map((m) => (
          <li key={m.id} className={`panel p-5 ${m.status === "NEW" ? "border-chrome" : ""}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold">
                  {m.subject} {m.status === "NEW" && <span className="tag ml-2">New</span>}
                </p>
                <p className="text-xs text-ash">
                  {m.name} · <a className="link" href={`mailto:${m.email}`}>{m.email}</a>
                  {m.phone ? ` · ${m.phone}` : ""}
                  {m.orderNumber ? ` · Order ${m.orderNumber}` : ""} · {formatDate(m.createdAt, true)}
                </p>
              </div>
              <div className="flex gap-3">
                {(m.status === "NEW" ? ["READ", "ARCHIVED"] : m.status === "READ" ? ["NEW", "ARCHIVED"] : ["READ"]).map((s) => (
                  <form key={s} action={setMessageStatus}>
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="status" value={s} />
                    <button className="eyebrow hover:text-bone">{s === "READ" ? (m.status === "ARCHIVED" ? "Restore" : "Mark read") : s === "NEW" ? "Mark unread" : "Archive"}</button>
                  </form>
                ))}
              </div>
            </div>
            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-chrome">{m.message}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
