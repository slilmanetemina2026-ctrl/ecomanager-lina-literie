"use client";

import React from "react";
import { QRCodeSVG } from "qrcode.react";
import { BrandLogo } from "@/components/BrandLogo";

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
}: any) {
  return (
    <>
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
        <div className="no-print fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <form onSubmit={createOrder} className="bg-white rounded-xl max-w-lg w-full p-6 space-y-3">
            <h3 className="font-bold text-base">Nouvelle Commande</h3>
            <div className="grid grid-cols-2 gap-3">
              <input required placeholder="Nom du client" value={newForm.customer_name} onChange={(e) => setNewForm({ ...newForm, customer_name: e.target.value })} className="border rounded p-2 text-sm" />
              <input required placeholder="Téléphone" value={newForm.customer_phone} onChange={(e) => setNewForm({ ...newForm, customer_phone: e.target.value })} className="border rounded p-2 text-sm" />
              <select value={newForm.wilaya_code} onChange={(e) => setNewForm({ ...newForm, wilaya_code: Number(e.target.value) })} className="border rounded p-2 text-sm">
                {wilayas.map((w: any) => (
                  <option key={w.code} value={w.code}>{w.name_fr}</option>
                ))}
              </select>
              <input required placeholder="Commune" value={newForm.commune} onChange={(e) => setNewForm({ ...newForm, commune: e.target.value })} className="border rounded p-2 text-sm" />
            </div>
            <input required placeholder="Adresse complète" value={newForm.address} onChange={(e) => setNewForm({ ...newForm, address: e.target.value })} className="w-full border rounded p-2 text-sm" />
            <div className="grid grid-cols-3 gap-3">
              <select value={newForm.variant_id} onChange={(e) => setNewForm({ ...newForm, variant_id: e.target.value })} className="border rounded p-2 text-sm col-span-2">
                {variants.map((v: any) => (
                  <option key={v.id} value={v.id}>{v.products?.name_fr} — {v.label_fr} ({Number(v.sale_price).toLocaleString()} DZD)</option>
                ))}
              </select>
              <input type="number" min={1} value={newForm.quantity} onChange={(e) => setNewForm({ ...newForm, quantity: Number(e.target.value) })} className="border rounded p-2 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select value={newForm.delivery_mode} onChange={(e) => setNewForm({ ...newForm, delivery_mode: e.target.value })} className="border rounded p-2 text-sm">
                <option value="domicile">Livraison à Domicile</option>
                <option value="stop_desk">Stop-Desk (Bureau)</option>
              </select>
              <input type="number" placeholder="Frais livraison (DZD)" value={newForm.shipping_fee} onChange={(e) => setNewForm({ ...newForm, shipping_fee: Number(e.target.value) })} className="border rounded p-2 text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowNewModal(false)} className="px-4 py-2 text-xs border rounded-lg">Annuler</button>
              <button type="submit" className="px-4 py-2 text-xs bg-emerald-600 text-white font-bold rounded-lg">Enregistrer</button>
            </div>
          </form>
        </div>
      )}

      {editingOrder && (
        <div className="no-print fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <form onSubmit={handleUpdateOrder} className="bg-white rounded-xl max-w-lg w-full p-6 space-y-3">
            <h3 className="font-bold text-base">Modifier {editingOrder.reference}</h3>
            <div className="grid grid-cols-2 gap-3">
              <input required value={editingOrder.customer_name} onChange={(e) => setEditingOrder({ ...editingOrder, customer_name: e.target.value })} className="border rounded p-2 text-sm" />
              <input required value={editingOrder.customer_phone} onChange={(e) => setEditingOrder({ ...editingOrder, customer_phone: e.target.value })} className="border rounded p-2 text-sm" />
              <select value={editingOrder.wilaya_code} onChange={(e) => setEditingOrder({ ...editingOrder, wilaya_code: Number(e.target.value) })} className="border rounded p-2 text-sm">
                {wilayas.map((w: any) => (
                  <option key={w.code} value={w.code}>{w.name_fr}</option>
                ))}
              </select>
              <input required value={editingOrder.commune} onChange={(e) => setEditingOrder({ ...editingOrder, commune: e.target.value })} className="border rounded p-2 text-sm" />
            </div>
            <input required value={editingOrder.address} onChange={(e) => setEditingOrder({ ...editingOrder, address: e.target.value })} className="w-full border rounded p-2 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <select value={editingOrder.delivery_mode} onChange={(e) => setEditingOrder({ ...editingOrder, delivery_mode: e.target.value })} className="border rounded p-2 text-sm">
                <option value="domicile">À Domicile</option>
                <option value="stop_desk">Stop-Desk</option>
              </select>
              <input type="number" value={editingOrder.shipping_fee} onChange={(e) => setEditingOrder({ ...editingOrder, shipping_fee: Number(e.target.value) })} className="border rounded p-2 text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingOrder(null)} className="px-4 py-2 text-xs border rounded-lg">Annuler</button>
              <button type="submit" className="px-4 py-2 text-xs bg-emerald-600 text-white font-bold rounded-lg">Sauvegarder</button>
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
          <div className="bg-white rounded-xl max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="no-print flex justify-between items-center border-b pb-3">
              <h3 className="font-bold">Aperçu avant impression</h3>
              <div className="flex gap-2">
                <button onClick={() => window.print()} className="bg-slate-900 text-white px-4 py-1.5 rounded-lg text-xs font-bold">Imprimer</button>
                <button onClick={() => setPrintDoc(null)} className="border px-3 py-1.5 rounded-lg text-xs">Fermer</button>
              </div>
            </div>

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
                    {printDoc.order.order_items?.map((it: any) => (
                      <tr key={it.id}>
                        <td className="border p-2">{it.product_variants?.products?.name_fr}</td>
                        <td className="border p-2 text-center">{it.quantity}</td>
                        <td className="border p-2 text-right">{(Number(it.unit_price) * it.quantity).toLocaleString()} DZD</td>
                      </tr>
                    ))}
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