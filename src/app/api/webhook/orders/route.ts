import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const WILAYA_MAP: Record<string, number> = {
  adrar: 1, chlef: 2, laghouat: 3, "oum el bouaghi": 4, batna: 5, bejaia: 6, béjaïa: 6,
  biskra: 7, bechar: 8, béchar: 8, blida: 9, bouira: 10, tamanrasset: 11, tebessa: 12,
  tébessa: 12, tlemcen: 13, tiaret: 14, "tizi ouzou": 15, alger: 16, algiers: 16,
  djelfa: 17, jijel: 18, setif: 19, sétif: 19, saida: 20, saïda: 20, skikda: 21,
  "sidi bel abbes": 22, annaba: 23, guelma: 24, constantine: 25, medea: 26, médéa: 26,
  mostaganem: 27, msila: 28, "m'sila": 28, mascara: 29, ouargla: 30, oran: 31,
  "el bayadh": 32, illizi: 33, "bordj bou arreridj": 34, boumerdes: 35, boumerdès: 35,
  "el tarf": 36, tindouf: 37, tissemsilt: 38, "el oued": 39, khenchela: 40,
  "souk ahras": 41, tipaza: 42, mila: 43, "ain defla": 44, "aïn defla": 44,
  naama: 45, naâma: 45, "ain temouchent": 46, ghardaia: 47, ghardaïa: 47, relizane: 48,
  timimoun: 49, "bordj badji mokhtar": 50, "ouled djellal": 51, "beni abbes": 52,
  "in salah": 53, "in guezzam": 54, touggourt: 55, djanet: 56, "el m'ghair": 57, "el meniaa": 58
};

function resolveWilayaCode(raw: any): number {
  if (!raw) return 16;
  const str = String(raw).trim();
  const numMatch = str.match(/^(\d{1,2})/);
  if (numMatch) {
    const n = Number(numMatch[1]);
    if (n >= 1 && n <= 58) return n;
  }
  const normalized = str.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  for (const [key, code] of Object.entries(WILAYA_MAP)) {
    const cleanKey = key.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    if (normalized.includes(cleanKey)) return code;
  }
  return 16;
}

export async function GET() {
  return NextResponse.json({
    status: "OK",
    message: "Webhook Commandes EcoManager (Compatible Shopify & Site Web)",
  });
}

