import Image from "next/image";
import type { Order, OrderItem, OrderEvent } from "@prisma/client";
import { formatMYR, formatIn } from "@/lib/money";
import { STATUS_LABEL } from "@/lib/orders";
import { countryName } from "@/lib/countries";
import { formatDate } from "@/lib/utils";

const STEPS = ["PENDING_PAYMENT", "PAID", "PROCESSING", "SHIPPED", "DELIVERED"];

export function StatusBadge({ status }: { status: string }) {
  const tone =
    status === "CANCELLED" || status === "REFUNDED"
      ? "border-oxblood text-oxblood-hi"
      : status === "PENDING_PAYMENT"
        ? "border-concrete text-chrome"
        : "border-bone text-bone";
  return <span className={`inline-flex border px-2 py-1 font-mono text-[10px] uppercase tracking-[0.14em] ${tone}`}>{STATUS_LABEL[status] ?? status}</span>;
}

export function OrderProgress({ status }: { status: string }) {
  if (status === "CANCELLED" || status === "REFUNDED") return null;
  const idx = STEPS.indexOf(status);
  return (
    <ol className="grid grid-cols-5 gap-1" aria-label="Order progress">
      {STEPS.map((s, i) => (
        <li key={s} className="flex flex-col gap-2">
          <span className={`h-[3px] ${i <= idx ? "bg-bone" : "bg-steel"}`} />
          <span className={`font-mono text-[10px] uppercase tracking-wider ${i <= idx ? "text-bone" : "text-ash"} ${i === idx ? "" : "hidden sm:block"}`}>
            {STATUS_LABEL[s]}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function OrderDetail({ order, showEvents = true }: { order: Order & { items: OrderItem[]; events: OrderEvent[] }; showEvents?: boolean }) {
  const est = order.displayCurrency !== "MYR" ? { code: order.displayCurrency, rate: order.displayRate, symbol: "", name: "" } : null;
  return (
    <div className="grid gap-10 md:grid-cols-[1.5fr_1fr]">
      <div>
        <ul className="divide-y divide-steel border-y border-steel">
          {order.items.map((i) => (
            <li key={i.id} className="flex gap-4 py-4">
              <div className="relative h-24 w-[72px] shrink-0 bg-iron">{i.image && <Image src={i.image} alt="" fill sizes="72px" className="object-cover" />}</div>
              <div className="flex-1 text-sm">
                <p className="font-semibold">{i.name}</p>
                <p className="mt-1 font-mono text-[11px] uppercase text-ash">
                  {i.color} / {i.size} · Qty {i.quantity}
                </p>
                <p className="font-mono text-[11px] text-ash">{i.sku}</p>
              </div>
              <p className="font-mono text-sm">{formatMYR(i.lineTotalSen)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-5 space-y-2 text-sm">
          <Row k="Subtotal" v={formatMYR(order.subtotalSen)} />
          {order.discountSen > 0 && <Row k={`Discount${order.discountCode ? ` (${order.discountCode})` : ""}`} v={`− ${formatMYR(order.discountSen)}`} />}
          <Row k={`Shipping — ${order.shippingMethod}`} v={order.shippingSen === 0 ? "Free" : formatMYR(order.shippingSen)} />
          {order.taxSen > 0 && <Row k="Tax" v={formatMYR(order.taxSen)} />}
          <div className="flex items-baseline justify-between border-t border-steel pt-3">
            <dt className="wide text-xs">Total (MYR)</dt>
            <dd className="font-mono text-lg">{formatMYR(order.totalSen)}</dd>
          </div>
          {est && <p className="text-right font-mono text-xs text-ash">≈ {formatIn(order.totalSen, est)} at the time of order (estimate)</p>}
        </dl>
        {order.dutiesMayApply && (
          <p className="mt-4 text-xs leading-relaxed text-ash">International delivery: import duties or taxes may be charged by your country on arrival.</p>
        )}
      </div>
      <div className="space-y-8 text-sm">
        <div>
          <h3 className="eyebrow mb-2">Ship to</h3>
          <address className="not-italic leading-relaxed text-chrome">
            {order.shipName}
            <br />
            {order.shipLine1}
            {order.shipLine2 && (
              <>
                <br />
                {order.shipLine2}
              </>
            )}
            <br />
            {order.shipPostcode} {order.shipCity}
            {order.shipState ? `, ${order.shipState}` : ""}
            <br />
            {countryName(order.shipCountry)}
            <br />
            {order.shipPhone}
          </address>
          <p className="mt-2 font-mono text-[11px] text-ash">
            {order.shippingZone} · est. {order.shippingEta}
          </p>
        </div>
        {order.trackingNumber && (
          <div>
            <h3 className="eyebrow mb-2">Tracking</h3>
            <p className="text-chrome">
              {order.trackingCarrier} <span className="font-mono text-bone">{order.trackingNumber}</span>
            </p>
            {order.trackingUrl && (
              <a href={order.trackingUrl} target="_blank" rel="noopener noreferrer" className="link mt-1 inline-block text-bone">
                Track parcel
              </a>
            )}
          </div>
        )}
        {showEvents && (
          <div>
            <h3 className="eyebrow mb-3">History</h3>
            <ol className="space-y-3 border-l border-steel pl-4">
              {order.events
                .filter((e) => e.isPublic)
                .map((e) => (
                  <li key={e.id}>
                    <p className="text-chrome">{e.message}</p>
                    <p className="font-mono text-[11px] text-ash">{formatDate(e.createdAt, true)}</p>
                  </li>
                ))}
            </ol>
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-chrome">{k}</dt>
      <dd className="font-mono">{v}</dd>
    </div>
  );
}
