import { codOf, lineCost } from "../money";
import type { Courier, CourierAccount, DB, Order } from "../types";

export function carrierCost(courier: Courier | undefined, order: Order) {
  if (!courier || courier.kind !== "societe") return 0;
  const row = courier.tariffs.find((tariff) => tariff.wilayaCode === order.wilayaCode);
  if (!row) return 0;
  return order.deliveryMode === "stop_desk" ? row.stopDesk : row.domicile;
}

export function marginOf(db: DB, order: Order) {
  const courier = db.couriers.find((item) => item.id === order.courierId);
  return codOf(order) - lineCost(order) - carrierCost(courier, order);
}

export function courierAccount(db: DB, courier: Courier): CourierAccount {
  const mine = db.orders.filter((order) => order.courierId === courier.id);
  const delivered = mine.filter((order) => order.status === "livree");
  const holding = mine.filter((order) => order.status === "dispatch" || order.status === "en_livraison");
  const returns = mine.filter(
    (order) => order.status === "retour" && (order.returnStatus === "en_transit" || order.returnStatus === "refuse")
  );
  const cod = delivered.reduce((sum, order) => sum + codOf(order), 0);
  const bonuses = courier.kind === "interne" ? delivered.length * courier.bonusPerParcel : 0;
  const commission = courier.kind === "societe" ? Math.round((cod * courier.codCommissionPct) / 100) : 0;
  const settled = db.settlements.filter((row) => row.courierId === courier.id).reduce((sum, row) => sum + row.amount, 0);
  return {
    courierId: courier.id,
    cod,
    bonuses,
    commission,
    settled,
    toRemit: cod - bonuses - commission - settled,
    deliveredCount: delivered.length,
    holdingCount: holding.length,
    holdingCod: holding.reduce((sum, order) => sum + codOf(order), 0),
    returnsOpen: returns.length
  };
}
