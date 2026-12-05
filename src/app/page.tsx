"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import jsQR from "jsqr";
import * as XLSX from "xlsx";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/lib/supabase";
import { ensureInitialData } from "@/lib/seed";
import { BrandLogo } from "@/components/BrandLogo";
import { ErpModals } from "@/components/ErpModals";
import {
  ShoppingBag,
  Truck,
  Package,
  Globe,
  Plus,
  Printer,
  Search,
  Languages,
  RefreshCw,
  Edit3,
  Trash2,
  PhoneCall,
  MessageCircle,
  Copy,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronRight,
  FileSpreadsheet,
  SlidersHorizontal,
  Gift,
  Download,
  Upload,
  QrCode,
  ScanLine,
  History,
  ArrowDownLeft,
  ArrowUpRight,
  Camera,
  Clock,
  Users,
  Lock,
  LogOut,
  DatabaseBackup,
  Radio,
  Award,
  Shuffle,
  Hand,
  ShieldCheck,
} from "lucide-react";

type Role = "admin" | "confirmateur" | "preparateur" | "livreur";
type Status = "nouvelle" | "confirmation" | "preparation" | "dispatch" | "en_livraison" | "livree" | "retour" | "annulee";

export interface OrderDraftItem {
  variant_id: string;
  quantity: number;
  item_type: "achat" | "cadeau";
  sku_query?: string;
}

function formatWA(phone: string) {
  const d = (phone || "").replace(/\D/g, "");
  return d.startsWith("0") && d.length === 10 ? `213${d.slice(1)}` : d;
}

function playScanBeep(type: "success" | "error") {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === "success") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(1040, ctx.currentTime);
      osc.frequency.setValueAtTime(1320, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.22);
    } else {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      gain.gain.setValueAtTime(0.22, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.35);
    }
  } catch {
    // Ignorer
  }
}

