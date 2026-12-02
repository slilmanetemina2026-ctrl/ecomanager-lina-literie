export type Role = "admin" | "confirmateur" | "preparateur" | "livreur";
export type Locale = "fr" | "ar";
export type DeliveryMode = "domicile" | "stop_desk";
export type CarrierKind = "interne" | "societe";
export type OrderSource = "manuel" | "webhook";

export type OrderStatus =
  | "nouvelle"
  | "confirmation"
  | "preparation"
  | "dispatch"
  | "en_livraison"
  | "livree"
  | "retour"
  | "annulee";

export type ConfirmationStatus =
  | "en_attente"
  | "tentative_1"
  | "tentative_2"
  | "tentative_3"
  | "reporte"
  | "confirmee"
  | "annulee";

export type PreparationStatus = "a_preparer" | "emballage" | "prete";
export type DeliveryStatus = "en_tournee" | "client_contacte" | "reporte_livreur" | "echange";
export type ReturnStatus = "refuse" | "en_transit" | "recu_bon" | "recu_endommage";

export type CancelReason =
  | "hors_zone"
  | "trop_cher"
  | "double_commande"
  | "ne_repond_pas"
  | "change_avis";

export type ReturnReason =
  | "injoignable"
  | "refus"
  | "adresse"
  | "non_conforme"
  | "erreur_commande";

export type StockPhase = "none" | "reserved" | "deducted" | "reintegrated" | "quarantine";
export type MovementType = "reserve" | "release" | "deduct" | "reintegrate" | "quarantine" | "adjust";
export type SyncStatus = "none" | "queued" | "sent" | "error";

export interface Shop {
  name: string;
  nameAr: string;
  phone: string;
  address: string;
  wilayaCode: string;
  nif: string;
  rc: string;
  webhookSecret: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  phone: string;
  active: boolean;
  courierId: string | null;
  passwordHash: string;
  passwordSalt: string;
}

export interface Actor {
  id: string;
  name: string;
  role: Role;
  courierId: string | null;
}

export interface Variant {
  id: string;
  sku: string;
  nameFr: string;
  nameAr: string;
  price: number;
  cost: number;
  stockPhysical: number;
  stockReserved: number;
  stockQuarantine: number;
  active: boolean;
}

export interface Product {
  id: string;
  nameFr: string;
  nameAr: string;
  category: string;
  active: boolean;
  variants: Variant[];
}

export interface Tariff {
  wilayaCode: string;
  domicile: number;
  stopDesk: number;
  returnFee: number;
}

export interface Courier {
  id: string;
  kind: CarrierKind;
  name: string;
  phone1: string;
  phone2: string;
  vehicle: string;
  plate: string;
  zones: string[];
  salaryFixed: number;
  bonusPerParcel: number;
  codCommissionPct: number;
  apiId: string;
  apiToken: string;
  apiBaseUrl: string;
  active: boolean;
  userId: string | null;
  color: string;
  tariffs: Tariff[];
}

export interface OrderItem {
  id: string;
  variantId: string;
  sku: string;
  nameFr: string;
  nameAr: string;
  qty: number;
  unitPrice: number;
  unitCost: number;
  scannedQty: number;
}

export interface Order {
  id: string;
  reference: string;
  source: OrderSource;
  createdAt: string;
  updatedAt: string;
  customerName: string;
  phone1: string;
  phone2: string;
  wilayaCode: string;
  communeName: string;
  address: string;
  deliveryMode: DeliveryMode;
  items: OrderItem[];
  discount: number;
  shippingFee: number;
  status: OrderStatus;
  confirmationStatus: ConfirmationStatus | null;
  preparationStatus: PreparationStatus | null;
  deliveryStatus: DeliveryStatus | null;
  returnStatus: ReturnStatus | null;
  cancelReason: CancelReason | null;
  returnReason: ReturnReason | null;
  callbackAt: string | null;
  note: string;
  courierId: string | null;
  dispatchedAt: string | null;
  deliveredAt: string | null;
  manifestId: string | null;
  stockPhase: StockPhase;
  reservedSnapshot: Record<string, number>;
  codCollected: boolean;
  syncStatus: SyncStatus;
  syncPayload: Record<string, unknown> | null;
  syncError: string | null;
  tracking: string | null;
  exportedAt: string | null;
}

export interface HistoryEvent {
  id: string;
  orderId: string;
  at: string;
  userId: string;
  userName: string;
  role: Role;
  fromStatus: string;
  toStatus: string;
  note: string;
}

export interface StockMovement {
  id: string;
  at: string;
  variantId: string;
  sku: string;
  orderId: string | null;
  type: MovementType;
  qty: number;
  physicalAfter: number;
  reservedAfter: number;
  quarantineAfter: number;
  userId: string;
  note: string;
}

export interface Settlement {
  id: string;
  courierId: string;
  at: string;
  amount: number;
  note: string;
  validatedBy: string;
  validatedByName: string;
}

export interface Manifest {
  id: string;
  reference: string;
  at: string;
  courierId: string;
  preparerId: string;
  preparerName: string;
  orderIds: string[];
}

