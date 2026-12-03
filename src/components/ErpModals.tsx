"use client";

import React, { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { BrandLogo } from "@/components/BrandLogo";
import { Plus, Trash2, Lock, KeyRound } from "lucide-react";

type ThermalSize = "50x30" | "58x40" | "100x150";

export function ErpModals({
  wilayas,
  variants,
  couriers,
  orders,
  dispatchTargets,
  setDispatchTargets,
  selectedCourierId,
  setSelectedCourierId,
  transitionMany,
  showNewModal,
  setShowNewModal,
  newForm,
  setNewForm,
  createOrder,
  editingOrder,
  setEditingOrder,
  handleUpdateOrder,
  showCourierModal,
  setShowCourierModal,
  courierForm,
  setCourierForm,
  handleCreateCourier,
  editingCourier,
  setEditingCourier,
  handleUpdateCourier,
  showProductModal,
  setShowProductModal,
  productForm,
  setProductForm,
  handleCreateProduct,
  editingVariant,
  setEditingVariant,
  handleUpdateVariant,
  printDoc,
  setPrintDoc,
  pinPrompt,
  setPinPrompt,
  onVerifyPin,
  showPinSettings,
  setShowPinSettings,
  rolePins,
  setRolePins,
}: any) {
  const [thermalSize, setThermalSize] = useState<ThermalSize>("50x30");
  const [pinEntry, setPinEntry] = useState("");
  const [pinError, setPinError] = useState(false);

  const newDraftItems =
    newForm.items && newForm.items.length > 0
      ? newForm.items
      : newForm.variant_id
      ? [{ variant_id: newForm.variant_id, quantity: newForm.quantity || 1, item_type: "achat", sku_query: "" }]
      : [];

  const newSubtotal = newDraftItems.reduce((sum: number, item: any) => {
    if (item.item_type === "cadeau") return sum;
    const v = variants.find((x: any) => x.id === item.variant_id);
    return sum + Number(v?.sale_price || 0) * (Number(item.quantity) || 1);
  }, 0);

  const newTotalCod = newSubtotal + Number(newForm.shipping_fee || 0);

  const editItems = editingOrder?.order_items || [];
  const editSubtotal = editItems.reduce((sum: number, item: any) => {
    const isGift = item.item_type === "cadeau";
    if (isGift) return sum;
    const v = variants.find((x: any) => x.id === item.variant_id) || item.product_variants;
    const price = Number(v?.sale_price ?? item.unit_price ?? 0);
    return sum + price * (Number(item.quantity) || 1);
  }, 0);
  const editTotalCod = editSubtotal + Number(editingOrder?.shipping_fee || 0);

  const thermalConfig: Record<
    ThermalSize,
    { label: string; boxCls: string; qrSize: number; titleCls: string; subCls: string; gridCls: string }
  > = {
    "50x30": {
      label: "50 × 30 mm (Petit rouleau)",
      boxCls: "w-[189px] min-h-[113px] p-1.5",
      qrSize: 54,
      titleCls: "text-[9px] font-black leading-tight",
      subCls: "text-[8px] leading-tight",
      gridCls: "grid-cols-2 sm:grid-cols-3 gap-2 justify-items-center",
    },
    "58x40": {
      label: "58 × 40 mm (Moyen rouleau)",
      boxCls: "w-[219px] min-h-[151px] p-2",
      qrSize: 76,
      titleCls: "text-[11px] font-black leading-tight",
      subCls: "text-[9px] leading-tight",
      gridCls: "grid-cols-2 sm:grid-cols-3 gap-3 justify-items-center",
    },
    "100x150": {
      label: "100 × 150 mm (Grand format Matelas / Colis)",
      boxCls: "w-[340px] min-h-[460px] p-4",
      qrSize: 185,
      titleCls: "text-base font-black leading-snug",
      subCls: "text-xs font-bold leading-snug",
      gridCls: "grid-cols-1 sm:grid-cols-2 gap-4 justify-items-center",
    },
  };

  const activeThermal = thermalConfig[thermalSize];

  // Recherche instantanée par SKU dans une ligne de commande
  const matchVariantBySku = (rawSku: string) => {
    const clean = rawSku.trim().toUpperCase();
    if (!clean) return null;
    return (
      variants.find((v: any) => String(v.sku || "").toUpperCase() === clean) ||
      variants.find((v: any) => String(v.sku || "").toUpperCase().startsWith(clean))
    );
  };

  return (
    <>
      {/* Modale de vérification Code PIN employé */}
      {pinPrompt && (
        <div className="no-print fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const ok = onVerifyPin(pinEntry);
              if (ok) {
                setPinEntry("");
                setPinError(false);
              } else {
                setPinError(true);
              }
            }}
            className="bg-white rounded-xl max-w-xs w-full p-6 space-y-4 text-center shadow-2xl"
          >
            <div className="w-12 h-12 rounded-full bg-teal-50 border border-teal-200 text-[#134E4A] flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">Code PIN Requis</h3>
              <p className="text-xs text-slate-500 mt-1">
                Saisissez le code PIN personnel pour accéder au poste <strong>{pinPrompt.targetRoleLabel}</strong>.
              </p>
            </div>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              autoFocus
              required
              placeholder="••••"
              value={pinEntry}
              onChange={(e) => {
                setPinEntry(e.target.value);
                setPinError(false);
              }}
              className="w-full border-2 border-teal-600 rounded-lg p-2.5 text-center text-xl font-mono tracking-[0.5em] focus:outline-none"
            />
            {pinError && <p className="text-xs font-bold text-rose-600">Code PIN incorrect. Réessayez.</p>}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setPinPrompt(null);
                  setPinEntry("");
                  setPinError(false);
                }}
                className="flex-1 py-2 text-xs border rounded-lg font-semibold"
              >
                Annuler
              </button>
              <button type="submit" className="flex-1 py-2 text-xs bg-[#134E4A] text-white font-bold rounded-lg">
                Valider
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modale Admin : Configuration des Codes PIN par poste */}
      {showPinSettings && (
        <div className="no-print fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-bold text-base flex items-center gap-2 text-[#134E4A]">
                <KeyRound className="w-4 h-4" /> Codes PIN par Employé / Poste
              </h3>
              <button type="button" onClick={() => setShowPinSettings(false)} className="text-slate-400 font-bold">✕</button>
            </div>
            <p className="text-xs text-slate-500">
              Définissez le code PIN demandé lors du changement de poste pour sécuriser la traçabilité.
            </p>
            <div className="space-y-2.5 text-xs">
              {[
                { key: "admin", label: "Admin (Gérant)" },
                { key: "confirmateur", label: "Confirmateur" },
                { key: "preparateur", label: "Préparateur" },
                { key: "livreur", label: "Livreur" },
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between bg-slate-50 p-2.5 rounded-lg border">
                  <span className="font-bold text-slate-800">{item.label}</span>
                  <input
                    type="text"
                    maxLength={6}
                    value={rolePins[item.key] || ""}
                    onChange={(e) => {
                      const updated = { ...rolePins, [item.key]: e.target.value };
                      setRolePins(updated);
                      if (typeof window !== "undefined") {
                        localStorage.setItem("ecomanager_role_pins", JSON.stringify(updated));
                      }
                    }}
                    className="w-28 border rounded px-2.5 py-1 text-center font-mono font-bold bg-white"
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end pt-2">
              <button onClick={() => setShowPinSettings(false)} className="px-4 py-2 text-xs bg-[#134E4A] text-white font-bold rounded-lg">
                Enregistrer les PIN
              </button>
            </div>
          </div>
        </div>
      )}

      {dispatchTargets.length > 0 && (
        <div className="no-print fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-base">Attribuer un livreur ({dispatchTargets.length})</h3>
            <p className="text-xs text-amber-800 bg-amber-50 p-2.5 rounded border border-amber-200">
              Le stock physique sera déduit automatiquement dès validation.
            </p>
            <select value={selectedCourierId} onChange={(e) => setSelectedCourierId(e.target.value)} className="w-full border rounded-lg p-2 text-sm">
              {couriers.map((c: any) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button onClick={() => setDispatchTargets([])} className="px-4 py-2 text-xs border rounded-lg">Annuler</button>
              <button
                onClick={async () => {
                  await transitionMany(dispatchTargets, "dispatch", "Remis au livreur", selectedCourierId);
                  setDispatchTargets([]);
                }}
                className="px-4 py-2 text-xs bg-indigo-600 text-white font-bold rounded-lg"
              >
                Valider Dispatch
              </button>
            </div>
          </div>
        </div>
      )}

      {showNewModal && (
        <div className="no-print fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <form onSubmit={createOrder} className="bg-white rounded-xl max-w-3xl w-full p-6 space-y-4 max-h-[92vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-bold text-base text-[#134E4A]">Nouvelle Commande (Multi-produits, SKU rapide & Cadeaux)</h3>
              <button type="button" onClick={() => setShowNewModal(false)} className="text-slate-400 hover:text-slate-700 text-sm font-bold">✕</button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input required placeholder="Nom du client *" value={newForm.customer_name} onChange={(e) => setNewForm({ ...newForm, customer_name: e.target.value })} className="border rounded-lg p-2 text-sm" />
              <input required placeholder="Téléphone (05 / 06 / 07...) *" value={newForm.customer_phone} onChange={(e) => setNewForm({ ...newForm, customer_phone: e.target.value })} className="border rounded-lg p-2 text-sm" />
              <select value={newForm.wilaya_code} onChange={(e) => setNewForm({ ...newForm, wilaya_code: Number(e.target.value) })} className="border rounded-lg p-2 text-sm">
                {wilayas.map((w: any) => (
                  <option key={w.code} value={w.code}>{w.code} - {w.name_fr}</option>
                ))}
              </select>
              <input required placeholder="Commune *" value={newForm.commune} onChange={(e) => setNewForm({ ...newForm, commune: e.target.value })} className="border rounded-lg p-2 text-sm" />
            </div>

            <input required placeholder="Adresse complète *" value={newForm.address} onChange={(e) => setNewForm({ ...newForm, address: e.target.value })} className="w-full border rounded-lg p-2 text-sm" />

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-700">Articles de la commande ({newDraftItems.length})</span>
                <button
                  type="button"
                  onClick={() => {
                    const defaultVar = variants[0];
                    setNewForm({
                      ...newForm,
                      items: [...newDraftItems, { variant_id: defaultVar?.id || "", quantity: 1, item_type: "achat", sku_query: defaultVar?.sku || "" }],
                    });
                  }}
                  className="bg-[#134E4A] hover:bg-teal-800 text-white px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Ajouter un produit / cadeau
                </button>
              </div>

              <div className="space-y-2">
                {newDraftItems.map((item: any, index: number) => {
                  const selectedVar = variants.find((v: any) => v.id === item.variant_id);
                  const isGift = item.item_type === "cadeau";
                  const lineTotal = isGift ? 0 : Number(selectedVar?.sale_price || 0) * (Number(item.quantity) || 1);

                  return (
                    <div key={index} className={`grid grid-cols-12 gap-2 items-center p-2 rounded-lg border ${isGift ? "bg-amber-50/80 border-amber-300" : "bg-white border-slate-200"}`}>
                      {/* Champ SKU rapide : taper le SKU sélectionne automatiquement le produit */}
                      <div className="col-span-4 sm:col-span-2">
                        <input
                          type="text"
                          placeholder="SKU..."
                          value={item.sku_query !== undefined ? item.sku_query : selectedVar?.sku || ""}
                          onChange={(e) => {
                            const typedSku = e.target.value;
                            const found = matchVariantBySku(typedSku);
                            const updated = [...newDraftItems];
                            updated[index] = {
                              ...updated[index],
                              sku_query: typedSku,
                              variant_id: found ? found.id : updated[index].variant_id,
                            };
                            setNewForm({ ...newForm, items: updated });
                          }}
                          className="w-full border border-teal-500 rounded p-1.5 text-xs font-mono font-bold uppercase bg-teal-50/40"
                          title="Tapez le SKU pour afficher le produit automatiquement"
                        />
                      </div>

                      <select
                        value={item.variant_id}
                        onChange={(e) => {
                          const v = variants.find((x: any) => x.id === e.target.value);
                          const updated = [...newDraftItems];
                          updated[index] = { ...updated[index], variant_id: e.target.value, sku_query: v?.sku || "" };
                          setNewForm({ ...newForm, items: updated });
                        }}
                        className="col-span-8 sm:col-span-4 border rounded p-1.5 text-xs bg-white font-medium"
                      >
                        {variants.map((v: any) => (
                          <option key={v.id} value={v.id}>
                            [{v.sku}] {v.products?.name_fr} — {v.label_fr} ({Number(v.sale_price).toLocaleString()} DZD)
                          </option>
                        ))}
                      </select>

                      <div className="col-span-3 sm:col-span-2">
                        <input
                          type="number"
                          min={1}
                          value={item.quantity}
                          onChange={(e) => {
                            const updated = [...newDraftItems];
                            updated[index] = { ...updated[index], quantity: Math.max(1, Number(e.target.value)) };
                            setNewForm({ ...newForm, items: updated });
                          }}
                          className="w-full border rounded p-1.5 text-xs text-center font-bold bg-white"
                          title="Quantité"
                        />
                      </div>

                      <div className="col-span-6 sm:col-span-2">
                        <select
                          value={item.item_type || "achat"}
                          onChange={(e) => {
                            const updated = [...newDraftItems];
                            updated[index] = { ...updated[index], item_type: e.target.value };
                            setNewForm({ ...newForm, items: updated });
                          }}
                          className={`w-full border rounded p-1.5 text-xs font-bold ${isGift ? "bg-amber-100 text-amber-900 border-amber-400" : "bg-emerald-50 text-emerald-900 border-emerald-300"}`}
                        >
                          <option value="achat">🛒 Achat</option>
                          <option value="cadeau">🎁 Cadeau</option>
                        </select>
                      </div>

                      <div className="col-span-2 sm:col-span-1 text-right text-[11px] font-bold whitespace-nowrap">
                        {isGift ? <span className="text-amber-700">0 DZD</span> : <span className="text-slate-700">{lineTotal.toLocaleString()}</span>}
                      </div>

                      <div className="col-span-1 text-right">
                        {newDraftItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const updated = newDraftItems.filter((_: any, i: number) => i !== index);
                              setNewForm({ ...newForm, items: updated });
                            }}
                            className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                            title="Retirer cette ligne"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">Mode de livraison</label>
                <select value={newForm.delivery_mode} onChange={(e) => setNewForm({ ...newForm, delivery_mode: e.target.value })} className="w-full border rounded-lg p-2 text-sm">
                  <option value="domicile">Livraison à Domicile</option>
                  <option value="stop_desk">Stop-Desk (Bureau)</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">Frais de livraison (DZD)</label>
                <input type="number" min={0} placeholder="Frais livraison (DZD)" value={newForm.shipping_fee} onChange={(e) => setNewForm({ ...newForm, shipping_fee: Number(e.target.value) })} className="w-full border rounded-lg p-2 text-sm" />
              </div>
            </div>

            <div className="bg-teal-950 text-white rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>Sous-total articles : <strong>{newSubtotal.toLocaleString()} DZD</strong></div>
              <div>Livraison : <strong>{Number(newForm.shipping_fee || 0).toLocaleString()} DZD</strong></div>
              <div className="text-sm font-extrabold text-emerald-300">Total COD : {newTotalCod.toLocaleString()} DZD</div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setShowNewModal(false)} className="px-4 py-2 text-xs border rounded-lg font-semibold">Annuler</button>
              <button type="submit" className="px-5 py-2 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg">Enregistrer la commande</button>
            </div>
          </form>
        </div>
      )}

      {editingOrder && (
        <div className="no-print fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <form onSubmit={handleUpdateOrder} className="bg-white rounded-xl max-w-3xl w-full p-6 space-y-4 max-h-[92vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-bold text-base">Modifier {editingOrder.reference}</h3>
              <button type="button" onClick={() => setEditingOrder(null)} className="text-slate-400 hover:text-slate-700 text-sm font-bold">✕</button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input required value={editingOrder.customer_name} onChange={(e) => setEditingOrder({ ...editingOrder, customer_name: e.target.value })} className="border rounded-lg p-2 text-sm" />
              <input required value={editingOrder.customer_phone} onChange={(e) => setEditingOrder({ ...editingOrder, customer_phone: e.target.value })} className="border rounded-lg p-2 text-sm" />
              <select value={editingOrder.wilaya_code} onChange={(e) => setEditingOrder({ ...editingOrder, wilaya_code: Number(e.target.value) })} className="border rounded-lg p-2 text-sm">
                {wilayas.map((w: any) => (
                  <option key={w.code} value={w.code}>{w.code} - {w.name_fr}</option>
                ))}
              </select>
              <input required value={editingOrder.commune} onChange={(e) => setEditingOrder({ ...editingOrder, commune: e.target.value })} className="border rounded-lg p-2 text-sm" />
            </div>

            <input required value={editingOrder.address} onChange={(e) => setEditingOrder({ ...editingOrder, address: e.target.value })} className="w-full border rounded-lg p-2 text-sm" />

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-700">Articles & Cadeaux ({editItems.length})</span>
                <button
                  type="button"
                  onClick={() => {
                    const defaultVar = variants[0];
                    if (!defaultVar) return;
                    setEditingOrder({
                      ...editingOrder,
                      order_items: [
                        ...editItems,
                        {
                          variant_id: defaultVar.id,
                          sku_query: defaultVar.sku,
                          quantity: 1,
                          unit_price: defaultVar.sale_price,
                          unit_cost: defaultVar.cost_price,
                          item_type: "achat",
                        },
                      ],
                    });
                  }}
                  className="bg-[#134E4A] hover:bg-teal-800 text-white px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Ajouter un produit / cadeau
                </button>
              </div>

              <div className="space-y-2">
                {editItems.map((item: any, index: number) => {
                  const isGift = item.item_type === "cadeau" || Number(item.unit_price) === 0;
                  const currentVar = variants.find((x: any) => x.id === item.variant_id);
                  return (
                    <div key={index} className={`grid grid-cols-12 gap-2 items-center p-2 rounded-lg border ${isGift ? "bg-amber-50/80 border-amber-300" : "bg-white border-slate-200"}`}>
                      <div className="col-span-4 sm:col-span-2">
                        <input
                          type="text"
                          placeholder="SKU..."
                          value={item.sku_query !== undefined ? item.sku_query : currentVar?.sku || ""}
                          onChange={(e) => {
                            const typedSku = e.target.value;
                            const found = matchVariantBySku(typedSku);
                            const updated = [...editItems];
                            updated[index] = {
                              ...updated[index],
                              sku_query: typedSku,
                              variant_id: found ? found.id : updated[index].variant_id,
                              unit_price: isGift ? 0 : Number((found || currentVar)?.sale_price || 0),
                            };
                            setEditingOrder({ ...editingOrder, order_items: updated });
                          }}
                          className="w-full border border-teal-500 rounded p-1.5 text-xs font-mono font-bold uppercase bg-teal-50/40"
                        />
                      </div>

                      <select
                        value={item.variant_id}
                        onChange={(e) => {
                          const v = variants.find((x: any) => x.id === e.target.value);
                          const updated = [...editItems];
                          updated[index] = {
                            ...updated[index],
                            variant_id: e.target.value,
                            sku_query: v?.sku || "",
                            unit_price: isGift ? 0 : Number(v?.sale_price || 0),
                          };
                          setEditingOrder({ ...editingOrder, order_items: updated });
                        }}
                        className="col-span-8 sm:col-span-4 border rounded p-1.5 text-xs bg-white"
                      >
                        {variants.map((v: any) => (
                          <option key={v.id} value={v.id}>
                            [{v.sku}] {v.products?.name_fr} — {v.label_fr} ({Number(v.sale_price).toLocaleString()} DZD)
                          </option>
                        ))}
                      </select>

                      <div className="col-span-4 sm:col-span-2">
                        <input
                          type="number"
                          min={1}
                          value={item.quantity}
                          onChange={(e) => {
                            const updated = [...editItems];
                            updated[index] = { ...updated[index], quantity: Math.max(1, Number(e.target.value)) };
                            setEditingOrder({ ...editingOrder, order_items: updated });
                          }}
                          className="w-full border rounded p-1.5 text-xs text-center font-bold bg-white"
                        />
                      </div>

                      <div className="col-span-6 sm:col-span-3">
                        <select
                          value={isGift ? "cadeau" : "achat"}
                          onChange={(e) => {
                            const nextType = e.target.value;
                            const v = variants.find((x: any) => x.id === item.variant_id);
                            const updated = [...editItems];
                            updated[index] = {
                              ...updated[index],
                              item_type: nextType,
                              unit_price: nextType === "cadeau" ? 0 : Number(v?.sale_price || item.unit_price || 0),
                            };
                            setEditingOrder({ ...editingOrder, order_items: updated });
                          }}
                          className={`w-full border rounded p-1.5 text-xs font-bold ${isGift ? "bg-amber-100 text-amber-900 border-amber-400" : "bg-emerald-50 text-emerald-900 border-emerald-300"}`}
                        >
                          <option value="achat">🛒 Achat</option>
                          <option value="cadeau">🎁 Cadeau (0 DZD)</option>
                        </select>
                      </div>

                      <div className="col-span-2 sm:col-span-1 text-right">
                        {editItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const updated = editItems.filter((_: any, i: number) => i !== index);
                              setEditingOrder({ ...editingOrder, order_items: updated });
                            }}
                            className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <select value={editingOrder.delivery_mode} onChange={(e) => setEditingOrder({ ...editingOrder, delivery_mode: e.target.value })} className="border rounded-lg p-2 text-sm">
                <option value="domicile">À Domicile</option>
                <option value="stop_desk">Stop-Desk</option>
              </select>
              <input type="number" value={editingOrder.shipping_fee} onChange={(e) => setEditingOrder({ ...editingOrder, shipping_fee: Number(e.target.value) })} className="border rounded-lg p-2 text-sm" />
            </div>

            <div className="bg-slate-900 text-white rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>Articles : <strong>{editSubtotal.toLocaleString()} DZD</strong></div>
              <div>Livraison : <strong>{Number(editingOrder.shipping_fee || 0).toLocaleString()} DZD</strong></div>
              <div className="text-sm font-extrabold text-emerald-300">Nouveau Total COD : {editTotalCod.toLocaleString()} DZD</div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setEditingOrder(null)} className="px-4 py-2 text-xs border rounded-lg">Annuler</button>
              <button type="submit" className="px-5 py-2 text-xs bg-emerald-600 text-white font-bold rounded-lg">Sauvegarder</button>
            </div>
          </form>
        </div>
      )}

      {showCourierModal && (
        <div className="no-print fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <form onSubmit={handleCreateCourier} className="bg-white rounded-xl max-w-md w-full p-6 space-y-3">
            <h3 className="font-bold text-base">Ajouter un Livreur ou une Société</h3>
            <select value={courierForm.kind} onChange={(e) => setCourierForm({ ...courierForm, kind: e.target.value })} className="w-full border rounded p-2 text-sm">
              <option value="interne">Livreur Interne</option>
              <option value="societe">Société de Livraison (Yalidine, ZR Express...)</option>
            </select>
            <input required placeholder="Nom / Société" value={courierForm.name} onChange={(e) => setCourierForm({ ...courierForm, name: e.target.value })} className="w-full border rounded p-2 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <input required placeholder="Téléphone" value={courierForm.phone} onChange={(e) => setCourierForm({ ...courierForm, phone: e.target.value })} className="border rounded p-2 text-sm" />
              <input placeholder="Véhicule / Note" value={courierForm.vehicle_info} onChange={(e) => setCourierForm({ ...courierForm, vehicle_info: e.target.value })} className="border rounded p-2 text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowCourierModal(false)} className="px-4 py-2 text-xs border rounded-lg">Annuler</button>
              <button type="submit" className="px-4 py-2 text-xs bg-indigo-600 text-white font-bold rounded-lg">Enregistrer</button>
            </div>
          </form>
        </div>
      )}

      {editingCourier && (
        <div className="no-print fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <form onSubmit={handleUpdateCourier} className="bg-white rounded-xl max-w-md w-full p-6 space-y-3">
            <h3 className="font-bold text-base">Modifier Livreur / Société</h3>
            <select value={editingCourier.kind} onChange={(e) => setEditingCourier({ ...editingCourier, kind: e.target.value })} className="w-full border rounded p-2 text-sm">
              <option value="interne">Livreur Interne</option>
              <option value="societe">Société de Livraison</option>
            </select>
            <input required value={editingCourier.name} onChange={(e) => setEditingCourier({ ...editingCourier, name: e.target.value })} className="w-full border rounded p-2 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <input required value={editingCourier.phone} onChange={(e) => setEditingCourier({ ...editingCourier, phone: e.target.value })} className="border rounded p-2 text-sm" />
              <input value={editingCourier.vehicle_info || ""} onChange={(e) => setEditingCourier({ ...editingCourier, vehicle_info: e.target.value })} className="border rounded p-2 text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingCourier(null)} className="px-4 py-2 text-xs border rounded-lg">Annuler</button>
              <button type="submit" className="px-4 py-2 text-xs bg-emerald-600 text-white font-bold rounded-lg">Sauvegarder</button>
            </div>
          </form>
        </div>
      )}

      {showProductModal && (
        <div className="no-print fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <form onSubmit={handleCreateProduct} className="bg-white rounded-xl max-w-lg w-full p-6 space-y-3">
            <h3 className="font-bold text-base">Nouveau Produit Lina literie</h3>
            <div className="grid grid-cols-2 gap-3">
              <input required placeholder="Nom produit (FR) *" value={productForm.name_fr} onChange={(e) => setProductForm({ ...productForm, name_fr: e.target.value })} className="border rounded p-2 text-sm" />
              <input placeholder="Nom Arabe (optionnel)" value={productForm.name_ar} onChange={(e) => setProductForm({ ...productForm, name_ar: e.target.value })} className="border rounded p-2 text-sm" />
              <input required placeholder="Dimension / Variante *" value={productForm.label_fr} onChange={(e) => setProductForm({ ...productForm, label_fr: e.target.value })} className="border rounded p-2 text-sm" />
              <input placeholder="SKU (auto si vide)" value={productForm.sku} onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })} className="border rounded p-2 text-sm" />
              <input type="number" min={0} placeholder="Prix achat (DZD)" value={productForm.cost_price || ""} onChange={(e) => setProductForm({ ...productForm, cost_price: Number(e.target.value) })} className="border rounded p-2 text-sm" />
              <input required type="number" min={1} placeholder="Prix vente (DZD) *" value={productForm.sale_price || ""} onChange={(e) => setProductForm({ ...productForm, sale_price: Number(e.target.value) })} className="border rounded p-2 text-sm font-bold text-emerald-700" />
              <input required type="number" min={0} placeholder="Stock initial *" value={productForm.stock_physical} onChange={(e) => setProductForm({ ...productForm, stock_physical: Number(e.target.value) })} className="border rounded p-2 text-sm" />
              <input type="number" min={0} placeholder="Alerte stock bas" value={productForm.min_stock_alert} onChange={(e) => setProductForm({ ...productForm, min_stock_alert: Number(e.target.value) })} className="border rounded p-2 text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowProductModal(false)} className="px-4 py-2 text-xs border rounded-lg">Annuler</button>
              <button type="submit" className="px-4 py-2 text-xs bg-[#134E4A] text-white font-bold rounded-lg">Enregistrer</button>
            </div>
          </form>
        </div>
      )}

      {editingVariant && (
        <div className="no-print fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <form onSubmit={handleUpdateVariant} className="bg-white rounded-xl max-w-md w-full p-6 space-y-3">
            <h3 className="font-bold text-base">Modifier Produit / Prix / Stock</h3>
            <input required value={editingVariant.products?.name_fr || ""} onChange={(e) => setEditingVariant({ ...editingVariant, products: { ...editingVariant.products, name_fr: e.target.value } })} className="w-full border rounded p-2 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <input value={editingVariant.label_fr} onChange={(e) => setEditingVariant({ ...editingVariant, label_fr: e.target.value })} className="border rounded p-2 text-sm" />
              <input value={editingVariant.sku} onChange={(e) => setEditingVariant({ ...editingVariant, sku: e.target.value })} className="border rounded p-2 text-sm" />
              <input type="number" value={editingVariant.cost_price} onChange={(e) => setEditingVariant({ ...editingVariant, cost_price: Number(e.target.value) })} className="border rounded p-2 text-sm" />
              <input type="number" value={editingVariant.sale_price} onChange={(e) => setEditingVariant({ ...editingVariant, sale_price: Number(e.target.value) })} className="border rounded p-2 text-sm font-bold text-emerald-700" />
            </div>
            <input type="number" value={editingVariant.stock_physical} onChange={(e) => setEditingVariant({ ...editingVariant, stock_physical: Number(e.target.value) })} className="w-full border rounded p-2 text-sm font-bold" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingVariant(null)} className="px-4 py-2 text-xs border rounded-lg">Annuler</button>
              <button type="submit" className="px-4 py-2 text-xs bg-emerald-600 text-white font-bold rounded-lg">Sauvegarder</button>
            </div>
          </form>
        </div>
      )}

      {printDoc && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 overflow-auto">
          <div className="bg-white rounded-xl max-w-4xl w-full p-6 space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="no-print flex flex-wrap justify-between items-center gap-2 border-b pb-3">
              <h3 className="font-bold">
                {printDoc.type === "product_qr"
                  ? `Étiquettes Thermiques QR (${printDoc.items?.length || 0})`
                  : "Aperçu avant impression"}
              </h3>

              <div className="flex flex-wrap items-center gap-2">
                {printDoc.type === "product_qr" && (
                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border text-xs">
                    {(["50x30", "58x40", "100x150"] as ThermalSize[]).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setThermalSize(sz)}
                        className={`px-2.5 py-1 rounded font-bold ${
                          thermalSize === sz ? "bg-[#134E4A] text-white" : "text-slate-700 hover:bg-white"
                        }`}
                      >
                        {thermalConfig[sz].label}
                      </button>
                    ))}
                  </div>
                )}

                <button onClick={() => window.print()} className="bg-slate-900 text-white px-4 py-1.5 rounded-lg text-xs font-bold">Imprimer</button>
                <button onClick={() => setPrintDoc(null)} className="border px-3 py-1.5 rounded-lg text-xs">Fermer</button>
              </div>
            </div>

            {printDoc.type === "product_qr" && (
              <div className={`grid ${activeThermal.gridCls}`}>
                {(printDoc.items || []).map((lbl: any, idx: number) => {
                  const qrPayload = JSON.stringify({
                    sku: lbl.sku,
                    produit: lbl.productName,
                    date: lbl.dateInjection,
                  });
                  return (
                    <div
                      key={idx}
                      className={`border-2 border-black rounded flex flex-col items-center justify-between text-center text-black bg-white break-inside-avoid ${activeThermal.boxCls}`}
                    >
                      <span className="text-[8px] font-black uppercase tracking-wider">LINA LITERIE</span>
                      <QRCodeSVG value={qrPayload} size={activeThermal.qrSize} level="M" />
                      <div className="mt-1 pt-1 border-t border-black w-full">
                        <p className={`${activeThermal.titleCls} uppercase`}>{lbl.productName}</p>
                        {lbl.variantLabel && <p className={activeThermal.subCls}>{lbl.variantLabel}</p>}
                        <p className={`${activeThermal.subCls} font-mono`}>SKU: {lbl.sku}</p>
                        <p className={activeThermal.subCls}>Date : {lbl.dateInjection}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {(printDoc.type === "label" || printDoc.type === "bulk_labels") && (
              <div className="space-y-4">
                {(printDoc.type === "label" && printDoc.order ? [printDoc.order] : printDoc.ordersList || []).map((ord: any) => (
                  <div key={ord.id} className="border-2 border-black p-4 max-w-sm mx-auto space-y-3 text-black">
                    <div className="flex justify-between items-center border-b border-black pb-2">
                      <div>
                        <BrandLogo variant="dark" className="h-9 w-auto" />
                        <p className="text-xs font-mono mt-1">{ord.reference}</p>
                      </div>
                      <QRCodeSVG value={ord.reference} size={72} />
                    </div>
                    <div className="text-sm space-y-1">
                      <p className="font-bold text-base uppercase">{ord.wilayas?.name_fr}</p>
                      <p><strong>Client :</strong> {ord.customer_name}</p>
                      <p className="text-base font-bold">Tél : {ord.customer_phone}</p>
                      <p className="text-xs">{ord.commune} — {ord.address}</p>
                      <p className="text-[11px] pt-1 border-t border-dashed border-black">
                        <strong>Colis :</strong>{" "}
                        {(ord.order_items || [])
                          .map((it: any) => `${it.quantity}x ${it.product_variants?.products?.name_fr || "Article"}${it.item_type === "cadeau" || Number(it.unit_price) === 0 ? " [CADEAU]" : ""}`)
                          .join(", ")}
                      </p>
                    </div>
                    <div className="border-t border-black pt-2 flex justify-between items-center">
                      <span className="text-xs uppercase font-bold">{ord.delivery_mode}</span>
                      <span className="text-lg font-black">{Number(ord.total_cod).toLocaleString()} DZD</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {printDoc.type === "bl" && printDoc.order && (
              <div className="border p-6 space-y-4 text-black">
                <div className="flex justify-between items-center border-b pb-3">
                  <div>
                    <BrandLogo variant="dark" className="h-10 w-auto mb-1" />
                    <h2 className="text-lg font-bold">BON DE LIVRAISON / وصل التسليم</h2>
                    <p className="text-sm font-mono">{printDoc.order.reference}</p>
                  </div>
                  <QRCodeSVG value={printDoc.order.reference} size={64} />
                </div>
                <div className="text-sm">
                  <p><strong>Destinataire :</strong> {printDoc.order.customer_name} ({printDoc.order.customer_phone})</p>
                  <p><strong>Adresse :</strong> {printDoc.order.wilayas?.name_fr}, {printDoc.order.commune} - {printDoc.order.address}</p>
                </div>
                <table className="w-full border text-sm">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="border p-2 text-left">Article</th>
                      <th className="border p-2">Qté</th>
                      <th className="border p-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {printDoc.order.order_items?.map((it: any) => {
                      const isGift = it.item_type === "cadeau" || Number(it.unit_price) === 0;
                      return (
                        <tr key={it.id}>
                          <td className="border p-2">
                            {it.product_variants?.products?.name_fr} ({it.product_variants?.label_fr}){" "}
                            {isGift && <strong className="text-xs uppercase">[CADEAU / هدية]</strong>}
                          </td>
                          <td className="border p-2 text-center">{it.quantity}</td>
                          <td className="border p-2 text-right">{isGift ? "0 DZD (Gratuit)" : `${(Number(it.unit_price) * it.quantity).toLocaleString()} DZD`}</td>
                        </tr>
                      );
                    })}
                    <tr>
                      <td colSpan={2} className="border p-2 text-right font-semibold">Livraison</td>
                      <td className="border p-2 text-right">{Number(printDoc.order.shipping_fee).toLocaleString()} DZD</td>
                    </tr>
                    <tr>
                      <td colSpan={2} className="border p-2 text-right font-bold">NET À PAYER (COD)</td>
                      <td className="border p-2 text-right font-bold">{Number(printDoc.order.total_cod).toLocaleString()} DZD</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {printDoc.type === "manifest" && printDoc.courier && (
              <div className="border p-6 space-y-4 text-black">
                <BrandLogo variant="dark" className="h-9 w-auto mb-1" />
                <h2 className="text-base font-bold border-b pb-2">FEUILLE DE ROUTE LIVREUR / كشف تسليم الموزع</h2>
                <p className="text-sm"><strong>Livreur / Société :</strong> {printDoc.courier.name} ({printDoc.courier.phone})</p>
                <table className="w-full border text-xs">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="border p-2">Réf</th>
                      <th className="border p-2">Client</th>
                      <th className="border p-2">Téléphone</th>
                      <th className="border p-2">Wilaya</th>
                      <th className="border p-2 text-right">COD (DZD)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders
                      .filter((o: any) => o.courier_id === printDoc.courier.id && ["dispatch", "en_livraison"].includes(o.status))
                      .map((o: any) => (
                        <tr key={o.id}>
                          <td className="border p-2 font-mono">{o.reference}</td>
                          <td className="border p-2">{o.customer_name}</td>
                          <td className="border p-2">{o.customer_phone}</td>
                          <td className="border p-2">{o.wilayas?.name_fr}</td>
                          <td className="border p-2 text-right font-bold">{Number(o.total_cod).toLocaleString()}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
                <div className="grid grid-cols-2 gap-8 pt-8 text-xs">
                  <div className="border-t border-black pt-2 text-center">Signature Magasin / Préparateur</div>
                  <div className="border-t border-black pt-2 text-center">Signature Livreur</div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}