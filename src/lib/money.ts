import type { DeliveryMode, Order, Tariff } from "./types";

export function merchandise(order: Pick<Order, "items">) {
  return order.items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);
}

export function lineCost(order: Pick<Order, "items">) {
  return order.items.reduce((sum, item) => sum + item.qty * item.unitCost, 0);
}

export function codOf(order: Pick<Order, "items" | "discount" | "shippingFee">) {
  return merchandise(order) - order.discount + order.shippingFee;
}

export function shopFee(tariffs: Tariff[], wilayaCode: string, mode: DeliveryMode) {
  const row = tariffs.find((tariff) => tariff.wilayaCode === wilayaCode);
  if (!row) return mode === "stop_desk" ? 600 : 800;
  return mode === "stop_desk" ? row.stopDesk : row.domicile;
}

export function formatDZD(value: number, locale: "fr" | "ar") {
  return new Intl.NumberFormat(locale === "ar" ? "ar-DZ" : "fr-DZ", {
    style: "currency",
    currency: "DZD",
    maximumFractionDigits: 0
  }).format(Math.round(value));
}

export function formatWhen(iso: string, locale: "fr" | "ar") {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-DZ" : "fr-DZ", {
    dateStyle: "short",
    timeStyle: "short"
  }).format(new Date(iso));
}

export function statusToken(order: Pick<Order, "status" | "confirmationStatus" | "preparationStatus" | "deliveryStatus" | "returnStatus">) {
  if (order.status === "confirmation" && order.confirmationStatus) return `confirmation.${order.confirmationStatus}`;
  if (order.status === "preparation" && order.preparationStatus) return `preparation.${order.preparationStatus}`;
  if (order.status === "en_livraison" && order.deliveryStatus) return `en_livraison.${order.deliveryStatus}`;
  if (order.status === "retour" && order.returnStatus) return `retour.${order.returnStatus}`;
  return order.status;
}

export function availableOf(variant: { stockPhysical: number; stockReserved: number }) {
  return variant.stockPhysical - variant.stockReserved;
}
