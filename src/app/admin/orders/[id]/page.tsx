import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { NEXT_STATUSES, STATUS_LABEL, orderUrl } from "@/lib/orders";
import { formatMYR, formatIn } from "@/lib/money";
import { countryName } from "@/lib/countries";
import { formatDate } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";
import { Card, Check, PageTitle, Select, Text, Area, td, th } from "@/components/admin/fields";
import { AdminForm } from "@/components/admin/admin-form";
import { OrderDetail, StatusBadge } from "@/components/order-detail";
import { adminRecordPayment, adminRefund, adminUpdateStatus, adminUpdateTracking } from "../../actions";
import { IconWhatsApp } from "@/components/icons";

export const metadata = { title: "Order" };

const METHODS = ["DuitNow QR", "Bank transfer", "Cash", "International transfer", "Card (manual)", "Other"];

export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("orders");
  const { id } = await params;
  const order = await db.order.findUnique({
    where: { id },
    include: { items: true, events: { orderBy: { createdAt: "asc" } }, payments: { orderBy: { createdAt: "asc" } }, user: true },
  });
  if (!order) notFound();
  const next = NEXT_STATUSES[order.status] ?? [];
  const paidSen = order.payments.filter((p) => p.status === "SUCCEEDED").reduce((s, p) => s + p.amountSen, 0);
  const refundedSen = -order.payments.filter((p) => p.status === "REFUNDED").reduce((s, p) => s + p.amountSen, 0) || 0;
  const customerWa = whatsappLink(order.phone, `Hi ${order.shipName.split(" ")[0]}, this is Ghostphergear about your order ${order.number}.`);
  const canPay = order.paymentStatus === "UNPAID" && (order.status === "PENDING_PAYMENT" || order.status === "CANCELLED");

  return (
    <div>
      <PageTitle title={order.number} sub={`Placed ${formatDate(order.createdAt, true)} · ${order.email}`}>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={order.status} />
          <span className="tag">{order.paymentStatus}</span>
          {customerWa && (
            <a href={customerWa} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
              <IconWhatsApp size={14} /> Message customer
            </a>
          )}
          <a href={orderUrl(order)} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
            Customer view
          </a>
        </div>
      </PageTitle>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <Card title="Items and totals">
            <OrderDetail order={order} showEvents={false} />
          </Card>

          <Card title="Money">
            <dl className="grid grid-cols-2 gap-4 text-sm md:grid-cols-4">
              <div>
                <dt className="eyebrow">Charged currency</dt>
                <dd className="mt-1 font-mono">MYR</dd>
              </div>
              <div>
                <dt className="eyebrow">Order total</dt>
                <dd className="mt-1 font-mono">{formatMYR(order.totalSen)}</dd>
              </div>
              <div>
                <dt className="eyebrow">Received</dt>
                <dd className="mt-1 font-mono">{formatMYR(paidSen)}</dd>
              </div>
              <div>
                <dt className="eyebrow">Refunded</dt>
                <dd className="mt-1 font-mono">{formatMYR(refundedSen)}</dd>
              </div>
            </dl>
            <p className="mt-4 text-xs text-ash">
              Customer browsed in {order.displayCurrency}
              {order.displayCurrency !== "MYR" &&
                ` (≈ ${formatIn(order.totalSen, { code: order.displayCurrency, rate: order.displayRate, symbol: "", name: "" })} at 1 MYR = ${order.displayRate.toFixed(4)} ${order.displayCurrency})`}
              . Product prices are stored in MYR and orders are charged in MYR.
            </p>
            {order.payments.length > 0 && (
              <table className="mt-5 w-full text-sm">
                <thead>
                  <tr>
                    <th className={th}>Date</th>
                    <th className={th}>Method</th>
                    <th className={th}>Reference</th>
                    <th className={th}>Amount</th>
                    <th className={th}>By</th>
                  </tr>
                </thead>
                <tbody>
                  {order.payments.map((p) => (
                    <tr key={p.id} className="border-t border-steel">
                      <td className={`${td} font-mono text-xs`}>{formatDate(p.createdAt, true)}</td>
                      <td className={td}>{p.method}</td>
                      <td className={`${td} font-mono text-xs`}>{p.reference ?? p.note ?? "—"}</td>
                      <td className={`${td} font-mono ${p.amountSen < 0 ? "text-oxblood-hi" : ""}`}>
                        {formatMYR(p.amountSen)}
                      </td>
                      <td className={`${td} text-xs text-ash`}>{p.recordedBy}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>

          <Card title="History">
            <ol className="space-y-3 border-l border-steel pl-4 text-sm">
              {order.events.map((e) => (
                <li key={e.id}>
                  <p className="text-chrome">
                    {e.message} {!e.isPublic && <span className="tag ml-1">Internal</span>}
                  </p>
                  <p className="font-mono text-[11px] text-ash">
                    {formatDate(e.createdAt, true)} {e.actor ? `· ${e.actor}` : ""}
                  </p>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="space-y-6">
          {canPay && (
            <Card title="Record payment" className="border-bone">
              <p className="mb-4 text-xs leading-relaxed text-ash">
                Record the payment only after you&apos;ve checked the money has arrived in your bank or e-wallet. A screenshot from the customer is not proof of payment.
                {order.status === "CANCELLED" && " This order expired; recording payment will re-reserve its stock if available."}
              </p>
              <AdminForm action={adminRecordPayment} submitLabel="Mark as paid">
                <input type="hidden" name="orderId" value={order.id} />
                <div className="grid gap-3">
                  <Select label="Method" name="method">
                    {METHODS.map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </Select>
                  <Text label="Amount received (MYR)" name="amount" inputMode="decimal" defaultValue={(order.totalSen / 100).toFixed(2)} required />
                  <Text label="Bank / transaction reference" name="reference" />
                  <Text label="Note" name="note" />
                  <Check label="I've confirmed the money is in our account" name="confirm" />
                </div>
              </AdminForm>
            </Card>
          )}

          {next.length > 0 && (
            <Card title="Update status">
              <AdminForm action={adminUpdateStatus} submitLabel="Update">
                <input type="hidden" name="orderId" value={order.id} />
                <div className="grid gap-3">
                  <Select label="New status" name="status" defaultValue={next[0]}>
                    {next.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABEL[s]}
                      </option>
                    ))}
                  </Select>
                  <Text label="Courier (for Shipped)" name="carrier" defaultValue={order.trackingCarrier ?? ""} placeholder="J&T, Pos Laju, DHL…" />
                  <Text label="Tracking number (for Shipped)" name="trackingNumber" defaultValue={order.trackingNumber ?? ""} />
                  <Text label="Tracking link (optional)" name="trackingUrl" defaultValue={order.trackingUrl ?? ""} placeholder="https://" />
                  <Text label="Message to customer (optional)" name="message" />
                </div>
                <p className="mt-3 text-xs text-ash">Cancelling puts the reserved stock back.</p>
              </AdminForm>
            </Card>
          )}

          <Card title="Tracking and notes">
            <AdminForm action={adminUpdateTracking}>
              <input type="hidden" name="orderId" value={order.id} />
              <div className="grid gap-3">
                <Text label="Courier" name="carrier" defaultValue={order.trackingCarrier ?? ""} />
                <Text label="Tracking number" name="trackingNumber" defaultValue={order.trackingNumber ?? ""} />
                <Text label="Tracking link" name="trackingUrl" defaultValue={order.trackingUrl ?? ""} placeholder="https://" />
                <Area label="Internal note" name="adminNote" defaultValue={order.adminNote ?? ""} rows={3} />
              </div>
            </AdminForm>
          </Card>

          {(order.paymentStatus === "PAID" || order.paymentStatus === "PARTIALLY_REFUNDED") && (
            <Card title="Refund">
              <p className="mb-4 text-xs text-ash">
                Send the refund to the customer yourself (bank transfer or DuitNow), then record it here.
              </p>
              <AdminForm action={adminRefund} submitLabel="Record refund" buttonClass="btn btn-danger btn-sm">
                <input type="hidden" name="orderId" value={order.id} />
                <div className="grid gap-3">
                  <Text label="Amount refunded (MYR)" name="amount" inputMode="decimal" defaultValue={((paidSen - refundedSen) / 100).toFixed(2)} required />
                  <Text label="Reason" name="reason" required />
                  <Check label="Put items back into stock" name="restock" />
                  <Check label="I've sent this refund to the customer" name="confirm" />
                </div>
              </AdminForm>
            </Card>
          )}

          <Card title="Customer">
            <dl className="space-y-2 text-sm">
              <div>
                <dt className="eyebrow">Email</dt>
                <dd>{order.email}</dd>
              </div>
              <div>
                <dt className="eyebrow">Phone</dt>
                <dd>{order.phone}</dd>
              </div>
              <div>
                <dt className="eyebrow">Account</dt>
                <dd>
                  {order.user ? (
                    <Link href={`/admin/customers/${order.user.id}`} className="link">
                      {order.user.name}
                    </Link>
                  ) : (
                    "Guest checkout"
                  )}
                </dd>
              </div>
              {!order.billingSame && (
                <div>
                  <dt className="eyebrow">Billing address</dt>
                  <dd className="text-chrome">
                    {order.billName}, {order.billLine1} {order.billLine2}, {order.billPostcode} {order.billCity} {order.billState}, {countryName(order.billCountry ?? "")}
                  </dd>
                </div>
              )}
              {order.customerNote && (
                <div>
                  <dt className="eyebrow">Customer note</dt>
                  <dd className="text-chrome">{order.customerNote}</dd>
                </div>
              )}
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}
