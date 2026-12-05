"use client";

import React, { useState, useEffect } from "react";
import { QRCodeSVG } from "qrcode.react";
import { BrandLogo } from "@/components/BrandLogo";
import { Plus, Trash2, Users, UserPlus, Edit3 } from "lucide-react";

type ThermalSize = "50x30" | "58x40" | "100x150";

export interface WarrantyTemplate {
  headerBrand: string;
  title: string;
  subtitle: string;
  duration: string;
  bodyText: string;
  footerDisclaimer: string;
}

const DEFAULT_WARRANTY: WarrantyTemplate = {
  headerBrand: "Lina literie",
  title: "ATTESTATION DE GARANTIE",
  subtitle: "Garantie de Qualité Lina Literie – Matelas Orthopédique (D30)",
  duration: "10 ANS",
  bodyText: `Chez Lina Literie, nous garantissons la qualité exceptionnelle de nos matelas orthopédiques (D30) pour une durée de 10 ans à compter de la date de livraison. Cette garantie couvre les défauts de fabrication, les matériaux défectueux ainsi que les altérations prématurées des propriétés structurelles du matelas.

Elle s'applique exclusivement aux produits Lina Literie achetés directement auprès de notre maison mère, de nos revendeurs agréés, ou via notre site officiel.

En cas de défaut couvert par la garantie, veuillez contacter notre service client en fournissant une preuve d'achat. Nous nous réservons le droit d'inspecter le produit afin de confirmer l'admissibilité de la réclamation.

Exclusions de garantie : cette garantie ne couvre pas les dommages causés par une mauvaise utilisation, un entretien inadéquat ou des modifications non autorisées. Elle n'inclut pas non plus les changements liés aux préférences personnelles de confort.

Pour maintenir la validité de la garantie, veuillez suivre attentivement les instructions d'entretien fournies. Les matelas doivent être utilisés avec un sommier approprié et protégés par une housse adéquate.

Lina Literie s'engage à traiter toute réclamation dans les meilleurs délais conformément aux conditions énoncées. Nous espérons que vous apprécierez nos produits et vous offrons un sommeil de qualité pour de nombreuses années à venir.`,
  footerDisclaimer: "Le client assume l'entière responsabilité des erreurs de dimensions communiquées.",
};

