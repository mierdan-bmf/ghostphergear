import { formatMYR } from "./money";
import { countryName } from "./countries";

export function whatsappLink(number: string, text?: string) {
  const digits = number.replace(/\D/g, "");
  if (!digits) return null;
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

type OrderForMessage = {
  number: string;
  shipName: string;
  shipCity: string;
  shipCountry: string;
  shippingMethod: string;
  totalSen: number;
  items: { name: string; size: string; color: string; quantity: number }[];
};

/** The pre-filled WhatsApp message a customer sends to place their order. */
export function orderMessage(order: OrderForMessage, orderUrl: string) {
  const lines = order.items.map((i) => `• ${i.quantity} × ${i.name} (${i.color}, ${i.size})`);
  return [
    `Hi Ghostphergear, I'd like to pay for order ${order.number}.`,
    "",
    ...lines,
    "",
    `Total: ${formatMYR(order.totalSen)} (${order.shippingMethod})`,
    `Ship to: ${order.shipName}, ${order.shipCity}, ${countryName(order.shipCountry)}`,
    "",
    `Order page: ${orderUrl}`,
  ].join("\n");
}
