-- ============================================================================
-- Migration 001: QuoteFlow Core Schema (UUIDs, Businesses, GST, Templates)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. BUSINESSES (Tenant root entity per user)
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
  -- default_terms text DEFAULT E'1. 50% advance payment upon quotation acceptance; 50% upon final milestone delivery.\n2. Quotation validity is 30 days from the date of issue.\n3. All applicable GST rates are charged as per Government of India norms.',
  default_terms text DEFAULT $terms$
  1. 50% advance payment upon quotation acceptance; 50% upon final milestone delivery.
  2. Quotation validity is 30 days from the date of issue.
  3. All applicable GST rates are charged as per Government of India norms.
  $terms$,
  bank_name text DEFAULT '',
  bank_account text DEFAULT '',
  bank_ifsc text DEFAULT '',
  logo_url text,
  signature_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_businesses_user_id ON public.businesses(user_id);

-- 2. PROFILES (Personal user account extending auth.users)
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

-- 3. CLIENTS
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

-- 4. PRODUCTS & SERVICES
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

-- 5. QUOTATION TEMPLATES (System defaults + custom business templates)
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

-- 6. QUOTATIONS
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

-- 7. QUOTATION ITEMS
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

-- 8. INVOICES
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

-- 9. QUOTATION ACTIVITIES (Timeline audit log)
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

-- ============================================================================
-- UPDATED_AT TRIGGER FUNCTION & TRIGGERS
-- ============================================================================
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

-- ============================================================================
-- AUTO-CREATE PROFILE & DEFAULT BUSINESS ON USER REGISTRATION
-- ============================================================================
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

-- ============================================================================
-- SEED SYSTEM QUOTATION TEMPLATES (10 Stitch Gallery Layouts)
-- ============================================================================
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
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  layout = EXCLUDED.layout,
  tag = EXCLUDED.tag,
  description = EXCLUDED.description,
  primary_color = EXCLUDED.primary_color,
  header_bg_class = EXCLUDED.header_bg_class,
  bar_bg_class = EXCLUDED.bar_bg_class;
