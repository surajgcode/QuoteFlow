-- ============================================================================
-- Migration 002: Row Level Security (SELECT/INSERT/UPDATE/DELETE) & Storage
-- ============================================================================

ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotation_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotation_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotation_activities ENABLE ROW LEVEL SECURITY;

-- 1. BUSINESSES POLICIES
DROP POLICY IF EXISTS "businesses_select_own" ON public.businesses;
CREATE POLICY "businesses_select_own" ON public.businesses FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "businesses_insert_own" ON public.businesses;
CREATE POLICY "businesses_insert_own" ON public.businesses FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "businesses_update_own" ON public.businesses;
CREATE POLICY "businesses_update_own" ON public.businesses FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "businesses_delete_own" ON public.businesses;
CREATE POLICY "businesses_delete_own" ON public.businesses FOR DELETE
  USING (auth.uid() = user_id);

-- 2. PROFILES POLICIES
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own" ON public.profiles FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_delete_own" ON public.profiles;
CREATE POLICY "profiles_delete_own" ON public.profiles FOR DELETE
  USING (auth.uid() = id);

-- 3. CLIENTS POLICIES (User must own both row and parent business)
DROP POLICY IF EXISTS "clients_select_own" ON public.clients;
CREATE POLICY "clients_select_own" ON public.clients FOR SELECT
  USING (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = clients.business_id AND b.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "clients_insert_own" ON public.clients;
CREATE POLICY "clients_insert_own" ON public.clients FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = clients.business_id AND b.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "clients_update_own" ON public.clients;
CREATE POLICY "clients_update_own" ON public.clients FOR UPDATE
  USING (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = clients.business_id AND b.user_id = auth.uid())
  )
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = clients.business_id AND b.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "clients_delete_own" ON public.clients;
CREATE POLICY "clients_delete_own" ON public.clients FOR DELETE
  USING (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = clients.business_id AND b.user_id = auth.uid())
  );

-- 4. PRODUCTS POLICIES
DROP POLICY IF EXISTS "products_select_own" ON public.products;
CREATE POLICY "products_select_own" ON public.products FOR SELECT
  USING (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = products.business_id AND b.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "products_insert_own" ON public.products;
CREATE POLICY "products_insert_own" ON public.products FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = products.business_id AND b.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "products_update_own" ON public.products;
CREATE POLICY "products_update_own" ON public.products FOR UPDATE
  USING (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = products.business_id AND b.user_id = auth.uid())
  )
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = products.business_id AND b.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "products_delete_own" ON public.products;
CREATE POLICY "products_delete_own" ON public.products FOR DELETE
  USING (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = products.business_id AND b.user_id = auth.uid())
  );

