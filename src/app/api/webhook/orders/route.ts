import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function GET() {
  return NextResponse.json({ status: "OK", message: "API Webhook EcoManager active" });
}

export async function POST(req: NextRequest) {
  try {
    const expectedToken = process.env.WEBHOOK_SECRET || "lina-literie-2026";
    const urlToken = req.nextUrl.searchParams.get("token") || req.headers.get("x-webhook-token");

    if (expectedToken && urlToken !== expectedToken) {
      return NextResponse.json(
        { success: false, error: "Token Webhook invalide (vérifiez WEBHOOK_SECRET)." },
        { status: 401 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const body = await req.json();

    const customer_name = String(body.customer_name || body.name || "Client Site Web").trim();
    const customer_phone = String(body.customer_phone || body.phone || "").trim();
    const wilaya_code = Number(body.wilaya_code || body.wilaya || 16);
    const commune = String(body.commune || body.city || "Alger").trim();
    const address = String(body.address || commune).trim();
    const delivery_mode = body.delivery_mode === "stop_desk" ? "stop_desk" : "domicile";
    const shipping_fee = Number(body.shipping_fee ?? 500);
    const remarque = body.remarque || body.note || null;

    if (!customer_phone) {
      return NextResponse.json(
        { success: false, error: "Numéro de téléphone client manquant." },
        { status: 400 }
      );
    }

    const { data: allVariants } = await supabase.from("product_variants").select("*");
    const variantsList = allVariants || [];

    const rawItems = Array.isArray(body.items) && body.items.length > 0
      ? body.items
      : [{ sku: body.sku, quantity: body.quantity || 1, item_type: "achat" }];

    let subtotal = 0;
    const itemsToInsert: any[] = [];

    for (const item of rawItems) {
      const cleanSku = String(item.sku || "").trim().toUpperCase();
      const matched =
        variantsList.find((v) => String(v.sku || "").trim().toUpperCase() === cleanSku) ||
        variantsList[0];

      if (!matched) continue;

      const qty = Math.max(1, Number(item.quantity) || 1);
      const isGift = item.item_type === "cadeau" || Number(item.unit_price) === 0;
      const unitPrice = isGift ? 0 : Number(item.unit_price ?? matched.sale_price ?? 0);

      subtotal += unitPrice * qty;
      itemsToInsert.push({
        variant_id: matched.id,
        quantity: qty,
        unit_price: unitPrice,
        unit_cost: Number(matched.cost_price || 0),
        item_type: isGift ? "cadeau" : "achat",
      });
    }

    const { data: createdOrder, error: orderErr } = await supabase
      .from("orders")
      .insert({
        customer_name,
        customer_phone,
        wilaya_code,
        commune,
        address,
        remarque,
        delivery_mode,
        subtotal_amount: subtotal,
        shipping_fee,
        status: "nouvelle",
        sub_status: "Commande reçue depuis le Site Web",
      })
      .select()
      .single();

    if (orderErr || !createdOrder) {
      return NextResponse.json(
        { success: false, error: orderErr?.message || "Erreur insertion commande." },
        { status: 500 }
      );
    }

    if (itemsToInsert.length > 0) {
      await supabase
        .from("order_items")
        .insert(itemsToInsert.map((row) => ({ ...row, order_id: createdOrder.id })));
    }

    await supabase.from("order_audit_logs").insert({
      order_id: createdOrder.id,
      order_reference: createdOrder.reference,
      actor_role: "Site Web (Webhook API)",
      action_label: "Injection automatique Site Web",
      to_status: "nouvelle",
      details: `Client : ${customer_name} (${customer_phone}) • Total : ${subtotal + shipping_fee} DZD`,
    });

    return NextResponse.json({
      success: true,
      reference: createdOrder.reference,
      order_id: createdOrder.id,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Erreur serveur Webhook." },
      { status: 500 }
    );
  }
}