function OfficialStamp({ dateStr }: { dateStr?: string }) {
  return (
    <div className="inline-flex flex-col items-center select-none">
      <svg width="165" height="165" viewBox="0 0 220 220" className="text-[#1d3587]">
        <defs>
          <path id="topArc" d="M 28,110 A 82,82 0 1,1 192,110" />
          <path id="bottomArc" d="M 192,110 A 82,82 0 1,1 28,110" />
        </defs>
        <circle cx="110" cy="110" r="102" fill="none" stroke="currentColor" strokeWidth="3.5" />
        <circle cx="110" cy="110" r="95" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="110" cy="110" r="68" fill="none" stroke="currentColor" strokeWidth="1.5" />

        <text fill="currentColor" fontSize="18" fontWeight="900" letterSpacing="4">
          <textPath href="#topArc" startOffset="50%" textAnchor="middle">
            LINA LITERIE
          </textPath>
        </text>

        <text x="24" y="116" fill="currentColor" fontSize="16" fontWeight="bold">★</text>
        <text x="182" y="116" fill="currentColor" fontSize="16" fontWeight="bold">★</text>

        <text fill="currentColor" fontSize="15.5" fontWeight="800" letterSpacing="2.5">
          <textPath href="#bottomArc" startOffset="50%" textAnchor="middle">
            KADRI Mustapha
          </textPath>
        </text>

        <g transform="rotate(-14 110 110)" textAnchor="middle" fill="currentColor" fontWeight="700">
          <text x="110" y="74" fontSize="10.5">Cité</text>
          <text x="110" y="87" fontSize="10">Résidentielle Urbaine</text>
          <text x="110" y="100" fontSize="10">Sect. N°07 Ain Naadja</text>
          <text x="110" y="113" fontSize="10">Local N°04</text>
          <text x="110" y="126" fontSize="10">Gué de Constantine</text>
          <text x="110" y="139" fontSize="10.5" fontWeight="800">ALGER</text>
          <text x="110" y="152" fontSize="9.2" fontWeight="800">R.C N° : 16/00-5924766 A 26</text>
        </g>

        <path
          d="M 88,42 C 95,85 115,135 104,178 C 98,155 122,102 132,78"
          fill="none"
          stroke="#1e293b"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      {dateStr && <span className="text-[13px] font-bold font-mono text-slate-600 -mt-2">{dateStr}</span>}
    </div>
  );
}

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
  showStaffModal,
  setShowStaffModal,
  staffList,
  onCreateStaff,
  onDeleteStaff,
}: any) {
  const [thermalSize, setThermalSize] = useState<ThermalSize>("50x30");
  const [newStaff, setNewStaff] = useState({ full_name: "", role: "confirmateur", pin_code: "" });

  const [warrantyTpl, setWarrantyTpl] = useState<WarrantyTemplate>(DEFAULT_WARRANTY);
  const [editingWarranty, setEditingWarranty] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("lina_literie_warranty_tpl_v2");
        if (saved) setWarrantyTpl({ ...DEFAULT_WARRANTY, ...JSON.parse(saved) });
      } catch {
        // Ignorer
      }
    }
  }, []);

  const saveWarrantyTpl = (updated: WarrantyTemplate) => {
    setWarrantyTpl(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem("lina_literie_warranty_tpl_v2", JSON.stringify(updated));
    }
  };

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
      titleCls: "text-[12px] font-bold font-black leading-tight",
      subCls: "text-[8px] leading-tight",
      gridCls: "grid-cols-2 sm:grid-cols-3 gap-2 justify-items-center",
    },
    "58x40": {
      label: "58 × 40 mm (Moyen rouleau)",
      boxCls: "w-[219px] min-h-[151px] p-2",
      qrSize: 76,
      titleCls: "text-[14px] font-extrabold font-black leading-tight",
      subCls: "text-[12px] font-bold leading-tight",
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
      {showStaffModal && (
        <div className="no-print fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-xl w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-bold text-base flex items-center gap-2 text-[#134E4A]">
                <Users className="w-5 h-5" /> Équipe & Codes PIN Individuels
              </h3>
              <button type="button" onClick={() => setShowStaffModal(false)} className="text-slate-400 font-bold">✕</button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newStaff.full_name.trim() || !newStaff.pin_code.trim()) return;
                await onCreateStaff(newStaff);
                setNewStaff({ full_name: "", role: "confirmateur", pin_code: "" });
              }}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2 bg-slate-50 p-3 rounded-lg border"
            >
              <input
                required
                placeholder="Prénom & Nom (ex. Sarah)"
                value={newStaff.full_name}
                onChange={(e) => setNewStaff({ ...newStaff, full_name: e.target.value })}
                className="sm:col-span-5 border rounded px-2.5 py-1.5 text-xs bg-white"
              />
              <select
                value={newStaff.role}
                onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })}
                className="sm:col-span-4 border rounded px-2 py-1.5 text-xs bg-white font-semibold"
              >
                <option value="confirmateur">Confirmateur</option>
                <option value="preparateur">Préparateur</option>
                <option value="livreur">Livreur</option>
                <option value="admin">Admin (Gérant)</option>
              </select>
              <input
                required
                maxLength={6}
                placeholder="PIN (4 chiffres)"
                value={newStaff.pin_code}
                onChange={(e) => setNewStaff({ ...newStaff, pin_code: e.target.value.replace(/\D/g, "") })}
                className="sm:col-span-3 border rounded px-2 py-1.5 text-xs text-center font-mono font-bold bg-white"
              />
              <button
                type="submit"
                className="sm:col-span-12 bg-[#134E4A] hover:bg-teal-800 text-white py-1.5 rounded text-xs font-bold flex items-center justify-center gap-1"
              >
                <UserPlus className="w-3.5 h-3.5" /> Ajouter cet employé
              </button>
            </form>

            <div className="border rounded-lg overflow-hidden max-h-64 overflow-y-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100 uppercase text-[13px] font-bold">
                  <tr>
                    <th className="p-2.5">Employé</th>
                    <th className="p-2.5">Poste / Rôle</th>
                    <th className="p-2.5 text-center">Code PIN</th>
                    <th className="p-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {(staffList || []).map((st: any) => (
                    <tr key={st.id} className="hover:bg-slate-50">
                      <td className="p-2.5 font-bold text-slate-900">{st.full_name}</td>
                      <td className="p-2.5 capitalize">{st.role}</td>
                      <td className="p-2.5 text-center font-mono font-bold text-teal-800 bg-teal-50/50">{st.pin_code}</td>
                      <td className="p-2.5 text-right">
                        {st.pin_code !== "0000" && (
                          <button
                            type="button"
                            onClick={() => onDeleteStaff(st)}
                            className="text-rose-600 hover:bg-rose-50 p-1 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
          <form onSubmit={createOrder} className="bg-white rounded-xl max-w-3xl w-full p-5 sm:p-6 space-y-4 max-h-[92vh] overflow-y-auto shadow-xl">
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input required placeholder="Adresse complète *" value={newForm.address} onChange={(e) => setNewForm({ ...newForm, address: e.target.value })} className="border rounded-lg p-2 text-sm" />
              <input placeholder="Remarque livraison (ex. Urgent, appel avant...)" value={newForm.remarque || ""} onChange={(e) => setNewForm({ ...newForm, remarque: e.target.value })} className="border rounded-lg p-2 text-sm" />
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-700">Articles ({newDraftItems.length})</span>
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
                  <Plus className="w-3.5 h-3.5" /> Ajouter produit / cadeau
                </button>
              </div>

              <div className="space-y-2">
                {newDraftItems.map((item: any, index: number) => {
                  const selectedVar = variants.find((v: any) => v.id === item.variant_id);
                  const isGift = item.item_type === "cadeau";
                  const lineTotal = isGift ? 0 : Number(selectedVar?.sale_price || 0) * (Number(item.quantity) || 1);

                  return (
                    <div key={index} className={`grid grid-cols-12 gap-2 items-center p-2 rounded-lg border ${isGift ? "bg-amber-50/80 border-amber-300" : "bg-white border-slate-200"}`}>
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

                      <div className="col-span-2 sm:col-span-1 text-right text-[14px] font-extrabold font-bold whitespace-nowrap">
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
                <label className="text-[14px] font-extrabold font-semibold text-slate-600 block mb-1">Mode de livraison</label>
                <select value={newForm.delivery_mode} onChange={(e) => setNewForm({ ...newForm, delivery_mode: e.target.value })} className="w-full border rounded-lg p-2 text-sm">
                  <option value="domicile">Livraison à domicile</option>
                  <option value="stop_desk">Stop-Desk (Bureau)</option>
                </select>
              </div>
              <div>
                <label className="text-[14px] font-extrabold font-semibold text-slate-600 block mb-1">Frais de livraison (DZD)</label>
                <input type="number" min={0} value={newForm.shipping_fee} onChange={(e) => setNewForm({ ...newForm, shipping_fee: Number(e.target.value) })} className="w-full border rounded-lg p-2 text-sm" />
              </div>
            </div>

            <div className="bg-teal-950 text-white rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>Sous-total : <strong>{newSubtotal.toLocaleString()} DZD</strong></div>
              <div>Livraison : <strong>{Number(newForm.shipping_fee || 0).toLocaleString()} DZD</strong></div>
              <div className="text-sm font-extrabold text-emerald-300">Total COD : {newTotalCod.toLocaleString()} DZD</div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setShowNewModal(false)} className="px-4 py-2 text-xs border rounded-lg font-semibold">Annuler</button>
              <button type="submit" className="px-5 py-2 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg">Enregistrer</button>
            </div>
          </form>
        </div>
      )}

      {editingOrder && (
        <div className="no-print fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <form onSubmit={handleUpdateOrder} className="bg-white rounded-xl max-w-3xl w-full p-5 sm:p-6 space-y-4 max-h-[92vh] overflow-y-auto shadow-xl">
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input required value={editingOrder.address} onChange={(e) => setEditingOrder({ ...editingOrder, address: e.target.value })} className="border rounded-lg p-2 text-sm" />
              <input placeholder="Remarque livraison..." value={editingOrder.remarque || ""} onChange={(e) => setEditingOrder({ ...editingOrder, remarque: e.target.value })} className="border rounded-lg p-2 text-sm" />
            </div>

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
                  <Plus className="w-3.5 h-3.5" /> Ajouter produit / cadeau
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
                <option value="domicile">Livraison à domicile</option>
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
        <div className="print-modal-wrapper fixed inset-0 bg-black/60 flex items-center justify-center p-2 sm:p-4 z-50 overflow-auto">
          <div className="print-modal-card bg-white rounded-xl max-w-4xl w-full p-4 sm:p-6 space-y-4 max-h-[94vh] overflow-y-auto">
            <div className="no-print flex flex-wrap justify-between items-center gap-2 border-b pb-3">
              <h3 className="font-bold text-sm sm:text-base">
                {printDoc.type === "product_qr"
                  ? `Étiquettes Thermiques QR (${printDoc.items?.length || 0})`
                  : printDoc.type === "bl"
                  ? "Page 1 : Bon de Livraison A4 • Page 2 : Attestation de Garantie A4"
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
                        className={`px-2 py-1 rounded font-bold ${
                          thermalSize === sz ? "bg-[#134E4A] text-white" : "text-slate-700 hover:bg-white"
                        }`}
                      >
                        {thermalConfig[sz].label}
                      </button>
                    ))}
                  </div>
                )}

                {printDoc.type === "bl" && (
                  <button
                    type="button"
                    onClick={() => setEditingWarranty(!editingWarranty)}
                    className="bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> {editingWarranty ? "Fermer l'éditeur" : "Modifier Garantie"}
                  </button>
                )}

                <button onClick={() => window.print()} className="bg-slate-900 text-white px-4 py-1.5 rounded-lg text-xs font-bold">Imprimer (2 Pages A4)</button>
                <button onClick={() => setPrintDoc(null)} className="border px-3 py-1.5 rounded-lg text-xs">Fermer</button>
              </div>
            </div>

            {printDoc.type === "bl" && editingWarranty && (
              <div className="no-print bg-amber-50 border border-amber-300 rounded-xl p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-950 uppercase">Personnaliser l&apos;Attestation de Garantie</span>
                  <button
                    type="button"
                    onClick={() => saveWarrantyTpl(DEFAULT_WARRANTY)}
                    className="text-rose-700 underline font-semibold"
                  >
                    Réinitialiser texte officiel
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="font-bold block mb-1">Titre</label>
                    <input
                      value={warrantyTpl.title}
                      onChange={(e) => saveWarrantyTpl({ ...warrantyTpl, title: e.target.value })}
                      className="w-full border rounded p-1.5 bg-white"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Sous-titre produit</label>
                    <input
                      value={warrantyTpl.subtitle}
                      onChange={(e) => saveWarrantyTpl({ ...warrantyTpl, subtitle: e.target.value })}
                      className="w-full border rounded p-1.5 bg-white"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">Durée garantie</label>
                    <input
                      value={warrantyTpl.duration}
                      onChange={(e) => saveWarrantyTpl({ ...warrantyTpl, duration: e.target.value })}
                      className="w-full border rounded p-1.5 bg-white font-bold"
                    />
                  </div>
                </div>
                <div>
                  <label className="font-bold block mb-1">Texte complet de l&apos;attestation</label>
                  <textarea
                    rows={8}
                    value={warrantyTpl.bodyText}
                    onChange={(e) => saveWarrantyTpl({ ...warrantyTpl, bodyText: e.target.value })}
                    className="w-full border rounded p-2 bg-white leading-relaxed"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Clause finale (dimensions)</label>
                  <input
                    value={warrantyTpl.footerDisclaimer}
                    onChange={(e) => saveWarrantyTpl({ ...warrantyTpl, footerDisclaimer: e.target.value })}
                    className="w-full border rounded p-1.5 bg-white"
                  />
                </div>
              </div>
            )}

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
                      <p className="text-[14px] font-extrabold pt-1 border-t border-dashed border-black">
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

            {/* ========================================================================== */}
            {/* FEUILLE 1 A4 : BON DE LIVRAISON BIEN ENCADRÉ                               */}
            {/* FEUILLE 2 A4 : ATTESTATION DE GARANTIE BIEN ENCADRÉE                       */}
            {/* ========================================================================== */}
            {printDoc.type === "bl" && printDoc.order && (
              <div className="space-y-8 text-black font-sans">
                {/* --- PAGE 1 A4 : BON DE LIVRAISON --- */}
                <div className="a4-sheet border-[3px] border-[#134E4A] p-1.5 bg-white flex flex-col justify-between">
                  <div className="border border-slate-800 p-6 sm:p-8 flex-1 flex flex-col justify-between space-y-5">
                    <div className="space-y-5">
                      {/* Bandeau titre */}
                      <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4 gap-4">
                        <div className="space-y-1">
                          <BrandLogo variant="dark" className="h-11 w-auto" />
                          <p className="text-xs font-extrabold text-[#134E4A] uppercase pt-1">
                            Fabrication &amp; Vente de Literie • Alger
                          </p>
                          <p className="text-[14px] font-extrabold text-slate-600">
                            Cité Résidentielle Urbaine Sect. N°07 Ain Naadja, Local N°04, Gué de Constantine
                          </p>
                          <p className="text-[14px] font-extrabold font-bold text-slate-800">Service Client : 0770 72 22 11</p>
                        </div>

                        <div className="text-right space-y-1 shrink-0 border-2 border-slate-900 rounded-lg px-3.5 py-2 bg-slate-50">
                          <h2 className="text-base font-black uppercase text-[#134E4A]">BON DE LIVRAISON</h2>
                          <p className="text-xs font-mono font-extrabold text-slate-900">N° {printDoc.order.reference}</p>
                          <p className="text-[14px] font-extrabold font-semibold">
                            Date : {new Date(printDoc.order.created_at || Date.now()).toLocaleDateString("fr-DZ")}
                          </p>
                          <div className="flex justify-end pt-1">
                            <QRCodeSVG value={printDoc.order.reference} size={58} />
                          </div>
                        </div>
                      </div>

                      {/* Cadre Acheteur & Livraison */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-2 border-slate-800 rounded-lg p-3.5 bg-slate-50/70 text-xs">
                        <div className="space-y-1">
                          <p className="text-[13px] font-bold font-black uppercase text-[#134E4A] border-b border-slate-300 pb-0.5">
                            Informations Client / Acheteur
                          </p>
                          <p className="text-sm font-black uppercase text-slate-900">{printDoc.order.customer_name}</p>
                          <p><strong>Téléphone :</strong> <span className="font-mono font-bold">{printDoc.order.customer_phone}</span></p>
                          <p><strong>Wilaya :</strong> {printDoc.order.wilaya_code} - {printDoc.order.wilayas?.name_fr || ""}</p>
                          <p><strong>Commune :</strong> {printDoc.order.commune}</p>
                          <p><strong>Adresse :</strong> {printDoc.order.address}</p>
                        </div>

                        <div className="space-y-1 sm:border-l sm:pl-4 border-slate-300">
                          <p className="text-[13px] font-bold font-black uppercase text-[#134E4A] border-b border-slate-300 pb-0.5">
                            Détails de Livraison
                          </p>
                          <p><strong>Méthode :</strong> {printDoc.order.delivery_mode === "stop_desk" ? "Stop-Desk (Bureau)" : "Livraison à domicile"}</p>
                          <p><strong>Livreur / Société :</strong> {printDoc.order.couriers?.name || "Lina Literie"}</p>
                          <p><strong>Garantie :</strong> Attestation jointe en Page 2 ({warrantyTpl.duration})</p>
                          {printDoc.order.remarque && (
                            <p className="pt-1 text-rose-900 font-semibold">
                              <strong>Remarque :</strong> {printDoc.order.remarque}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Tableau Cadrillé des Articles */}
                      <table className="w-full border-collapse border-2 border-slate-900 text-xs">
                        <thead>
                          <tr className="bg-[#134E4A] text-white uppercase font-bold">
                            <th className="border border-slate-900 py-2 px-2.5 text-left">SKU</th>
                            <th className="border border-slate-900 py-2 px-2.5 text-left">Produit</th>
                            <th className="border border-slate-900 py-2 px-2.5 text-left">Option / Dim.</th>
                            <th className="border border-slate-900 py-2 px-2 text-center">Qté</th>
                            <th className="border border-slate-900 py-2 px-2.5 text-right">Prix Unit.</th>
                            <th className="border border-slate-900 py-2 px-2.5 text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {printDoc.order.order_items?.map((it: any) => {
                            const isGift = it.item_type === "cadeau" || Number(it.unit_price) === 0;
                            const unitP = isGift ? 0 : Number(it.unit_price || 0);
                            const rowTotal = unitP * Number(it.quantity || 1);
                            return (
                              <tr key={it.id}>
                                <td className="border border-slate-800 py-2 px-2.5 font-mono font-bold">{it.product_variants?.sku || "-"}</td>
                                <td className="border border-slate-800 py-2 px-2.5 font-bold">
                                  {it.product_variants?.products?.name_fr}{" "}
                                  {isGift && <span className="text-[13px] font-bold font-extrabold bg-amber-200 px-1.5 py-0.5 rounded ml-1">[CADEAU]</span>}
                                </td>
                                <td className="border border-slate-800 py-2 px-2.5">{it.product_variants?.label_fr || "-"}</td>
                                <td className="border border-slate-800 py-2 px-2 text-center font-bold">{it.quantity}</td>
                                <td className="border border-slate-800 py-2 px-2.5 text-right">{unitP.toLocaleString()} DZD</td>
                                <td className="border border-slate-800 py-2 px-2.5 text-right font-bold">{rowTotal.toLocaleString()} DZD</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Bas de page 1 : Totaux encadrés + Signatures + Cachet */}
                    <div className="space-y-4 pt-4">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
                        <div className="border border-slate-400 rounded-lg p-3 text-xs w-full sm:w-64 h-28 flex flex-col justify-between bg-slate-50/50">
                          <span className="font-bold uppercase text-[13px] font-bold text-slate-600">Signature &amp; Accord du Client</span>
                          <span className="text-[13px] font-bold text-slate-500">Reçu conforme : {printDoc.order.customer_name}</span>
                        </div>

                        <div className="w-full sm:w-72 border-2 border-slate-900 rounded-lg overflow-hidden text-xs">
                          <div className="flex justify-between px-3 py-1.5 border-b border-slate-300">
                            <span className="font-bold">Sous total :</span>
                            <span className="font-bold">{Number(printDoc.order.subtotal_amount).toLocaleString()} DZD</span>
                          </div>
                          <div className="flex justify-between px-3 py-1.5 border-b border-slate-300">
                            <span className="font-bold">Livraison :</span>
                            <span className="font-bold">{Number(printDoc.order.shipping_fee).toLocaleString()} DZD</span>
                          </div>
                          <div className="flex justify-between px-3 py-2 bg-[#134E4A] text-white text-sm font-black">
                            <span>TOTAL À PAYER :</span>
                            <span>{Number(printDoc.order.total_cod).toLocaleString()} DZD</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-between items-center border-t border-slate-300 pt-2">
                        <span className="text-[13px] font-bold text-slate-500 font-semibold">Page 1 / 2 — Bon de Livraison Officiel Lina Literie</span>
                        <OfficialStamp />
                      </div>
                    </div>
                  </div>
                </div>

                {/* --- PAGE 2 A4 : ATTESTATION DE GARANTIE SÉPARÉE & ENCADRÉE --- */}
                <div className="a4-sheet border-[3px] border-[#134E4A] p-1.5 bg-white flex flex-col justify-between">
                  <div className="border-2 border-slate-800 p-7 sm:p-10 flex-1 flex flex-col justify-between space-y-5">
                    <div className="space-y-5">
                      {/* En-tête encadré */}
                      <div className="flex flex-col items-center text-center border-b-2 border-[#134E4A] pb-4 space-y-2">
                        <BrandLogo variant="dark" className="h-14 w-auto" />
                        <div className="bg-[#134E4A] text-white px-6 py-1.5 rounded-full mt-2">
                          <h1 className="text-lg sm:text-xl font-black tracking-wider uppercase">{warrantyTpl.title}</h1>
                        </div>
                        <h2 className="text-sm sm:text-base font-extrabold text-slate-900">{warrantyTpl.subtitle}</h2>
                      </div>

                      {/* Cadre nominatif Acheteur & Date */}
                      <div className="border-2 border-[#134E4A] bg-teal-50/50 rounded-lg p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <span className="text-[13px] font-bold font-bold uppercase text-slate-500 block">Attribuée à l&apos;acheteur</span>
                          <span className="text-base font-black uppercase text-slate-950">{printDoc.order.customer_name}</span>
                        </div>
                        <div className="sm:text-right">
                          <span className="text-[13px] font-bold font-bold uppercase text-slate-500 block">Date de délivrance &amp; Réf. BL</span>
                          <span className="text-sm font-black text-slate-950">
                            {new Date(printDoc.order.created_at || Date.now()).toLocaleDateString("fr-DZ")} • {printDoc.order.reference}
                          </span>
                        </div>
                        <div className="sm:col-span-2 border-t border-teal-200 pt-2">
                          <span className="text-[13px] font-bold font-bold uppercase text-slate-500 block">Produit(s) couvert(s) ({warrantyTpl.duration})</span>
                          <span className="font-extrabold text-slate-900">
                            {(printDoc.order.order_items || [])
                              .map((it: any) => `${it.quantity}× ${it.product_variants?.products?.name_fr} (${it.product_variants?.label_fr})`)
                              .join(" + ")}
                          </span>
                        </div>
                      </div>

                      {/* Corps officiel de la garantie */}
                      <div className="space-y-3 text-[12.5px] leading-relaxed text-slate-900 text-justify whitespace-pre-line">
                        {warrantyTpl.bodyText}
                      </div>
                    </div>

                    {/* Clause finale + Date + Cachet officiel */}
                    <div className="space-y-4 pt-3 border-t-2 border-slate-800">
                      <p className="text-xs font-black text-slate-900 bg-amber-50 border border-amber-300 rounded px-3 py-2 text-center">
                        {warrantyTpl.footerDisclaimer}
                      </p>

                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
                        <div className="space-y-1.5 text-xs">
                          <p className="font-bold">
                            Fait à Alger, le : {new Date(printDoc.order.created_at || Date.now()).toLocaleDateString("fr-DZ")}
                          </p>
                          <p className="font-extrabold text-sm">
                            Cette attestation est attribuée à <span className="uppercase underline">{printDoc.order.customer_name}</span>
                          </p>
                          <p className="text-[14px] font-extrabold text-slate-600">
                            Tél : {printDoc.order.customer_phone} • {printDoc.order.commune}, {printDoc.order.wilayas?.name_fr || printDoc.order.wilaya_code}
                          </p>
                          <p className="text-[13px] font-bold text-slate-400 pt-2">Page 2 / 2 — Certificat de Garantie Officiel Lina Literie</p>
                        </div>

                        <OfficialStamp dateStr={new Date(printDoc.order.created_at || Date.now()).toLocaleDateString("fr-DZ")} />
                      </div>
                    </div>
                  </div>
                </div>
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

