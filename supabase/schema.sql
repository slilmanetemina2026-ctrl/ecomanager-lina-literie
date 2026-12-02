-- ============================================================================
-- ECOMANAGER - SCHÉMA POSTGRESQL / SUPABASE COMPLET
-- Gestion des commandes, rôles (RBAC), livreurs hybrides & stock automatique
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. TYPES ÉNUMÉRÉS (ENUMS)
CREATE TYPE user_role AS ENUM ('admin', 'confirmateur', 'preparateur', 'livreur');
CREATE TYPE delivery_mode AS ENUM ('domicile', 'stop_desk');
CREATE TYPE courier_kind AS ENUM ('interne', 'societe');

CREATE TYPE order_status AS ENUM (
  'nouvelle',
  'confirmation',
  'preparation',
  'dispatch',
  'en_livraison',
  'livree',
  'retour',
  'annulee'
);

CREATE TYPE stock_movement_type AS ENUM (
  'entree',
  'reservation',
  'liberation_reservation',
  'sortie_dispatch',
  'retour_bon_etat',
  'retour_endommage',
  'ajustement'
);

-- 2. PROFILS UTILISATEURS (Liés à auth.users de Supabase)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT,
  role user_role NOT NULL DEFAULT 'confirmateur',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. RÉFÉRENTIEL DES 58 WILAYAS & TARIFS DE LIVRAISON
CREATE TABLE public.wilayas (
  code INTEGER PRIMARY KEY CHECK (code BETWEEN 1 AND 58),
  name_fr TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  domicile_fee NUMERIC(12, 2) NOT NULL DEFAULT 600,
  stop_desk_fee NUMERIC(12, 2) NOT NULL DEFAULT 400,
  return_fee NUMERIC(12, 2) NOT NULL DEFAULT 200,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 4. PRODUITS & VARIANTES (GESTION DE STOCK)
CREATE TABLE public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name_fr TEXT NOT NULL,
  name_ar TEXT,
  category TEXT,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  sku TEXT UNIQUE NOT NULL,
  label_fr TEXT NOT NULL, -- ex: "Standard" ou "240x260 - Gris"
  label_ar TEXT,
  cost_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  sale_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  stock_physical INTEGER NOT NULL DEFAULT 0 CHECK (stock_physical >= 0),
  stock_reserved INTEGER NOT NULL DEFAULT 0 CHECK (stock_reserved >= 0),
  stock_quarantine INTEGER NOT NULL DEFAULT 0 CHECK (stock_quarantine >= 0),
  min_stock_alert INTEGER NOT NULL DEFAULT 5,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. LIVREURS INTERNES & SOCIÉTÉS DE LIVRAISON
CREATE TABLE public.couriers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE REFERENCES public.profiles(id) ON DELETE SET NULL, -- rempli si livreur interne avec compte app
  kind courier_kind NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  phone_alt TEXT,
  vehicle_info TEXT, -- Matricule / Véhicule (interne)
  api_provider TEXT, -- ex: 'yalidine', 'zrexpress', 'maystro' (société)
  api_id TEXT,
  api_token TEXT,
  bonus_per_delivery NUMERIC(12, 2) NOT NULL DEFAULT 0, -- Prime par colis livré (interne)
  cod_commission_pct NUMERIC(5, 2) NOT NULL DEFAULT 0, -- Commission % (société)
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. COMMANDES (CYCLE DE VIE COMPLET)
CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference TEXT UNIQUE NOT NULL, -- ex: CMD-20261201-0001
  tracking_code TEXT UNIQUE, -- Code-barres / QR / Tracking transporteur
  
  -- Client
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_phone_alt TEXT,
  wilaya_code INTEGER NOT NULL REFERENCES public.wilayas(code),
  commune TEXT NOT NULL,
  address TEXT NOT NULL,
  delivery_mode delivery_mode NOT NULL DEFAULT 'domicile',

  -- Statuts & Sous-statuts
  status order_status NOT NULL DEFAULT 'nouvelle',
  sub_status TEXT NOT NULL DEFAULT 'en_attente',
  cancel_or_return_reason TEXT,
  scheduled_callback_at TIMESTAMPTZ,
  notes TEXT,

  -- Finances (DZD)
  subtotal_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  discount_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  shipping_fee NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_cod NUMERIC(12, 2) GENERATED ALWAYS AS (GREATEST(0, subtotal_amount - discount_amount + shipping_fee)) STORED,

  -- Intervenants & Logistique
  courier_id UUID REFERENCES public.couriers(id) ON DELETE SET NULL,
  confirmed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  prepared_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  dispatched_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  dispatched_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  returned_at TIMESTAMPTZ,

  -- Indicateurs internes pour l'atomicité du stock
  is_stock_reserved BOOLEAN NOT NULL DEFAULT FALSE,
  is_stock_deducted BOOLEAN NOT NULL DEFAULT FALSE,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. LIGNES DE COMMANDE
CREATE TABLE public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(12, 2) NOT NULL,
  unit_cost NUMERIC(12, 2) NOT NULL DEFAULT 0
);

