import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, canAccess } from "@/lib/auth";
import { countryName } from "@/lib/countries";

function csv(rows: (string | number | null | undefined)[][]) {
  // Quote every cell and neutralise spreadsheet formulas (CSV injection).
  return rows
    .map((r) =>
      r
        .map((v) => {
          let s = v == null ? "" : String(v);
          if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
          return `"${s.replace(/"/g, '""')}"`;
        })
        .join(","),
    )
    .join("\r\n");
}

const myr = (sen: number) => (sen / 100).toFixed(2);

export async function GET(req: Request, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  const user = await getCurrentUser();
  const section = kind === "newsletter" ? "marketing" : kind === "customers" ? "customers" : "orders";
  if (!user || !canAccess(user.role, section)) return new NextResponse("Not found", { status: 404 });
  const url = new URL(req.url);
  let body = "";

  if (kind === "orders" || kind === "items") {
    const status = url.searchParams.get("status");
    const country = url.searchParams.get("country");
    const orders = await db.order.findMany({
      where: { ...(status ? { status } : {}), ...(country ? { shipCountry: country } : {}) },
      include: { items: true, payments: true },
      orderBy: { createdAt: "desc" },
    });
    if (kind === "orders") {
      body = csv([
        ["Order", "Created (UTC)", "Status", "Payment status", "Email", "Phone", "Ship name", "City", "State", "Postcode", "Country", "Shipping zone", "Shipping method", "Currency charged", "Subtotal MYR", "Discount MYR", "Discount code", "Shipping MYR", "Tax MYR", "Total MYR", "Received MYR", "Display currency", "Display rate", "Tracking carrier", "Tracking number"],
        ...orders.map((o) => [
          o.number, o.createdAt.toISOString(), o.status, o.paymentStatus, o.email, o.phone, o.shipName, o.shipCity, o.shipState, o.shipPostcode, countryName(o.shipCountry), o.shippingZone, o.shippingMethod,
          o.currency, myr(o.subtotalSen), myr(o.discountSen), o.discountCode, myr(o.shippingSen), myr(o.taxSen), myr(o.totalSen),
          myr(o.payments.filter((p) => p.status === "SUCCEEDED" || p.status === "REFUNDED").reduce((s, p) => s + p.amountSen, 0)),
          o.displayCurrency, o.displayRate, o.trackingCarrier, o.trackingNumber,
        ]),
      ]);
    } else {
      body = csv([
        ["Order", "Created (UTC)", "Status", "SKU", "Product", "Colour", "Size", "Qty", "Unit MYR", "Line MYR", "Country"],
        ...orders.flatMap((o) => o.items.map((i) => [o.number, o.createdAt.toISOString(), o.status, i.sku, i.name, i.color, i.size, i.quantity, myr(i.unitPriceSen), myr(i.lineTotalSen), countryName(o.shipCountry)])),
      ]);
    }
  } else if (kind === "customers") {
    const users = await db.user.findMany({ include: { _count: { select: { orders: true } } }, orderBy: { createdAt: "desc" } });
    body = csv([["Name", "Email", "Phone", "Role", "Marketing opt-in", "Orders", "Joined (UTC)"], ...users.map((u) => [u.name, u.email, u.phone, u.role, u.marketingOptIn ? "yes" : "no", u._count.orders, u.createdAt.toISOString()])]);
  } else if (kind === "newsletter") {
    const subs = await db.newsletterSubscriber.findMany({ where: { unsubscribedAt: null }, orderBy: { createdAt: "desc" } });
    body = csv([["Email", "Country", "Source", "Subscribed (UTC)"], ...subs.map((s) => [s.email, s.country, s.source, s.createdAt.toISOString()])]);
  } else {
    return new NextResponse("Not found", { status: 404 });
  }

  return new NextResponse("\uFEFF" + body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ghostphergear-${kind}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
