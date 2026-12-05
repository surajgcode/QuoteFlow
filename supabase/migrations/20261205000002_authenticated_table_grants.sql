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
