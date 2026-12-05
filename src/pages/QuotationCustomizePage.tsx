import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { uploadBrandAsset } from '../lib/storage';
import { useAuth } from '../contexts/AuthContext';
import { A4QuotationDocument } from '../components/quotation/A4QuotationDocument';
import type { LineItem, Quotation } from '../types';

const TEMPLATES = ['Professional', 'Modern', 'Classic', 'Business'];
const SWATCHES = [
  { label: 'Brand Violet', hex: '#7538E8' },
  { label: 'Secondary Violet', hex: '#8B43EF' },
  { label: 'Executive Dark', hex: '#322F39' },
  { label: 'Magenta Accent', hex: '#EC008C' },
];
const HEADING_FONTS = ['Mulish', 'Red Hat Display', 'Plus Jakarta Sans'];
const BODY_FONTS = ['Radio Canada Big', 'Inter', 'IBM Plex Sans'];

export function QuotationCustomizePage() {
  const { id } = useParams<{ id: string }>();
  const { user, business } = useAuth();
  const navigate = useNavigate();

  const [quote, setQuote] = useState<Quotation | null>(null);
  const [items, setItems] = useState<LineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);

  const [template, setTemplate] = useState('Modern');
  const [primaryColor, setPrimaryColor] = useState('#7538E8');
  const [headingFont, setHeadingFont] = useState('Mulish');
  const [bodyFont, setBodyFont] = useState('Radio Canada Big');
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [letterheadUrl, setLetterheadUrl] = useState<string | null>(null);
  const [footerUrl, setFooterUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!user || !id || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    Promise.all([
      supabase.from('quotations').select('*, client:clients(*)').eq('id', id).single(),
      supabase.from('quotation_items').select('*').eq('quotation_id', id).order('sort_order'),
    ]).then(([qRes, liRes]) => {
      if (qRes.data) {
        const q = qRes.data as Quotation;
        setQuote(q);
        setTemplate(q.template || 'Modern');
        setPrimaryColor(q.primary_color || '#7538E8');
        setHeadingFont(q.heading_font || 'Mulish');
        setBodyFont(q.body_font || 'Radio Canada Big');
        setLogoUrl(q.logo_url);
        setLetterheadUrl(q.letterhead_url);
        setFooterUrl(q.footer_url);
      }
      if (liRes.data) setItems(liRes.data as LineItem[]);
      setLoading(false);
    });
  }, [user, id]);

  const handleUpload = async (
    kind: 'logos' | 'letterheads' | 'footers',
    setter: (url: string | null) => void,
    file?: File
  ) => {
    if (!file || !user) return;
    setUploadingField(kind);
    const { url, error } = await uploadBrandAsset(user.id, kind, file);
    setUploadingField(null);
    if (error) {
      toast.error(error);
      return;
    }
    setter(url);
    toast.success('Uploaded successfully!');
  };

  const handleSave = async () => {
    if (!quote) return;
    setSaving(true);
    const { error } = await supabase
      .from('quotations')
      .update({
        template,
        primary_color: primaryColor,
        heading_font: headingFont,
        body_font: bodyFont,
        logo_url: logoUrl,
        letterhead_url: letterheadUrl,
        footer_url: footerUrl,
      })
      .eq('id', quote.id);

    setSaving(false);
    if (error) {
      toast.error('Failed to save customization: ' + error.message);
    } else {
      toast.success('Design saved!');
      navigate(`/quotations/${quote.id}/preview`);
    }
  };

  if (loading) return <div className="flex justify-center py-16 text-light-on-surface-variant">Loading…</div>;
  if (!quote) return <div className="text-center py-16 text-light-on-surface-variant">Quotation not found.</div>;

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Stepper Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Customize Quotation Design
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant mt-1">
            Adjust template layout, brand colors, typography, and letterhead assets with live preview.
          </p>
        </div>

        <nav
          aria-label="Quotation workflow steps"
          className="shrink-0 flex flex-wrap items-center gap-gutter-sm bg-light-surface-container-lowest px-4 py-2.5 rounded-md border border-light-outline-variant/60 shadow-sm whitespace-nowrap"
        >
          <Link
            to={`/quotations/${quote.id}/edit`}
            className="inline-flex items-center gap-2 text-light-on-surface-variant hover:text-light-primary font-body text-label-md"
          >
            <span className="w-6 h-6 shrink-0 rounded-full bg-success-container text-on-success-container flex items-center justify-center font-mono text-mono-sm">
              ✓
            </span>
            <span>Details</span>
          </Link>
          <span className="material-symbols-outlined text-light-outline text-body-lg" aria-hidden="true">
            chevron_right
          </span>
          <span className="inline-flex items-center gap-2 text-light-primary font-body text-label-md">
            <span className="w-6 h-6 shrink-0 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center font-mono text-mono-sm">
              2
            </span>
            <span>Customize</span>
          </span>
          <span className="material-symbols-outlined text-light-outline text-body-lg" aria-hidden="true">
            chevron_right
          </span>
          <Link
            to={`/quotations/${quote.id}/preview`}
            className="inline-flex items-center gap-2 text-light-on-surface-variant hover:text-light-primary font-body text-label-md"
          >
            <span className="w-6 h-6 shrink-0 rounded-full bg-light-surface-container-high text-light-on-surface-variant flex items-center justify-center font-mono text-mono-sm">
              3
            </span>
            <span>Preview</span>
          </Link>
        </nav>
      </div>

      {/* Split View: Live Preview (Left) + Design Controls (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-lg items-start">
        <div className="xl:col-span-8">
          <A4QuotationDocument
            data={{
              documentTitle: quote.document_title,
              quoteNumber: quote.quote_number,
              issueDate: quote.issue_date,
              validUntil: quote.valid_until,
              currency: quote.currency,
              gstMode: quote.gst_mode,
              template,
              primaryColor,
              headingFont,
              bodyFont,
              logoUrl,
              letterheadUrl,
              footerUrl,
              signatureUrl: quote.signature_url,
              sender: quote.sender_snapshot || { name: business?.name || 'Your Business' },
              client: quote.client_snapshot || { name: quote.client?.name || 'Client' },
              items,
              subtotal: quote.subtotal,
              discountPct: quote.discount_pct,
              discountAmount: quote.discount_amount,
              totalGst: quote.total_gst,
              grandTotal: quote.grand_total,
              terms: quote.terms,
              business,
              compact: true,
            }}
          />
        </div>

        {/* Right-Side Customization Panel */}
        <aside className="xl:col-span-4 bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/60 shadow-sm p-gutter-lg flex flex-col gap-gutter-lg">
          <h2 className="font-headline text-headline-sm text-light-on-surface">Design Controls</h2>

          {/* Template Selection */}
          <div className="flex flex-col gap-gutter-xs">
            <span className="form-label">Template</span>
            <div className="grid grid-cols-2 gap-gutter-sm">
              {TEMPLATES.map(tpl => {
                const active = template === tpl || template.startsWith(tpl);
                return (
                  <button
                    key={tpl}
                    type="button"
                    onClick={() => setTemplate(tpl)}
                    className={
                      active
                        ? 'px-3 py-2 rounded border-2 border-brand-primary bg-light-primary-tint text-light-primary font-body text-label-md text-center'
                        : 'px-3 py-2 rounded border border-light-outline-variant text-light-on-surface font-body text-label-md hover:border-brand-primary text-center'
                    }
                  >
                    {tpl}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color Selection */}
          <div className="flex flex-col gap-gutter-xs">
            <span className="form-label">Brand Color</span>
            <div className="flex items-center gap-gutter-sm flex-wrap">
              {SWATCHES.map(sw => {
                const active = primaryColor.toLowerCase() === sw.hex.toLowerCase();
                return (
                  <button
                    key={sw.hex}
                    type="button"
                    aria-label={sw.label}
                    onClick={() => setPrimaryColor(sw.hex)}
                    className={`w-8 h-8 rounded-full transition-transform ${
                      active ? 'ring-2 ring-offset-2 ring-brand-primary scale-105' : ''
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  />
                );
              })}
              <label
                title="Custom Color"
                className="relative w-8 h-8 rounded-full border-2 border-dashed border-light-outline flex items-center justify-center cursor-pointer overflow-hidden"
              >
                <span className="material-symbols-outlined text-body-md text-light-outline">palette</span>
                <input
                  type="color"
                  value={primaryColor}
                  onChange={e => setPrimaryColor(e.target.value)}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* Fonts */}
          <div className="grid grid-cols-1 gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="form-label">Heading Font</span>
              <select
                value={headingFont}
                onChange={e => setHeadingFont(e.target.value)}
                className="select-field"
              >
                {HEADING_FONTS.map(f => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="form-label">Body Font</span>
              <select
                value={bodyFont}
                onChange={e => setBodyFont(e.target.value)}
                className="select-field"
              >
                {BODY_FONTS.map(f => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Logo, Letterhead & Footer Upload Areas */}
          <div className="flex flex-col gap-gutter-sm">
            {[
              { label: 'Upload Business Logo', kind: 'logos' as const, icon: 'image', current: logoUrl, setter: setLogoUrl },
              {
                label: 'Upload Letterhead',
                kind: 'letterheads' as const,
                icon: 'vertical_align_top',
                current: letterheadUrl,
                setter: setLetterheadUrl,
              },
              {
                label: 'Upload Footer',
                kind: 'footers' as const,
                icon: 'vertical_align_bottom',
                current: footerUrl,
                setter: setFooterUrl,
              },
            ].map(item => (
              <div key={item.kind} className="flex items-center gap-2">
                <label className="flex-1 rounded border border-dashed border-light-outline-variant bg-light-surface-container-low/60 p-3 flex items-center justify-between cursor-pointer hover:border-brand-primary">
                  <span className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-light-primary" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span className="font-body text-label-md">
                      {uploadingField === item.kind ? 'Uploading…' : item.label}
                    </span>
                  </span>
                  <span className="font-body text-body-sm text-light-primary">
                    {item.current ? 'Replace' : 'Browse'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={e => handleUpload(item.kind, item.setter, e.target.files?.[0])}
                  />
                </label>
                {item.current && (
                  <button
                    type="button"
                    title="Clear image"
                    onClick={() => item.setter(null)}
                    className="p-2 rounded border border-light-outline-variant/60 text-light-outline hover:text-light-error"
                  >
                    <span className="material-symbols-outlined text-body-lg">close</span>
                  </button>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="w-full btn-primary py-2.5"
          >
            {saving ? 'Saving Design…' : 'Save & Live Preview'}
          </button>
        </aside>
      </div>
    </div>
  );
}