-- 8. HISTORIQUE & AUDIT DES STATUTS
CREATE TABLE public.order_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  old_status order_status,
  new_status order_status NOT NULL,
  sub_status TEXT,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. JOURNAL DES MOUVEMENTS DE STOCK
CREATE TABLE public.stock_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE CASCADE,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  movement_type stock_movement_type NOT NULL,
  quantity INTEGER NOT NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. VERSEMENTS & RÉCONCILIATION CAISSE LIVREURS (COD)
CREATE TABLE public.courier_settlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  courier_id UUID NOT NULL REFERENCES public.couriers(id) ON DELETE RESTRICT,
  received_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  amount_dzd NUMERIC(12, 2) NOT NULL CHECK (amount_dzd > 0),
  reference_note TEXT,
  settled_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- FONCTIONS & TRIGGERS AUTOMATIQUES (STOCK AU DISPATCH & RETOUR)
-- ============================================================================

-- Génération automatique de référence commande si vide
CREATE OR REPLACE FUNCTION generate_order_reference()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.reference IS NULL OR NEW.reference = '' THEN
    NEW.reference := 'CMD-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || UPPER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', ''), 1, 5));
  END IF;
  IF NEW.tracking_code IS NULL OR NEW.tracking_code = '' THEN
    NEW.tracking_code := 'TRK-' || UPPER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', ''), 1, 8));
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_order_reference
BEFORE INSERT ON public.orders
FOR EACH ROW EXECUTE FUNCTION generate_order_reference();

-- Moteur transactionnel du stock selon les transitions de statut
CREATE OR REPLACE FUNCTION handle_order_stock_transitions()
RETURNS TRIGGER AS $$
DECLARE
  item RECORD;
  v_phys INTEGER;
