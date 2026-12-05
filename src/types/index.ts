export type QuotationStatus = 'Draft' | 'Sent' | 'Accepted' | 'Rejected' | 'Expired';
export type PaymentStatus = 'Draft' | 'Unpaid' | 'Paid' | 'Overdue';
export type ProductType = 'Product' | 'Service' | 'Subscription';
export type GstMode = 'cgst_sgst' | 'igst' | 'none';
export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

export interface PartySnapshot {
  name: string;
  email?: string;
  phone?: string;
  gstin?: string;
  pan?: string;
  country?: string;
  city?: string;
  state?: string;
  address?: string;
  signatory_name?: string;
  signatory_role?: string;
}

export interface Business {
  id: string;
  user_id: string;
  name: string;
  country: string;
  city: string | null;
  state: string | null;
  address: string | null;
  gstin: string | null;
  pan: string | null;
  phone: string | null;
  email: string | null;
  quote_prefix: string;
  invoice_prefix: string;
  currency: CurrencyCode;
  validity_days: number;
  default_terms: string | null;
  bank_name: string | null;
  bank_account: string | null;
  bank_ifsc: string | null;
  logo_url: string | null;
  signature_url: string | null;
  created_at: string;
  updated_at?: string;
}

export interface Profile {
  id: string;
  default_business_id: string | null;
  name: string | null;
  role: string | null;
  email: string | null;
  phone: string | null;
  country: string | null;
  avatar_url?: string | null;
  created_at: string;
  updated_at?: string;
}

export interface Client {
  id: string;
  business_id: string;
  user_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  gstin: string | null;
  pan: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  address: string | null;
  created_at: string;
  updated_at?: string;
  // Computed client-side from quotations
  total_quoted?: number;
}

export interface Product {
  id: string;
  business_id: string;
  user_id: string;
  name: string;
  description: string | null;
  hsn_sac: string | null;
  type: ProductType;
  gst_rate: number;
  unit_rate: number;
  unit: string | null;
  created_at: string;
  updated_at?: string;
}

export interface QuotationTemplate {
  id: string;
  business_id: string | null;
  user_id: string | null;
  slug: string | null;
  name: string;
  layout: 'Professional' | 'Modern' | 'Classic' | 'Business';
  tag: string;
  description: string;
  primary_color: string;
  heading_font: string;
  body_font: string;
  header_bg_class: string;
  bar_bg_class: string;
  logo_url: string | null;
  letterhead_url: string | null;
  footer_url: string | null;
  is_system: boolean;
  is_default: boolean;
  created_at: string;
  updated_at?: string;
}

export interface LineItem {
  id?: string;
  quotation_id?: string;
  business_id?: string;
  user_id?: string;
  product_id?: string | null;
  description: string;
  hsn_sac: string | null;
  qty: number;
  rate: number;
  discount_pct: number;
  gst_rate: number;
  subtotal: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
  sort_order?: number;
  created_at?: string;
  updated_at?: string;
}

export interface Quotation {
  id: string;
  business_id: string;
  user_id: string;
  client_id: string | null;
  template_id: string | null;
  document_title: string;
  quote_number: string;
  issue_date: string;
  valid_until: string | null;
  status: QuotationStatus;
  currency: CurrencyCode;
  gst_mode: GstMode;
  place_of_supply: string | null;
  sender_snapshot: PartySnapshot;
  client_snapshot: PartySnapshot;
  template: string;
  primary_color: string;
  heading_font: string;
  body_font: string;
  logo_url: string | null;
  letterhead_url: string | null;
  footer_url: string | null;
  signature_url: string | null;
  subtotal: number;
  discount_pct: number;
  discount_amount: number;
  total_cgst: number;
  total_sgst: number;
  total_igst: number;
  total_gst: number;
  grand_total: number;
  terms: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  client?: Client | null;
  line_items?: LineItem[];
}

export interface Invoice {
  id: string;
  business_id: string;
  user_id: string;
  quotation_id: string | null;
  client_id: string | null;
  invoice_number: string;
  issue_date: string;
  due_date: string | null;
  subtotal: number;
  total_cgst: number;
  total_sgst: number;
  total_igst: number;
  total_gst: number;
  amount: number;
  currency: CurrencyCode;
  payment_status: PaymentStatus;
  notes?: string | null;
  created_at: string;
  updated_at?: string;
  quotation?: (Pick<Quotation, 'id' | 'quote_number' | 'client_snapshot' | 'client_id'> & {
    client?: Pick<Client, 'name'> | null;
  }) | null;
  client?: Pick<Client, 'name'> | null;
}