export default function EcoManagerProERP() {
  const { lang, setLang } = useI18n();

  const [staffList, setStaffList] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<{ id?: string; full_name: string; role: Role; pin_code: string } | null>(null);
  const [loginPin, setLoginPin] = useState("");
  const [loginError, setLoginError] = useState(false);
  const [showStaffModal, setShowStaffModal] = useState(false);

  const role: Role = currentUser?.role || "admin";

  const [activeTab, setActiveTab] = useState<"orders" | "couriers" | "stock" | "team" | "webhook">("orders");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [onlyMyOrders, setOnlyMyOrders] = useState<boolean>(false);
  const [showMobileFilters, setShowMobileFilters] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);
  const [realtimeLive, setRealtimeLive] = useState(false);
  const [bonusPerConfirm, setBonusPerConfirm] = useState<number>(50);
  const [bonusPerPrep, setBonusPerPrep] = useState<number>(40);

  const [globalSearch, setGlobalSearch] = useState("");
  const [colRef, setColRef] = useState("");
  const [colPhone, setColPhone] = useState("");
  const [colWilaya, setColWilaya] = useState("");
  const [colCommune, setColCommune] = useState("");
  const [colCourier, setColCourier] = useState("");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [filterDeliveryMode, setFilterDeliveryMode] = useState("");
  const [filterConfirmateur, setFilterConfirmateur] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);

  const [wilayas, setWilayas] = useState<any[]>([]);
  const [variants, setVariants] = useState<any[]>([]);
  const [couriers, setCouriers] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [settlements, setSettlements] = useState<any[]>([]);
  const [stockMovements, setStockMovements] = useState<any[]>([]);
  const [orderLogs, setOrderLogs] = useState<any[]>([]);
  const [selectedProductHistorySku, setSelectedProductHistorySku] = useState<string>("ALL");

  const [webhookSecret, setWebhookSecret] = useState("lina-literie-2026");
  const [webhookTestLoading, setWebhookTestLoading] = useState(false);

  const [scanInput, setScanInput] = useState("");
  const [scanFeedback, setScanFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [showNewModal, setShowNewModal] = useState(false);
  const [editingOrder, setEditingOrder] = useState<any | null>(null);
  const [dispatchTargets, setDispatchTargets] = useState<any[]>([]);
  const [selectedCourierId, setSelectedCourierId] = useState<string>("");
  const [printDoc, setPrintDoc] = useState<any | null>(null);

  const [showCourierModal, setShowCourierModal] = useState(false);
  const [editingCourier, setEditingCourier] = useState<any | null>(null);
  const [courierForm, setCourierForm] = useState({
    kind: "interne",
    name: "",
    phone: "",
    vehicle_info: "",
    bonus_per_delivery: 300,
    cod_commission_pct: 0,
  });

  const [showProductModal, setShowProductModal] = useState(false);
  const [editingVariant, setEditingVariant] = useState<any | null>(null);
  const [productForm, setProductForm] = useState({
    name_fr: "",
    name_ar: "",
    category: "Literie",
    sku: "",
    label_fr: "Standard",
    label_ar: "قياسي",
    cost_price: 0,
    sale_price: 0,
    stock_physical: 10,
    min_stock_alert: 3,
  });

  const [newForm, setNewForm] = useState({
    customer_name: "",
    customer_phone: "",
    wilaya_code: 16,
    commune: "",
    address: "",
    remarque: "",
    delivery_mode: "domicile",
    variant_id: "",
    quantity: 1,
    shipping_fee: 500,
    items: [] as OrderDraftItem[],
  });

  const currentActorLabel = useMemo(() => {
    if (!currentUser) return "Admin (Gérant)";
    const roleNames: Record<Role, string> = {
      admin: "Admin",
      confirmateur: "Confirmateur",
      preparateur: "Préparateur",
      livreur: "Livreur",
    };
    return `${currentUser.full_name} (${roleNames[currentUser.role] || currentUser.role})`;
  }, [currentUser]);

  const logStockMovement = async (params: {
    variant_id: string;
    sku: string;
    product_name: string;
    movement_type: "entree" | "sortie_qr" | "commande_expediee" | "retour_stock";
    quantity: number;
    stock_after: number;
    note?: string;
  }) => {
    await supabase.from("stock_movements").insert({
      ...params,
      actor_name: currentActorLabel,
    });
  };

  const logOrderAudit = async (params: {
    order_id: string;
    order_reference: string;
    action_label: string;
    from_status?: string;
    to_status?: string;
    details?: string;
  }) => {
    await supabase.from("order_audit_logs").insert({
      ...params,
      actor_role: currentActorLabel,
    });
  };

  const loadAll = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      await ensureInitialData();
      const [wRes, vRes, cRes, oRes, sRes, mRes, aRes, stRes] = await Promise.all([
        supabase.from("wilayas").select("*").order("code"),
        supabase.from("product_variants").select("*, products(id, name_fr, name_ar, category)").order("created_at", { ascending: false }),
        supabase.from("couriers").select("*").order("created_at"),
        supabase
          .from("orders")
          .select("*, wilayas(name_fr, name_ar), couriers(name, phone, kind), order_items(*, product_variants(sku, label_fr, sale_price, products(name_fr, name_ar)))")
          .order("created_at", { ascending: false }),
        supabase.from("courier_settlements").select("*"),
        supabase.from("stock_movements").select("*").order("created_at", { ascending: false }).limit(300),
        supabase.from("order_audit_logs").select("*").order("created_at", { ascending: false }).limit(500),
        supabase.from("staff_members").select("*").eq("is_active", true).order("created_at"),
      ]);

      if (wRes.data) setWilayas(wRes.data);
      if (vRes.data) {
        setVariants(vRes.data);
        if (vRes.data[0] && newForm.items.length === 0) {
          setNewForm((f) => ({
            ...f,
            variant_id: vRes.data[0].id,
            items: [{ variant_id: vRes.data[0].id, sku_query: vRes.data[0].sku, quantity: 1, item_type: "achat" }],
          }));
        }
      }
      if (cRes.data) {
        setCouriers(cRes.data);
        if (cRes.data[0] && !selectedCourierId) setSelectedCourierId(cRes.data[0].id);
      }
      if (oRes.data) setOrders(oRes.data);
      if (sRes.data) setSettlements(sRes.data);
      if (mRes.data) setStockMovements(mRes.data);
      if (aRes.data) setOrderLogs(aRes.data);
      if (stRes.data) setStaffList(stRes.data);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [newForm.items.length, selectedCourierId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    const channel = supabase
      .channel("ecomanager-realtime-sync")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => loadAll(true))
      .on("postgres_changes", { event: "*", schema: "public", table: "product_variants" }, () => loadAll(true))
      .on("postgres_changes", { event: "*", schema: "public", table: "stock_movements" }, () => loadAll(true))
      .on("postgres_changes", { event: "*", schema: "public", table: "order_audit_logs" }, () => loadAll(true))
      .subscribe((status) => {
        setRealtimeLive(status === "SUBSCRIBED");
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadAll]);

  const handlePinLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = loginPin.trim();
    const matched = staffList.find((s) => String(s.pin_code) === clean);

    if (matched) {
      playScanBeep("success");
      setCurrentUser(matched);
      setOnlyMyOrders(matched.role === "confirmateur");
      setLoginPin("");
      setLoginError(false);
      setActiveTab("orders");
      return;
    }

    const fallbackMap: Record<string, { full_name: string; role: Role; pin_code: string }> = {
      "0000": { full_name: "Admin (Gérant)", role: "admin", pin_code: "0000" },
      "1111": { full_name: "Confirmateur 1", role: "confirmateur", pin_code: "1111" },
      "2222": { full_name: "Préparateur 1", role: "preparateur", pin_code: "2222" },
      "3333": { full_name: "Livreur 1", role: "livreur", pin_code: "3333" },
    };

    if (fallbackMap[clean]) {
      playScanBeep("success");
      setCurrentUser(fallbackMap[clean]);
      setOnlyMyOrders(fallbackMap[clean].role === "confirmateur");
      setLoginPin("");
      setLoginError(false);
      setActiveTab("orders");
    } else {
      playScanBeep("error");
      setLoginError(true);
    }
  };

  const distributeOrdersToConfirmateurs = async () => {
    const confirmateurs = staffList.filter((s) => s.role === "confirmateur");
    if (confirmateurs.length === 0) {
      return alert("Aucun confirmateur actif dans Équipe & PIN. Ajoutez d'abord vos confirmateurs.");
    }

    const unassigned = orders.filter(
      (o) => ["nouvelle", "confirmation"].includes(o.status) && !o.assigned_confirmateur
    );
    if (unassigned.length === 0) {
      return alert("Toutes les nouvelles commandes sont déjà attribuées à un confirmateur.");
    }

    for (let i = 0; i < unassigned.length; i++) {
      const ord = unassigned[i];
      const assignee = confirmateurs[i % confirmateurs.length];
      await supabase
        .from("orders")
        .update({
          assigned_confirmateur: assignee.full_name,
          sub_status: `Attribuée à ${assignee.full_name}`,
        })
        .eq("id", ord.id);

      await logOrderAudit({
        order_id: ord.id,
        order_reference: ord.reference,
        action_label: "Attribution automatique (Anti-doublon)",
        from_status: ord.status,
        to_status: ord.status,
        details: `Assignée à ${assignee.full_name}`,
      });
    }

    playScanBeep("success");
    await loadAll(true);
    alert(`${unassigned.length} commande(s) répartie(s) équitablement entre ${confirmateurs.length} confirmateur(s).`);
  };

  const claimOrderForMe = async (order: any) => {
    if (!currentUser) return;
    if (order.assigned_confirmateur && order.assigned_confirmateur !== currentUser.full_name && role !== "admin") {
      playScanBeep("error");
      return alert(`Attention : cette commande est déjà prise en charge par ${order.assigned_confirmateur} !`);
    }

    const { error } = await supabase
      .from("orders")
      .update({
        assigned_confirmateur: currentUser.full_name,
        status: order.status === "nouvelle" ? "confirmation" : order.status,
        sub_status: `En appel par ${currentUser.full_name}`,
      })
      .eq("id", order.id);

    if (!error) {
      playScanBeep("success");
      await logOrderAudit({
        order_id: order.id,
        order_reference: order.reference,
        action_label: "Prise en charge appel (Verrouillage)",
        from_status: order.status,
        to_status: "confirmation",
        details: `Verrouillée par ${currentUser.full_name}`,
      });
      await loadAll(true);
    }
  };

  const handleCreateStaff = async (newStaff: { full_name: string; role: string; pin_code: string }) => {
    const { error } = await supabase.from("staff_members").insert(newStaff);
    if (error) return alert("Erreur (code PIN déjà utilisé ?) : " + error.message);
    await loadAll(true);
  };

  const handleDeleteStaff = async (st: any) => {
    if (!confirm(`Supprimer le compte de "${st.full_name}" ?`)) return;
    await supabase.from("staff_members").delete().eq("id", st.id);
    await loadAll(true);
  };

  const exportFullBackupJSON = () => {
    const backup = {
      exported_at: new Date().toISOString(),
      exported_by: currentActorLabel,
      wilayas,
      products_variants: variants,
      couriers,
      orders,
      stock_movements: stockMovements,
      order_audit_logs: orderLogs,
      staff_members: staffList,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `sauvegarde-complete-ecomanager-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    playScanBeep("success");
  };

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const startPhoneCameraScan = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        alert("La caméra nécessite une connexion HTTPS (ouvre l'adresse Vercel sur ton téléphone).");
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);

      setTimeout(() => {
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        video.setAttribute("playsinline", "true");
        video.play().catch(() => {});

        const scanInterval = setInterval(async () => {
          if (!videoRef.current || !streamRef.current) {
            clearInterval(scanInterval);
            return;
          }
          const v = videoRef.current;
          if (v.readyState !== v.HAVE_ENOUGH_DATA) return;

          const canvas = canvasRef.current;
          if (!canvas) return;
          canvas.width = v.videoWidth;
          canvas.height = v.videoHeight;
          const ctx = canvas.getContext("2d");
          if (!ctx) return;

          ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const qrCode = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: "dontInvert",
          });

          if (qrCode && qrCode.data) {
            clearInterval(scanInterval);
            stopCamera();
            await processStockOutCode(qrCode.data);
          }
        }, 300);
      }, 250);
    } catch {
      playScanBeep("error");
      alert("Accès caméra refusé ou indisponible sur cet appareil.");
    }
  };

  const processStockOutCode = async (rawCode: string) => {
    const raw = rawCode.trim();
    if (!raw) return;

    let extractedSku = raw.toUpperCase();
    let scannedDate = "";
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.sku) extractedSku = String(parsed.sku).toUpperCase();
      if (parsed?.date) scannedDate = String(parsed.date);
    } catch {
      // SKU brut
    }

    const target = variants.find((v) => String(v.sku || "").toUpperCase() === extractedSku);
    if (!target) {
      playScanBeep("error");
      setScanFeedback({ ok: false, msg: `Code inconnu : "${extractedSku}". Aucun produit trouvé.` });
      setScanInput("");
      return;
    }

    const currentStock = Number(target.stock_physical || 0);
    if (currentStock <= 0) {
      playScanBeep("error");
      setScanFeedback({ ok: false, msg: `Stock déjà à 0 pour ${target.products?.name_fr} (${target.sku}) !` });
      setScanInput("");
      return;
    }

    const nextStock = currentStock - 1;
    const { error } = await supabase
      .from("product_variants")
      .update({ stock_physical: nextStock })
      .eq("id", target.id);

    setScanInput("");
    if (error) {
      playScanBeep("error");
      setScanFeedback({ ok: false, msg: `Erreur base de données : ${error.message}` });
      return;
    }

    playScanBeep("success");

    await logStockMovement({
      variant_id: target.id,
      sku: target.sku,
      product_name: `${target.products?.name_fr || "Produit"} (${target.label_fr || "Standard"})`,
      movement_type: "sortie_qr",
      quantity: 1,
      stock_after: nextStock,
      note: scannedDate ? `Sortie Scan QR (étiquette du ${scannedDate})` : "Sortie par Scan QR",
    });

    setScanFeedback({
      ok: true,
      msg: `BIP OK (-1) par ${currentActorLabel} : ${target.products?.name_fr} (${target.label_fr}) • Nouveau stock : ${nextStock}`,
    });
    await loadAll(true);
  };

  const handleScanStockOut = async (e: React.FormEvent) => {
    e.preventDefault();
    await processStockOutCode(scanInput);
  };

  const handleCreateCourier = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from("couriers").insert(courierForm);
    if (error) return alert("Erreur : " + error.message);
    setShowCourierModal(false);
    setCourierForm({ kind: "interne", name: "", phone: "", vehicle_info: "", bonus_per_delivery: 300, cod_commission_pct: 0 });
    await loadAll(true);
  };

  const handleUpdateCourier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCourier) return;
    const { error } = await supabase
      .from("couriers")
      .update({ kind: editingCourier.kind, name: editingCourier.name, phone: editingCourier.phone, vehicle_info: editingCourier.vehicle_info || "" })
      .eq("id", editingCourier.id);
    if (error) return alert("Erreur : " + error.message);
    setEditingCourier(null);
    await loadAll(true);
  };

  const handleDeleteCourier = async (courier: any) => {
    if (!confirm(`Supprimer "${courier.name}" ?`)) return;
    const { error } = await supabase.from("couriers").delete().eq("id", courier.id);
    if (error) return alert("Impossible de supprimer ce livreur (commandes liées).");
    await loadAll(true);
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data: prod, error: prodErr } = await supabase
      .from("products")
      .insert({ name_fr: productForm.name_fr, name_ar: productForm.name_ar || productForm.name_fr, category: "Literie" })
      .select()
      .single();
    if (prodErr || !prod) return alert("Erreur : " + prodErr?.message);

    const generatedSku = (productForm.sku.trim() || `LINA-${Math.floor(1000 + Math.random() * 9000)}`).toUpperCase();
    const qtyInit = Number(productForm.stock_physical) || 0;
    const { data: createdVar, error: varErr } = await supabase
      .from("product_variants")
      .insert({
        product_id: prod.id,
        sku: generatedSku,
        label_fr: productForm.label_fr || "Standard",
        label_ar: productForm.label_ar || productForm.label_fr || "قياسي",
        cost_price: Number(productForm.cost_price),
        sale_price: Number(productForm.sale_price),
        stock_physical: qtyInit,
        min_stock_alert: Number(productForm.min_stock_alert),
      })
      .select()
      .single();
    if (varErr) return alert("Erreur : " + varErr.message);

    if (qtyInit > 0 && createdVar) {
      await logStockMovement({
        variant_id: createdVar.id,
        sku: generatedSku,
        product_name: `${productForm.name_fr} (${productForm.label_fr || "Standard"})`,
        movement_type: "entree",
        quantity: qtyInit,
        stock_after: qtyInit,
        note: "Stock initial création produit",
      });
    }

    setShowProductModal(false);
    setProductForm({ name_fr: "", name_ar: "", category: "Literie", sku: "", label_fr: "Standard", label_ar: "قياسي", cost_price: 0, sale_price: 0, stock_physical: 10, min_stock_alert: 3 });
    await loadAll(true);

    if (qtyInit > 0) {
      const todayStr = new Date().toLocaleDateString("fr-DZ");
      const qrItems = Array.from({ length: qtyInit }, () => ({
        sku: generatedSku,
        productName: productForm.name_fr,
        variantLabel: productForm.label_fr || "Standard",
        dateInjection: todayStr,
      }));
      setPrintDoc({ type: "product_qr", items: qrItems });
    }
  };

  const handleUpdateVariant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVariant) return;
    await supabase.from("products").update({ name_fr: editingVariant.products.name_fr }).eq("id", editingVariant.products.id);
    const { error } = await supabase
      .from("product_variants")
      .update({ sku: editingVariant.sku, label_fr: editingVariant.label_fr, cost_price: Number(editingVariant.cost_price), sale_price: Number(editingVariant.sale_price), stock_physical: Number(editingVariant.stock_physical) })
      .eq("id", editingVariant.id);
    if (error) return alert("Erreur : " + error.message);

    await logStockMovement({
      variant_id: editingVariant.id,
      sku: editingVariant.sku,
      product_name: `${editingVariant.products?.name_fr} (${editingVariant.label_fr})`,
      movement_type: "entree",
      quantity: 0,
      stock_after: Number(editingVariant.stock_physical),
      note: `Modification fiche (Prix vente: ${editingVariant.sale_price} DZD, Stock: ${editingVariant.stock_physical})`,
    });

    setEditingVariant(null);
    await loadAll(true);
  };

  const handleDeleteVariant = async (variant: any) => {
    if (!confirm(`Supprimer "${variant.products?.name_fr}" ?`)) return;
    const { error } = await supabase.from("product_variants").delete().eq("id", variant.id);
    if (error) return alert("Produit déjà utilisé dans des commandes.");
    await loadAll(true);
  };

  const createOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const activeItems: OrderDraftItem[] =
      newForm.items && newForm.items.length > 0
        ? newForm.items
        : newForm.variant_id
        ? [{ variant_id: newForm.variant_id, quantity: newForm.quantity, item_type: "achat" }]
        : [];

    if (activeItems.length === 0) return alert("Veuillez ajouter au moins un produit.");

    let subtotal = 0;
    const rowsToInsert: any[] = [];
    const summaryLabels: string[] = [];

    for (const item of activeItems) {
      const variant = variants.find((v) => v.id === item.variant_id);
      if (!variant) continue;
      const qty = Math.max(1, Number(item.quantity) || 1);
      const isGift = item.item_type === "cadeau";
      const unitPrice = isGift ? 0 : Number(variant.sale_price || 0);
      subtotal += unitPrice * qty;
      summaryLabels.push(`${qty}x [${variant.sku}] ${variant.products?.name_fr}${isGift ? " [Cadeau]" : ""}`);
      rowsToInsert.push({
        variant_id: variant.id,
        quantity: qty,
        unit_price: unitPrice,
        unit_cost: Number(variant.cost_price || 0),
        item_type: isGift ? "cadeau" : "achat",
      });
    }

    const { data: order, error } = await supabase
      .from("orders")
      .insert({
        customer_name: newForm.customer_name,
        customer_phone: newForm.customer_phone,
        wilaya_code: Number(newForm.wilaya_code),
        commune: newForm.commune,
        address: newForm.address,
        remarque: newForm.remarque || null,
        delivery_mode: newForm.delivery_mode,
        subtotal_amount: subtotal,
        shipping_fee: Number(newForm.shipping_fee),
        status: role === "preparateur" ? "preparation" : "nouvelle",
        assigned_confirmateur: role === "confirmateur" ? currentUser?.full_name : null,
        sub_status: `Créée par ${currentUser?.full_name || "Admin"}`,
      })
      .select()
      .single();
    if (error || !order) return alert("Erreur : " + error?.message);

    await supabase.from("order_items").insert(rowsToInsert.map((r) => ({ ...r, order_id: order.id })));

    await logOrderAudit({
      order_id: order.id,
      order_reference: order.reference,
      action_label: "Création de la commande",
      to_status: role === "preparateur" ? "preparation" : "nouvelle",
      details: `Client: ${newForm.customer_name} • Articles: ${summaryLabels.join(", ")} • Total: ${subtotal + Number(newForm.shipping_fee)} DZD`,
    });

    setShowNewModal(false);
    setNewForm({
      ...newForm,
      customer_name: "",
      customer_phone: "",
      commune: "",
      address: "",
      remarque: "",
      quantity: 1,
      items: variants[0] ? [{ variant_id: variants[0].id, sku_query: variants[0].sku, quantity: 1, item_type: "achat" }] : [],
    });
    await loadAll(true);
  };

  const handleUpdateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;

    let subtotal = Number(editingOrder.subtotal_amount || 0);
    if (Array.isArray(editingOrder.order_items) && editingOrder.order_items.length > 0) {
      subtotal = 0;
      await supabase.from("order_items").delete().eq("order_id", editingOrder.id);
      const updatedRows: any[] = [];
      for (const item of editingOrder.order_items) {
        const variant = variants.find((v) => v.id === item.variant_id) || item.product_variants;
        const qty = Math.max(1, Number(item.quantity) || 1);
        const isGift = item.item_type === "cadeau" || Number(item.unit_price) === 0;
        const unitPrice = isGift ? 0 : Number(variant?.sale_price ?? item.unit_price ?? 0);
        subtotal += unitPrice * qty;
        updatedRows.push({
          order_id: editingOrder.id,
          variant_id: item.variant_id,
          quantity: qty,
          unit_price: unitPrice,
          unit_cost: Number(variant?.cost_price ?? item.unit_cost ?? 0),
          item_type: isGift ? "cadeau" : "achat",
        });
      }
      if (updatedRows.length > 0) {
        await supabase.from("order_items").insert(updatedRows);
      }
    }

    const { error } = await supabase
      .from("orders")
      .update({
        customer_name: editingOrder.customer_name,
        customer_phone: editingOrder.customer_phone,
        wilaya_code: Number(editingOrder.wilaya_code),
        commune: editingOrder.commune,
        address: editingOrder.address,
        remarque: editingOrder.remarque || null,
        delivery_mode: editingOrder.delivery_mode,
        subtotal_amount: subtotal,
        shipping_fee: Number(editingOrder.shipping_fee),
      })
      .eq("id", editingOrder.id);
    if (error) return alert("Erreur : " + error.message);

    await logOrderAudit({
      order_id: editingOrder.id,
      order_reference: editingOrder.reference,
      action_label: "Modification de la commande",
      from_status: editingOrder.status,
      to_status: editingOrder.status,
      details: `Mise à jour client / adresse / articles (Nouveau sous-total : ${subtotal.toLocaleString()} DZD)`,
    });

    setEditingOrder(null);
    await loadAll(true);
  };

  const handleDeleteOrder = async (order: any) => {
    if (!confirm(`Supprimer ${order.reference} ?`)) return;
    await supabase.from("order_items").delete().eq("order_id", order.id);
    await supabase.from("order_status_history").delete().eq("order_id", order.id);
    await supabase.from("orders").delete().eq("id", order.id);
    setSelectedIds((prev) => prev.filter((id) => id !== order.id));
    await loadAll(true);
  };

  const transitionMany = async (targets: any[], nextStatus: Status, subStatus: string, courierId?: string, reason?: string) => {
    const courierObj = courierId ? couriers.find((c) => c.id === courierId) : null;
    const stampedSubStatus = `${subStatus} • ${currentUser?.full_name || "Admin"}`;

    for (const order of targets) {
      const payload: any = { status: nextStatus, sub_status: stampedSubStatus };
      if (nextStatus === "preparation" && !order.assigned_confirmateur && currentUser) {
        payload.assigned_confirmateur = currentUser.full_name;
      }
      if (courierId) payload.courier_id = courierId;
      if (reason) payload.cancel_or_return_reason = reason;
      const { error } = await supabase.from("orders").update(payload).eq("id", order.id);
      if (error) {
        alert(`Erreur sur ${order.reference} : ${error.message}`);
        break;
      }

      await logOrderAudit({
        order_id: order.id,
        order_reference: order.reference,
        action_label: `Étape : ${order.status} → ${nextStatus}`,
        from_status: order.status,
        to_status: nextStatus,
        details: courierObj ? `Livreur : ${courierObj.name} (${subStatus})` : subStatus,
      });

      if ((nextStatus === "dispatch" || nextStatus === "en_livraison") && !order.is_stock_deducted) {
        for (const it of order.order_items || []) {
          const v = variants.find((x) => x.id === it.variant_id);
          if (v) {
            await logStockMovement({
              variant_id: v.id,
              sku: v.sku,
              product_name: `${v.products?.name_fr || "Article"} (${v.label_fr || "Standard"})`,
              movement_type: "commande_expediee",
              quantity: Number(it.quantity || 1),
              stock_after: Math.max(0, Number(v.stock_physical || 0) - Number(it.quantity || 1)),
              note: `Expédition commande ${order.reference} (${order.customer_name})`,
            });
          }
        }
      } else if (nextStatus === "retour" && subStatus === "retour_recu_bon_etat") {
        for (const it of order.order_items || []) {
          const v = variants.find((x) => x.id === it.variant_id);
          if (v) {
            await logStockMovement({
              variant_id: v.id,
              sku: v.sku,
              product_name: `${v.products?.name_fr || "Article"} (${v.label_fr || "Standard"})`,
              movement_type: "retour_stock",
              quantity: Number(it.quantity || 1),
              stock_after: Number(v.stock_physical || 0) + Number(it.quantity || 1),
              note: `Réintégration retour commande ${order.reference}`,
            });
          }
        }
      }
    }
    setSelectedIds([]);
    await loadAll(true);
  };

  const employeeStats = useMemo(() => {
    const members =
      staffList.length > 0
        ? staffList
        : [
            { id: "1", full_name: "Admin (Gérant)", role: "admin", pin_code: "0000" },
            { id: "2", full_name: "Confirmateur 1", role: "confirmateur", pin_code: "1111" },
            { id: "3", full_name: "Préparateur 1", role: "preparateur", pin_code: "2222" },
          ];

    return members.map((st) => {
      const name = st.full_name;
      const assignedToMe = orders.filter((o) => o.assigned_confirmateur === name);
      const confirmedByMe = orderLogs.filter(
        (l) => l.actor_role?.startsWith(name) && l.to_status === "preparation"
      ).length;
      const cancelledByMe = orderLogs.filter(
        (l) => l.actor_role?.startsWith(name) && l.to_status === "annulee"
      ).length;
      const preparedByMe = orderLogs.filter(
        (l) => l.actor_role?.startsWith(name) && (l.to_status === "dispatch" || l.to_status === "en_livraison")
      ).length;
      const qrScansByMe = stockMovements.filter(
        (m) => m.actor_name?.startsWith(name) && m.movement_type === "sortie_qr"
      ).length;

      const totalTreated = confirmedByMe + cancelledByMe;
      const confirmRate = totalTreated > 0 ? Math.round((confirmedByMe / totalTreated) * 100) : 0;
      const estimatedBonus = confirmedByMe * bonusPerConfirm + preparedByMe * bonusPerPrep;

      return {
        ...st,
        assignedCount: assignedToMe.length,
        confirmedCount: confirmedByMe,
        cancelledCount: cancelledByMe,
        confirmRate,
        preparedCount: preparedByMe,
        qrScansCount: qrScansByMe,
        estimatedBonus,
      };
    });
  }, [staffList, orders, orderLogs, stockMovements, bonusPerConfirm, bonusPerPrep]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: orders.length, nouvelle: 0, confirmation: 0, preparation: 0, dispatch: 0, en_livraison: 0, livree: 0, retour: 0, annulee: 0 };
    let revenue = 0;
    for (const o of orders) {
      if (map[o.status] !== undefined) map[o.status]++;
      if (o.status === "livree") revenue += Number(o.total_cod || 0);
    }
    return { ...map, revenue } as Record<string, number>;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (role === "confirmateur") {
        if (!["nouvelle", "confirmation"].includes(o.status)) return false;
        if (onlyMyOrders && currentUser) {
          if (o.assigned_confirmateur && o.assigned_confirmateur !== currentUser.full_name) return false;
        }
      }
      if (role === "preparateur" && !["preparation", "dispatch", "retour"].includes(o.status)) return false;
      if (role === "livreur" && !["dispatch", "en_livraison", "livree", "retour"].includes(o.status)) return false;
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (colRef && !o.reference?.toLowerCase().includes(colRef.toLowerCase())) return false;
      if (colPhone && !o.customer_phone?.includes(colPhone)) return false;
      if (colWilaya && String(o.wilaya_code) !== colWilaya) return false;
      if (colCommune && !o.commune?.toLowerCase().includes(colCommune.toLowerCase())) return false;
      if (colCourier && o.courier_id !== colCourier) return false;
      if (filterDeliveryMode && o.delivery_mode !== filterDeliveryMode) return false;
      if (filterConfirmateur && o.assigned_confirmateur !== filterConfirmateur) return false;
      if (filterDateFrom && new Date(o.created_at).toISOString().slice(0, 10) < filterDateFrom) return false;
      if (filterDateTo && new Date(o.created_at).toISOString().slice(0, 10) > filterDateTo) return false;
      if (filterDeliveryMode && o.delivery_mode !== filterDeliveryMode) return false;
      if (filterConfirmateur && o.assigned_confirmateur !== filterConfirmateur) return false;
      if (filterDateFrom && new Date(o.created_at).toISOString().slice(0, 10) < filterDateFrom) return false;
      if (filterDateTo && new Date(o.created_at).toISOString().slice(0, 10) > filterDateTo) return false;
      if (globalSearch.trim()) {
        const q = globalSearch.toLowerCase();
        return o.reference?.toLowerCase().includes(q) || o.customer_name?.toLowerCase().includes(q) || o.customer_phone?.includes(q);
      }
      return true;
    });
  }, [orders, role, onlyMyOrders, currentUser, statusFilter, colRef, colPhone, colWilaya, colCommune, colCourier, globalSearch]);

  const displayedStockMovements = useMemo(() => {
    if (selectedProductHistorySku === "ALL") return stockMovements;
    return stockMovements.filter((m) => String(m.sku).toUpperCase() === selectedProductHistorySku.toUpperCase());
  }, [stockMovements, selectedProductHistorySku]);

  const exportCSV = () => {
    const rows = [
      ["Reference", "Client", "Telephone", "Wilaya", "Commune", "Articles & Cadeaux", "Total COD (DZD)", "Statut", "Confirmateur Attribue", "Derniere Action", "Livreur"],
      ...filteredOrders.map((o) => {
        const itemsSummary = (o.order_items || [])
          .map((it: any) => {
            const pName = it.product_variants?.products?.name_fr || "Article";
            const isGift = it.item_type === "cadeau" || Number(it.unit_price) === 0;
            return `${it.quantity}x ${pName}${isGift ? " [CADEAU]" : ""}`;
          })
          .join(" + ");
        return [o.reference, o.customer_name, o.customer_phone, o.wilayas?.name_fr || o.wilaya_code, o.commune, itemsSummary, o.total_cod, o.status, o.assigned_confirmateur || "-", o.sub_status, o.couriers?.name || "-"];
      }),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" }));
    a.download = `ecomanager-lina-literie.csv`;
    a.click();
  };

  const exportStockTemplateCSV = () => {
    const rows = [
      ["SKU", "Produit", "Variante", "Prix_Achat_DZD", "Prix_Vente_DZD", "Stock_Actuel", "Quantite_Entree_Jour"],
      ...variants.map((v) => [
        v.sku,
        v.products?.name_fr || "",
        v.label_fr || "Standard",
        Number(v.cost_price || 0),
        Number(v.sale_price || 0),
        Number(v.stock_physical || 0),
        0,
      ]),
    ];
    const csv = rows.map((r) => r.map((val) => `"${String(val ?? "").replace(/"/g, '""')}"`).join(";")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" }));
    a.download = `stock-tarifs-lina-literie-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  // Import Excel natif (.xlsx, .xls, .csv) compatible avec tous vos tableaux même décalés
  const handleImportStockCSV = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const matrix: any[][] = XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: "" });

      let headerRowIdx = -1;
      let startCol = 0;
      for (let r = 0; r < matrix.length; r++) {
        const idx = matrix[r].findIndex((cell) =>
          ["ref", "sku", "réf"].includes(String(cell || "").trim().toLowerCase())
        );
        if (idx !== -1) {
          headerRowIdx = r;
          startCol = idx;
          break;
        }
      }

      if (headerRowIdx === -1) {
        alert("Colonne 'Ref' ou 'SKU' introuvable dans le fichier Excel.");
        e.target.value = "";
        return;
      }

      const headers = matrix[headerRowIdx].slice(startCol).map((h) => String(h || "").trim().toLowerCase());
      const isCustomFormat = headers.some(
        (h) => h.includes("désignation") || h.includes("designation") || h.includes("p/vente")
      );

      let updatedCount = 0;
      let createdCount = 0;
      const todayStr = new Date().toLocaleDateString("fr-DZ");
      const qrLabelsToPrint: any[] = [];

      for (let i = headerRowIdx + 1; i < matrix.length; i++) {
        const row = matrix[i].slice(startCol);
        const rawSku = String(row[0] || "").trim().toUpperCase();
        if (!rawSku) continue;

        const existing = variants.find((v) => String(v.sku || "").trim().toUpperCase() === rawSku);

        if (isCustomFormat) {
          const prodName = String(row[1] || "").trim() || "Produit Lina Literie";
          const dimLabel = String(row[2] || "").trim() || "Standard";
          const saleRaw = String(row[3] ?? "").replace(/\s/g, "");
          const qtyRaw = String(row[4] ?? "").replace(/\s/g, "");
          const newSale = saleRaw !== "" && !isNaN(Number(saleRaw)) ? Number(saleRaw) : null;
          const qtyIn = qtyRaw !== "" && !isNaN(Number(qtyRaw)) ? Number(qtyRaw) : 0;

          if (existing) {
            const nextStock = Number(existing.stock_physical || 0) + (qtyIn > 0 ? qtyIn : 0);
            const nextSale = newSale !== null ? newSale : Number(existing.sale_price || 0);
            const { error } = await supabase
              .from("product_variants")
              .update({ sale_price: nextSale, stock_physical: nextStock })
              .eq("id", existing.id);

            if (!error) {
              updatedCount++;
              if (qtyIn > 0) {
                await logStockMovement({
                  variant_id: existing.id,
                  sku: existing.sku,
                  product_name: `${existing.products?.name_fr || prodName} (${existing.label_fr || dimLabel})`,
                  movement_type: "entree",
                  quantity: qtyIn,
                  stock_after: nextStock,
                  note: "Entrée stock via import Excel (.xlsx)",
                });
                for (let q = 0; q < qtyIn; q++) {
                  qrLabelsToPrint.push({
                    sku: existing.sku,
                    productName: prodName,
                    variantLabel: dimLabel,
                    dateInjection: todayStr,
                  });
                }
              }
            }
          } else {
            const { data: prod } = await supabase
              .from("products")
              .insert({ name_fr: prodName, name_ar: prodName, category: "Literie" })
              .select()
              .single();

            if (prod) {
              const initStock = qtyIn > 0 ? qtyIn : 0;
              const initSale = newSale !== null ? newSale : 0;
              const { data: createdVar } = await supabase
                .from("product_variants")
                .insert({
                  product_id: prod.id,
                  sku: rawSku,
                  label_fr: dimLabel,
                  label_ar: dimLabel,
                  cost_price: 0,
                  sale_price: initSale,
                  stock_physical: initStock,
                  min_stock_alert: 3,
                })
                .select()
                .single();

              if (createdVar) {
                createdCount++;
                if (initStock > 0) {
                  await logStockMovement({
                    variant_id: createdVar.id,
                    sku: rawSku,
                    product_name: `${prodName} (${dimLabel})`,
                    movement_type: "entree",
                    quantity: initStock,
                    stock_after: initStock,
                    note: "Création & entrée stock via Excel (.xlsx)",
                  });
                  for (let q = 0; q < initStock; q++) {
                    qrLabelsToPrint.push({
                      sku: rawSku,
                      productName: prodName,
                      variantLabel: dimLabel,
                      dateInjection: todayStr,
                    });
                  }
                }
              }
            }
          }
        } else if (existing) {
          const newCost = row[3] !== "" ? Number(String(row[3]).replace(/\s/g, "")) : Number(existing.cost_price || 0);
          const newSale = row[4] !== "" ? Number(String(row[4]).replace(/\s/g, "")) : Number(existing.sale_price || 0);
          const baseStock = row[5] !== "" ? Number(String(row[5]).replace(/\s/g, "")) : Number(existing.stock_physical || 0);
          const qtyIn = row[6] !== "" ? Number(String(row[6]).replace(/\s/g, "")) : 0;
          const finalStock = qtyIn > 0 ? Number(existing.stock_physical || 0) + qtyIn : baseStock;

          const { error } = await supabase
            .from("product_variants")
            .update({
              cost_price: isNaN(newCost) ? existing.cost_price : newCost,
              sale_price: isNaN(newSale) ? existing.sale_price : newSale,
              stock_physical: isNaN(finalStock) ? existing.stock_physical : finalStock,
            })
            .eq("id", existing.id);

          if (!error) {
            updatedCount++;
            if (qtyIn > 0) {
              await logStockMovement({
                variant_id: existing.id,
                sku: existing.sku,
                product_name: `${existing.products?.name_fr || "Produit"} (${existing.label_fr || "Standard"})`,
                movement_type: "entree",
                quantity: qtyIn,
                stock_after: finalStock,
                note: "Entrée stock via import Excel",
              });
              for (let q = 0; q < qtyIn; q++) {
                qrLabelsToPrint.push({
                  sku: existing.sku,
                  productName: existing.products?.name_fr || "Produit",
                  variantLabel: existing.label_fr || "",
                  dateInjection: todayStr,
                });
              }
            }
          }
        }
      }

      await loadAll(true);
      if (qrLabelsToPrint.length > 0) {
        playScanBeep("success");
        setPrintDoc({ type: "product_qr", items: qrLabelsToPrint });
      } else {
        playScanBeep("success");
        alert(`Importation Excel réussie : ${updatedCount} produit(s) mis à jour, ${createdCount} nouveau(x) produit(s) créé(s).`);
      }
    } catch (err: any) {
      playScanBeep("error");
      alert("Erreur lecture fichier Excel : " + (err?.message || "Format invalide"));
    } finally {
      e.target.value = "";
    }
  };

  const exportMovementsCSV = () => {
    const rows = [
      ["Date & Heure", "Operateur", "Mouvement", "SKU", "Produit", "Quantite", "Stock_Apres", "Note"],
      ...displayedStockMovements.map((m) => [
        new Date(m.created_at).toLocaleString("fr-DZ"),
        m.actor_name || "Admin",
        m.movement_type,
        m.sku,
        m.product_name,
        m.quantity,
        m.stock_after,
        m.note || "",
      ]),
    ];
    const csv = rows.map((r) => r.map((val) => `"${String(val ?? "").replace(/"/g, '""')}"`).join(";")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" }));
    a.download = `tracabilite-produit-${selectedProductHistorySku}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  const openSingleQrPrint = (v: any) => {
    const qtyStr = prompt(`Combien d'étiquettes QR imprimer pour "${v.products?.name_fr} — ${v.label_fr}" ?`, String(Math.max(1, Number(v.stock_physical || 1))));
    if (!qtyStr) return;
    const count = Math.max(1, Math.min(200, Number(qtyStr) || 1));
    const todayStr = new Date().toLocaleDateString("fr-DZ");
    const items = Array.from({ length: count }, () => ({
      sku: v.sku,
      productName: v.products?.name_fr || "Produit Lina Literie",
      variantLabel: v.label_fr || "",
      dateInjection: todayStr,
    }));
    setPrintDoc({ type: "product_qr", items });
  };

  const statusPill = (s: Status) => {
    const map: Record<Status, { label: string; cls: string }> = {
      nouvelle: { label: "Nouvelle", cls: "bg-sky-100 text-sky-800 border-sky-200" },
      confirmation: { label: "Confirmation", cls: "bg-amber-100 text-amber-800 border-amber-200" },
      preparation: { label: "Préparation", cls: "bg-purple-100 text-purple-800 border-purple-200" },
      dispatch: { label: "En dispatch", cls: "bg-indigo-100 text-indigo-800 border-indigo-200" },
      en_livraison: { label: "En livraison", cls: "bg-cyan-100 text-cyan-800 border-cyan-200" },
      livree: { label: "Livrée", cls: "bg-emerald-100 text-emerald-800 border-emerald-200" },
      retour: { label: "En retour", cls: "bg-rose-100 text-rose-800 border-rose-200" },
      annulee: { label: "Annulée", cls: "bg-slate-200 text-slate-700 border-slate-300" },
    };
    return map[s];
  };

  const selectedOrdersObjects = orders.filter((o) => selectedIds.includes(o.id));

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-[#0F3D3A] flex items-center justify-center p-4">
        <form onSubmit={handlePinLogin} className="bg-white rounded-2xl max-w-sm w-full p-7 shadow-2xl space-y-5 text-center">
          <div className="flex justify-center">
            <BrandLogo variant="dark" className="h-12 w-auto" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-slate-900">EcoManager • Lina Literie</h1>
            <p className="text-xs text-slate-500 mt-1">
              Saisissez votre <strong>Code PIN personnel</strong> pour démarrer votre session.
            </p>
          </div>

          <div className="relative">
            <Lock className="w-4 h-4 text-teal-700 absolute top-3.5 left-3.5" />
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              autoFocus
              required
              placeholder="••••"
              value={loginPin}
              onChange={(e) => {
                setLoginPin(e.target.value);
                setLoginError(false);
              }}
              className="w-full border-2 border-teal-700 rounded-xl py-2.5 px-4 text-center text-2xl font-mono tracking-[0.5em] focus:outline-none"
            />
          </div>

          {loginError && (
            <p className="text-xs font-bold text-rose-600 bg-rose-50 py-2 px-3 rounded-lg border border-rose-200">
              Code PIN inconnu. Vérifiez auprès de l&apos;administrateur.
            </p>
          )}

          <button
            type="submit"
            className="w-full bg-[#134E4A] hover:bg-teal-800 text-white py-3 rounded-xl text-sm font-bold shadow-md transition"
          >
            Accéder à EcoManager
          </button>

          <p className="text-[11px] text-slate-400">
            Codes initiaux : Admin <code>0000</code> • Confirmateur 1 <code>1111</code> • Préparateur 1 <code>2222</code>
          </p>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9] text-slate-800 pb-20 md:pb-0">
      <header className="no-print bg-[#134E4A] text-white h-13 md:h-14 px-2.5 md:px-4 flex items-center justify-between shadow-md z-20 sticky top-0">
        <div className="flex items-center gap-2">
          <BrandLogo variant="light" className="h-7 md:h-9 w-auto" />
          <div className="hidden sm:flex items-center gap-2 border-l border-teal-700 pl-3">
            <span className="font-extrabold tracking-wide text-sm uppercase">EcoManager</span>
            <span
              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1 border ${
                realtimeLive
                  ? "bg-emerald-400/20 text-emerald-200 border-emerald-400/30"
                  : "bg-amber-400/20 text-amber-200 border-amber-400/30"
              }`}
            >
              <Radio className="w-3 h-3" /> {realtimeLive ? "Live" : "..."}
            </span>
          </div>
        </div>

        {role === "admin" && (
          <div className="hidden xl:flex items-center gap-5 text-xs bg-teal-950/50 px-4 py-1.5 rounded-lg border border-teal-700/60">
            <div><span className="text-teal-300">CA Livré : </span><strong className="text-emerald-300 text-sm">{counts.revenue.toLocaleString()} DZD</strong></div>
            <div className="h-3.5 w-px bg-teal-700" />
            <div><span className="text-teal-300">En tournée : </span><strong className="text-white">{counts.dispatch + counts.en_livraison}</strong></div>
            <div className="h-3.5 w-px bg-teal-700" />
            <div><span className="text-teal-300">Retours : </span><strong className="text-rose-300">{counts.retour}</strong></div>
          </div>
        )}

        <div className="flex items-center gap-1.5 md:gap-2">
          <button onClick={() => loadAll()} className="p-1.5 bg-teal-800/80 hover:bg-teal-700 rounded-md border border-teal-600/50" title="Actualiser">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-emerald-300" : ""}`} />
          </button>

          {role === "admin" && (
            <>
              <button
                onClick={exportFullBackupJSON}
                className="hidden lg:flex items-center gap-1 bg-teal-800/90 hover:bg-teal-700 text-emerald-200 border border-teal-600 px-2.5 py-1 rounded-md text-xs font-semibold"
              >
                <DatabaseBackup className="w-3.5 h-3.5" /> Sauvegarde
              </button>

              <button
                onClick={() => setShowStaffModal(true)}
                className="flex items-center gap-1 bg-teal-800/90 hover:bg-teal-700 text-white border border-teal-600 px-2 py-1 rounded-md text-xs font-semibold"
                title="Équipe & PIN"
              >
                <Users className="w-3.5 h-3.5 text-emerald-300" />
                <span className="hidden md:inline">Équipe & PIN</span>
              </button>
            </>
          )}

          <div className="flex items-center gap-1 bg-teal-950/90 px-2 py-1 rounded-md border border-teal-700 text-[11px] md:text-xs">
            <span className="font-bold text-emerald-300 truncate max-w-[85px] sm:max-w-[140px]">{currentUser.full_name}</span>
            <button
              onClick={() => setCurrentUser(null)}
              className="text-rose-300 hover:text-white"
              title="Verrouiller / Changer d'employé"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>

          <button onClick={() => setLang(lang === "fr" ? "ar" : "fr")} className="flex items-center gap-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-2 py-1 rounded-md text-[11px] md:text-xs">
            <Languages className="w-3.5 h-3.5" /> {lang === "fr" ? "AR" : "FR"}
          </button>
        </div>
      </header>

      <div className="no-print flex-1 flex">
        <aside className="hidden md:flex w-52 bg-white border-r border-slate-200 flex-col justify-between py-3 shrink-0">
          <nav className="space-y-1 px-2">
            <button onClick={() => setActiveTab("orders")} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold ${activeTab === "orders" ? "bg-teal-50 text-teal-800 border border-teal-200" : "text-slate-600 hover:bg-slate-100"}`}>
              <ShoppingBag className="w-4 h-4 shrink-0 text-teal-700" />
              <span className="truncate">Commandes</span>
              <span className="ml-auto bg-slate-200 text-slate-700 text-[10px] px-1.5 py-0.5 rounded-full">{counts.all}</span>
            </button>

            {(role === "admin" || role === "preparateur") && (
              <>
                <button onClick={() => setActiveTab("couriers")} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold ${activeTab === "couriers" ? "bg-teal-50 text-teal-800 border border-teal-200" : "text-slate-600 hover:bg-slate-100"}`}>
                  <Truck className="w-4 h-4 shrink-0 text-indigo-600" />
                  <span className="truncate">Livreurs & COD</span>
                  <span className="ml-auto bg-slate-200 text-slate-700 text-[10px] px-1.5 py-0.5 rounded-full">{couriers.length}</span>
                </button>
                <button onClick={() => setActiveTab("stock")} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold ${activeTab === "stock" ? "bg-teal-50 text-teal-800 border border-teal-200" : "text-slate-600 hover:bg-slate-100"}`}>
                  <Package className="w-4 h-4 shrink-0 text-amber-600" />
                  <span className="truncate">Produits & Stock</span>
                  <span className="ml-auto bg-slate-200 text-slate-700 text-[10px] px-1.5 py-0.5 rounded-full">{variants.length}</span>
                </button>
              </>
            )}

            {role === "admin" && (
              <>
                <button onClick={() => setActiveTab("team")} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold ${activeTab === "team" ? "bg-teal-50 text-teal-800 border border-teal-200" : "text-slate-600 hover:bg-slate-100"}`}>
                  <Award className="w-4 h-4 shrink-0 text-purple-600" />
                  <span className="truncate">Équipe & Primes</span>
                  <span className="ml-auto bg-slate-200 text-slate-700 text-[10px] px-1.5 py-0.5 rounded-full">{employeeStats.length}</span>
                </button>
                <button onClick={() => setActiveTab("webhook")} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold ${activeTab === "webhook" ? "bg-teal-50 text-teal-800 border border-teal-200" : "text-slate-600 hover:bg-slate-100"}`}>
                  <Globe className="w-4 h-4 shrink-0 text-emerald-600" />
                  <span className="truncate">Site Web & API</span>
                </button>
              </>
            )}
          </nav>
          <div className="px-4 py-2 border-t border-slate-100 text-[11px] text-slate-400">Lina Literie • Ain Naadja</div>
        </aside>

        <main className="flex-1 min-w-0 flex flex-col">
          {activeTab === "orders" && (
            <>
              <div className="bg-white border-b border-slate-200 px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {(role === "admin" || role === "confirmateur" || role === "preparateur") && (
                  <button
                    onClick={() => {
                      if (variants[0] && newForm.items.length === 0) {
                        setNewForm((f) => ({ ...f, items: [{ variant_id: variants[0].id, sku_query: variants[0].sku, quantity: 1, item_type: "achat" }] }));
                      }
                      setShowNewModal(true);
                    }}
                    className="bg-[#134E4A] hover:bg-teal-800 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" /> Ajouter
                  </button>
                )}

                {[
                  { key: "all", label: "Toutes", count: counts.all },
                  { key: "nouvelle", label: "Nouvelles", count: counts.nouvelle },
                  { key: "confirmation", label: "Confirmation", count: counts.confirmation },
                  { key: "preparation", label: "Préparation", count: counts.preparation },
                  { key: "dispatch", label: "Dispatch", count: counts.dispatch },
                  { key: "en_livraison", label: "Livraison", count: counts.en_livraison },
                  { key: "livree", label: "Livrées", count: counts.livree },
                  { key: "retour", label: "Retours", count: counts.retour },
                  { key: "annulee", label: "Annulées", count: counts.annulee },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => { setStatusFilter(tab.key); setSelectedIds([]); }}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 shrink-0 border ${
                      statusFilter === tab.key
                        ? "border-[#134E4A] text-white bg-[#134E4A]"
                        : "border-slate-200 text-slate-700 bg-slate-50 hover:bg-slate-100"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className={`text-[10px] font-bold px-1.5 rounded-full ${statusFilter === tab.key ? "bg-white text-[#134E4A]" : "bg-sky-600 text-white"}`}>{tab.count}</span>
                  </button>
                ))}
              </div>

              <div className="bg-slate-50 border-b border-slate-200 px-3 py-2 space-y-2">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute top-2.5 left-2.5" />
                    <input
                      value={globalSearch}
                      onChange={(e) => setGlobalSearch(e.target.value)}
                      placeholder="Rechercher nom, tél, réf..."
                      className="w-full bg-white pl-8 pr-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                <div className="bg-white border border-slate-200 rounded-xl p-2.5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 text-xs shadow-sm mt-2">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-0.5">Du (Date)</label>
                    <input type="date" value={filterDateFrom} onChange={(e) => setFilterDateFrom(e.target.value)} className="w-full border border-slate-300 rounded-lg px-2 py-1 text-xs bg-slate-50" />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-0.5">Au (Date)</label>
                    <input type="date" value={filterDateTo} onChange={(e) => setFilterDateTo(e.target.value)} className="w-full border border-slate-300 rounded-lg px-2 py-1 text-xs bg-slate-50" />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-0.5">Statut</label>
                    <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setSelectedIds([]); }} className="w-full border border-slate-300 rounded-lg px-2 py-1 text-xs bg-slate-50 font-semibold">
                      <option value="all">Tous ({counts.all})</option>
                      <option value="nouvelle">Nouvelle ({counts.nouvelle})</option>
                      <option value="confirmation">Confirmation ({counts.confirmation})</option>
                      <option value="preparation">Préparation ({counts.preparation})</option>
                      <option value="dispatch">En dispatch ({counts.dispatch})</option>
                      <option value="en_livraison">En livraison ({counts.en_livraison})</option>
                      <option value="livree">Livrée ({counts.livree})</option>
                      <option value="retour">En retour ({counts.retour})</option>
                      <option value="annulee">Annulée ({counts.annulee})</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-0.5">Wilaya</label>
                    <select value={colWilaya} onChange={(e) => setColWilaya(e.target.value)} className="w-full border border-slate-300 rounded-lg px-2 py-1 text-xs bg-slate-50 font-semibold">
                      <option value="">Toutes (58)</option>
                      {wilayas.map((w) => (<option key={w.code} value={String(w.code)}>{w.code} - {w.name_fr}</option>))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-0.5">Livraison</label>
                    <select value={filterDeliveryMode} onChange={(e) => setFilterDeliveryMode(e.target.value)} className="w-full border border-slate-300 rounded-lg px-2 py-1 text-xs bg-slate-50">
                      <option value="">Domicile + Desk</option>
                      <option value="domicile">À domicile</option>
                      <option value="stop_desk">Stop-Desk</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-0.5">Livreur / Sté</label>
                    <select value={colCourier} onChange={(e) => setColCourier(e.target.value)} className="w-full border border-slate-300 rounded-lg px-2 py-1 text-xs bg-slate-50">
                      <option value="">Tous</option>
                      {couriers.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase block mb-0.5">Confirmateur</label>
                    <select value={filterConfirmateur} onChange={(e) => setFilterConfirmateur(e.target.value)} className="w-full border border-slate-300 rounded-lg px-2 py-1 text-xs bg-slate-50">
                      <option value="">Tous</option>
                      {staffList.filter((s) => s.role === "confirmateur" || s.role === "admin").map((s) => (<option key={s.id} value={s.full_name}>{s.full_name}</option>))}
                    </select>
                  </div>
                  <div className="flex flex-col justify-end">
                    <button type="button" onClick={() => { setFilterDateFrom(""); setFilterDateTo(""); setStatusFilter("all"); setColWilaya(""); setColCommune(""); setColCourier(""); setColRef(""); setColPhone(""); setFilterDeliveryMode(""); setFilterConfirmateur(""); setGlobalSearch(""); }} className="w-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg px-2 py-1 text-xs font-bold">
                      Effacer ({filteredOrders.length})
                    </button>
                  </div>
                </div>

                  {role === "admin" && (
                    <button
                      onClick={distributeOrdersToConfirmateurs}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 shrink-0"
                    >
                      <Shuffle className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Répartir</span>
                    </button>
                  )}

                  <button
                    onClick={() => setShowMobileFilters(!showMobileFilters)}
                    className="md:hidden bg-white border border-slate-300 px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 text-slate-700 shrink-0"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" /> Actions
                  </button>
                </div>

                <div className={`${showMobileFilters || selectedIds.length > 0 ? "flex" : "hidden md:flex"} flex-wrap items-center gap-1.5`}>
                  {role === "confirmateur" && (
                    <button
                      onClick={() => setOnlyMyOrders(!onlyMyOrders)}
                      className={`px-2.5 py-1 rounded text-xs font-bold border ${
                        onlyMyOrders ? "bg-teal-700 text-white border-teal-800" : "bg-white text-slate-700 border-slate-300"
                      }`}
                    >
                      {onlyMyOrders ? "Mes commandes + Libres" : "Toutes"}
                    </button>
                  )}
                  <button disabled={selectedIds.length === 0} onClick={() => transitionMany(selectedOrdersObjects, "preparation", "Confirmée")} className="bg-white disabled:opacity-40 hover:bg-emerald-50 text-emerald-700 border border-slate-300 px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Confirmer ({selectedIds.length})
                  </button>
                  <button disabled={selectedIds.length === 0} onClick={() => { setDispatchTargets(selectedOrdersObjects); setSelectedCourierId(couriers[0]?.id || ""); }} className="bg-white disabled:opacity-40 hover:bg-indigo-50 text-slate-700 border border-slate-300 px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1">
                    <Truck className="w-3.5 h-3.5 text-indigo-600" /> Livreur
                  </button>
                  <button disabled={selectedIds.length === 0} onClick={() => setPrintDoc({ type: "bulk_labels", ordersList: selectedOrdersObjects })} className="bg-white disabled:opacity-40 hover:bg-rose-50 text-rose-700 border border-slate-300 px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1">
                    <Printer className="w-3.5 h-3.5" /> Étiquettes
                  </button>
                  <button disabled={selectedIds.length === 0} onClick={() => transitionMany(selectedOrdersObjects, "en_livraison", "Expédiée")} className="bg-white disabled:opacity-40 hover:bg-emerald-50 text-emerald-700 border border-slate-300 px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Expédier
                  </button>
                  <button disabled={selectedIds.length === 0} onClick={() => transitionMany(selectedOrdersObjects, "annulee", "Annulée")} className="bg-white disabled:opacity-40 hover:bg-amber-50 text-amber-700 border border-slate-300 px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5" /> Annuler
                  </button>
                  <button onClick={exportCSV} className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1">
                    <FileSpreadsheet className="w-3.5 h-3.5 text-teal-700" /> Excel
                  </button>
                </div>
              </div>

              {/* VUE CARTES PROPRES SUR TÉLÉPHONE */}
              <div className="md:hidden p-3 space-y-3">
                {filteredOrders.length === 0 ? (
                  <div className="bg-white border rounded-xl p-8 text-center text-xs text-slate-500">
                    Aucune commande trouvée. Appuyez sur <strong>+ Ajouter</strong>.
                  </div>
                ) : (
                  filteredOrders.map((order) => {
                    const orderItemsList = order.order_items || [];
                    const waPhone = formatWA(order.customer_phone);
                    const pill = statusPill(order.status);
                    const isExpanded = expandedRowId === order.id;
                    const thisOrderLogs = orderLogs.filter((l) => l.order_id === order.id);

                    return (
                      <div key={order.id} className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm space-y-2.5">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(order.id)}
                              onChange={() => setSelectedIds((prev) => prev.includes(order.id) ? prev.filter((x) => x !== order.id) : [...prev, order.id])}
                            />
                            <span className="font-mono font-extrabold text-xs text-slate-900">{order.reference}</span>
                          </div>
                          <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${pill.cls}`}>{pill.label}</span>
                        </div>

                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-bold text-sm text-slate-900">{order.customer_name}</div>
                            <div className="text-xs text-slate-600">
                              {order.wilayas?.name_fr || order.wilaya_code} • {order.commune} ({order.delivery_mode})
                            </div>
                            {order.assigned_confirmateur && (
                              <span className="inline-block mt-1 bg-indigo-50 text-indigo-800 border border-indigo-200 px-1.5 py-0.5 rounded text-[10px] font-bold">
                                👤 {order.assigned_confirmateur}
                              </span>
                            )}
                          </div>
                          <div className="text-right">
                            <div className="font-black text-sm text-emerald-700">{Number(order.total_cod).toLocaleString()} DZD</div>
                            <div className="text-[10px] text-slate-500">{order.couriers?.name || "Sans livreur"}</div>
                          </div>
                        </div>

                        <div className="bg-slate-50 rounded-lg p-2 space-y-1 text-xs">
                          {orderItemsList.map((it: any, idx: number) => {
                            const pName = it.product_variants?.products?.[lang === "fr" ? "name_fr" : "name_ar"] || "Article";
                            const isGift = it.item_type === "cadeau" || Number(it.unit_price) === 0;
                            return (
                              <div key={it.id || idx} className="flex items-center justify-between">
                                <span className="font-medium">{it.quantity}× {pName} ({it.product_variants?.label_fr})</span>
                                {isGift && <span className="bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded text-[10px] font-bold">🎁 Cadeau</span>}
                              </div>
                            );
                          })}
                        </div>

                        <div className="grid grid-cols-3 gap-1.5">
                          <a href={`tel:${order.customer_phone}`} className="bg-blue-600 text-white py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1">
                            <PhoneCall className="w-3.5 h-3.5" /> Appeler
                          </a>
                          {waPhone ? (
                            <a href={`https://wa.me/${waPhone}`} target="_blank" rel="noopener noreferrer" className="bg-emerald-600 text-white py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1">
                              <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                            </a>
                          ) : (
                            <div />
                          )}
                          <button onClick={() => setPrintDoc({ type: "bl", order })} className="bg-slate-900 text-white py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" /> BL + Garantie
                          </button>
                        </div>

                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {(order.status === "nouvelle" || order.status === "confirmation") && (
                            <>
                              {!order.assigned_confirmateur && (
                                <button onClick={() => claimOrderForMe(order)} className="flex-1 bg-sky-600 text-white py-1.5 px-2 rounded-lg text-xs font-bold">
                                  Prendre
                                </button>
                              )}
                              <button onClick={() => transitionMany([order], "preparation", "Confirmée")} className="flex-1 bg-emerald-600 text-white py-1.5 px-2 rounded-lg text-xs font-bold">
                                Confirmer
                              </button>
                            </>
                          )}
                          {order.status === "preparation" && (
                            <button onClick={() => { setDispatchTargets([order]); setSelectedCourierId(couriers[0]?.id || ""); }} className="flex-1 bg-indigo-600 text-white py-1.5 px-2 rounded-lg text-xs font-bold">
                              Expédier
                            </button>
                          )}
                          {(order.status === "dispatch" || order.status === "en_livraison") && (
                            <>
                              <button onClick={() => transitionMany([order], "livree", "Livrée")} className="flex-1 bg-emerald-600 text-white py-1.5 rounded-lg text-xs font-bold">Livrée</button>
                              <button onClick={() => transitionMany([order], "retour", "Retour")} className="flex-1 bg-amber-600 text-white py-1.5 rounded-lg text-xs font-bold">Retour</button>
                            </>
                          )}
                          <button onClick={() => setPrintDoc({ type: "label", order })} className="px-2.5 py-1.5 bg-rose-100 text-rose-800 rounded-lg text-xs font-bold">Étiquette</button>
                          <button onClick={() => setEditingOrder(order)} className="px-2.5 py-1.5 bg-amber-100 text-amber-900 rounded-lg text-xs font-bold">Modifier</button>
                          <button onClick={() => setExpandedRowId(isExpanded ? null : order.id)} className="px-2.5 py-1.5 bg-slate-100 text-slate-700 rounded-lg text-xs font-bold">
                            {isExpanded ? "Masquer" : "Historique"}
                          </button>
                        </div>

                        {isExpanded && (
                          <div className="bg-slate-50 border rounded-lg p-2.5 space-y-1.5 text-[11px]">
                            <p><strong>Adresse :</strong> {order.address}</p>
                            {order.remarque && <p><strong>Remarque :</strong> {order.remarque}</p>}
                            <div className="font-bold text-teal-800 pt-1">Traçabilité :</div>
                            {thisOrderLogs.length === 0 ? (
                              <p className="text-slate-400">Créée le {new Date(order.created_at).toLocaleString("fr-DZ")}</p>
                            ) : (
                              thisOrderLogs.map((log) => (
                                <div key={log.id} className="bg-white p-1.5 rounded border">
                                  <span className="font-mono text-slate-500">{new Date(log.created_at).toLocaleString("fr-DZ")}</span> — <strong>{log.actor_role}</strong> : {log.action_label}
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* TABLEAU COMPLET DESKTOP */}
              <div className="hidden md:block p-4 flex-1 overflow-auto">
                <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold uppercase text-[11px]">
                        <th className="p-2.5 w-8 text-center">
                          <input type="checkbox" checked={filteredOrders.length > 0 && selectedIds.length === filteredOrders.length} onChange={() => setSelectedIds(selectedIds.length === filteredOrders.length ? [] : filteredOrders.map((o) => o.id))} />
                        </th>
                        <th className="p-2.5 w-8"></th>
                        <th className="p-2.5">Référence</th>
                        <th className="p-2.5">Client & Contact</th>
                        <th className="p-2.5">Wilaya</th>
                        <th className="p-2.5">Commune</th>
                        <th className="p-2.5">Produits & COD</th>
                        <th className="p-2.5">Statut & Suivi Équipe</th>
                        <th className="p-2.5">Livreur</th>
                        <th className="p-2.5 text-center w-48">Actions</th>
                      </tr>
                      <tr className="bg-slate-50 border-b border-slate-200">
                        <th className="p-1.5"></th>
                        <th className="p-1.5 text-center text-slate-400"><SlidersHorizontal className="w-3.5 h-3.5 mx-auto" /></th>
                        <th className="p-1.5"><input value={colRef} onChange={(e) => setColRef(e.target.value)} placeholder="Réf..." className="w-full bg-white border rounded px-2 py-1 text-xs font-normal" /></th>
                        <th className="p-1.5"><input value={colPhone} onChange={(e) => setColPhone(e.target.value)} placeholder="05 / 06 / 07..." className="w-full bg-white border rounded px-2 py-1 text-xs font-normal" /></th>
                        <th className="p-1.5">
                          <select value={colWilaya} onChange={(e) => setColWilaya(e.target.value)} className="w-full bg-white border rounded px-1.5 py-1 text-xs font-normal">
                            <option value="">Toutes</option>
                            {wilayas.map((w) => <option key={w.code} value={String(w.code)}>{w.name_fr}</option>)}
                          </select>
                        </th>
                        <th className="p-1.5"><input value={colCommune} onChange={(e) => setColCommune(e.target.value)} placeholder="Commune..." className="w-full bg-white border rounded px-2 py-1 text-xs font-normal" /></th>
                        <th className="p-1.5"></th>
                        <th className="p-1.5"></th>
                        <th className="p-1.5">
                          <select value={colCourier} onChange={(e) => setColCourier(e.target.value)} className="w-full bg-white border rounded px-1.5 py-1 text-xs font-normal">
                            <option value="">Tous</option>
                            {couriers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                          </select>
                        </th>
                        <th className="p-1.5 text-center">
                          {(colRef || colPhone || colWilaya || colCommune || colCourier || globalSearch) && (
                            <button onClick={() => { setColRef(""); setColPhone(""); setColWilaya(""); setColCommune(""); setColCourier(""); setGlobalSearch(""); }} className="text-[11px] text-rose-600 hover:underline">Effacer</button>
                          )}
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-200">
                      {filteredOrders.length === 0 ? (
                        <tr><td colSpan={10} className="p-10 text-center text-slate-500">Aucune commande trouvée. Cliquez sur <strong>+ Ajouter</strong>.</td></tr>
                      ) : (
                        filteredOrders.map((order) => {
                          const isSelected = selectedIds.includes(order.id);
                          const isExpanded = expandedRowId === order.id;
                          const orderItemsList = order.order_items || [];
                          const thisOrderLogs = orderLogs.filter((l) => l.order_id === order.id);
                          const waPhone = formatWA(order.customer_phone);
                          const pill = statusPill(order.status);
                          const lockedByOther =
                            order.assigned_confirmateur &&
                            order.assigned_confirmateur !== currentUser.full_name &&
                            role === "confirmateur";

                          return (
                            <React.Fragment key={order.id}>
                              <tr className={`hover:bg-teal-50/40 ${isSelected ? "bg-teal-50/70" : "bg-white"}`}>
                                <td className="p-2.5 text-center">
                                  <input type="checkbox" checked={isSelected} onChange={() => setSelectedIds((prev) => prev.includes(order.id) ? prev.filter((x) => x !== order.id) : [...prev, order.id])} />
                                </td>
                                <td className="p-2.5 text-center">
                                  <button onClick={() => setExpandedRowId(isExpanded ? null : order.id)} className="w-5 h-5 rounded bg-sky-600 text-white inline-flex items-center justify-center">
                                    {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                                  </button>
                                </td>
                                <td className="p-2.5 font-mono font-bold text-slate-900 whitespace-nowrap">{order.reference}</td>
                                <td className="p-2.5">
                                  <div className="font-bold text-slate-800">{order.customer_name}</div>
                                  {order.remarque && <div className="mt-1 bg-amber-50 text-amber-900 border border-amber-200 px-1.5 py-0.5 rounded text-[10px] font-semibold max-w-[220px]">📝 {order.remarque}</div>}
                                  <div className="flex items-center gap-1.5 mt-1">
                                    <span className="font-mono text-slate-600">{order.customer_phone}</span>
                                    <a href={`tel:${order.customer_phone}`} className="inline-flex items-center gap-0.5 bg-blue-600 text-white px-1.5 py-0.5 rounded text-[10px] font-bold"><PhoneCall className="w-2.5 h-2.5" /> Appel</a>
                                    {waPhone && (
                                      <a href={`https://wa.me/${waPhone}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 bg-emerald-600 text-white px-1.5 py-0.5 rounded text-[10px] font-bold"><MessageCircle className="w-2.5 h-2.5" /> WA</a>
                                    )}
                                  </div>
                                </td>
                                <td className="p-2.5 font-medium whitespace-nowrap">{order.wilayas?.name_fr || order.wilaya_code}</td>
                                <td className="p-2.5">
                                  <div>{order.commune}</div>
                                  <span className="text-[10px] uppercase text-slate-400">{order.delivery_mode}</span>
                                </td>
                                <td className="p-2.5">
                                  <div className="space-y-0.5 max-w-[210px]">
                                    {orderItemsList.map((it: any, idx: number) => {
                                      const pName = it.product_variants?.products?.[lang === "fr" ? "name_fr" : "name_ar"] || "Article";
                                      const isGift = it.item_type === "cadeau" || Number(it.unit_price) === 0;
                                      return (
                                        <div key={it.id || idx} className="truncate flex items-center gap-1">
                                          <span>{it.quantity}x {pName}</span>
                                          {isGift && (
                                            <span className="inline-flex items-center gap-0.5 bg-amber-100 text-amber-800 border border-amber-300 px-1 rounded text-[9px] font-bold shrink-0">
                                              <Gift className="w-2.5 h-2.5" /> Cadeau
                                            </span>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                  <div className="font-extrabold text-emerald-700 mt-0.5">{Number(order.total_cod).toLocaleString()} DZD</div>
                                </td>
                                <td className="p-2.5 whitespace-nowrap space-y-1">
                                  <div>
                                    <span className={`px-2 py-0.5 rounded border text-[11px] font-bold ${pill.cls}`}>{pill.label}</span>
                                  </div>
                                  {order.assigned_confirmateur && (
                                    <div className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-800 border border-indigo-200 px-1.5 py-0.5 rounded text-[10px] font-bold">
                                      👤 {order.assigned_confirmateur}
                                    </div>
                                  )}
                                  <div className="text-[10px] font-semibold text-slate-500">{order.sub_status}</div>
                                </td>
                                <td className="p-2.5 whitespace-nowrap">{order.couriers ? <span className="font-bold">{order.couriers.name}</span> : <span className="text-slate-400 italic">Non assigné</span>}</td>
                                <td className="p-2">
                                  <div className="flex flex-col gap-1">
                                    <div className="grid grid-cols-2 gap-1">
                                      <button onClick={() => setPrintDoc({ type: "label", order })} className="bg-rose-600 hover:bg-rose-700 text-white py-1 px-1.5 rounded text-[10px] font-bold flex items-center justify-center gap-1">
                                        Étiquette <Printer className="w-3 h-3" />
                                      </button>
                                      <button onClick={() => setPrintDoc({ type: "bl", order })} className="bg-slate-900 hover:bg-slate-800 text-white py-1 px-1.5 rounded text-[10px] font-bold flex items-center justify-center gap-1" title="Imprimer BL + Attestation de Garantie A4">
                                        BL+Garantie
                                      </button>
                                    </div>

                                    {(order.status === "nouvelle" || order.status === "confirmation") && (
                                      <>
                                        {!order.assigned_confirmateur && (
                                          <button
                                            onClick={() => claimOrderForMe(order)}
                                            className="w-full bg-sky-600 hover:bg-sky-700 text-white py-1 px-2 rounded text-[11px] font-bold flex items-center justify-center gap-1"
                                          >
                                            <Hand className="w-3 h-3" /> Prendre en charge
                                          </button>
                                        )}
                                        <button
                                          disabled={Boolean(lockedByOther)}
                                          onClick={() => transitionMany([order], "preparation", "Confirmée")}
                                          className="w-full disabled:opacity-40 bg-emerald-600 text-white py-1 px-2 rounded text-[11px] font-bold"
                                        >
                                          Confirmer
                                        </button>
                                      </>
                                    )}

                                    {order.status === "preparation" && (
                                      <button onClick={() => { setDispatchTargets([order]); setSelectedCourierId(couriers[0]?.id || ""); }} className="w-full bg-emerald-600 text-white py-1 px-2 rounded text-[11px] font-bold">Expédier</button>
                                    )}
                                    {(order.status === "dispatch" || order.status === "en_livraison") && (
                                      <div className="grid grid-cols-2 gap-1">
                                        <button onClick={() => transitionMany([order], "livree", "Livrée")} className="bg-emerald-600 text-white py-1 rounded text-[10px] font-bold">Livrée</button>
                                        <button onClick={() => transitionMany([order], "retour", "Retour")} className="bg-amber-600 text-white py-1 rounded text-[10px] font-bold">Retour</button>
                                      </div>
                                    )}
                                    {order.status === "retour" && order.is_stock_deducted && (
                                      <button onClick={() => transitionMany([order], "retour", "retour_recu_bon_etat")} className="w-full bg-teal-700 text-white py-1 rounded text-[10px] font-bold">Réintégrer Stock</button>
                                    )}
                                    <div className="grid grid-cols-3 gap-1">
                                      <button onClick={() => { setDispatchTargets([order]); setSelectedCourierId(order.courier_id || couriers[0]?.id || ""); }} className="bg-slate-600 text-white py-1 rounded text-[10px] font-semibold">Livreur</button>
                                      <button onClick={() => setEditingOrder(order)} className="bg-amber-500 text-white py-1 rounded text-[10px] font-semibold">Modifier</button>
                                      <button onClick={() => handleDeleteOrder(order)} className="bg-slate-200 text-rose-700 py-1 rounded text-[10px] flex items-center justify-center"><Trash2 className="w-3 h-3" /></button>
                                    </div>
                                  </div>
                                </td>
                              </tr>

                              {isExpanded && (
                                <tr className="bg-slate-50 border-b">
                                  <td colSpan={10} className="p-4 space-y-3">
                                    <div className="flex flex-wrap items-start justify-between gap-4 text-xs">
                                      <div className="space-y-1.5">
                                        <div><strong>Adresse :</strong> {order.address} | <strong>Articles :</strong> {Number(order.subtotal_amount).toLocaleString()} DZD + <strong>Livraison :</strong> {Number(order.shipping_fee).toLocaleString()} DZD</div>
                                        {order.remarque && <div><strong>Remarque :</strong> {order.remarque}</div>}
                                        <div className="flex flex-wrap gap-2">
                                          {orderItemsList.map((it: any, i: number) => {
                                            const isGift = it.item_type === "cadeau" || Number(it.unit_price) === 0;
                                            return (
                                              <span key={i} className={`px-2 py-0.5 rounded border ${isGift ? "bg-amber-50 border-amber-300 text-amber-900" : "bg-white border-slate-200"}`}>
                                                {it.quantity}× [{it.product_variants?.sku}] {it.product_variants?.products?.name_fr} ({it.product_variants?.label_fr}) — {isGift ? "🎁 CADEAU (0 DZD)" : `${(Number(it.unit_price) * it.quantity).toLocaleString()} DZD`}
                                              </span>
                                            );
                                          })}
                                        </div>
                                      </div>
                                      <button onClick={() => setPrintDoc({ type: "bl", order })} className="bg-slate-900 text-white px-3 py-1.5 rounded font-semibold flex items-center gap-1.5">
                                        <ShieldCheck className="w-4 h-4 text-emerald-300" /> Bon de Livraison + Attestation Garantie (A4)
                                      </button>
                                    </div>

                                    <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2">
                                      <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-[#134E4A]">
                                        <Clock className="w-3.5 h-3.5" /> Traçabilité & Historique des étapes ({thisOrderLogs.length})
                                      </div>
                                      {thisOrderLogs.length === 0 ? (
                                        <p className="text-[11px] text-slate-400">
                                          Créée le {new Date(order.created_at).toLocaleString("fr-DZ")} • Statut actuel : {pill.label}
                                        </p>
                                      ) : (
                                        <div className="space-y-1.5">
                                          {thisOrderLogs.map((log) => (
                                            <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-slate-50 px-2.5 py-1.5 rounded border border-slate-200">
                                              <div className="flex flex-wrap items-center gap-2">
                                                <span className="font-mono text-slate-500">{new Date(log.created_at).toLocaleString("fr-DZ")}</span>
                                                <span className="bg-teal-100 text-teal-900 font-bold px-2 py-0.5 rounded">{log.actor_role}</span>
                                                <span className="font-bold text-slate-800">{log.action_label}</span>
                                                {log.details && <span className="text-slate-600">— {log.details}</span>}
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {activeTab === "couriers" && (
            <div className="p-4 md:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm md:text-base font-bold">Livreurs Internes & Sociétés</h2>
                {role === "admin" && (
                  <button onClick={() => setShowCourierModal(true)} className="bg-[#134E4A] text-white px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5"><Plus className="w-4 h-4" /> Ajouter</button>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {couriers.map((c) => {
                  const assigned = orders.filter((o) => o.courier_id === c.id);
                  const delivered = assigned.filter((o) => o.status === "livree");
                  const inProgress = assigned.filter((o) => ["dispatch", "en_livraison"].includes(o.status));
                  const totalCod = delivered.reduce((s, o) => s + Number(o.total_cod || 0), 0);
                  const settled = settlements.filter((s) => s.courier_id === c.id).reduce((sum, s) => sum + Number(s.amount_dzd || 0), 0);
                  return (
                    <div key={c.id} className="bg-white border rounded-xl p-4 md:p-5 space-y-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">{c.kind === "interne" ? "Livreur Interne" : "Société"}</span>
                          <h3 className="font-bold mt-1">{c.name}</h3>
                          <a href={`tel:${c.phone}`} className="text-xs text-blue-600 underline">{c.phone}</a>
                        </div>
                        {role === "admin" && (
                          <div className="flex gap-1">
                            <button onClick={() => setEditingCourier(c)} className="px-2 py-1 bg-slate-100 rounded text-xs flex items-center gap-1"><Edit3 className="w-3 h-3" /></button>
                            <button onClick={() => handleDeleteCourier(c)} className="p-1 text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-center bg-slate-50 p-2 rounded border text-xs">
                        <div><span className="text-slate-500 block">En cours</span><strong>{inProgress.length}</strong></div>
                        <div><span className="text-slate-500 block">Livrées</span><strong className="text-emerald-600">{delivered.length}</strong></div>
                      </div>
                      <div className="flex justify-between text-xs font-bold">
                        <span>COD à reverser :</span>
                        <span className="text-emerald-700">{Math.max(0, totalCod - settled).toLocaleString()} DZD</span>
                      </div>
                      <button onClick={() => setPrintDoc({ type: "manifest", courier: c })} className="w-full bg-slate-900 text-white py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1"><Printer className="w-4 h-4" /> Feuille de route</button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === "stock" && (
            <div className="p-4 md:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm md:text-base font-bold">Produits, Tarifs & Stock</h2>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={exportStockTemplateCSV}
                    className="bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5"
                  >
                    <Download className="w-4 h-4 text-teal-700" /> Exporter Excel
                  </button>

                  {role === "admin" && (
                    <>
                      <label className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                        <Upload className="w-4 h-4" /> Importer Excel (+ QR)
                        <input type="file" accept=".xlsx,.xls,.csv,.txt" onChange={handleImportStockCSV} className="hidden" />
                      </label>

                      <button onClick={() => setShowProductModal(true)} className="bg-[#134E4A] text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5">
                        <Plus className="w-4 h-4" /> Produit
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="bg-white border border-teal-200 rounded-xl p-3.5 md:p-4 space-y-3 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700 shrink-0">
                      <ScanLine className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-slate-900">Sortie de Stock par Scan QR</h3>
                      <p className="text-[11px] text-slate-500">Caméra téléphone ou douchette USB (-1 stock + bip).</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 w-full md:w-auto flex-1 max-w-xl">
                    <button
                      type="button"
                      onClick={cameraOpen ? stopCamera : startPhoneCameraScan}
                      className="bg-[#134E4A] hover:bg-teal-800 text-white px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5"
                    >
                      <Camera className="w-4 h-4" /> {cameraOpen ? "Fermer" : "Caméra"}
                    </button>

                    <form onSubmit={handleScanStockOut} className="flex items-center gap-2 flex-1">
                      <input
                        value={scanInput}
                        onChange={(e) => setScanInput(e.target.value)}
                        placeholder="SKU ou QR..."
                        className="w-full border-2 border-teal-600 focus:outline-none rounded-lg px-2.5 py-1.5 text-xs font-mono"
                      />
                      <button type="submit" className="bg-rose-600 hover:bg-rose-700 text-white px-3 py-2 rounded-lg text-xs font-bold shrink-0">
                        -1
                      </button>
                    </form>
                  </div>
                </div>

                <canvas ref={canvasRef} className="hidden" />
                {cameraOpen && (
                  <div className="bg-slate-950 rounded-xl p-3 flex flex-col items-center gap-2">
                    <video ref={videoRef} className="w-full max-w-sm rounded-lg border-2 border-emerald-400" playsInline muted />
                    <p className="text-[11px] text-emerald-300">Placez le QR code du produit devant la caméra...</p>
                  </div>
                )}

                {scanFeedback && (
                  <div className={`w-full text-xs font-bold px-3 py-2 rounded-lg border ${scanFeedback.ok ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-rose-50 text-rose-800 border-rose-200"}`}>
                    {scanFeedback.msg}
                  </div>
                )}
              </div>

              <div className="bg-white border rounded-xl overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100 uppercase text-[10px] md:text-xs">
                    <tr>
                      <th className="p-2.5 md:p-3">SKU</th>
                      <th className="p-2.5 md:p-3">Produit</th>
                      <th className="p-2.5 md:p-3">Vente</th>
                      <th className="p-2.5 md:p-3">Stock</th>
                      <th className="p-2.5 md:p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {variants.map((v) => (
                      <tr key={v.id} className={selectedProductHistorySku === v.sku ? "bg-teal-50/60" : ""}>
                        <td className="p-2.5 md:p-3 font-mono font-bold">{v.sku}</td>
                        <td className="p-2.5 md:p-3 font-medium">{v.products?.name_fr} — {v.label_fr}</td>
                        <td className="p-2.5 md:p-3 font-bold text-emerald-700 whitespace-nowrap">{Number(v.sale_price).toLocaleString()} DZD</td>
                        <td className="p-2.5 md:p-3 font-bold">{v.stock_physical}</td>
                        <td className="p-2.5 md:p-3 text-right space-x-1 whitespace-nowrap">
                          <button
                            onClick={() => setSelectedProductHistorySku(selectedProductHistorySku === v.sku ? "ALL" : v.sku)}
                            className="px-2 py-1 bg-indigo-50 text-indigo-800 border border-indigo-200 rounded font-bold inline-flex items-center gap-1"
                          >
                            <History className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => openSingleQrPrint(v)} className="px-2 py-1 bg-teal-50 text-teal-800 border border-teal-200 rounded font-bold inline-flex items-center gap-1">
                            <QrCode className="w-3.5 h-3.5" /> QR
                          </button>
                          {role === "admin" && (
                            <button onClick={() => setEditingVariant(v)} className="px-2 py-1 bg-slate-100 rounded inline-flex items-center"><Edit3 className="w-3.5 h-3.5" /></button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-white border rounded-xl overflow-hidden shadow-sm">
                <div className="px-4 py-3 bg-slate-50 border-b flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <History className="w-4 h-4 text-[#134E4A]" />
                    <h3 className="text-xs font-bold uppercase text-slate-800">
                      Traçabilité Produits ({displayedStockMovements.length})
                    </h3>
                    <select
                      value={selectedProductHistorySku}
                      onChange={(e) => setSelectedProductHistorySku(e.target.value)}
                      className="bg-white border border-slate-300 rounded px-2 py-1 text-xs font-semibold max-w-[200px]"
                    >
                      <option value="ALL">Tous les produits</option>
                      {variants.map((v) => (
                        <option key={v.id} value={v.sku}>
                          {v.sku} — {v.products?.name_fr}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    onClick={exportMovementsCSV}
                    disabled={displayedStockMovements.length === 0}
                    className="bg-white disabled:opacity-40 hover:bg-slate-100 text-slate-700 border border-slate-300 px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-teal-700" /> Excel
                  </button>
                </div>

                <div className="overflow-x-auto max-h-80">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-100 text-[10px] uppercase text-slate-600 sticky top-0">
                      <tr>
                        <th className="p-2">Date</th>
                        <th className="p-2">Employé</th>
                        <th className="p-2">Mouvement</th>
                        <th className="p-2">Produit</th>
                        <th className="p-2 text-center">Qté</th>
                        <th className="p-2 text-center">Reste</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {displayedStockMovements.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-6 text-center text-slate-400">Aucun mouvement enregistré.</td>
                        </tr>
                      ) : (
                        displayedStockMovements.map((m) => {
                          const isPositive = m.movement_type === "entree" || m.movement_type === "retour_stock";
                          return (
                            <tr key={m.id} className="hover:bg-slate-50">
                              <td className="p-2 font-mono text-[10px] text-slate-600 whitespace-nowrap">
                                {new Date(m.created_at).toLocaleString("fr-DZ")}
                              </td>
                              <td className="p-2 whitespace-nowrap font-bold">{m.actor_name || "Admin"}</td>
                              <td className="p-2 whitespace-nowrap">
                                {isPositive ? (
                                  <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-bold text-[10px]">
                                    <ArrowDownLeft className="w-3 h-3" /> Entrée
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 bg-rose-100 text-rose-800 px-1.5 py-0.5 rounded font-bold text-[10px]">
                                    <ArrowUpRight className="w-3 h-3" /> Sortie
                                  </span>
                                )}
                              </td>
                              <td className="p-2">{m.sku} — {m.product_name}</td>
                              <td className={`p-2 text-center font-extrabold ${isPositive ? "text-emerald-700" : "text-rose-700"}`}>
                                {m.quantity > 0 ? (isPositive ? `+${m.quantity}` : `-${m.quantity}`) : "0"}
                              </td>
                              <td className="p-2 text-center font-bold">{m.stock_after}</td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === "team" && role === "admin" && (
            <div className="p-4 md:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm md:text-base font-bold flex items-center gap-2">
                    <Award className="w-5 h-5 text-purple-600" /> Performance Équipe & Primes
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2 bg-white p-2.5 rounded-xl border text-xs">
                  <label className="flex items-center gap-1 font-semibold">
                    Confirm :
                    <input
                      type="number"
                      min={0}
                      value={bonusPerConfirm}
                      onChange={(e) => setBonusPerConfirm(Number(e.target.value))}
                      className="w-16 border rounded px-1.5 py-1 text-center font-bold"
                    />
                    DZD
                  </label>
                  <label className="flex items-center gap-1 font-semibold">
                    Prép :
                    <input
                      type="number"
                      min={0}
                      value={bonusPerPrep}
                      onChange={(e) => setBonusPerPrep(Number(e.target.value))}
                      className="w-16 border rounded px-1.5 py-1 text-center font-bold"
                    />
                    DZD
                  </label>
                  <button onClick={() => setShowStaffModal(true)} className="bg-[#134E4A] text-white px-3 py-1.5 rounded-lg font-bold">
                    Gérer PIN
                  </button>
                </div>
              </div>

              <div className="bg-white border rounded-xl overflow-x-auto shadow-sm">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100 uppercase text-[10px] md:text-[11px]">
                    <tr>
                      <th className="p-3">Employé</th>
                      <th className="p-3">Poste</th>
                      <th className="p-3 text-center">Confirmées</th>
                      <th className="p-3 text-center">Taux</th>
                      <th className="p-3 text-center">Préparées</th>
                      <th className="p-3 text-center">Scans QR</th>
                      <th className="p-3 text-right">Prime (DZD)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {employeeStats.map((emp) => (
                      <tr key={emp.id} className="hover:bg-slate-50">
                        <td className="p-3 font-bold text-slate-900">{emp.full_name}</td>
                        <td className="p-3 capitalize">{emp.role}</td>
                        <td className="p-3 text-center font-extrabold text-emerald-700">{emp.confirmedCount}</td>
                        <td className="p-3 text-center font-bold">{emp.confirmRate}%</td>
                        <td className="p-3 text-center font-extrabold text-indigo-700">{emp.preparedCount}</td>
                        <td className="p-3 text-center font-bold text-teal-700">{emp.qrScansCount}</td>
                        <td className="p-3 text-right font-black text-emerald-700">
                          {emp.estimatedBonus.toLocaleString()} DZD
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "webhook" && role === "admin" && (
            <div className="p-4 md:p-6">
              <div className="bg-white border rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap justify-between items-center gap-3 border-b pb-3">
                  <div>
                    <h2 className="text-sm md:text-base font-bold flex items-center gap-2"><Globe className="w-5 h-5 text-teal-700" /> Connexion Site Web → EcoManager</h2>
                    <p className="text-xs text-slate-500">Lien Webhook pour injecter automatiquement les commandes de votre site.</p>
                  </div>
                  <button
                    disabled={webhookTestLoading}
                    onClick={async () => {
                      setWebhookTestLoading(true);
                      try {
                        const res = await fetch(`/api/webhook/orders?token=${encodeURIComponent(webhookSecret)}`, {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ customer_name: "Client Test Web", customer_phone: "0770 72 22 11", wilaya_code: 16, commune: "Ain Naadja", address: "Gué de Constantine", sku: variants[0]?.sku || "MAT-160-ORTHO", quantity: 1 }),
                        });
                        const data = await res.json();
                        if (data.success) { alert(`Commande injectée : ${data.reference}`); setActiveTab("orders"); await loadAll(true); }
                        else alert("Erreur : " + data.error);
                      } finally { setWebhookTestLoading(false); }
                    }}
                    className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-xs font-bold"
                  >
                    {webhookTestLoading ? "Envoi..." : "Tester une commande Web"}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <label className="text-xs font-semibold">URL Webhook</label>
                    <div className="flex gap-2 mt-1">
                      <input readOnly value={`${typeof window !== "undefined" ? window.location.origin : "http://localhost:3000"}/api/webhook/orders?token=${webhookSecret}`} className="w-full bg-slate-50 border rounded px-3 py-2 text-xs font-mono" />
                      <button onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/api/webhook/orders?token=${webhookSecret}`); alert("Copié !"); }} className="bg-slate-900 text-white px-3 py-2 rounded text-xs font-semibold flex items-center gap-1"><Copy className="w-3.5 h-3.5" /> Copier</button>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold">Token secret</label>
                    <input value={webhookSecret} onChange={(e) => setWebhookSecret(e.target.value)} className="w-full border rounded px-3 py-2 text-xs font-mono mt-1" />
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* BARRE DE NAVIGATION FIXE EN BAS SUR TÉLÉPHONE AVEC BOUTON CENTRAL SCAN QR */}
      <nav className="no-print md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 flex items-center justify-around py-1.5 z-30 shadow-lg">
        <button
          onClick={() => setActiveTab("orders")}
          className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg text-[10px] font-bold ${
            activeTab === "orders" ? "text-[#134E4A] bg-teal-50" : "text-slate-500"
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Commandes</span>
        </button>

        {(role === "admin" || role === "preparateur") && (
          <>
            <button
              onClick={() => setActiveTab("couriers")}
              className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                activeTab === "couriers" ? "text-[#134E4A] bg-teal-50" : "text-slate-500"
              }`}
            >
              <Truck className="w-4 h-4" />
              <span>Livreurs</span>
            </button>

            <button
              onClick={() => {
                setActiveTab("stock");
                if (!cameraOpen) startPhoneCameraScan();
              }}
              className="flex flex-col items-center justify-center -mt-4 bg-[#134E4A] active:bg-teal-800 text-white px-3.5 py-2 rounded-2xl shadow-lg border-2 border-white text-[10px] font-extrabold"
            >
              <ScanLine className="w-5 h-5 text-emerald-300" />
              <span>Scan QR</span>
            </button>

            <button
              onClick={() => setActiveTab("stock")}
              className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                activeTab === "stock" ? "text-[#134E4A] bg-teal-50" : "text-slate-500"
              }`}
            >
              <Package className="w-4 h-4" />
              <span>Stock</span>
            </button>
          </>
        )}

        {role === "admin" && (
          <button
            onClick={() => setActiveTab("team")}
            className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg text-[10px] font-bold ${
              activeTab === "team" ? "text-[#134E4A] bg-teal-50" : "text-slate-500"
            }`}
          >
            <Award className="w-4 h-4" />
            <span>Équipe</span>
          </button>
        )}
      </nav>

      <ErpModals
        wilayas={wilayas}
        variants={variants}
        couriers={couriers}
        orders={orders}
        dispatchTargets={dispatchTargets}
        setDispatchTargets={setDispatchTargets}
        selectedCourierId={selectedCourierId}
        setSelectedCourierId={setSelectedCourierId}
        transitionMany={transitionMany}
        showNewModal={showNewModal}
        setShowNewModal={setShowNewModal}
        newForm={newForm}
        setNewForm={setNewForm}
        createOrder={createOrder}
        editingOrder={editingOrder}
        setEditingOrder={setEditingOrder}
        handleUpdateOrder={handleUpdateOrder}
        showCourierModal={showCourierModal}
        setShowCourierModal={setShowCourierModal}
        courierForm={courierForm}
        setCourierForm={setCourierForm}
        handleCreateCourier={handleCreateCourier}
        editingCourier={editingCourier}
        setEditingCourier={setEditingCourier}
        handleUpdateCourier={handleUpdateCourier}
        showProductModal={showProductModal}
        setShowProductModal={setShowProductModal}
        productForm={productForm}
        setProductForm={setProductForm}
        handleCreateProduct={handleCreateProduct}
        editingVariant={editingVariant}
        setEditingVariant={setEditingVariant}
        handleUpdateVariant={handleUpdateVariant}
        printDoc={printDoc}
        setPrintDoc={setPrintDoc}
        showStaffModal={showStaffModal}
        setShowStaffModal={setShowStaffModal}
        staffList={staffList}
        onCreateStaff={handleCreateStaff}
        onDeleteStaff={handleDeleteStaff}
      />
    </div>
  );
}



