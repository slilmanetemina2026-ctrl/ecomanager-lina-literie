import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, x-webhook-secret",
};

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

export async function POST(req: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const expectedSecret = process.env.ECOMANAGER_WEBHOOK_SECRET || "lina-literie-2026";

    const providedSecret =
      req.headers.get("x-webhook-secret") || req.nextUrl.searchParams.get("token");

    if (providedSecret !== expectedSecret) {
      return NextResponse.json(
        { success: false, error: "Clé secrète Webhook invalide (x-webhook-secret ou ?token=)" },
        { status: 401, headers: corsHeaders }
      );
    }

    const body = await req.json();
    const supabase = createClient(supabaseUrl, supabaseKey);

    // 1. Extraction souple (compatible site Lina Literie, WooCommerce, Shopify, YouCan)
    const customerName =
      body.customer_name ||
      body.full_name ||
      body.billing?.first_name ||
      "Client Web";
    const customerPhone =
      body.customer_phone ||
      body.phone ||
      body.billing?.phone ||
      "";
    const wilayaCode = Number(body.wilaya_code || body.wilaya || 16);
    const commune = body.commune || body.city || body.billing?.city || "Centre";
    const address = body.address || body.billing?.address_1 || commune;
    const deliveryMode =
      body.delivery_mode === "stop_desk" || body.shipping_type === "stop_desk"
        ? "stop_desk"
        : "domicile";
    const shippingFee = Number(body.shipping_fee ?? 500);
    const quantity = Math.max(1, Number(body.quantity || 1));
    const skuInput = (body.sku || "").toString().trim().toUpperCase();

    if (!customerPhone) {
      return NextResponse.json(
        { success: false, error: "Le numéro de téléphone client (customer_phone) est obligatoire." },
        { status: 400, headers: corsHeaders }
      );
    }

    // 2. Recherche de la variante produit par SKU (ou prise du 1er produit actif)
    let { data: variant } = skuInput
      ? await supabase.from("product_variants").select("*").eq("sku", skuInput).maybeSingle()
      : { data: null };

    if (!variant) {
      const { data: fallbackVariants } = await supabase
        .from("product_variants")
        .select("*")
        .limit(1);
      variant = fallbackVariants?.[0] || null;
    }

    if (!variant) {
      return NextResponse.json(
        { success: false, error: "Aucun produit configuré dans EcoManager." },
        { status: 400, headers: corsHeaders }
      );
    }

    const unitPrice = Number(body.unit_price ?? variant.sale_price);
    const subtotal = unitPrice * quantity;

    // 3. Insertion de la commande dans Supabase
    const { data: order, error: orderErr } = await supabase
      .from("orders")
      .insert({
        customer_name: customerName,
        customer_phone: customerPhone,
        wilaya_code: wilayaCode,
        commune,
        address,
        delivery_mode: deliveryMode,
        subtotal_amount: subtotal,
        shipping_fee: shippingFee,
        status: "nouvelle",
        sub_status: "Commande Site Web",
      })
      .select()
      .single();

    if (orderErr || !order) {
      return NextResponse.json(
        { success: false, error: orderErr?.message || "Erreur insertion commande" },
        { status: 500, headers: corsHeaders }
      );
    }

    // 4. Insertion de la ligne article + historique
    await supabase.from("order_items").insert({
      order_id: order.id,
      variant_id: variant.id,
      quantity,
      unit_price: unitPrice,
      unit_cost: variant.cost_price,
    });

    await supabase.from("order_status_history").insert({
      order_id: order.id,
      new_status: "nouvelle",
      sub_status: "Commande Site Web",
      note: `Injectée automatiquement depuis le site Web (${body.source || "Storefront"})`,
    });

    return NextResponse.json(
      {
        success: true,
        order_id: order.id,
        reference: order.reference,
        total_cod: order.total_cod,
      },
      { status: 201, headers: corsHeaders }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Requête JSON invalide" },
      { status: 400, headers: corsHeaders }
    );
  }
}