-- 5. QUOTATION TEMPLATES POLICIES
DROP POLICY IF EXISTS "templates_select_system_or_own" ON public.quotation_templates;
CREATE POLICY "templates_select_system_or_own" ON public.quotation_templates FOR SELECT
  USING (
    is_system = true
    OR (
      auth.uid() = user_id
      AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = quotation_templates.business_id AND b.user_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "templates_insert_own" ON public.quotation_templates;
CREATE POLICY "templates_insert_own" ON public.quotation_templates FOR INSERT
  WITH CHECK (
    is_system = false
    AND auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = quotation_templates.business_id AND b.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "templates_update_own" ON public.quotation_templates;
CREATE POLICY "templates_update_own" ON public.quotation_templates FOR UPDATE
  USING (
    is_system = false
    AND auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = quotation_templates.business_id AND b.user_id = auth.uid())
  )
  WITH CHECK (
    is_system = false
    AND auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = quotation_templates.business_id AND b.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "templates_delete_own" ON public.quotation_templates;
CREATE POLICY "templates_delete_own" ON public.quotation_templates FOR DELETE
  USING (
    is_system = false
    AND auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = quotation_templates.business_id AND b.user_id = auth.uid())
  );

-- 6. QUOTATIONS POLICIES
DROP POLICY IF EXISTS "quotations_select_own" ON public.quotations;
CREATE POLICY "quotations_select_own" ON public.quotations FOR SELECT
  USING (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = quotations.business_id AND b.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "quotations_insert_own" ON public.quotations;
CREATE POLICY "quotations_insert_own" ON public.quotations FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = quotations.business_id AND b.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "quotations_update_own" ON public.quotations;
CREATE POLICY "quotations_update_own" ON public.quotations FOR UPDATE
  USING (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = quotations.business_id AND b.user_id = auth.uid())
  )
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = quotations.business_id AND b.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "quotations_delete_own" ON public.quotations;
CREATE POLICY "quotations_delete_own" ON public.quotations FOR DELETE
  USING (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = quotations.business_id AND b.user_id = auth.uid())
  );

-- 7. QUOTATION ITEMS POLICIES
DROP POLICY IF EXISTS "quotation_items_select_own" ON public.quotation_items;
CREATE POLICY "quotation_items_select_own" ON public.quotation_items FOR SELECT
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.quotations q
      WHERE q.id = quotation_items.quotation_id
        AND q.business_id = quotation_items.business_id
        AND q.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "quotation_items_insert_own" ON public.quotation_items;
CREATE POLICY "quotation_items_insert_own" ON public.quotation_items FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.quotations q
      WHERE q.id = quotation_items.quotation_id
        AND q.business_id = quotation_items.business_id
        AND q.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "quotation_items_update_own" ON public.quotation_items;
CREATE POLICY "quotation_items_update_own" ON public.quotation_items FOR UPDATE
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.quotations q
      WHERE q.id = quotation_items.quotation_id
        AND q.business_id = quotation_items.business_id
        AND q.user_id = auth.uid()
    )
  )
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.quotations q
      WHERE q.id = quotation_items.quotation_id
        AND q.business_id = quotation_items.business_id
        AND q.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "quotation_items_delete_own" ON public.quotation_items;
CREATE POLICY "quotation_items_delete_own" ON public.quotation_items FOR DELETE
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.quotations q
      WHERE q.id = quotation_items.quotation_id
        AND q.business_id = quotation_items.business_id
        AND q.user_id = auth.uid()
    )
  );

-- 8. INVOICES POLICIES
DROP POLICY IF EXISTS "invoices_select_own" ON public.invoices;
CREATE POLICY "invoices_select_own" ON public.invoices FOR SELECT
  USING (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = invoices.business_id AND b.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "invoices_insert_own" ON public.invoices;
CREATE POLICY "invoices_insert_own" ON public.invoices FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = invoices.business_id AND b.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "invoices_update_own" ON public.invoices;
CREATE POLICY "invoices_update_own" ON public.invoices FOR UPDATE
  USING (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = invoices.business_id AND b.user_id = auth.uid())
  )
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = invoices.business_id AND b.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "invoices_delete_own" ON public.invoices;
CREATE POLICY "invoices_delete_own" ON public.invoices FOR DELETE
  USING (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = invoices.business_id AND b.user_id = auth.uid())
  );

-- 9. QUOTATION ACTIVITIES POLICIES
DROP POLICY IF EXISTS "activities_select_own" ON public.quotation_activities;
CREATE POLICY "activities_select_own" ON public.quotation_activities FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "activities_insert_own" ON public.quotation_activities;
CREATE POLICY "activities_insert_own" ON public.quotation_activities FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = quotation_activities.business_id AND b.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "activities_update_own" ON public.quotation_activities;
CREATE POLICY "activities_update_own" ON public.quotation_activities FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "activities_delete_own" ON public.quotation_activities;
CREATE POLICY "activities_delete_own" ON public.quotation_activities FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- STORAGE BUCKET & ASSETS POLICIES
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('quoteflow-assets', 'quoteflow-assets', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "assets_select_public" ON storage.objects;
CREATE POLICY "assets_select_public" ON storage.objects FOR SELECT
  USING (bucket_id = 'quoteflow-assets');

DROP POLICY IF EXISTS "assets_insert_own" ON storage.objects;
CREATE POLICY "assets_insert_own" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'quoteflow-assets' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "assets_update_own" ON storage.objects;
CREATE POLICY "assets_update_own" ON storage.objects FOR UPDATE
  USING (bucket_id = 'quoteflow-assets' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "assets_delete_own" ON storage.objects;
CREATE POLICY "assets_delete_own" ON storage.objects FOR DELETE
  USING (bucket_id = 'quoteflow-assets' AND auth.uid()::text = (storage.foldername(name))[1]);
