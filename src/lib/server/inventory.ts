import { EngineError } from "../errors";
import { nid } from "./passwords";
import type { Actor, DB, MovementType, Order, OrderItem, Variant } from "../types";

export function findVariant(db: DB, variantId: string) {
  for (const product of db.products) {
    const variant = product.variants.find((item) => item.id === variantId);
    if (variant) return { product, variant };
  }
  throw new EngineError("NOT_FOUND", variantId);
}

export function findBySku(db: DB, sku: string) {
  const needle = sku.trim().toLowerCase();
  for (const product of db.products) {
    const variant = product.variants.find((item) => item.sku.toLowerCase() === needle);
    if (variant) return { product, variant };
  }
  return null;
}

function pushMovement(
  db: DB,
  variant: Variant,
  type: MovementType,
  qty: number,
  orderId: string | null,
  actor: Actor,
  note: string,
  now: string
) {
  db.movements.push({
    id: nid("mov"),
    at: now,
    variantId: variant.id,
    sku: variant.sku,
    orderId,
    type,
    qty,
    physicalAfter: variant.stockPhysical,
    reservedAfter: variant.stockReserved,
    quarantineAfter: variant.stockQuarantine,
    userId: actor.id,
    note
  });
}

export function move(
  db: DB,
  variantId: string,
  type: MovementType,
  qty: number,
  orderId: string | null,
  actor: Actor,
  note: string,
  now: string
) {
  if (!Number.isInteger(qty) || qty <= 0) throw new EngineError("VALIDATION", "qty");
  const { variant } = findVariant(db, variantId);
  if (type === "reserve") variant.stockReserved += qty;
  if (type === "release") variant.stockReserved = Math.max(0, variant.stockReserved - qty);
  if (type === "deduct") {
    if (variant.stockPhysical < qty) throw new EngineError("STOCK", variant.sku);
    variant.stockPhysical -= qty;
    variant.stockReserved = Math.max(0, variant.stockReserved - qty);
  }
  if (type === "reintegrate") variant.stockPhysical += qty;
  if (type === "quarantine") variant.stockQuarantine += qty;
  if (type === "adjust") {
    if (variant.stockPhysical + qty < 0) throw new EngineError("STOCK", variant.sku);
    variant.stockPhysical += qty;
  }
  pushMovement(db, variant, type, qty, orderId, actor, note, now);
}

export function quantities(order: Order) {
  const map = new Map<string, number>();
  for (const item of order.items) map.set(item.variantId, (map.get(item.variantId) ?? 0) + item.qty);
  return map;
}

export function reserveOrder(db: DB, order: Order, actor: Actor, now: string) {
  const snapshot: Record<string, number> = {};
  for (const [variantId, qty] of quantities(order)) {
    move(db, variantId, "reserve", qty, order.id, actor, order.reference, now);
    snapshot[variantId] = qty;
  }
  order.stockPhase = "reserved";
  order.reservedSnapshot = snapshot;
}

export function adjustReservation(db: DB, order: Order, actor: Actor, now: string) {
  const next = quantities(order);
  const prev = order.reservedSnapshot ?? {};
  const ids = new Set([...Object.keys(prev), ...next.keys()]);
  for (const variantId of ids) {
    const delta = (next.get(variantId) ?? 0) - (prev[variantId] ?? 0);
    if (delta > 0) move(db, variantId, "reserve", delta, order.id, actor, order.reference, now);
    if (delta < 0) move(db, variantId, "release", -delta, order.id, actor, order.reference, now);
  }
  const snapshot: Record<string, number> = {};
  for (const [variantId, qty] of next) snapshot[variantId] = qty;
  order.reservedSnapshot = snapshot;
  order.stockPhase = "reserved";
}

export function releaseOrder(db: DB, order: Order, actor: Actor, now: string) {
  for (const [variantId, qty] of Object.entries(order.reservedSnapshot ?? {})) {
    if (qty > 0) move(db, variantId, "release", qty, order.id, actor, order.reference, now);
  }
  order.reservedSnapshot = {};
  order.stockPhase = "none";
}

export function assertDispatchable(db: DB, orders: Order[]) {
  const need = new Map<string, number>();
  for (const order of orders) {
    for (const [variantId, qty] of quantities(order)) need.set(variantId, (need.get(variantId) ?? 0) + qty);
  }
  for (const [variantId, qty] of need) {
    const { variant } = findVariant(db, variantId);
    if (variant.stockPhysical < qty) throw new EngineError("STOCK", variant.sku);
  }
}

export function deductOrder(db: DB, order: Order, actor: Actor, now: string) {
  for (const [variantId, qty] of quantities(order)) {
    move(db, variantId, "deduct", qty, order.id, actor, order.reference, now);
  }
  order.reservedSnapshot = {};
  order.stockPhase = "deducted";
}

export function reintegrateOrder(db: DB, order: Order, actor: Actor, now: string) {
  if (order.stockPhase !== "deducted") return;
  for (const [variantId, qty] of quantities(order)) {
    move(db, variantId, "reintegrate", qty, order.id, actor, order.reference, now);
  }
  order.stockPhase = "reintegrated";
}

export function quarantineOrder(db: DB, order: Order, actor: Actor, now: string) {
  if (order.stockPhase !== "deducted") return;
  for (const [variantId, qty] of quantities(order)) {
    move(db, variantId, "quarantine", qty, order.id, actor, order.reference, now);
  }
  order.stockPhase = "quarantine";
}

export function orderStockIssue(db: DB, order: Order) {
  if (order.stockPhase === "deducted" || order.stockPhase === "reintegrated" || order.stockPhase === "quarantine") {
    return null;
  }
  if (order.status === "annulee" || order.status === "livree") return null;
  for (const [variantId, qty] of quantities(order)) {
    const { variant } = findVariant(db, variantId);
    const already = order.stockPhase === "reserved" ? order.reservedSnapshot?.[variantId] ?? 0 : 0;
    const left = variant.stockPhysical - (variant.stockReserved - already);
    if (left < qty) return variant.sku;
  }
  return null;
}

export function buildItems(
  db: DB,
  lines: { variantId?: string; sku?: string; qty: number }[],
  previous?: OrderItem[]
) {
  if (!lines.length) throw new EngineError("VALIDATION", "items");
  const map = new Map<string, OrderItem>();
  for (const line of lines) {
    if (!Number.isInteger(line.qty) || line.qty < 1 || line.qty > 999) throw new EngineError("VALIDATION", "qty");
    const found = line.variantId ? findVariant(db, line.variantId) : line.sku ? findBySku(db, line.sku) : null;
    if (!found) throw new EngineError("NOT_FOUND", line.sku || line.variantId || "variant");
    if (!found.product.active || !found.variant.active) throw new EngineError("VALIDATION", found.variant.sku);
    const prev = previous?.find((item) => item.variantId === found.variant.id);
    const existing = map.get(found.variant.id);
    if (existing) {
      existing.qty += line.qty;
      continue;
    }
    map.set(found.variant.id, {
      id: prev?.id ?? nid("it"),
      variantId: found.variant.id,
      sku: found.variant.sku,
      nameFr: `${found.product.nameFr} — ${found.variant.nameFr}`,
      nameAr: `${found.product.nameAr} — ${found.variant.nameAr}`,
      qty: line.qty,
      unitPrice: prev?.unitPrice ?? found.variant.price,
      unitCost: prev?.unitCost ?? found.variant.cost,
      scannedQty: prev ? Math.min(prev.scannedQty, line.qty) : 0
    });
  }
  return [...map.values()];
}
