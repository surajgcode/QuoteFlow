import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { TEMPLATE_CATALOG, type QuotationTemplate, type TemplateCatalogItem } from '../types';
import { Modal } from '../components/ui/Modal';
import { A4QuotationDocument } from '../components/quotation/A4QuotationDocument';
import { useAuth } from '../contexts/AuthContext';

export function TemplateGalleryPage() {
  const { profile, business } = useAuth();
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<TemplateCatalogItem[]>(TEMPLATE_CATALOG);
  const [previewTpl, setPreviewTpl] = useState<TemplateCatalogItem | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    supabase
      .from('quotation_templates')
      .select('*')
      .order('is_system', { ascending: false })
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        if (data && data.length > 0) {
          setTemplates(
            (data as QuotationTemplate[]).map(t => ({
              id: t.id,
              name: t.name,
              layout: t.layout,
              tag: t.tag,
              color: t.primary_color,
              headerBgClass: t.header_bg_class || 'bg-light-primary-container text-light-on-primary-container',
              barBgClass: t.bar_bg_class || 'bg-light-primary-tint',
              desc: t.description,
            }))
          );
        }
      });
  }, []);

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Quotation Template Gallery
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant mt-1">
            Select from {templates.length} GST-compliant quotation layouts and customize colors, fonts, and letterheads.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/quotations/new')}
          className="inline-flex items-center justify-center gap-gutter-sm px-5 py-2.5 rounded bg-light-primary text-light-on-primary font-body text-label-lg shadow-sm hover:bg-light-secondary transition-colors"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            tune
          </span>
          <span>Create with Template</span>
        </button>
      </div>

      {/* Template Cards Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
        {templates.map((tpl, idx) => (
          <article
            key={tpl.id}
            className="h-full bg-light-surface-container-lowest rounded-md border border-light-outline-variant/60 p-gutter-md shadow-sm flex flex-col justify-between gap-gutter-md hover:border-brand-primary transition-colors"
          >
            <div className="flex flex-col gap-gutter-sm">
              <div className="rounded border border-light-outline-variant/60 bg-light-surface p-3 flex flex-col gap-2">
                <div className={`rounded-sm px-2.5 py-2 ${tpl.headerBgClass} flex items-center justify-between`}>
                  <span className="font-headline text-label-sm">QUOTATION</span>
                  <span className="font-mono text-label-sm">#014{idx}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 py-1">
                  <div className="h-2 rounded-full bg-light-outline-variant/60 w-4/5" />
                  <div className="h-2 rounded-full bg-light-outline-variant/40 w-3/5 ml-auto" />
                  <div className="h-1.5 rounded-full bg-light-outline-variant/40 w-3/5" />
                  <div className="h-1.5 rounded-full bg-light-outline-variant/30 w-2/5 ml-auto" />
                </div>
                <div className={`rounded-sm p-2 ${tpl.barBgClass} flex flex-col gap-1.5`}>
                  <div className="h-1.5 rounded-full bg-light-outline-variant/70 w-full" />
                  <div className="h-1.5 rounded-full bg-light-outline-variant/50 w-5/6" />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <h2 className="font-headline text-title-md text-light-on-surface">{tpl.name}</h2>
                <span className="shrink-0 px-2 py-0.5 rounded-full bg-light-primary-tint text-light-primary font-body text-label-sm">
                  {tpl.tag}
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant">{tpl.desc}</p>
            </div>

            <footer className="flex items-center gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant/40">
              <button
                type="button"
                onClick={() => navigate(`/quotations/new?template=${encodeURIComponent(tpl.name)}`)}
                className="flex-1 text-center px-3 py-2 rounded bg-light-primary text-light-on-primary font-body text-label-md hover:bg-light-secondary transition-colors"
              >
                Select &amp; Customize
              </button>
              <button
                type="button"
                onClick={() => setPreviewTpl(tpl)}
                className="px-3 py-2 rounded border border-light-outline-variant text-light-primary font-body text-label-md hover:bg-light-primary-tint transition-colors"
              >
                Preview
              </button>
            </footer>
          </article>
        ))}
      </section>

      {/* Template Sample A4 Preview Modal */}
      <Modal
        open={Boolean(previewTpl)}
        onClose={() => setPreviewTpl(null)}
        title={previewTpl ? `${previewTpl.name} — Sample A4 Preview` : 'Template Preview'}
        size="xl"
        footer={
          previewTpl && (
            <>
              <button type="button" onClick={() => setPreviewTpl(null)} className="btn-secondary">
                Close
              </button>
              <button
                type="button"
                onClick={() => navigate(`/quotations/new?template=${encodeURIComponent(previewTpl.name)}`)}
                className="btn-primary"
              >
                Use This Template
              </button>
            </>
          )
        }
      >
        {previewTpl && (
          <A4QuotationDocument
            data={{
              documentTitle: 'QUOTATION',
              quoteNumber: 'QF-2026-0149',
              issueDate: new Date().toISOString().split('T')[0],
              validUntil: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
              currency: business?.currency || 'INR',
              gstMode: 'cgst_sgst',
              template: previewTpl.layout,
              primaryColor: previewTpl.color,
              sender: {
                name: business?.name || 'Your Business Studio Pvt Ltd',
                address: business?.address || '402, Indiranagar 100 Feet Road, Bengaluru',
                gstin: business?.gstin || '29AABCV4829K1Z5',
                pan: business?.pan || 'AABCV4829K',
                email: business?.email || 'accounts@company.in',
                phone: business?.phone || '+91 98450 22190',
                signatory_name: profile?.name || 'Priya Nair',
              },
              client: {
                name: 'Meridian FinTech Pvt Ltd',
                address: 'Level 9, One BKC',
                city: 'Mumbai, MH',
                gstin: '27AABCM9124D1Z8',
              },
              items: [
                {
                  description: 'SaaS Product UI/UX Design',
                  hsn_sac: '998314',
                  qty: 1,
                  rate: 145000,
                  discount_pct: 0,
                  gst_rate: 18,
                  subtotal: 145000,
                  cgst: 13050,
                  sgst: 13050,
                  igst: 0,
                  total: 171100,
                },
                {
                  description: 'Component Library Handoff',
                  hsn_sac: '998313',
                  qty: 2,
                  rate: 48000,
                  discount_pct: 0,
                  gst_rate: 18,
                  subtotal: 96000,
                  cgst: 8640,
                  sgst: 8640,
                  igst: 0,
                  total: 113280,
                },
              ],
              subtotal: 241000,
              discountPct: 0,
              discountAmount: 0,
              totalGst: 43380,
              grandTotal: 284380,
              terms: '1. 50% advance payment upon acceptance.\n2. Valid for 30 days from date of issue.',
              business,
              compact: true,
            }}
          />
        )}
      </Modal>
    </div>
  );
}
