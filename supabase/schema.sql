-- ============================================================================
-- QuoteFlow Complete Combined Database Setup Script (SQL Editor Reference)
-- Individual versioned migrations live in supabase/migrations/
-- ============================================================================
-- Run supabase/migrations/20261128000001_init_schema.sql first,
-- followed by supabase/migrations/20261128000002_rls_and_storage.sql.
-- (This combined file executes both in one pass for Supabase SQL Editor.)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Tables: businesses, profiles, clients, products, quotation_templates,
-- quotations, quotation_items, invoices, quotation_activities

CREATE TABLE IF NOT EXISTS public.businesses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT '',
  country text NOT NULL DEFAULT 'India',
  city text DEFAULT '',
  state text DEFAULT '',
  address text DEFAULT '',
  gstin text DEFAULT '',
  pan text DEFAULT '',
  phone text DEFAULT '',
  email text DEFAULT '',
  quote_prefix text NOT NULL DEFAULT 'QF-2026-',
  invoice_prefix text NOT NULL DEFAULT 'INV-2026-',
  currency text NOT NULL DEFAULT 'INR' CHECK (currency IN ('INR', 'USD', 'EUR', 'GBP')),
  validity_days integer NOT NULL DEFAULT 30 CHECK (validity_days > 0),
  default_terms text DEFAULT E'1. 50% advance payment upon quotation acceptance; 50% upon final milestone delivery.\n2. Quotation validity is 30 days from the date of issue.\n3. All applicable GST rates are charged as per Government of India norms.',
  bank_name text DEFAULT '',
  bank_account text DEFAULT '',
  bank_ifsc text DEFAULT '',
  logo_url text,
  signature_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_businesses_user_id ON public.businesses(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_businesses_user_id_unique ON public.businesses(user_id);

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  default_business_id uuid REFERENCES public.businesses(id) ON DELETE SET NULL,
  name text,
  role text DEFAULT 'Founder & Director',
  email text,
  phone text,
  country text DEFAULT 'India',
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_default_business_id ON public.profiles(default_business_id);

CREATE TABLE IF NOT EXISTS public.clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  email text,
  phone text,
  gstin text,
  pan text,
  city text,
  state text,
  country text NOT NULL DEFAULT 'India',
  address text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_clients_business_id ON public.clients(business_id);
CREATE INDEX IF NOT EXISTS idx_clients_user_id ON public.clients(user_id);
CREATE INDEX IF NOT EXISTS idx_clients_business_name ON public.clients(business_id, name);

CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  type text NOT NULL DEFAULT 'Service' CHECK (type IN ('Product', 'Service', 'Subscription')),
  hsn_sac text,
  gst_rate numeric(5,2) NOT NULL DEFAULT 18.00 CHECK (gst_rate >= 0 AND gst_rate <= 100),
  unit_rate numeric(14,2) NOT NULL DEFAULT 0.00 CHECK (unit_rate >= 0),
  unit text DEFAULT 'Unit',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_business_id ON public.products(business_id);
CREATE INDEX IF NOT EXISTS idx_products_user_id ON public.products(user_id);
CREATE INDEX IF NOT EXISTS idx_products_hsn_sac ON public.products(business_id, hsn_sac);

CREATE TABLE IF NOT EXISTS public.quotation_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid REFERENCES public.businesses(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  slug text UNIQUE,
  name text NOT NULL,
  layout text NOT NULL DEFAULT 'Modern' CHECK (layout IN ('Professional', 'Modern', 'Classic', 'Business')),
  tag text NOT NULL DEFAULT 'Popular',
  description text NOT NULL DEFAULT '',
  primary_color text NOT NULL DEFAULT '#7538E8',
  heading_font text NOT NULL DEFAULT 'Mulish',
  body_font text NOT NULL DEFAULT 'Radio Canada Big',
  header_bg_class text DEFAULT 'bg-light-primary-container text-light-on-primary-container',
  bar_bg_class text DEFAULT 'bg-light-primary-tint',
  logo_url text,
  letterhead_url text,
  footer_url text,
  is_system boolean NOT NULL DEFAULT false,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quotation_templates_business_id ON public.quotation_templates(business_id);
CREATE INDEX IF NOT EXISTS idx_quotation_templates_is_system ON public.quotation_templates(is_system);

CREATE TABLE IF NOT EXISTS public.quotations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id uuid REFERENCES public.clients(id) ON DELETE SET NULL,
  template_id uuid REFERENCES public.quotation_templates(id) ON DELETE SET NULL,
  document_title text NOT NULL DEFAULT 'QUOTATION',
  quote_number text NOT NULL,
  issue_date date NOT NULL DEFAULT CURRENT_DATE,
  valid_until date,
  status text NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'Sent', 'Accepted', 'Rejected', 'Expired')),
  currency text NOT NULL DEFAULT 'INR' CHECK (currency IN ('INR', 'USD', 'EUR', 'GBP')),
  gst_mode text NOT NULL DEFAULT 'cgst_sgst' CHECK (gst_mode IN ('cgst_sgst', 'igst', 'none')),
  place_of_supply text DEFAULT '',
  sender_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  client_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  template text NOT NULL DEFAULT 'Modern Violet',
  primary_color text NOT NULL DEFAULT '#7538E8',
  heading_font text NOT NULL DEFAULT 'Mulish',
  body_font text NOT NULL DEFAULT 'Radio Canada Big',
  logo_url text,
  letterhead_url text,
  footer_url text,
  signature_url text,
  subtotal numeric(14,2) NOT NULL DEFAULT 0.00,
  discount_pct numeric(5,2) NOT NULL DEFAULT 0.00,
  discount_amount numeric(14,2) NOT NULL DEFAULT 0.00,
  total_cgst numeric(14,2) NOT NULL DEFAULT 0.00,
  total_sgst numeric(14,2) NOT NULL DEFAULT 0.00,
  total_igst numeric(14,2) NOT NULL DEFAULT 0.00,
  total_gst numeric(14,2) NOT NULL DEFAULT 0.00,
  grand_total numeric(14,2) NOT NULL DEFAULT 0.00,
  terms text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (business_id, quote_number)
);

