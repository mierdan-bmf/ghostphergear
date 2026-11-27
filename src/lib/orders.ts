import "server-only";
import { randomInt } from "crypto";
import { Prisma } from "@prisma/client";
import { db } from "./db";
import { quoteCart, type CartInput } from "./quote";
import { getSettings } from "./settings";
import { newToken } from "./tokens";
import { sendEmail } from "./email";
import { formatMYR } from "./money";
import { siteUrl } from "./utils";
import { countryName } from "./countries";

export const ORDER_STATUSES = [
  "PENDING_PAYMENT",
  "PAID",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "REFUNDED",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABEL: Record<string, string> = {
  PENDING_PAYMENT: "Pending payment",
  PAID: "Paid",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

// Which manual status changes the admin may make from each status.
// PAID is only reached through recordPayment(); REFUNDED through refundOrder().
export const NEXT_STATUSES: Record<string, OrderStatus[]> = {
  PENDING_PAYMENT: ["CANCELLED"],
  PAID: ["PROCESSING", "SHIPPED", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
  REFUNDED: [],
};

export class OrderError extends Error {}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function orderNumber() {
  let s = "";
  for (let i = 0; i < 6; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return `GPG-${s}`;
}

export function orderUrl(order: { number: string; accessToken: string }) {
  return siteUrl(`/order/${order.number}?t=${order.accessToken}`);
}

export type PlaceOrderInput = {
  idempotencyKey: string;
  items: CartInput;
  userId: string | null;
  email: string;
  phone: string;
  shipping: {
    name: string;
    phone: string;
    line1: string;
    line2?: string;
    city: string;
    state?: string;
    postcode: string;
    country: string;
  };
  billing: null | { name: string; line1: string; line2?: string; city: string; state?: string; postcode: string; country: string };
  shippingRateId: string;
  discountCode?: string;
  displayCurrency: string;
  displayRate: number;
  note?: string;
};

export async function placeOrder(input: PlaceOrderInput) {
  const existing = await db.order.findUnique({ where: { idempotencyKey: input.idempotencyKey }, include: { items: true } });
  if (existing) return existing; // double submit: return the order we already created

  const quote = await quoteCart({
    items: input.items,
    country: input.shipping.country,
    state: input.shipping.state,
    shippingRateId: input.shippingRateId,
    discountCode: input.discountCode,
    email: input.email,
  });
  const problem = quote.lines.find((l) => l.problem);
  if (!quote.lines.length) throw new OrderError("Your cart is empty.");
  if (problem) throw new OrderError(`${problem.name} (${problem.size}): ${problem.problem}.`);
  if (!quote.shipping || quote.shipping.id !== input.shippingRateId)
    throw new OrderError("That shipping option isn't available for this address. Choose another.");
  if (input.discountCode && !quote.discount) throw new OrderError(quote.discountError || "That discount code can't be used.");

  const settings = await getSettings();
  // Stock stays reserved while the customer sends the order on WhatsApp and pays.
  const expiresAt = new Date(Date.now() + settings.whatsappHoldHours * 60 * 60 * 1000);

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const order = await db.$transaction(async (tx) => {
        // Reserve stock atomically: the update only matches when enough stock remains.
        for (const line of quote.lines) {
          const res = await tx.productVariant.updateMany({
            where: { id: line.variantId, stock: { gte: line.quantity }, isActive: true },
            data: { stock: { decrement: line.quantity } },
          });
          if (res.count !== 1) throw new OrderError(`${line.name} (${line.size}) just sold out. Update your cart and try again.`);
        }
        if (quote.discount) {
          const d = await tx.discountCode.findUnique({ where: { code: quote.discount.code } });
          const res = await tx.discountCode.updateMany({
            where: { code: quote.discount.code, ...(d?.maxUses != null ? { usedCount: { lt: d.maxUses } } : {}) },
            data: { usedCount: { increment: 1 } },
          });
          if (res.count !== 1) throw new OrderError("That discount code has just been fully redeemed.");
        }
        return tx.order.create({
          data: {
            number: orderNumber(),
            accessToken: newToken(18),
            idempotencyKey: input.idempotencyKey,
            userId: input.userId,
            email: input.email.toLowerCase(),
            phone: input.phone,
            subtotalSen: quote.subtotalSen,
            discountSen: quote.discount?.amountSen ?? 0,
            discountCode: quote.discount?.code,
            shippingSen: quote.shipping!.priceSen,
            taxSen: quote.taxSen,
            totalSen: quote.totalSen,
            currency: "MYR",
            displayCurrency: input.displayCurrency,
            displayRate: input.displayRate,
            shipName: input.shipping.name,
            shipPhone: input.shipping.phone,
            shipLine1: input.shipping.line1,
            shipLine2: input.shipping.line2 || null,
            shipCity: input.shipping.city,
            shipState: input.shipping.state || null,
            shipPostcode: input.shipping.postcode,
            shipCountry: input.shipping.country,
            billingSame: !input.billing,
            billName: input.billing?.name,
            billLine1: input.billing?.line1,
            billLine2: input.billing?.line2,
            billCity: input.billing?.city,
            billState: input.billing?.state,
            billPostcode: input.billing?.postcode,
            billCountry: input.billing?.country,
            shippingZone: quote.shipping!.zone,
            shippingMethod: quote.shipping!.name,
            shippingEta: quote.shipping!.eta,
            dutiesMayApply: quote.dutiesMayApply,
            customerNote: input.note || null,
            paymentProvider: "whatsapp",
            expiresAt,
            items: {
              create: quote.lines.map((l) => ({
                productId: l.productId,
                variantId: l.variantId,
                name: l.name,
                sku: l.sku,
                size: l.size,
                color: l.color,
                image: l.image,
                unitPriceSen: l.unitPriceSen,
                quantity: l.quantity,
                lineTotalSen: l.lineTotalSen,
              })),
            },
            events: { create: { status: "PENDING_PAYMENT", message: "Order placed. Waiting for payment." } },
          },
          include: { items: true },
        });
      });

      await db.cartSnapshot.updateMany({
        where: { email: order.email, convertedOrderId: null },
        data: { convertedOrderId: order.id },
      });
      // "Order received" email with the link to send the order on WhatsApp and track it.
      void sendOrderEmail(order.id, "placed");
      return order;
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        const target = String(err.meta?.target ?? "");
        if (target.includes("idempotencyKey")) {
          const again = await db.order.findUnique({ where: { idempotencyKey: input.idempotencyKey }, include: { items: true } });
          if (again) return again;
        }
        continue; // order number collision: retry with a new number
      }
      throw err;
    }
  }
  throw new OrderError("Couldn't create your order. Try again.");
}

async function releaseStock(tx: Prisma.TransactionClient, orderId: string) {
  const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order || order.stockReleased) return;
  for (const item of order.items) {
    if (item.variantId)
      await tx.productVariant.updateMany({ where: { id: item.variantId }, data: { stock: { increment: item.quantity } } });
  }
  if (order.discountCode && order.status === "PENDING_PAYMENT")
    await tx.discountCode.updateMany({ where: { code: order.discountCode, usedCount: { gt: 0 } }, data: { usedCount: { decrement: 1 } } });
  await tx.order.update({ where: { id: orderId }, data: { stockReleased: true } });
}

