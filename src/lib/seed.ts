import { supabase } from "./supabase";

const SAMPLE_WILAYAS = [
  { code: 16, name_fr: "16 - Alger", name_ar: "16 - الجزائر", domicile_fee: 500, stop_desk_fee: 350, return_fee: 150 },
  { code: 31, name_fr: "31 - Oran", name_ar: "31 - وهران", domicile_fee: 700, stop_desk_fee: 450, return_fee: 200 },
  { code: 9, name_fr: "09 - Blida", name_ar: "09 - البليدة", domicile_fee: 550, stop_desk_fee: 350, return_fee: 150 },
  { code: 25, name_fr: "25 - Constantine", name_ar: "25 - قسنطينة", domicile_fee: 700, stop_desk_fee: 450, return_fee: 200 },
  { code: 19, name_fr: "19 - Sétif", name_ar: "19 - سطيف", domicile_fee: 650, stop_desk_fee: 400, return_fee: 200 },
  { code: 15, name_fr: "15 - Tizi Ouzou", name_ar: "15 - تيزي وزو", domicile_fee: 600, stop_desk_fee: 400, return_fee: 150 },
  { code: 6, name_fr: "06 - Béjaïa", name_ar: "06 - بجاية", domicile_fee: 650, stop_desk_fee: 400, return_fee: 200 },
  { code: 23, name_fr: "23 - Annaba", name_ar: "23 - عنابة", domicile_fee: 750, stop_desk_fee: 500, return_fee: 200 },
];

export async function ensureInitialData() {
  const { count: wilayaCount } = await supabase.from("wilayas").select("*", { count: "exact", head: true });
  if (!wilayaCount || wilayaCount === 0) {
    await supabase.from("wilayas").upsert(SAMPLE_WILAYAS, { onConflict: "code" });
  }

  const { count: prodCount } = await supabase.from("products").select("*", { count: "exact", head: true });
  if (!prodCount || prodCount === 0) {
    const { data: prod } = await supabase
      .from("products")
      .insert({ name_fr: "Matelas Orthopédique 160x190", name_ar: "فراش طبي 160x190", category: "Literie" })
      .select()
      .single();

    if (prod) {
      await supabase.from("product_variants").insert([
        {
          product_id: prod.id,
          sku: "MAT-160-ORTHO",
          label_fr: "Standard 160x190",
          label_ar: "قياسي 160x190",
          cost_price: 16000,
          sale_price: 24500,
          stock_physical: 20,
          min_stock_alert: 5,
        },
      ]);
    }
  }

  const { count: courierCount } = await supabase.from("couriers").select("*", { count: "exact", head: true });
  if (!courierCount || courierCount === 0) {
    await supabase.from("couriers").insert([
      {
        kind: "interne",
        name: "Karim Benali (Livreur Interne)",
        phone: "0550 12 34 56",
        vehicle_info: "Renault Kangoo - 16-124-09",
        bonus_per_delivery: 300,
        cod_commission_pct: 0,
      },
      {
        kind: "societe",
        name: "Yalidine Express",
        phone: "0770 00 11 22",
        api_provider: "yalidine",
        bonus_per_delivery: 0,
        cod_commission_pct: 2,
      },
      {
        kind: "societe",
        name: "ZR Express",
        phone: "0661 99 88 77",
        api_provider: "zrexpress",
        bonus_per_delivery: 0,
        cod_commission_pct: 1.5,
      },
    ]);
  }
}