CREATE INDEX IF NOT EXISTS idx_quotations_business_id ON public.quotations(business_id);
CREATE INDEX IF NOT EXISTS idx_quotations_user_id ON public.quotations(user_id);
CREATE INDEX IF NOT EXISTS idx_quotations_client_id ON public.quotations(client_id);
CREATE INDEX IF NOT EXISTS idx_quotations_template_id ON public.quotations(template_id);
CREATE INDEX IF NOT EXISTS idx_quotations_status ON public.quotations(business_id, status);
CREATE INDEX IF NOT EXISTS idx_quotations_created_at ON public.quotations(business_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.quotation_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quotation_id uuid NOT NULL REFERENCES public.quotations(id) ON DELETE CASCADE,
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  description text NOT NULL,
  hsn_sac text,
  qty numeric(12,2) NOT NULL DEFAULT 1.00 CHECK (qty >= 0),
  rate numeric(14,2) NOT NULL DEFAULT 0.00 CHECK (rate >= 0),
  discount_pct numeric(5,2) NOT NULL DEFAULT 0.00 CHECK (discount_pct >= 0 AND discount_pct <= 100),
  gst_rate numeric(5,2) NOT NULL DEFAULT 18.00 CHECK (gst_rate >= 0 AND gst_rate <= 100),
  subtotal numeric(14,2) NOT NULL DEFAULT 0.00,
  cgst numeric(14,2) NOT NULL DEFAULT 0.00,
  sgst numeric(14,2) NOT NULL DEFAULT 0.00,
  igst numeric(14,2) NOT NULL DEFAULT 0.00,
  total numeric(14,2) NOT NULL DEFAULT 0.00,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quotation_items_quotation_id ON public.quotation_items(quotation_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_quotation_items_business_id ON public.quotation_items(business_id);
CREATE INDEX IF NOT EXISTS idx_quotation_items_product_id ON public.quotation_items(product_id);

CREATE TABLE IF NOT EXISTS public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  quotation_id uuid REFERENCES public.quotations(id) ON DELETE SET NULL,
  client_id uuid REFERENCES public.clients(id) ON DELETE SET NULL,
  invoice_number text NOT NULL,
  issue_date date NOT NULL DEFAULT CURRENT_DATE,
  due_date date,
  subtotal numeric(14,2) NOT NULL DEFAULT 0.00,
  total_cgst numeric(14,2) NOT NULL DEFAULT 0.00,
  total_sgst numeric(14,2) NOT NULL DEFAULT 0.00,
  total_igst numeric(14,2) NOT NULL DEFAULT 0.00,
  total_gst numeric(14,2) NOT NULL DEFAULT 0.00,
  amount numeric(14,2) NOT NULL DEFAULT 0.00,
  currency text NOT NULL DEFAULT 'INR' CHECK (currency IN ('INR', 'USD', 'EUR', 'GBP')),
  payment_status text NOT NULL DEFAULT 'Unpaid' CHECK (payment_status IN ('Draft', 'Unpaid', 'Paid', 'Overdue')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (business_id, invoice_number)
);

CREATE INDEX IF NOT EXISTS idx_invoices_business_id ON public.invoices(business_id);
CREATE INDEX IF NOT EXISTS idx_invoices_user_id ON public.invoices(user_id);
CREATE INDEX IF NOT EXISTS idx_invoices_quotation_id ON public.invoices(quotation_id);
CREATE INDEX IF NOT EXISTS idx_invoices_client_id ON public.invoices(client_id);
CREATE INDEX IF NOT EXISTS idx_invoices_payment_status ON public.invoices(business_id, payment_status);

CREATE TABLE IF NOT EXISTS public.quotation_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quotation_id uuid NOT NULL REFERENCES public.quotations(id) ON DELETE CASCADE,
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  icon text NOT NULL DEFAULT 'edit',
  tone text NOT NULL DEFAULT 'primary',
  title text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quotation_activities_quotation_id ON public.quotation_activities(quotation_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_quotation_activities_business_id ON public.quotation_activities(business_id);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_businesses_updated ON public.businesses;
CREATE TRIGGER trg_businesses_updated BEFORE UPDATE ON public.businesses FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_profiles_updated ON public.profiles;
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_clients_updated ON public.clients;
CREATE TRIGGER trg_clients_updated BEFORE UPDATE ON public.clients FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_products_updated ON public.products;
CREATE TRIGGER trg_products_updated BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_quotation_templates_updated ON public.quotation_templates;
CREATE TRIGGER trg_quotation_templates_updated BEFORE UPDATE ON public.quotation_templates FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_quotations_updated ON public.quotations;
CREATE TRIGGER trg_quotations_updated BEFORE UPDATE ON public.quotations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_quotation_items_updated ON public.quotation_items;
CREATE TRIGGER trg_quotation_items_updated BEFORE UPDATE ON public.quotation_items FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_invoices_updated ON public.invoices;
CREATE TRIGGER trg_invoices_updated BEFORE UPDATE ON public.invoices FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_quotation_activities_updated ON public.quotation_activities;
CREATE TRIGGER trg_quotation_activities_updated BEFORE UPDATE ON public.quotation_activities FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_business_id uuid;
  display_name text;
  biz_name text;
  user_phone text;
  user_country text;
BEGIN
  display_name := COALESCE(
    NEW.raw_user_meta_data->>'name',
    NEW.raw_user_meta_data->>'full_name',
    split_part(NEW.email, '@', 1)
  );
  biz_name := COALESCE(NULLIF(NEW.raw_user_meta_data->>'business_name', ''), display_name || '''s Business');
  user_phone := COALESCE(NEW.raw_user_meta_data->>'phone', '');
  user_country := COALESCE(NULLIF(NEW.raw_user_meta_data->>'country', ''), 'India');

  INSERT INTO public.businesses (user_id, name, country, phone, email)
  VALUES (NEW.id, biz_name, user_country, user_phone, NEW.email)
  RETURNING id INTO new_business_id;

  INSERT INTO public.profiles (id, default_business_id, name, email, phone, country)
  VALUES (NEW.id, new_business_id, display_name, NEW.email, user_phone, user_country)
  ON CONFLICT (id) DO UPDATE
    SET default_business_id = COALESCE(public.profiles.default_business_id, EXCLUDED.default_business_id);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

INSERT INTO public.quotation_templates (
  slug, name, layout, tag, description, primary_color, header_bg_class, bar_bg_class, is_system, is_default
) VALUES
  ('modern-violet', 'Modern Violet', 'Modern', 'Popular', 'Bold violet header with structured GST summary', '#7538E8', 'bg-light-primary-container text-light-on-primary-container', 'bg-light-primary-tint', true, true),
  ('professional-classic', 'Professional Classic', 'Classic', 'Corporate', 'Executive monochrome layout for enterprise bids', '#322F39', 'bg-light-inverse-surface text-light-inverse-on-surface', 'bg-light-surface-container', true, false),
  ('business-minimal', 'Business Minimal', 'Business', 'Clean', 'Whitespace-first layout with crisp hairline rules', '#5C0AD0', 'bg-light-surface-container-high text-light-on-surface', 'bg-light-surface-container-low', true, false),
  ('magenta-accent', 'Magenta Accent', 'Modern', 'Creative', 'High-impact agency quote with vibrant totals', '#EC008C', 'bg-accent text-white', 'bg-accent-container', true, false),
  ('executive-gst', 'Executive GST', 'Professional', 'Tax Ready', 'Dedicated HSN/SAC and CGST/SGST column grid', '#5C0AD0', 'bg-light-primary text-light-on-primary', 'bg-light-primary-tint', true, false),
  ('studio-slate', 'Studio Slate', 'Modern', 'Agency', 'Two-column scope & deliverables presentation', '#7729DB', 'bg-light-secondary text-light-on-secondary', 'bg-light-surface-container', true, false),
  ('compact-ledger', 'Compact Ledger', 'Business', 'Dense', 'Fits 25+ line items cleanly on a single A4 page', '#1D4ED8', 'bg-info text-on-info', 'bg-info-container', true, false),
  ('consultancy-pro', 'Consultancy Pro', 'Professional', 'B2B', 'Milestone payment schedule with signature block', '#7538E8', 'bg-light-primary-container text-light-on-primary-container', 'bg-light-surface-container-low', true, false),
  ('retail-wholesale', 'Retail Wholesale', 'Classic', 'Inventory', 'Optimized for SKU quantities and unit discounts', '#15803D', 'bg-success text-on-success', 'bg-success-container', true, false),
  ('saas-annual', 'SaaS Annual', 'Modern', 'Recurring', 'Highlights annual subscription & SLA terms', '#8B43EF', 'bg-light-secondary-container text-light-on-secondary-container', 'bg-light-primary-tint', true, false)
ON CONFLICT (slug) DO NOTHING;

-- RLS
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotation_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotation_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotation_activities ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "businesses_select_own" ON public.businesses;
CREATE POLICY "businesses_select_own" ON public.businesses FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "businesses_insert_own" ON public.businesses;
CREATE POLICY "businesses_insert_own" ON public.businesses FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "businesses_update_own" ON public.businesses;
CREATE POLICY "businesses_update_own" ON public.businesses FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "businesses_delete_own" ON public.businesses;
CREATE POLICY "businesses_delete_own" ON public.businesses FOR DELETE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own" ON public.profiles FOR SELECT USING (auth.uid() = id);
DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "profiles_delete_own" ON public.profiles;
CREATE POLICY "profiles_delete_own" ON public.profiles FOR DELETE USING (auth.uid() = id);

DROP POLICY IF EXISTS "clients_select_own" ON public.clients;
CREATE POLICY "clients_select_own" ON public.clients FOR SELECT USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = clients.business_id AND b.user_id = auth.uid()));
DROP POLICY IF EXISTS "clients_insert_own" ON public.clients;
CREATE POLICY "clients_insert_own" ON public.clients FOR INSERT WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = clients.business_id AND b.user_id = auth.uid()));
DROP POLICY IF EXISTS "clients_update_own" ON public.clients;
CREATE POLICY "clients_update_own" ON public.clients FOR UPDATE USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = clients.business_id AND b.user_id = auth.uid())) WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = clients.business_id AND b.user_id = auth.uid()));
DROP POLICY IF EXISTS "clients_delete_own" ON public.clients;
CREATE POLICY "clients_delete_own" ON public.clients FOR DELETE USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = clients.business_id AND b.user_id = auth.uid()));

DROP POLICY IF EXISTS "products_select_own" ON public.products;
CREATE POLICY "products_select_own" ON public.products FOR SELECT USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = products.business_id AND b.user_id = auth.uid()));
DROP POLICY IF EXISTS "products_insert_own" ON public.products;
CREATE POLICY "products_insert_own" ON public.products FOR INSERT WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = products.business_id AND b.user_id = auth.uid()));
DROP POLICY IF EXISTS "products_update_own" ON public.products;
CREATE POLICY "products_update_own" ON public.products FOR UPDATE USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = products.business_id AND b.user_id = auth.uid())) WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = products.business_id AND b.user_id = auth.uid()));
DROP POLICY IF EXISTS "products_delete_own" ON public.products;
CREATE POLICY "products_delete_own" ON public.products FOR DELETE USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = products.business_id AND b.user_id = auth.uid()));

DROP POLICY IF EXISTS "templates_select_system_or_own" ON public.quotation_templates;
CREATE POLICY "templates_select_system_or_own" ON public.quotation_templates FOR SELECT USING (is_system = true OR (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = quotation_templates.business_id AND b.user_id = auth.uid())));
DROP POLICY IF EXISTS "templates_insert_own" ON public.quotation_templates;
CREATE POLICY "templates_insert_own" ON public.quotation_templates FOR INSERT WITH CHECK (is_system = false AND auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = quotation_templates.business_id AND b.user_id = auth.uid()));
DROP POLICY IF EXISTS "templates_update_own" ON public.quotation_templates;
CREATE POLICY "templates_update_own" ON public.quotation_templates FOR UPDATE USING (is_system = false AND auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = quotation_templates.business_id AND b.user_id = auth.uid())) WITH CHECK (is_system = false AND auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = quotation_templates.business_id AND b.user_id = auth.uid()));
DROP POLICY IF EXISTS "templates_delete_own" ON public.quotation_templates;
CREATE POLICY "templates_delete_own" ON public.quotation_templates FOR DELETE USING (is_system = false AND auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = quotation_templates.business_id AND b.user_id = auth.uid()));

DROP POLICY IF EXISTS "quotations_select_own" ON public.quotations;
CREATE POLICY "quotations_select_own" ON public.quotations FOR SELECT USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = quotations.business_id AND b.user_id = auth.uid()));
DROP POLICY IF EXISTS "quotations_insert_own" ON public.quotations;
CREATE POLICY "quotations_insert_own" ON public.quotations FOR INSERT WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = quotations.business_id AND b.user_id = auth.uid()));
DROP POLICY IF EXISTS "quotations_update_own" ON public.quotations;
CREATE POLICY "quotations_update_own" ON public.quotations FOR UPDATE USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = quotations.business_id AND b.user_id = auth.uid())) WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = quotations.business_id AND b.user_id = auth.uid()));
DROP POLICY IF EXISTS "quotations_delete_own" ON public.quotations;
CREATE POLICY "quotations_delete_own" ON public.quotations FOR DELETE USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = quotations.business_id AND b.user_id = auth.uid()));

DROP POLICY IF EXISTS "quotation_items_select_own" ON public.quotation_items;
CREATE POLICY "quotation_items_select_own" ON public.quotation_items FOR SELECT USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.quotations q WHERE q.id = quotation_items.quotation_id AND q.business_id = quotation_items.business_id AND q.user_id = auth.uid()));
DROP POLICY IF EXISTS "quotation_items_insert_own" ON public.quotation_items;
CREATE POLICY "quotation_items_insert_own" ON public.quotation_items FOR INSERT WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.quotations q WHERE q.id = quotation_items.quotation_id AND q.business_id = quotation_items.business_id AND q.user_id = auth.uid()));
DROP POLICY IF EXISTS "quotation_items_update_own" ON public.quotation_items;
CREATE POLICY "quotation_items_update_own" ON public.quotation_items FOR UPDATE USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.quotations q WHERE q.id = quotation_items.quotation_id AND q.business_id = quotation_items.business_id AND q.user_id = auth.uid())) WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.quotations q WHERE q.id = quotation_items.quotation_id AND q.business_id = quotation_items.business_id AND q.user_id = auth.uid()));
DROP POLICY IF EXISTS "quotation_items_delete_own" ON public.quotation_items;
CREATE POLICY "quotation_items_delete_own" ON public.quotation_items FOR DELETE USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.quotations q WHERE q.id = quotation_items.quotation_id AND q.business_id = quotation_items.business_id AND q.user_id = auth.uid()));

DROP POLICY IF EXISTS "invoices_select_own" ON public.invoices;
CREATE POLICY "invoices_select_own" ON public.invoices FOR SELECT USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = invoices.business_id AND b.user_id = auth.uid()));
DROP POLICY IF EXISTS "invoices_insert_own" ON public.invoices;
CREATE POLICY "invoices_insert_own" ON public.invoices FOR INSERT WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = invoices.business_id AND b.user_id = auth.uid()));
DROP POLICY IF EXISTS "invoices_update_own" ON public.invoices;
CREATE POLICY "invoices_update_own" ON public.invoices FOR UPDATE USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = invoices.business_id AND b.user_id = auth.uid())) WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = invoices.business_id AND b.user_id = auth.uid()));
DROP POLICY IF EXISTS "invoices_delete_own" ON public.invoices;
CREATE POLICY "invoices_delete_own" ON public.invoices FOR DELETE USING (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = invoices.business_id AND b.user_id = auth.uid()));

DROP POLICY IF EXISTS "activities_select_own" ON public.quotation_activities;
CREATE POLICY "activities_select_own" ON public.quotation_activities FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "activities_insert_own" ON public.quotation_activities;
CREATE POLICY "activities_insert_own" ON public.quotation_activities FOR INSERT WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = quotation_activities.business_id AND b.user_id = auth.uid()));
DROP POLICY IF EXISTS "activities_update_own" ON public.quotation_activities;
CREATE POLICY "activities_update_own" ON public.quotation_activities FOR UPDATE USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "activities_delete_own" ON public.quotation_activities;
CREATE POLICY "activities_delete_own" ON public.quotation_activities FOR DELETE USING (auth.uid() = user_id);

INSERT INTO storage.buckets (id, name, public)
VALUES ('quoteflow-assets', 'quoteflow-assets', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "assets_select_public" ON storage.objects;
CREATE POLICY "assets_select_public" ON storage.objects FOR SELECT USING (bucket_id = 'quoteflow-assets');
DROP POLICY IF EXISTS "assets_insert_own" ON storage.objects;
CREATE POLICY "assets_insert_own" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'quoteflow-assets' AND auth.uid()::text = (storage.foldername(name))[1]);
DROP POLICY IF EXISTS "assets_update_own" ON storage.objects;
CREATE POLICY "assets_update_own" ON storage.objects FOR UPDATE USING (bucket_id = 'quoteflow-assets' AND auth.uid()::text = (storage.foldername(name))[1]);
DROP POLICY IF EXISTS "assets_delete_own" ON storage.objects;
CREATE POLICY "assets_delete_own" ON storage.objects FOR DELETE USING (bucket_id = 'quoteflow-assets' AND auth.uid()::text = (storage.foldername(name))[1]);

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.businesses,
  public.profiles,
  public.clients,
  public.products,
  public.quotation_templates,
  public.quotations,
  public.quotation_items,
  public.invoices,
  public.quotation_activities
TO authenticated;