/** Cancels unpaid orders whose hold has expired and puts their stock back. */
export async function expireStaleOrders() {
  const stale = await db.order.findMany({
    where: { status: "PENDING_PAYMENT", expiresAt: { lt: new Date() } },
    select: { id: true },
  });
  for (const o of stale) {
    await db.$transaction(async (tx) => {
      const fresh = await tx.order.findUnique({ where: { id: o.id } });
      if (fresh?.status !== "PENDING_PAYMENT") return;
      await releaseStock(tx, o.id);
      await tx.order.update({ where: { id: o.id }, data: { status: "CANCELLED", cancelledAt: new Date() } });
      await tx.orderEvent.create({
        data: { orderId: o.id, status: "CANCELLED", message: "Cancelled automatically: payment not received in time.", actor: "system" },
      });
    });
  }
  return stale.length;
}

export async function recordPayment(params: {
  orderId: string;
  method: string;
  amountSen: number;
  reference?: string;
  note?: string;
  actor: string;
}) {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: params.orderId } });
    if (!order) throw new OrderError("Order not found.");
    if (order.paymentStatus === "PAID") throw new OrderError("This order is already marked as paid.");
    if (order.status === "CANCELLED" && order.stockReleased) {
      // Re-reserve stock for an order that expired but was then paid.
      const items = await tx.orderItem.findMany({ where: { orderId: order.id } });
      for (const item of items) {
        if (!item.variantId) continue;
        const res = await tx.productVariant.updateMany({
          where: { id: item.variantId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (res.count !== 1) throw new OrderError(`Not enough stock left for ${item.name} (${item.size}) to revive this order.`);
      }
      await tx.order.update({ where: { id: order.id }, data: { stockReleased: false, cancelledAt: null } });
    }
    await tx.payment.create({
      data: {
        orderId: order.id,
        provider: "manual",
        method: params.method,
        status: "SUCCEEDED",
        amountSen: params.amountSen,
        currency: "MYR",
        reference: params.reference || null,
        note: params.note || null,
        recordedBy: params.actor,
      },
    });
    const short = params.amountSen < order.totalSen;
    await tx.order.update({
      where: { id: order.id },
      data: { status: "PAID", paymentStatus: "PAID", paidAt: new Date(), expiresAt: null },
    });
    await tx.orderEvent.create({
      data: {
        orderId: order.id,
        status: "PAID",
        message: `Payment received${short ? ` (${formatMYR(params.amountSen)} of ${formatMYR(order.totalSen)})` : ""}.`,
        actor: params.actor,
      },
    });
    return order;
  }).then((o) => {
    void sendOrderEmail(o.id, "paid");
    return o;
  });
}