export interface QuotationActivity {
  id: string;
  quotation_id: string;
  business_id: string;
  user_id: string;
  icon: string;
  tone: 'success' | 'info' | 'primary' | 'warning' | 'error';
  title: string;
  created_at: string;
}

export interface GstSummary {
  subtotal: number;
  discount_pct: number;
  discount_amount: number;
  taxable: number;
  total_cgst: number;
  total_sgst: number;
  total_igst: number;
  total_gst: number;
  grand_total: number;
}

export interface TemplateCatalogItem {
  id: string;
  name: string;
  layout: 'Professional' | 'Modern' | 'Classic' | 'Business';
  tag: string;
  color: string;
  headerBgClass: string;
  barBgClass: string;
  desc: string;
}

export const TEMPLATE_CATALOG: TemplateCatalogItem[] = [
  {
    id: 'modern-violet',
    name: 'Modern Violet',
    layout: 'Modern',
    tag: 'Popular',
    color: '#7538E8',
    headerBgClass: 'bg-light-primary-container text-light-on-primary-container',
    barBgClass: 'bg-light-primary-tint',
    desc: 'Bold violet header with structured GST summary',
  },
  {
    id: 'professional-classic',
    name: 'Professional Classic',
    layout: 'Classic',
    tag: 'Corporate',
    color: '#322F39',
    headerBgClass: 'bg-light-inverse-surface text-light-inverse-on-surface',
    barBgClass: 'bg-light-surface-container',
    desc: 'Executive monochrome layout for enterprise bids',
  },
  {
    id: 'business-minimal',
    name: 'Business Minimal',
    layout: 'Business',
    tag: 'Clean',
    color: '#5C0AD0',
    headerBgClass: 'bg-light-surface-container-high text-light-on-surface',
    barBgClass: 'bg-light-surface-container-low',
    desc: 'Whitespace-first layout with crisp hairline rules',
  },
  {
    id: 'magenta-accent',
    name: 'Magenta Accent',
    layout: 'Modern',
    tag: 'Creative',
    color: '#EC008C',
    headerBgClass: 'bg-accent text-white',
    barBgClass: 'bg-accent-container',
    desc: 'High-impact agency quote with vibrant totals',
  },
  {
    id: 'executive-gst',
    name: 'Executive GST',
    layout: 'Professional',
    tag: 'Tax Ready',
    color: '#5C0AD0',
    headerBgClass: 'bg-light-primary text-light-on-primary',
    barBgClass: 'bg-light-primary-tint',
    desc: 'Dedicated HSN/SAC and CGST/SGST column grid',
  },
  {
    id: 'studio-slate',
    name: 'Studio Slate',
    layout: 'Modern',
    tag: 'Agency',
    color: '#7729DB',
    headerBgClass: 'bg-light-secondary text-light-on-secondary',
    barBgClass: 'bg-light-surface-container',
    desc: 'Two-column scope & deliverables presentation',
  },
  {
    id: 'compact-ledger',
    name: 'Compact Ledger',
    layout: 'Business',
    tag: 'Dense',
    color: '#1D4ED8',
    headerBgClass: 'bg-info text-on-info',
    barBgClass: 'bg-info-container',
    desc: 'Fits 25+ line items cleanly on a single A4 page',
  },
  {
    id: 'consultancy-pro',
    name: 'Consultancy Pro',
    layout: 'Professional',
    tag: 'B2B',
    color: '#7538E8',
    headerBgClass: 'bg-light-primary-container text-light-on-primary-container',
    barBgClass: 'bg-light-surface-container-low',
    desc: 'Milestone payment schedule with signature block',
  },
  {
    id: 'retail-wholesale',
    name: 'Retail Wholesale',
    layout: 'Classic',
    tag: 'Inventory',
    color: '#15803D',
    headerBgClass: 'bg-success text-on-success',
    barBgClass: 'bg-success-container',
    desc: 'Optimized for SKU quantities and unit discounts',
  },
  {
    id: 'saas-annual',
    name: 'SaaS Annual',
    layout: 'Modern',
    tag: 'Recurring',
    color: '#8B43EF',
    headerBgClass: 'bg-light-secondary-container text-light-on-secondary-container',
    barBgClass: 'bg-light-primary-tint',
    desc: 'Highlights annual subscription & SLA terms',
  },
];
