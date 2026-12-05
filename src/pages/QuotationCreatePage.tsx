import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { logSupabaseError, supabase, isSupabaseConfigured } from '../lib/supabase';
import { uploadBrandAsset } from '../lib/storage';
import { useAuth } from '../contexts/AuthContext';
import { calcLineItem, calcQuotationSummary, CURRENCY_META, formatMoney, GST_RATES } from '../lib/gst';
import { Modal } from '../components/ui/Modal';
import { TEMPLATE_CATALOG } from '../types';
import type {
  Client,
  CurrencyCode,
  GstMode,
  LineItem,
  PartySnapshot,
  Product,
  QuotationStatus,
  QuotationTemplate,
} from '../types';

const makeEmptyLine = (): LineItem => ({
  product_id: null,
  description: '',
  hsn_sac: '998314',
  qty: 1,
  rate: 0,
  discount_pct: 0,
  gst_rate: 18,
  subtotal: 0,
  cgst: 0,
  sgst: 0,
  igst: 0,
  total: 0,
});

export function QuotationCreatePage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const { user, profile, business, loading: authLoading, workspaceError, refreshQuotationCount } = useAuth();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [clients, setClients] = useState<Client[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingSig, setUploadingSig] = useState(false);

  const [clientPickerOpen, setClientPickerOpen] = useState(false);

  const [documentTitle, setDocumentTitle] = useState('QUOTATION');
  const [quoteNumber, setQuoteNumber] = useState('');
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [validUntil, setValidUntil] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  });
  const [status, setStatus] = useState<QuotationStatus>('Draft');
  const [currency, setCurrency] = useState<CurrencyCode>('INR');
  const [gstMode, setGstMode] = useState<GstMode>('cgst_sgst');
  const [placeOfSupply, setPlaceOfSupply] = useState('Maharashtra (27)');
  const [selectedClientId, setSelectedClientId] = useState<string>('');
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [template, setTemplate] = useState('Modern Violet');
  const [primaryColor, setPrimaryColor] = useState('#7538E8');
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [signatureUrl, setSignatureUrl] = useState<string | null>(null);

  const [sender, setSender] = useState<PartySnapshot>({
    name: '',
    country: 'India',
    city: '',
    gstin: '',
    pan: '',
    phone: '',
    email: '',
    address: '',
    signatory_name: '',
    signatory_role: '',
  });

  const [clientSnap, setClientSnap] = useState<PartySnapshot>({
    name: '',
    country: 'India',
    city: '',
    gstin: '',
    pan: '',
    phone: '',
    email: '',
    address: '',
  });

  const [items, setItems] = useState<LineItem[]>([makeEmptyLine()]);
  const [discountPct, setDiscountPct] = useState(0);
  const [terms, setTerms] = useState(
    '1. 50% advance payment upon quotation acceptance; 50% upon final milestone delivery.\n2. Quotation validity is 30 days from the date of issue.\n3. All applicable GST rates are charged as per Government of India norms.'
  );
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!user || !business?.id || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    async function loadInitial() {
      setLoading(true);
      const [cliRes, prodRes, tplRes, countRes] = await Promise.all([
        supabase.from('clients').select('*').eq('business_id', business!.id).order('name'),
        supabase.from('products').select('*').eq('business_id', business!.id).order('name'),
        supabase.from('quotation_templates').select('*'),
        supabase.from('quotations').select('*', { count: 'exact', head: true }).eq('business_id', business!.id),
      ]);

      if (cliRes.error) logSupabaseError('load quotation clients', cliRes.error);
      if (prodRes.error) logSupabaseError('load quotation products', prodRes.error);
      if (tplRes.error) logSupabaseError('load quotation templates', tplRes.error);
      if (countRes.error) logSupabaseError('load next quotation number', countRes.error);

      const fetchedClients = (cliRes.data ?? []) as Client[];
      const fetchedProducts = (prodRes.data ?? []) as Product[];
      const fetchedTemplates = (tplRes.data ?? []) as QuotationTemplate[];
      setClients(fetchedClients);
      setProducts(fetchedProducts);

      if (isEdit && id) {
        const [quotationResult, lineItemsResult] = await Promise.all([
          supabase.from('quotations').select('*').eq('id', id).single(),
          supabase.from('quotation_items').select('*').eq('quotation_id', id).order('sort_order'),
        ]);
        const { data: q, error: quotationError } = quotationResult;
        const { data: li, error: lineItemsError } = lineItemsResult;
        if (quotationError) logSupabaseError('load quotation for editing', quotationError);
        if (lineItemsError) logSupabaseError('load quotation line items', lineItemsError);

        if (q) {
          setDocumentTitle(q.document_title || 'QUOTATION');
          setQuoteNumber(q.quote_number);
          setIssueDate(q.issue_date || new Date().toISOString().split('T')[0]);
          setValidUntil(q.valid_until || '');
          setStatus(q.status);
          setCurrency((q.currency as CurrencyCode) || 'INR');
          setGstMode((q.gst_mode as GstMode) || 'cgst_sgst');
          setPlaceOfSupply(q.place_of_supply || '');
          setSelectedClientId(q.client_id || '');
          setTemplateId(q.template_id || null);
          setTemplate(q.template || 'Modern Violet');
          setPrimaryColor(q.primary_color || '#7538E8');
          setLogoUrl(q.logo_url);
          setSignatureUrl(q.signature_url);
          if (q.sender_snapshot) setSender(q.sender_snapshot as PartySnapshot);
          if (q.client_snapshot) setClientSnap(q.client_snapshot as PartySnapshot);
          setDiscountPct(Number(q.discount_pct) || 0);
          setTerms(q.terms || '');
          setNotes(q.notes || '');
        }
        if (li && li.length > 0) {
          setItems(li as LineItem[]);
        }
      } else {
        const prefix = business!.quote_prefix || `QF-${new Date().getFullYear()}-`;
        const nextNum = String((countRes.count ?? 0) + 1).padStart(4, '0');
        setQuoteNumber(`${prefix}${nextNum}`);
        setCurrency((business!.currency as CurrencyCode) || 'INR');

        if (business!.validity_days) {
          const v = new Date();
          v.setDate(v.getDate() + business!.validity_days);
          setValidUntil(v.toISOString().split('T')[0]);
        }
        if (business!.default_terms) setTerms(business!.default_terms);
        setLogoUrl(business!.logo_url);
        setSignatureUrl(business!.signature_url);

        setSender({
          name: business!.name || '',
          country: business!.country || 'India',
          city: [business!.city, business!.state].filter(Boolean).join(', '),
          gstin: business!.gstin || '',
          pan: business!.pan || '',
          phone: business!.phone || profile?.phone || '',
          email: business!.email || user!.email || '',
          address: business!.address || '',
          signatory_name: profile?.name || '',
          signatory_role: profile?.role || '',
        });

        const tplParam = searchParams.get('template');
        const dbMatch = fetchedTemplates.find(
          t => t.name === tplParam || t.slug === tplParam || t.is_default
        );
        if (dbMatch) {
          setTemplateId(dbMatch.id);
          setTemplate(dbMatch.name);
          setPrimaryColor(dbMatch.primary_color);
        } else if (tplParam) {
          const fallbackTpl = TEMPLATE_CATALOG.find(t => t.name === tplParam || t.id === tplParam);
          if (fallbackTpl) {
            setTemplate(fallbackTpl.name);
            setPrimaryColor(fallbackTpl.color);
          }
        }

        const clientParam = searchParams.get('clientId');
        if (clientParam) {
          const c = fetchedClients.find(cl => cl.id === clientParam);
          if (c) {
            setSelectedClientId(c.id);
            setClientSnap({
              name: c.name,
              country: c.country || 'India',
              city: [c.city, c.state].filter(Boolean).join(', '),
              gstin: c.gstin || '',
              pan: c.pan || '',
              phone: c.phone || '',
              email: c.email || '',
              address: c.address || '',
            });
          }
        }

        const prodParam = searchParams.get('productId');
        if (prodParam) {
          const p = fetchedProducts.find(pr => pr.id === prodParam);
          if (p) {
            const calc = calcLineItem(1, p.unit_rate, 0, p.gst_rate, 'cgst_sgst');
            setItems([
              {
                product_id: p.id,
                description: p.name,
                hsn_sac: p.hsn_sac || '',
                qty: 1,
                rate: p.unit_rate,
                discount_pct: 0,
                gst_rate: p.gst_rate,
                ...calc,
              },
            ]);
          }
        }
      }
      setLoading(false);
    }

    loadInitial();
  }, [authLoading, business, id, isEdit, profile, searchParams, user]);

  useEffect(() => {
    setItems(prev =>
      prev.map(row => {
        const calc = calcLineItem(row.qty, row.rate, row.discount_pct, row.gst_rate, gstMode);
        return { ...row, ...calc };
      })
    );
  }, [gstMode]);

  const updateRow = useCallback(
    (idx: number, field: keyof LineItem, val: string | number) => {
      setItems(prev => {
        const copy = [...prev];
        const nextRow = { ...copy[idx], [field]: val };
        const calc = calcLineItem(
          Number(nextRow.qty),
          Number(nextRow.rate),
          Number(nextRow.discount_pct || 0),
          Number(nextRow.gst_rate),
          gstMode
        );
        copy[idx] = { ...nextRow, ...calc };
        return copy;
      });
    },
    [gstMode]
  );

  const pickProductForRow = (idx: number, productId: string) => {
    const p = products.find(pr => pr.id === productId);
    if (!p) return;
    setItems(prev => {
      const copy = [...prev];
      const base = {
        ...copy[idx],
        product_id: p.id,
        description: p.name,
        hsn_sac: p.hsn_sac || '',
        rate: Number(p.unit_rate),
        gst_rate: Number(p.gst_rate),
      };
      const calc = calcLineItem(base.qty, base.rate, base.discount_pct, base.gst_rate, gstMode);
      copy[idx] = { ...base, ...calc };
      return copy;
    });
  };

  const applySavedClient = (client: Client) => {
    setSelectedClientId(client.id);
    setClientSnap({
      name: client.name,
      country: client.country || 'India',
      city: [client.city, client.state].filter(Boolean).join(', '),
      gstin: client.gstin || '',
      pan: client.pan || '',
      phone: client.phone || '',
      email: client.email || '',
      address: client.address || '',
    });
    if (client.state) setPlaceOfSupply(client.state);
    setClientPickerOpen(false);
  };

  const handleUploadAsset = async (folder: 'logos' | 'signatures', file?: File) => {
    if (!file || !user) return;
    if (folder === 'logos') setUploadingLogo(true);
    else setUploadingSig(true);

    const { url, error } = await uploadBrandAsset(user.id, folder, file);

    if (folder === 'logos') setUploadingLogo(false);
    else setUploadingSig(false);

    if (error) {
      toast.error(error);
      return;
    }
    if (folder === 'logos') setLogoUrl(url);
    else setSignatureUrl(url);
    toast.success(`${folder === 'logos' ? 'Logo' : 'Signature'} uploaded!`);
  };

  const summary = calcQuotationSummary(items, discountPct, gstMode);

  const handleSave = async (nextAction: 'draft' | 'customize') => {
    if (!isSupabaseConfigured) {
      toast.error('Supabase credentials are not configured.');
      return;
    }
    if (authLoading) {
      toast.error('Business workspace is still loading. Please wait and try again.');
      return;
    }
    if (!user || !business?.id) {
      toast.error(workspaceError || 'Business workspace is unavailable.');
      return;
    }
    if (!quoteNumber.trim()) {
      toast.error('Quotation number is required');
      return;
    }
    if (!clientSnap.name.trim()) {
      toast.error('Please enter or select a Client Name');
      return;
    }

    setSaving(true);

    let resolvedClientId = selectedClientId || null;
    if (!resolvedClientId && clientSnap.name.trim()) {
      const { data: newClient, error: createClientError } = await supabase
        .from('clients')
        .insert({
          business_id: business.id,
          user_id: user.id,
          name: clientSnap.name.trim(),
          email: clientSnap.email || null,
          phone: clientSnap.phone || null,
          gstin: clientSnap.gstin || null,
          pan: clientSnap.pan || null,
          city: clientSnap.city || null,
          country: clientSnap.country || 'India',
          address: clientSnap.address || null,
        })
        .select('id')
        .single();
      if (createClientError) logSupabaseError('create quotation client', createClientError);
      if (newClient) resolvedClientId = newClient.id;
    }

    const payload = {
      business_id: business.id,
      user_id: user.id,
      client_id: resolvedClientId,
      template_id: templateId,
      document_title: documentTitle.trim() || 'QUOTATION',
      quote_number: quoteNumber.trim(),
      issue_date: issueDate,
      valid_until: validUntil || null,
      status: nextAction === 'draft' ? 'Draft' : status,
      currency,
      gst_mode: gstMode,
      place_of_supply: placeOfSupply,
      sender_snapshot: sender,
      client_snapshot: clientSnap,
      template,
      primary_color: primaryColor,
      logo_url: logoUrl,
      signature_url: signatureUrl,
      subtotal: summary.subtotal,
      discount_pct: summary.discount_pct,
      discount_amount: summary.discount_amount,
      total_cgst: summary.total_cgst,
      total_sgst: summary.total_sgst,
      total_igst: summary.total_igst,
      total_gst: summary.total_gst,
      grand_total: summary.grand_total,
      terms,
      notes,
    };

    let targetId = id;
    if (isEdit && id) {
      const { error } = await supabase.from('quotations').update(payload).eq('id', id);
      if (error) {
        logSupabaseError('update quotation', error);
        toast.error('Update failed: ' + error.message);
        setSaving(false);
        return;
      }
      await supabase.from('quotation_items').delete().eq('quotation_id', id);
    } else {
      const { data: created, error } = await supabase.from('quotations').insert(payload).select().single();
      if (error || !created) {
        if (error) logSupabaseError('create quotation', error);
        toast.error('Save failed: ' + (error?.message || 'Unknown error'));
        setSaving(false);
        return;
      }
      targetId = created.id;
    }

    const cleanItems = items.filter(i => i.description.trim() || i.rate > 0);
    if (cleanItems.length > 0 && targetId) {
      const { error: liErr } = await supabase.from('quotation_items').insert(
        cleanItems.map((row, idx) => ({
          quotation_id: targetId,
          business_id: business.id,
          user_id: user.id,
          product_id: row.product_id || null,
          description: row.description || 'Service Item',
          hsn_sac: row.hsn_sac || null,
          qty: Number(row.qty) || 1,
          rate: Number(row.rate) || 0,
          discount_pct: Number(row.discount_pct) || 0,
          gst_rate: Number(row.gst_rate) || 0,
          subtotal: row.subtotal,
          cgst: row.cgst,
          sgst: row.sgst,
          igst: row.igst,
          total: row.total,
          sort_order: idx,
        }))
      );
      if (liErr) {
        logSupabaseError('save quotation line items', liErr);
        toast.error('Saved header, but failed saving line items: ' + liErr.message);
        setSaving(false);
        return;
      }
    }

    if (targetId) {
      await supabase.from('quotation_activities').insert({
        quotation_id: targetId,
        business_id: business.id,
        user_id: user.id,
        icon: isEdit ? 'edit' : 'add',
        tone: 'primary',
        title: isEdit ? 'Quotation updated' : 'Quotation created',
      });
    }

    await refreshQuotationCount();
    setSaving(false);

    if (nextAction === 'draft') {
      toast.success('Saved as Draft');
      navigate(`/quotations/${targetId}`);
    } else {
      toast.success('Saved! Customize your layout next.');
      navigate(`/quotations/${targetId}/customize`);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-light-on-surface-variant">
        Loading quotation editor…
      </div>
    );
  }

  if (!authLoading && user && !business) {
    return (
      <p role="alert" className="rounded-md border border-warning bg-warning-container px-4 py-3 text-body-sm text-on-warning-container">
        {workspaceError || 'Your business workspace is unavailable. Check your Supabase setup before creating quotations.'}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            {isEdit ? `Edit ${quoteNumber}` : 'Create New Quotation'}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant mt-1">
            Fill in business, client, and GST line-item details below.
          </p>
        </div>

        <nav
          aria-label="Quotation workflow steps"
          className="flex flex-wrap items-center gap-gutter-sm bg-light-surface-container-lowest px-4 py-2.5 rounded-md border border-light-outline-variant/60 shadow-sm"
        >
          <span className="inline-flex items-center gap-2 text-light-primary font-body text-label-md">
            <span className="w-6 h-6 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center font-mono text-mono-sm">1</span>
            <span>Quotation Details</span>
          </span>
          <span className="material-symbols-outlined text-light-outline text-body-lg" aria-hidden="true">chevron_right</span>
          <span className="inline-flex items-center gap-2 text-light-on-surface-variant font-body text-label-md">
            <span className="w-6 h-6 rounded-full bg-light-surface-container-high text-light-on-surface-variant flex items-center justify-center font-mono text-mono-sm">2</span>
            <span>Customize Design</span>
          </span>
          <span className="material-symbols-outlined text-light-outline text-body-lg" aria-hidden="true">chevron_right</span>
          <span className="inline-flex items-center gap-2 text-light-on-surface-variant font-body text-label-md">
            <span className="w-6 h-6 rounded-full bg-light-surface-container-high text-light-on-surface-variant flex items-center justify-center font-mono text-mono-sm">3</span>
            <span>Preview &amp; Share</span>
          </span>
        </nav>
      </div>

      <div className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/60 shadow-sm p-4 sm:p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-xl">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg pb-gutter-lg border-b border-light-outline-variant/60 items-start">
          <div className="lg:col-span-7 flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="text"
                value={documentTitle}
                onChange={e => setDocumentTitle(e.target.value)}
                aria-label="Document title"
                className="font-headline text-headline-lg text-light-on-surface bg-transparent border-0 border-b border-transparent hover:border-light-outline-variant focus:border-brand-primary focus:ring-0 p-0 w-56"
              />
              <select
                value={status}
                onChange={e => setStatus(e.target.value as QuotationStatus)}
                aria-label="Quotation Status"
                className="select-field w-36 py-1.5 text-label-md"
              >
                <option value="Draft">Draft</option>
                <option value="Sent">Sent</option>
                <option value="Accepted">Accepted</option>
                <option value="Rejected">Rejected</option>
                <option value="Expired">Expired</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="form-label">Quotation Number</span>
                <input type="text" value={quoteNumber} onChange={e => setQuoteNumber(e.target.value)} className="input-field font-mono text-mono-md" />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="form-label">Quotation Date</span>
                <input type="date" value={issueDate} onChange={e => setIssueDate(e.target.value)} className="input-field" />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="form-label">Valid Until</span>
                <input type="date" value={validUntil} onChange={e => setValidUntil(e.target.value)} className="input-field" />
              </label>
            </div>
          </div>

          <div className="lg:col-span-5 flex lg:justify-end">
            <label className="w-full max-w-sm rounded-md border-2 border-dashed border-light-outline-variant bg-light-surface-container-low/60 hover:border-brand-primary hover:bg-light-primary-tint/40 transition-colors duration-state-change p-gutter-md flex items-center gap-gutter-md cursor-pointer">
              {logoUrl ? (
                <img src={logoUrl} alt="Business Logo" className="w-12 h-12 rounded bg-white object-contain border border-light-outline-variant/60 shrink-0" />
              ) : (
                <span className="w-12 h-12 rounded bg-light-surface-container-lowest border border-light-outline-variant/60 flex items-center justify-center text-light-primary shrink-0">
                  <span className="material-symbols-outlined text-headline-md" aria-hidden="true">add_photo_alternate</span>
                </span>
              )}
              <span className="flex flex-col">
                <span className="font-body text-label-md text-light-on-surface">
                  {uploadingLogo ? 'Uploading Logo…' : logoUrl ? 'Change Business Logo' : 'Upload Business Logo'}
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">PNG, JPG or SVG (max 2MB)</span>
              </span>
              <input type="file" accept="image/*" className="sr-only" onChange={e => handleUploadAsset('logos', e.target.files?.[0])} />
            </label>
          </div>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
          <div className="rounded-md bg-light-surface-container-low/50 border border-light-outline-variant/60 p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-body text-title-md text-light-on-surface">Quoted By (Your Business)</h2>
              <Link to="/settings/business" className="px-2.5 py-0.5 rounded-full bg-light-primary-tint text-light-on-primary-tint font-body text-label-sm hover:underline">
                {sender.name || 'Edit Business Defaults'}
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <label className="sm:col-span-2 flex flex-col gap-gutter-xs">
                <span className="form-label">Business Name</span>
                <input type="text" value={sender.name} onChange={e => setSender(s => ({ ...s, name: e.target.value }))} placeholder="Verve Digital Studio Pvt Ltd" className="input-field" />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="form-label">Country</span>
                <select value={sender.country || 'India'} onChange={e => setSender(s => ({ ...s, country: e.target.value }))} className="select-field">
                  <option value="India">India</option>
                  <option value="United States">United States</option>
                  <option value="United Kingdom">United Kingdom</option>
                  <option value="United Arab Emirates">United Arab Emirates</option>
                </select>
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="form-label">City</span>
                <input type="text" value={sender.city || ''} onChange={e => setSender(s => ({ ...s, city: e.target.value }))} placeholder="Bengaluru, Karnataka" className="input-field" />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="form-label">GSTIN</span>
                <input type="text" value={sender.gstin || ''} onChange={e => setSender(s => ({ ...s, gstin: e.target.value.toUpperCase() }))} placeholder="29AABCV4829K1Z5" className="input-field font-mono text-mono-md" />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="form-label">PAN</span>
                <input type="text" value={sender.pan || ''} onChange={e => setSender(s => ({ ...s, pan: e.target.value.toUpperCase() }))} placeholder="AABCV4829K" className="input-field font-mono text-mono-md" />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="form-label">Phone</span>
                <input type="tel" value={sender.phone || ''} onChange={e => setSender(s => ({ ...s, phone: e.target.value }))} placeholder="+91 98450 22190" className="input-field" />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="form-label">Email</span>
                <input type="email" value={sender.email || ''} onChange={e => setSender(s => ({ ...s, email: e.target.value }))} placeholder="accounts@vervestudio.in" className="input-field" />
              </label>

              <label className="sm:col-span-2 flex flex-col gap-gutter-xs">
                <span className="form-label">Address</span>
                <input type="text" value={sender.address || ''} onChange={e => setSender(s => ({ ...s, address: e.target.value }))} placeholder="402, Indiranagar 100 Feet Road, HAL 2nd Stage" className="input-field" />
              </label>
            </div>
          </div>

          <div className="rounded-md bg-light-surface-container-low/50 border border-light-outline-variant/60 p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-body text-title-md text-light-on-surface">Quoted To (Client Details)</h2>
              <button type="button" onClick={() => setClientPickerOpen(true)} className="font-body text-label-md text-light-primary hover:underline">
                Select Saved Client ({clients.length})
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <label className="sm:col-span-2 flex flex-col gap-gutter-xs">
                <span className="form-label">Client / Company Name *</span>
                <input
                  type="text"
                  value={clientSnap.name}
                  onChange={e => {
                    setSelectedClientId('');
                    setClientSnap(c => ({ ...c, name: e.target.value }));
                  }}
                  placeholder="Meridian FinTech Pvt Ltd"
                  required
                  className="input-field"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="form-label">Country</span>
                <select value={clientSnap.country || 'India'} onChange={e => setClientSnap(c => ({ ...c, country: e.target.value }))} className="select-field">
                  <option value="India">India</option>
                  <option value="United States">United States</option>
                  <option value="United Kingdom">United Kingdom</option>
                  <option value="United Arab Emirates">United Arab Emirates</option>
                </select>
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="form-label">City</span>
                <input type="text" value={clientSnap.city || ''} onChange={e => setClientSnap(c => ({ ...c, city: e.target.value }))} placeholder="Mumbai, Maharashtra" className="input-field" />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="form-label">GSTIN</span>
                <input type="text" value={clientSnap.gstin || ''} onChange={e => setClientSnap(c => ({ ...c, gstin: e.target.value.toUpperCase() }))} placeholder="27AABCM9124D1Z8" className="input-field font-mono text-mono-md" />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="form-label">PAN</span>
                <input type="text" value={clientSnap.pan || ''} onChange={e => setClientSnap(c => ({ ...c, pan: e.target.value.toUpperCase() }))} placeholder="AABCM9124D" className="input-field font-mono text-mono-md" />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="form-label">Phone</span>
                <input type="tel" value={clientSnap.phone || ''} onChange={e => setClientSnap(c => ({ ...c, phone: e.target.value }))} placeholder="+91 98201 77410" className="input-field" />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="form-label">Email</span>
                <input type="email" value={clientSnap.email || ''} onChange={e => setClientSnap(c => ({ ...c, email: e.target.value }))} placeholder="finance@meridianfintech.in" className="input-field" />
              </label>

              <label className="sm:col-span-2 flex flex-col gap-gutter-xs">
                <span className="form-label">Address</span>
                <input type="text" value={clientSnap.address || ''} onChange={e => setClientSnap(c => ({ ...c, address: e.target.value }))} placeholder="Level 9, One BKC, Bandra Kurla Complex" className="input-field" />
              </label>
            </div>
          </div>
        </section>

        <section className="flex flex-wrap items-center justify-between gap-gutter-md bg-light-primary-tint/50 rounded-md border border-light-outline-variant/60 px-gutter-lg py-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-lg">
            <label className="flex items-center gap-gutter-sm">
              <span className="font-body text-label-md text-light-on-surface">Currency:</span>
              <select value={currency} onChange={e => setCurrency(e.target.value as CurrencyCode)} className="select-field py-1.5 w-auto">
                {(Object.keys(CURRENCY_META) as CurrencyCode[]).map(code => (
                  <option key={code} value={code}>{CURRENCY_META[code].label}</option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-gutter-sm">
              <span className="font-body text-label-md text-light-on-surface">GST Configuration:</span>
              <select value={gstMode} onChange={e => setGstMode(e.target.value as GstMode)} className="select-field py-1.5 w-auto">
                <option value="cgst_sgst">CGST + SGST (Intra-state Supply)</option>
                <option value="igst">IGST (Inter-state Supply)</option>
                <option value="none">No Tax / Zero-rated Export</option>
              </select>
            </label>
          </div>

          <label className="flex items-center gap-2">
            <span className="font-body text-body-sm text-light-on-surface-variant whitespace-nowrap">Place of Supply:</span>
            <input type="text" value={placeOfSupply} onChange={e => setPlaceOfSupply(e.target.value)} className="rounded border border-light-outline-variant bg-white px-2.5 py-1 text-body-sm text-light-on-surface focus:border-brand-primary focus:outline-none w-44" />
          </label>
        </section>

        <section className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-sm text-light-on-surface">Line Items &amp; Tax Breakdown</h2>
            <button
              type="button"
              onClick={() => setItems(prev => [...prev, makeEmptyLine()])}
              className="inline-flex items-center gap-gutter-xs px-3.5 py-2 rounded bg-light-primary-tint text-light-primary font-body text-label-md hover:bg-light-primary hover:text-light-on-primary transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">add</span>
              <span>Add New Line</span>
            </button>
          </div>

          <div className="rounded-md border border-light-outline-variant/60 overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant/60 text-light-on-surface-variant">
                <tr>
                  <th scope="col" className="px-2.5 py-3 font-body text-label-md whitespace-nowrap">Item</th>
                  <th scope="col" className="px-2 py-3 font-body text-label-md w-24 whitespace-nowrap">HSN/SAC</th>
                  <th scope="col" className="px-2 py-3 font-body text-label-md w-20 whitespace-nowrap">GST %</th>
                  <th scope="col" className="px-2 py-3 font-body text-label-md w-16 text-right whitespace-nowrap">Qty</th>
                  <th scope="col" className="px-2 py-3 font-body text-label-md w-28 text-right whitespace-nowrap">Rate</th>
                  <th scope="col" className="px-2 py-3 font-body text-label-md text-right whitespace-nowrap">Amount</th>
                  <th scope="col" className="px-2 py-3 font-body text-label-md text-right whitespace-nowrap">CGST</th>
                  <th scope="col" className="px-2 py-3 font-body text-label-md text-right whitespace-nowrap">SGST</th>
                  <th scope="col" className="px-2 py-3 font-body text-label-md text-right whitespace-nowrap">IGST</th>
                  <th scope="col" className="px-2.5 py-3 font-body text-label-md text-right whitespace-nowrap">Total</th>
                  <th scope="col" className="px-2 py-3 w-9" aria-label="Remove row" />
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/40 bg-light-surface-container-lowest">
                {items.map((row, idx) => (
                  <tr key={idx}>
                    <td className="p-2 min-w-[200px]">
                      {products.length > 0 && (
                        <select value={row.product_id ?? ''} onChange={e => pickProductForRow(idx, e.target.value)} className="w-full rounded border border-light-outline-variant/70 px-2 py-1 text-body-sm text-light-on-surface-variant mb-1 focus:border-brand-primary focus:outline-none">
                          <option value="">— Quick pick saved item —</option>
                          {products.map(p => (
                            <option key={p.id} value={p.id}>{p.name} ({formatMoney(p.unit_rate, currency)})</option>
                          ))}
                        </select>
                      )}
                      <input type="text" value={row.description} onChange={e => updateRow(idx, 'description', e.target.value)} placeholder="Enter service or product name" className="w-full rounded border border-light-outline-variant/70 px-2.5 py-1.5 font-body text-body-md text-light-on-surface focus:border-brand-primary focus:ring-1 focus:ring-brand-primary focus:outline-none" />
                    </td>
                    <td className="p-2">
                      <input type="text" value={row.hsn_sac ?? ''} onChange={e => updateRow(idx, 'hsn_sac', e.target.value)} className="w-full rounded border border-light-outline-variant/70 px-2 py-1.5 font-mono text-mono-sm text-light-on-surface focus:border-brand-primary focus:ring-1 focus:ring-brand-primary focus:outline-none" />
                    </td>
                    <td className="p-2">
                      <select value={row.gst_rate} onChange={e => updateRow(idx, 'gst_rate', Number(e.target.value))} className="w-full rounded border border-light-outline-variant/70 px-1.5 py-1.5 font-body text-body-md text-light-on-surface tabular-nums focus:border-brand-primary focus:ring-1 focus:ring-brand-primary focus:outline-none">
                        {GST_RATES.map(r => (<option key={r} value={r}>{r}%</option>))}
                      </select>
                    </td>
                    <td className="p-2">
                      <input type="number" min={1} step="1" value={row.qty} onChange={e => updateRow(idx, 'qty', Number(e.target.value))} className="w-full rounded border border-light-outline-variant/70 px-2 py-1.5 font-body text-body-md text-right tabular-nums text-light-on-surface focus:border-brand-primary focus:ring-1 focus:ring-brand-primary focus:outline-none" />
                    </td>
                    <td className="p-2">
                      <input type="number" min={0} step="0.01" value={row.rate} onChange={e => updateRow(idx, 'rate', Number(e.target.value))} className="w-full rounded border border-light-outline-variant/70 px-2 py-1.5 font-body text-body-md text-right tabular-nums text-light-on-surface focus:border-brand-primary focus:ring-1 focus:ring-brand-primary focus:outline-none" />
                    </td>
                    <td className="p-2 text-right font-body text-body-sm text-light-on-surface tabular-nums whitespace-nowrap">{formatMoney(row.subtotal, currency)}</td>
                    <td className="p-2 text-right font-body text-body-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">{formatMoney(row.cgst, currency)}</td>
                    <td className="p-2 text-right font-body text-body-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">{formatMoney(row.sgst, currency)}</td>
                    <td className="p-2 text-right font-body text-body-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">{formatMoney(row.igst, currency)}</td>
                    <td className="p-2.5 text-right font-body text-label-md text-light-on-surface tabular-nums whitespace-nowrap">{formatMoney(row.total, currency)}</td>
                    <td className="p-1.5 text-center">
                      <button type="button" aria-label="Remove row" disabled={items.length <= 1} onClick={() => setItems(prev => prev.filter((_, i) => i !== idx))} className="text-light-outline hover:text-light-error p-1 rounded disabled:opacity-30">
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">delete</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl pt-gutter-md">
          <div className="lg:col-span-7 flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="form-label">Terms and Conditions</span>
              <textarea rows={3} value={terms} onChange={e => setTerms(e.target.value)} className="input-field" />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="form-label">Notes for Client</span>
              <textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Thank you for considering our proposal." className="input-field" />
            </label>

            <div className="flex flex-col gap-gutter-xs">
              <span className="form-label">Authorized Signature</span>
              <div className="flex flex-wrap items-center justify-between gap-gutter-md rounded border border-light-outline-variant bg-light-surface-container-low/50 p-gutter-md">
                <div className="flex items-center gap-gutter-md">
                  {signatureUrl ? (
                    <img src={signatureUrl} alt="Uploaded Signature" className="h-10 px-2 py-1 rounded bg-white border border-light-outline-variant/60 object-contain" />
                  ) : (
                    <span className="px-3 py-1.5 rounded bg-light-surface-container-lowest border border-light-outline-variant/60 font-headline text-title-md text-light-primary italic">
                      {sender.signatory_name || sender.name || 'Signatory'}
                    </span>
                  )}
                  <div className="flex flex-col">
                    <span className="font-body text-label-md text-light-on-surface">{sender.signatory_name || sender.name || 'Authorized Signatory'}</span>
                    <span className="font-body text-body-sm text-light-on-surface-variant">{sender.signatory_role || 'Director'}</span>
                  </div>
                </div>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest font-body text-label-md text-light-primary hover:bg-light-primary-tint cursor-pointer">
                  <span className="material-symbols-outlined text-body-lg" aria-hidden="true">upload</span>
                  <span>{uploadingSig ? 'Uploading…' : 'Upload Signature'}</span>
                  <input type="file" accept="image/*" className="sr-only" onChange={e => handleUploadAsset('signatures', e.target.files?.[0])} />
                </label>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant/60 p-gutter-lg flex flex-col gap-gutter-md">
              <h3 className="font-headline text-headline-sm text-light-on-surface">Quotation Summary</h3>

              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-md text-light-on-surface-variant">Subtotal</span>
                  <span className="font-body text-label-lg text-light-on-surface tabular-nums">{formatMoney(summary.subtotal, currency)}</span>
                </div>

                <div className="flex items-center justify-between gap-gutter-sm">
                  <label htmlFor="discount-input" className="font-body text-body-md text-light-on-surface-variant">Discount (%)</label>
                  <div className="flex items-center gap-gutter-sm">
                    <input id="discount-input" type="number" min={0} max={100} step="0.5" value={discountPct} onChange={e => setDiscountPct(Number(e.target.value))} className="w-20 rounded border border-light-outline-variant bg-light-surface-container-lowest px-2 py-1 font-body text-body-md text-right tabular-nums text-light-on-surface focus:border-brand-primary focus:ring-1 focus:ring-brand-primary focus:outline-none" />
                    <span className="font-body text-body-md text-light-on-surface-variant tabular-nums w-28 text-right">- {formatMoney(summary.discount_amount, currency)}</span>
                  </div>
                </div>

                {gstMode === 'cgst_sgst' && (
                  <>
                    <div className="flex items-center justify-between text-body-sm text-light-on-surface-variant">
                      <span>CGST</span><span className="tabular-nums">{formatMoney(summary.total_cgst, currency)}</span>
                    </div>
                    <div className="flex items-center justify-between text-body-sm text-light-on-surface-variant">
                      <span>SGST</span><span className="tabular-nums">{formatMoney(summary.total_sgst, currency)}</span>
                    </div>
                  </>
                )}

                {gstMode === 'igst' && (
                  <div className="flex items-center justify-between text-body-sm text-light-on-surface-variant">
                    <span>IGST</span><span className="tabular-nums">{formatMoney(summary.total_igst, currency)}</span>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <span className="font-body text-body-md text-light-on-surface-variant">Total Tax (GST)</span>
                  <span className="font-body text-label-lg text-light-on-surface tabular-nums">{formatMoney(summary.total_gst, currency)}</span>
                </div>

                <div className="border-t border-light-outline-variant pt-gutter-md mt-gutter-xs flex items-center justify-between">
                  <span className="font-body text-title-md text-light-on-surface">Grand Total</span>
                  <span className="font-headline text-headline-md text-light-primary tabular-nums">{formatMoney(summary.grand_total, currency)}</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <footer className="pt-gutter-lg border-t border-light-outline-variant/60 flex flex-wrap items-center justify-between gap-gutter-md">
          <Link to="/dashboard" className="btn-ghost">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
            <span>Back to Dashboard</span>
          </Link>

          <div className="flex flex-wrap items-center gap-gutter-md">
            <button type="button" disabled={saving} onClick={() => handleSave('draft')} className="btn-secondary">Save as Draft</button>
            <button type="button" disabled={saving} onClick={() => handleSave('customize')} className="btn-primary">
              <span>{saving ? 'Saving…' : 'Save & Continue'}</span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_forward</span>
            </button>
          </div>
        </footer>
      </div>

      <Modal open={clientPickerOpen} onClose={() => setClientPickerOpen(false)} title="Select Saved Client" size="lg">
        {clients.length === 0 ? (
          <div className="text-center py-6">
            <p className="text-body-md text-light-on-surface-variant mb-4">
              You have no saved clients yet. Fill in the form directly (we&apos;ll save the client automatically), or add one in Clients.
            </p>
            <Link to="/clients" className="btn-primary">Go to Clients</Link>
          </div>
        ) : (
          <div className="divide-y divide-light-outline-variant/40 max-h-80 overflow-y-auto">
            {clients.map(c => (
              <button
                key={c.id}
                type="button"
                onClick={() => applySavedClient(c)}
                className="w-full text-left py-3 px-2 hover:bg-light-surface-container-low/60 flex items-center justify-between gap-3 rounded transition-colors"
              >
                <div>
                  <p className="font-body text-label-lg text-light-on-surface">{c.name}</p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {[c.city, c.gstin ? `GSTIN: ${c.gstin}` : ''].filter(Boolean).join(' • ') || c.email || '—'}
                  </p>
                </div>
                <span className="text-label-md text-light-primary">Select</span>
              </button>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