BEGIN
  NEW.updated_at := NOW();

  -- A. RÉSERVATION À LA CONFIRMATION (avant dispatch)
  IF NEW.status IN ('confirmation', 'preparation')
     AND NEW.sub_status = 'confirmée'
     AND NOT OLD.is_stock_reserved
     AND NOT OLD.is_stock_deducted THEN

    FOR item IN SELECT variant_id, quantity FROM public.order_items WHERE order_id = NEW.id LOOP
      UPDATE public.product_variants
      SET stock_reserved = stock_reserved + item.quantity
      WHERE id = item.variant_id;

      INSERT INTO public.stock_movements(variant_id, order_id, movement_type, quantity, note)
      VALUES (item.variant_id, NEW.id, 'reservation', item.quantity, 'Réservation à la confirmation');
    END LOOP;

    NEW.is_stock_reserved := TRUE;
  END IF;

  -- B. DÉDUCTION DU STOCK PHYSIQUE AU DISPATCH
  IF NEW.status = 'dispatch' AND NOT OLD.is_stock_deducted THEN
    FOR item IN SELECT variant_id, quantity FROM public.order_items WHERE order_id = NEW.id LOOP
      SELECT stock_physical INTO v_phys FROM public.product_variants WHERE id = item.variant_id FOR UPDATE;
      
      IF v_phys < item.quantity THEN
        RAISE EXCEPTION 'Stock physique insuffisant pour la variante % (disponible: %, requis: %)', item.variant_id, v_phys, item.quantity;
      END IF;

      UPDATE public.product_variants
      SET 
        stock_physical = stock_physical - item.quantity,
        stock_reserved = CASE WHEN OLD.is_stock_reserved THEN GREATEST(0, stock_reserved - item.quantity) ELSE stock_reserved END
      WHERE id = item.variant_id;

      INSERT INTO public.stock_movements(variant_id, order_id, movement_type, quantity, note)
      VALUES (item.variant_id, NEW.id, 'sortie_dispatch', -item.quantity, 'Déduction automatique au Dispatch');
    END LOOP;

    NEW.is_stock_reserved := FALSE;
    NEW.is_stock_deducted := TRUE;
    NEW.dispatched_at := COALESCE(NEW.dispatched_at, NOW());
  END IF;

  -- C. ANNULATION (Libération réservation OU Réintégration si déjà dispatché)
  IF NEW.status = 'annulee' AND OLD.status <> 'annulee' THEN
    IF OLD.is_stock_reserved AND NOT OLD.is_stock_deducted THEN
      FOR item IN SELECT variant_id, quantity FROM public.order_items WHERE order_id = NEW.id LOOP
        UPDATE public.product_variants
        SET stock_reserved = GREATEST(0, stock_reserved - item.quantity)
        WHERE id = item.variant_id;

        INSERT INTO public.stock_movements(variant_id, order_id, movement_type, quantity, note)
        VALUES (item.variant_id, NEW.id, 'liberation_reservation', item.quantity, 'Libération suite annulation');
      END LOOP;
      NEW.is_stock_reserved := FALSE;

    ELSIF OLD.is_stock_deducted THEN
      FOR item IN SELECT variant_id, quantity FROM public.order_items WHERE order_id = NEW.id LOOP
        UPDATE public.product_variants
        SET stock_physical = stock_physical + item.quantity
        WHERE id = item.variant_id;

        INSERT INTO public.stock_movements(variant_id, order_id, movement_type, quantity, note)
        VALUES (item.variant_id, NEW.id, 'retour_bon_etat', item.quantity, 'Réintégration stock suite annulation après dispatch');
      END LOOP;
      NEW.is_stock_deducted := FALSE;
    END IF;
  END IF;

  -- D. RETOUR REÇU EN STOCK AU DÉPÔT (Bon état vs Endommagé)
  IF NEW.status = 'retour' AND OLD.is_stock_deducted THEN
    IF NEW.sub_status = 'retour_recu_bon_etat' THEN
      FOR item IN SELECT variant_id, quantity FROM public.order_items WHERE order_id = NEW.id LOOP
        UPDATE public.product_variants
        SET stock_physical = stock_physical + item.quantity
        WHERE id = item.variant_id;

        INSERT INTO public.stock_movements(variant_id, order_id, movement_type, quantity, note)
        VALUES (item.variant_id, NEW.id, 'retour_bon_etat', item.quantity, 'Réintégration retour physique en bon état');
      END LOOP;
      NEW.is_stock_deducted := FALSE;
      NEW.returned_at := NOW();

    ELSIF NEW.sub_status = 'retour_recu_endommage' THEN
      FOR item IN SELECT variant_id, quantity FROM public.order_items WHERE order_id = NEW.id LOOP
        UPDATE public.product_variants
        SET stock_quarantine = stock_quarantine + item.quantity
        WHERE id = item.variant_id;

        INSERT INTO public.stock_movements(variant_id, order_id, movement_type, quantity, note)
        VALUES (item.variant_id, NEW.id, 'retour_endommage', item.quantity, 'Retour reçu endommagé -> Quarantaine');
      END LOOP;
      NEW.is_stock_deducted := FALSE;
      NEW.returned_at := NOW();
    END IF;
  END IF;

  -- Horodatage livraison
  IF NEW.status = 'livree' AND OLD.status <> 'livree' THEN
    NEW.delivered_at := NOW();
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_order_stock_transitions
BEFORE UPDATE ON public.orders
FOR EACH ROW EXECUTE FUNCTION handle_order_stock_transitions();

-- ============================================================================
-- INDEXES & SÉCURITÉ RLS
-- ============================================================================
CREATE INDEX idx_orders_status ON public.orders(status);
CREATE INDEX idx_orders_courier ON public.orders(courier_id);
CREATE INDEX idx_orders_wilaya ON public.orders(wilaya_code);
CREATE INDEX idx_orders_created ON public.orders(created_at DESC);
CREATE INDEX idx_order_items_order ON public.order_items(order_id);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wilayas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.couriers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courier_settlements ENABLE ROW LEVEL SECURITY;

-- Politique de base : utilisateurs authentifiés actifs
CREATE POLICY "Authenticated full access" ON public.wilayas FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated full access" ON public.products FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated full access" ON public.product_variants FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated full access" ON public.couriers FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated full access" ON public.orders FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated full access" ON public.order_items FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated full access" ON public.order_status_history FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated full access" ON public.stock_movements FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated full access" ON public.courier_settlements FOR ALL TO authenticated USING (true);
CREATE POLICY "Authenticated read profiles" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin manage profiles" ON public.profiles FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
);