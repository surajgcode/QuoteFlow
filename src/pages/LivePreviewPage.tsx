import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { A4QuotationDocument } from '../components/quotation/A4QuotationDocument';
import { exportPdfDocument } from '../lib/pdfExport';
import type { LineItem, Quotation } from '../types';

export function LivePreviewPage() {
  const { id } = useParams<{ id: string }>();
  const { user, business } = useAuth();
  const navigate = useNavigate();

  const [quote, setQuote] = useState<Quotation | null>(null);
  const [items, setItems] = useState<LineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!user || !id || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    Promise.all([
      supabase.from('quotations').select('*, client:clients(*)').eq('id', id).single(),
      supabase.from('quotation_items').select('*').eq('quotation_id', id).order('sort_order'),
    ]).then(([qRes, liRes]) => {
      if (qRes.data) setQuote(qRes.data as Quotation);
      if (liRes.data) setItems(liRes.data as LineItem[]);
      setLoading(false);
    });
  }, [user, id]);

  const handleDownloadPdf = async () => {
    if (!quote) return;
    setDownloading(true);
    try {
      await exportPdfDocument({
        documentTitle: quote.document_title,
        quoteNumber: quote.quote_number,
        issueDate: quote.issue_date,
        validUntil: quote.valid_until,
        currency: quote.currency,
        gstMode: quote.gst_mode,
        primaryColor: quote.primary_color,
        sender: quote.sender_snapshot || { name: business?.name || 'Your Business' },
        client: quote.client_snapshot || { name: quote.client?.name || 'Client' },
        items,
        subtotal: quote.subtotal,
        discountAmount: quote.discount_amount,
        totalGst: quote.total_gst,
        grandTotal: quote.grand_total,
        terms: quote.terms,
      });
      toast.success(`Downloaded ${quote.quote_number}.pdf`);
    } catch {
      toast.error('PDF export failed — using Print dialog instead');
      window.print();
    } finally {
      setDownloading(false);
    }
  };

  const handleSendAndView = async () => {
    if (!quote || !user) return;
    setSending(true);
    if (quote.status === 'Draft') {
      await supabase.from('quotations').update({ status: 'Sent' }).eq('id', quote.id);
      await supabase.from('quotation_activities').insert({
        quotation_id: quote.id,
        business_id: quote.business_id,
        user_id: user.id,
        icon: 'send',
        tone: 'info',
        title: 'Marked as Sent via QuoteFlow',
      });
      toast.success('Quotation marked as Sent!');
    }
    setSending(false);
    navigate(`/quotations/${quote.id}`);
  };

  if (loading) return <div className="flex justify-center py-16 text-light-on-surface-variant">Loading…</div>;
  if (!quote) return <div className="text-center py-16 text-light-on-surface-variant">Quotation not found.</div>;

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Top Action Bar (hidden when printing) */}
      <header className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/60 px-gutter-lg py-3 flex flex-wrap items-center justify-between gap-gutter-md print:hidden">
        <Link
          to={`/quotations/${id}/customize`}
          className="inline-flex items-center gap-gutter-xs font-body text-label-lg text-light-on-surface-variant hover:text-light-primary"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            arrow_back
          </span>
          <span>Back to Customizer</span>
        </Link>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-secondary !py-2 !px-3.5 text-label-md"
          >
            <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
              print
            </span>
            <span className="hidden sm:inline">Print</span>
          </button>

          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadPdf}
            className="btn-secondary !py-2 !px-3.5 text-label-md"
          >
            <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
              download
            </span>
            <span>{downloading ? 'Generating PDF…' : 'Download PDF'}</span>
          </button>

          <Link
            to={`/quotations/${id}`}
            className="btn-secondary !py-2 !px-3.5 text-label-md"
          >
            <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
              visibility
            </span>
            <span>Quotation Details</span>
          </Link>

          <button
            type="button"
            disabled={sending}
            onClick={handleSendAndView}
            className="btn-primary !py-2 !px-4 text-label-md"
          >
            <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
              send
            </span>
            <span>Send &amp; View Details</span>
          </button>
        </div>
      </header>

      {/* A4 Document Canvas */}
      <div className="flex justify-center">
        <A4QuotationDocument
          data={{
            documentTitle: quote.document_title,
            quoteNumber: quote.quote_number,
            issueDate: quote.issue_date,
            validUntil: quote.valid_until,
            currency: quote.currency,
            gstMode: quote.gst_mode,
            template: quote.template,
            primaryColor: quote.primary_color,
            headingFont: quote.heading_font,
            bodyFont: quote.body_font,
            logoUrl: quote.logo_url,
            letterheadUrl: quote.letterhead_url,
            footerUrl: quote.footer_url,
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
          }}
        />
      </div>
    </div>
  );
}