export async function updateOrderStatus(params: {
  orderId: string;
  status: OrderStatus;
  actor: string;
  message?: string;
  tracking?: { carrier?: string; number?: string; url?: string };
}) {
  const order = await db.order.findUnique({ where: { id: params.orderId } });
  if (!order) throw new OrderError("Order not found.");
  if (!NEXT_STATUSES[order.status]?.includes(params.status))
    throw new OrderError(`Can't change an order from ${STATUS_LABEL[order.status]} to ${STATUS_LABEL[params.status]}.`);

  await db.$transaction(async (tx) => {
    if (params.status === "CANCELLED") await releaseStock(tx, order.id);
    const now = new Date();
    await tx.order.update({
      where: { id: order.id },
      data: {
        status: params.status,
        ...(params.status === "SHIPPED" ? { shippedAt: now } : {}),
        ...(params.status === "DELIVERED" ? { deliveredAt: now } : {}),
        ...(params.status === "CANCELLED" ? { cancelledAt: now } : {}),
        ...(params.tracking?.number
          ? { trackingCarrier: params.tracking.carrier || null, trackingNumber: params.tracking.number, trackingUrl: params.tracking.url || null }
          : {}),
      },
    });
    const defaults: Record<string, string> = {
      PROCESSING: "Your order is being packed.",
      SHIPPED: params.tracking?.number
        ? `Shipped with ${params.tracking.carrier || "courier"}. Tracking number ${params.tracking.number}.`
        : "Your order has shipped.",
      DELIVERED: "Delivered.",
      CANCELLED: "Order cancelled.",
    };
    await tx.orderEvent.create({
      data: { orderId: order.id, status: params.status, message: params.message || defaults[params.status] || STATUS_LABEL[params.status], actor: params.actor },
    });
  });
  if (params.status === "SHIPPED") void sendOrderEmail(order.id, "shipped");
}

export async function refundOrder(params: { orderId: string; amountSen: number; restock: boolean; reason: string; actor: string }) {
  await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: params.orderId } });
    if (!order) throw new OrderError("Order not found.");
    if (order.paymentStatus !== "PAID" && order.paymentStatus !== "PARTIALLY_REFUNDED")
      throw new OrderError("Only paid orders can be refunded.");
    const full = params.amountSen >= order.totalSen;
    if (params.restock) await releaseStock(tx, order.id);
    await tx.payment.create({
      data: {
        orderId: order.id,
        provider: order.paymentProvider,
        method: "Refund",
        status: "REFUNDED",
        amountSen: -Math.abs(params.amountSen),
        note: params.reason,
        recordedBy: params.actor,
      },
    });
    await tx.order.update({
      where: { id: order.id },
      data: { paymentStatus: full ? "REFUNDED" : "PARTIALLY_REFUNDED", ...(full ? { status: "REFUNDED" } : {}) },
    });
    await tx.orderEvent.create({
      data: {
        orderId: order.id,
        status: full ? "REFUNDED" : null,
        message: `${full ? "Refunded" : "Partially refunded"} ${formatMYR(params.amountSen)}.`,
        actor: params.actor,
      },
    });
  });
}

export async function sendOrderEmail(orderId: string, kind: "placed" | "paid" | "shipped") {
  const order = await db.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order) return;
  const url = orderUrl(order);
  const items = order.items.map((i) => `${i.quantity} × ${i.name} — ${i.color} / ${i.size} — ${formatMYR(i.lineTotalSen)}`).join("\n");
  const subject = {
    placed: `Order ${order.number} received`,
    paid: `Order ${order.number} confirmed — thank you`,
    shipped: `Order ${order.number} has shipped`,
  }[kind];
  const intro = {
    placed:
      "Thanks for your order. If you haven't yet, send it to us on WhatsApp from your order page and we'll reply with payment details. Unpaid orders are released after the holding period.",
    paid: "We've received your payment. We'll let you know when your order ships.",
    shipped: `Your order is on its way${order.trackingNumber ? `. Tracking: ${order.trackingCarrier ?? ""} ${order.trackingNumber}` : "."}`,
  }[kind];
  await sendEmail({
    to: order.email,
    subject,
    text: `${intro}\n\n${items}\n\nOrder total: ${formatMYR(order.totalSen)}\nShip to: ${order.shipName}, ${order.shipCity}, ${countryName(order.shipCountry)}\n\nView your order: ${url}`,
  });
}
