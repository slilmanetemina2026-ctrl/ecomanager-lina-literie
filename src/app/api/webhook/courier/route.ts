import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function mapExternalStatus(rawStatus: string): {
  status: "en_livraison" | "livree" | "retour" | "dispatch";
  label: string;
} {
  const s = (rawStatus || "").toLowerCase();
  if (s.includes("livr") && !s.includes("non") && !s.includes("en cours") && !s.includes("ech")) {
    return { status: "livree", label: "Livrée (Sync Transporteur)" };
  }
  if (s.includes("retour") || s.includes("annul") || s.includes("refus") || s.includes("ech")) {
    return { status: "retour", label: `Retour / Échec (${rawStatus})` };
  }
  if (s.includes("cours") || s.includes("sorti") || s.includes("exped") || s.includes("transit")) {
    return { status: "en_livraison", label: `En livraison (${rawStatus})` };
  }
  return { status: "dispatch", label: rawStatus || "Pris en charge transporteur" };
}

export async function GET() {
  return NextResponse.json({
    status: "OK",
    message: "Webhook Suivi Transporteurs EcoManager actif",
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

    // Compatibilité multi-transporteurs (Yalidine, ZR Express, Noest, Maystro, ou référence interne)
    const tracking = String(
      body.tracking || body.tracking_code || body.code_suivi || body.Tracking || ""
    ).trim();
    const reference = String(body.reference || body.order_id || body.Reference || "").trim();
    const rawState = String(
      body.status || body.state || body.etat || body.Status || "En livraison"
    ).trim();

    if (!tracking && !reference) {
      return NextResponse.json(
        { success: false, error: "Tracking ou référence commande manquant." },
        { status: 400 }
      );
    }

    let query = supabase.from("orders").select("*");
    if (tracking) {
      query = query.eq("tracking_code", tracking);
    } else {
      query = query.eq("reference", reference);
    }

    const { data: order, error: findErr } = await query.maybeSingle();

    if (findErr || !order) {
      return NextResponse.json(
        { success: false, error: `Commande introuvable (${tracking || reference})` },
        { status: 404 }
      );
    }

    const mapped = mapExternalStatus(rawState);

    const { error: updErr } = await supabase
      .from("orders")
      .update({
        status: mapped.status,
        sub_status: mapped.label,
        tracking_code: tracking || order.tracking_code,
        courier_last_sync: new Date().toISOString(),
      })
      .eq("id", order.id);

    if (updErr) {
      return NextResponse.json({ success: false, error: updErr.message }, { status: 500 });
    }

    await supabase.from("order_audit_logs").insert({
      order_id: order.id,
      order_reference: order.reference,
      actor_role: "API Société de Livraison",
      action_label: `Suivi Temps Réel : ${order.status} → ${mapped.status}`,
      from_status: order.status,
      to_status: mapped.status,
      details: `${mapped.label}${tracking ? ` • Tracking: ${tracking}` : ""}`,
    });

    return NextResponse.json({
      success: true,
      reference: order.reference,
      new_status: mapped.status,
      label: mapped.label,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Erreur Webhook Transporteur" },
      { status: 500 }
    );
  }
}