export interface DB {
  version: number;
  shop: Shop;
  users: User[];
  products: Product[];
  couriers: Courier[];
  tariffs: Tariff[];
  orders: Order[];
  history: HistoryEvent[];
  movements: StockMovement[];
  settlements: Settlement[];
  manifests: Manifest[];
  seq: { order: Record<string, number>; manifest: Record<string, number> };
}

export interface Wilaya {
  code: string;
  name: string;
  nameAr: string;
}

export interface Commune {
  wilayaCode: string;
  name: string;
  nameAr: string;
}

export interface OrderView extends Order {
  cod: number;
  stockAlert: string | null;
}

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  phone: string;
  active: boolean;
  courierId: string | null;
}

export interface CourierAccount {
  courierId: string;
  cod: number;
  bonuses: number;
  commission: number;
  settled: number;
  toRemit: number;
  deliveredCount: number;
  holdingCount: number;
  holdingCod: number;
  returnsOpen: number;
}

export interface Kpis {
  pipeline: { key: string; count: number }[];
  lowStock: { sku: string; nameFr: string; nameAr: string; available: number; physical: number }[];
  toConfirm: number;
  toPack: number;
  ready: number;
  inDelivery: number;
  returnsOpen: number;
  deliveredToday: number;
  finance: null | {
    codInTransit: number;
    codToRemit: number;
    revenueToday: number;
    marginToday: number;
    revenueMonth: number;
    marginMonth: number;
    confirmationRate: number;
    byWilaya: { code: string; cod: number; count: number }[];
  };
}

export interface ViewState {
  me: SessionUser;
  shop: Shop;
  wilayas: Wilaya[];
  communes: Commune[];
  products: Product[];
  orders: OrderView[];
  couriers: Courier[];
  settlements: Settlement[];
  tariffs: Tariff[];
  team: SessionUser[];
  history: HistoryEvent[];
  movements: StockMovement[];
  manifests: Manifest[];
  accounts: CourierAccount[];
  kpis: Kpis;
}

export type Action =
  | {
      type: "create_order";
      id?: string;
      source?: OrderSource;
      customerName: string;
      phone1: string;
      phone2?: string;
      wilayaCode: string;
      communeName: string;
      address: string;
      deliveryMode: DeliveryMode;
      items: { variantId?: string; sku?: string; qty: number }[];
      discount?: number;
      shippingFee?: number;
      note?: string;
    }
  | {
      type: "update_customer";
      orderId: string;
      customerName: string;
      phone1: string;
      phone2?: string;
      wilayaCode: string;
      communeName: string;
      address: string;
      deliveryMode: DeliveryMode;
      shippingFee: number;
      note?: string;
    }
  | {
      type: "set_items";
      orderId: string;
      items: { variantId?: string; sku?: string; qty: number }[];
      discount: number;
      shippingFee: number;
    }
  | {
      type: "set_confirmation";
      orderId: string;
      result: ConfirmationStatus;
      reason?: CancelReason;
      callbackAt?: string;
      note?: string;
    }
  | { type: "prepare"; orderId: string; step: PreparationStatus; force?: boolean }
  | { type: "scan_item"; orderId: string; code: string }
  | { type: "dispatch"; orderIds: string[]; courierId: string }
  | {
      type: "delivery";
      orderId: string;
      result: "start" | "contact" | "reporte" | "echange" | "livree" | "retour";
      reason?: ReturnReason;
      note?: string;
    }
  | { type: "receive_return"; orderId: string; condition: "bon" | "endommage"; note?: string }
  | { type: "cancel_order"; orderId: string; reason: CancelReason; note?: string }
  | { type: "adjust_stock"; variantId: string; delta: number; note: string }
  | {
      type: "save_product";
      id?: string;
      nameFr: string;
      nameAr: string;
      category: string;
      active: boolean;
      variants: {
        id?: string;
        sku: string;
        nameFr: string;
        nameAr: string;
        price: number;
        cost: number;
        active: boolean;
        initialStock?: number;
      }[];
    }
  | {
      type: "save_courier";
      id?: string;
      kind: CarrierKind;
      name: string;
      phone1: string;
      phone2?: string;
      vehicle?: string;
      plate?: string;
      zones: string[];
      salaryFixed?: number;
      bonusPerParcel?: number;
      codCommissionPct?: number;
      apiId?: string;
      apiToken?: string;
      apiBaseUrl?: string;
      active: boolean;
      userId?: string | null;
      color?: string;
      tariffs?: Tariff[];
    }
  | { type: "save_carrier_tariffs"; courierId: string; tariffs: Tariff[] }
  | { type: "save_tariffs"; tariffs: Tariff[] }
  | { type: "save_shop"; shop: Shop }
  | {
      type: "save_user";
      id?: string;
      email: string;
      name: string;
      role: Role;
      phone?: string;
      active: boolean;
      courierId?: string | null;
      password?: string;
    }
  | { type: "settlement"; courierId: string; amount: number; note: string }
  | { type: "queue_sync"; orderId: string }
  | { type: "record_sync"; orderId: string; ok: boolean; tracking?: string; error?: string }
  | { type: "mark_exported"; orderIds: string[] }
  | { type: "reset_demo" };

export interface ApplyResult {
  orderId?: string;
  manifestId?: string;
  warning?: string;
  ready?: boolean;
  csv?: string;
}