export async function POST(req: NextRequest) {
  try {
    const expectedToken = process.env.WEBHOOK_SECRET || "lina-literie-2026";
    const urlToken = req.nextUrl.searchParams.get("token") || req.headers.get("x-webhook-token");

    if (expectedToken && urlToken !== expectedToken) {
      return NextResponse.json({ success: false, error: "Token invalide" }, { status: 401 });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const body = await req.json();

    // Détection automatique : Format Shopify (line_items) ou Format Standard
    const isShopify = Array.isArray(body.line_items);

    const shippingAddr = body.shipping_address || body.billing_address || {};
    const customerObj = body.customer || {};

    const customerName = isShopify
      ? `${shippingAddr.first_name || customerObj.first_name || ""} ${shippingAddr.last_name || customerObj.last_name || ""}`.trim() ||
        body.name ||
        "Client Shopify"
      : String(body.customer_name || "Client Web").trim();

    const customerPhone = isShopify
      ? String(shippingAddr.phone || body.phone || customerObj.phone || "0000000000").trim()
      : String(body.customer_phone || "").trim();

    const wilayaCode = isShopify
      ? resolveWilayaCode(shippingAddr.province || shippingAddr.city || shippingAddr.province_code)
      : resolveWilayaCode(body.wilaya_code || body.wilaya);

    const commune = isShopify
      ? String(shippingAddr.city || shippingAddr.address2 || "Centre").trim()
      : String(body.commune || "Centre").trim();

    const address = isShopify
      ? String(shippingAddr.address1 || shippingAddr.city || "Adresse Web").trim()
      : String(body.address || commune).trim();

    const shippingFee = isShopify
      ? Number(body.total_shipping_price_set?.shop_money?.amount || body.shipping_lines?.[0]?.price || 0)
      : Number(body.shipping_fee || 0);

    const shopifyRef = isShopify && body.name ? `Shopify ${body.name}` : "";
    const remarque = [shopifyRef, body.note || body.remarque || ""].filter(Boolean).join(" • ");

    // Charger les variantes existantes dans EcoManager pour matcher les SKU
    const { data: allVariants } = await supabase
      .from("product_variants")
      .select("id, sku, sale_price, cost_price");

    const rawItems = isShopify
      ? body.line_items.map((li: any) => ({
          sku: String(li.sku || "").trim().toUpperCase(),
          title: li.title || li.name || "Article Shopify",
          quantity: Number(li.quantity || 1),
          price: Number(li.price || 0),
        }))
      : Array.isArray(body.items)
      ? body.items
      : [{ sku: String(body.sku || "").trim().toUpperCase(), quantity: Number(body.quantity || 1) }];

    let subtotal = 0;
    const orderItemsToInsert: any[] = [];
    const noteItemsFallback: string[] = [];

    for (const item of rawItems) {
      const skuClean = String(item.sku || "").trim().toUpperCase();
      const matched = (allVariants || []).find(
        (v) => String(v.sku || "").trim().toUpperCase() === skuClean
      );

      if (matched) {
        const qty = Math.max(1, Number(item.quantity || 1));
        const unitPrice = item.price !== undefined && item.price > 0 ? Number(item.price) : Number(matched.sale_price || 0);
        subtotal += unitPrice * qty;
        orderItemsToInsert.push({
          variant_id: matched.id,
          quantity: qty,
          unit_price: unitPrice,
          unit_cost: Number(matched.cost_price || 0),
          item_type: unitPrice === 0 ? "cadeau" : "achat",
        });
      } else {
        // Si le SKU Shopify n'existe pas encore dans EcoManager, on l'ajoute dans la remarque et le total
        const qty = Math.max(1, Number(item.quantity || 1));
        const unitPrice = Number(item.price || 0);
        subtotal += unitPrice * qty;
        noteItemsFallback.push(`${qty}x ${item.title || skuClean || "Article"} (${unitPrice} DZD)`);
      }
    }

    // Si aucun SKU n'a matché, rattacher à la première variante par défaut pour éviter une commande vide
    if (orderItemsToInsert.length === 0 && allVariants && allVariants.length > 0) {
      orderItemsToInsert.push({
        variant_id: allVariants[0].id,
        quantity: 1,
        unit_price: subtotal,
        unit_cost: 0,
        item_type: "achat",
      });
    }

    const fullRemarque = [remarque, ...noteItemsFallback].filter(Boolean).join(" | ");

    const { data: order, error: orderErr } = await supabase
      .from("orders")
      .insert({
        customer_name: customerName,
        customer_phone: customerPhone,
        wilaya_code: wilayaCode,
        commune,
        address,
        remarque: fullRemarque || null,
        delivery_mode: String(body.delivery_mode || "domicile"),
        subtotal_amount: subtotal,
        shipping_fee: shippingFee,
        status: "nouvelle",
        sub_status: isShopify ? `Commande Shopify (${body.name || "Web"})` : "Commande Site Web",
      })
      .select()
      .single();

    if (orderErr || !order) {
      return NextResponse.json(
        { success: false, error: orderErr?.message || "Erreur création commande" },
        { status: 500 }
      );
    }

    if (orderItemsToInsert.length > 0) {
      await supabase
        .from("order_items")
        .insert(orderItemsToInsert.map((r) => ({ ...r, order_id: order.id })));
    }

    await supabase.from("order_audit_logs").insert({
      order_id: order.id,
      order_reference: order.reference,
      actor_role: isShopify ? "Boutique Shopify (linaliterie.shop)" : "Site Web API",
      action_label: "Réception automatique commande Web",
      to_status: "Nouvelle",
      details: `Client: ${customerName} (${customerPhone}) • Total: ${subtotal + shippingFee} DZD`,
    });

    return NextResponse.json({
      success: true,
      reference: order.reference,
      id: order.id,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Erreur Webhook" },
      { status: 500 }
    );
  }
}
