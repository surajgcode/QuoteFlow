import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Badge } from '../components/ui/Badge';
import { formatMoney } from '../lib/gst';
import { exportPdfDocument } from '../lib/pdfExport';
import type { LineItem, Quotation, QuotationActivity, QuotationStatus } from '../types';

const toneClasses: Record<string, string> = {
  success: 'bg-success-container text-on-success-container',
  info: 'bg-info-container text-on-info-container',
  warning: 'bg-warning-container text-on-warning-container',
  error: 'bg-light-error-container text-light-on-error-container',
  primary: 'bg-light-primary-tint text-light-primary',
};

export function QuotationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, business } = useAuth();
  const navigate = useNavigate();

  const [quote, setQuote] = useState<Quotation | null>(null);
  const [items, setItems] = useState<LineItem[]>([]);
  const [activities, setActivities] = useState<QuotationActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [converting, setConverting] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!user || !id || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    async function load() {
      const [qRes, liRes, actRes] = await Promise.all([
        supabase.from('quotations').select('*, client:clients(*)').eq('id', id).single(),
        supabase.from('quotation_items').select('*').eq('quotation_id', id).order('sort_order'),
        supabase
          .from('quotation_activities')
          .select('*')
          .eq('quotation_id', id)
          .order('created_at', { ascending: false }),
      ]);
      if (qRes.data) setQuote(qRes.data as Quotation);
      if (liRes.data) setItems(liRes.data as LineItem[]);
      if (actRes.data) setActivities(actRes.data as QuotationActivity[]);
      setLoading(false);
    }

    load();
  }, [user, id]);

  const handleStatusUpdate = async (newStatus: QuotationStatus) => {
    if (!quote || !user || !business?.id) return;
    const { error } = await supabase.from('quotations').update({ status: newStatus }).eq('id', quote.id);
    if (error) {
      toast.error('Failed to update status');
      return;
    }
    const { data: act } = await supabase
      .from('quotation_activities')
      .insert({
        quotation_id: quote.id,
        business_id: business.id,
        user_id: user.id,
        icon: newStatus === 'Accepted' ? 'check' : newStatus === 'Sent' ? 'send' : newStatus === 'Rejected' ? 'close' : 'edit',
        tone: newStatus === 'Accepted' ? 'success' : newStatus === 'Sent' ? 'info' : newStatus === 'Rejected' ? 'error' : 'warning',
        title: `Status changed to ${newStatus}`,
      })
      .select()
      .single();

    setQuote({ ...quote, status: newStatus });
    if (act) setActivities(prev => [act as QuotationActivity, ...prev]);
    toast.success(`Quotation marked ${newStatus}`);
  };

  const handleConvertToInvoice = async () => {
    if (!quote || !user || !business?.id) return;
    setConverting(true);

    const { count } = await supabase
      .from('invoices')
      .select('*', { count: 'exact', head: true })
      .eq('business_id', business.id);

    const prefix = business.invoice_prefix || `INV-${new Date().getFullYear()}-`;
    const invoiceNumber = `${prefix}${String((count ?? 0) + 1).padStart(4, '0')}`;
    const dueDate = new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0];

    const { error } = await supabase.from('invoices').insert({
      business_id: business.id,
      user_id: user.id,
      quotation_id: quote.id,
      client_id: quote.client_id,
      invoice_number: invoiceNumber,
      issue_date: new Date().toISOString().split('T')[0],
      due_date: dueDate,
      subtotal: quote.subtotal,
      total_cgst: quote.total_cgst,
      total_sgst: quote.total_sgst,
      total_igst: quote.total_igst,
      total_gst: quote.total_gst,
      amount: quote.grand_total,
      currency: quote.currency,
      payment_status: 'Unpaid',
    });

    if (error) {
      toast.error('Conversion failed: ' + error.message);
      setConverting(false);
      return;
    }

    await supabase.from('quotations').update({ status: 'Accepted' }).eq('id', quote.id);
    await supabase.from('quotation_activities').insert({
      quotation_id: quote.id,
      business_id: business.id,
      user_id: user.id,
      icon: 'receipt_long',
      tone: 'success',
      title: `Converted to invoice ${invoiceNumber}`,
    });

    toast.success(`Invoice ${invoiceNumber} created!`);
    setConverting(false);
    navigate('/invoices');
  };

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
      toast.error('Could not generate PDF');
    } finally {
      setDownloading(false);
    }
  };

  if (loading) return <div className="flex justify-center py-16 text-light-on-surface-variant">Loading…</div>;
  if (!quote) return <div className="text-center py-16 text-light-on-surface-variant">Quotation not found.</div>;

  const clientName = quote.client?.name || quote.client_snapshot?.name || 'Client';
  const clientGstin = quote.client?.gstin || quote.client_snapshot?.gstin;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/60 px-gutter-lg py-3 flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-wrap items-center gap-gutter-md">
          <Link to="/quotations" className="inline-flex items-center gap-gutter-xs font-body text-label-lg text-light-on-surface-variant hover:text-light-primary">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_back</span>
            <span>Back</span>
          </Link>
          <span className="font-mono text-mono-md text-light-primary">{quote.quote_number}</span>
          <Badge label={quote.status} />
          <select
            value={quote.status}
            onChange={e => handleStatusUpdate(e.target.value as QuotationStatus)}
            aria-label="Update quotation status"
            className="select-field w-auto py-1 text-label-md"
          >
            <option value="Draft">Draft</option>
            <option value="Sent">Sent</option>
            <option value="Accepted">Accepted</option>
            <option value="Rejected">Rejected</option>
            <option value="Expired">Expired</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button type="button" disabled={downloading} onClick={handleDownloadPdf} className="btn-secondary !py-2 text-label-md">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">download</span>
            <span>{downloading ? 'Preparing PDF…' : 'Download PDF'}</span>
          </button>
          <button type="button" disabled={converting} onClick={handleConvertToInvoice} className="btn-primary !py-2">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">receipt_long</span>
            <span>{converting ? 'Converting…' : 'Convert to Invoice'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-gutter-lg items-start">
        <section className="xl:col-span-2 bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/60 shadow-sm p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex flex-wrap items-start justify-between gap-gutter-md pb-gutter-lg border-b border-light-outline-variant/60">
            <div>
              <h1 className="font-headline text-headline-lg text-light-on-surface">{clientName}</h1>
              <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                Issued {new Date(quote.issue_date || quote.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                {quote.valid_until ? ` • Valid until ${new Date(quote.valid_until).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}` : ''}
                {clientGstin ? ` • GSTIN ${clientGstin}` : ''}
              </p>
            </div>

            <div className="text-left sm:text-right">
              <p className="font-body text-label-md text-light-on-surface-variant">Grand Total</p>
              <p className="font-headline text-headline-lg text-light-primary tabular-nums">{formatMoney(quote.grand_total, quote.currency)}</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant/60">
                <tr>
                  <th scope="col" className="px-3 py-2.5 font-body text-label-md text-light-on-surface-variant">Item</th>
                  <th scope="col" className="px-3 py-2.5 font-body text-label-md text-light-on-surface-variant">HSN/SAC</th>
                  <th scope="col" className="px-3 py-2.5 font-body text-label-md text-light-on-surface-variant text-right">Qty</th>
                  <th scope="col" className="px-3 py-2.5 font-body text-label-md text-light-on-surface-variant text-right">GST</th>
                  <th scope="col" className="px-3 py-2.5 font-body text-label-md text-light-on-surface-variant text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/40">
                {items.map((item, idx) => (
                  <tr key={item.id ?? idx}>
                    <td className="px-3 py-3 font-body text-body-md text-light-on-surface">{item.description}</td>
                    <td className="px-3 py-3 font-mono text-mono-sm text-light-on-surface-variant">{item.hsn_sac || '—'}</td>
                    <td className="px-3 py-3 text-right font-body text-body-md tabular-nums">{item.qty}</td>
                    <td className="px-3 py-3 text-right font-body text-body-sm text-light-on-surface-variant tabular-nums">{item.gst_rate}%</td>
                    <td className="px-3 py-3 text-right font-body text-label-lg tabular-nums whitespace-nowrap">{formatMoney(item.total, quote.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded bg-light-surface-container-low p-4 text-body-sm">
            <div>
              <p className="text-light-on-surface-variant">Subtotal</p>
              <p className="font-semibold text-light-on-surface tabular-nums mt-0.5">{formatMoney(quote.subtotal, quote.currency)}</p>
            </div>
            <div>
              <p className="text-light-on-surface-variant">Discount</p>
              <p className="font-semibold text-light-on-surface tabular-nums mt-0.5">{formatMoney(quote.discount_amount, quote.currency)}</p>
            </div>
            <div>
              <p className="text-light-on-surface-variant">Total GST</p>
              <p className="font-semibold text-light-on-surface tabular-nums mt-0.5">{formatMoney(quote.total_gst, quote.currency)}</p>
            </div>
            <div>
              <p className="text-light-primary">Tax Mode</p>
              <p className="font-semibold text-light-primary mt-0.5">
                {quote.gst_mode === 'igst' ? 'IGST' : quote.gst_mode === 'none' ? 'Zero-rated' : 'CGST + SGST'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-md border-t border-light-outline-variant/60">
            <Link to={`/quotations/${id}/edit`} className="inline-flex items-center gap-1.5 px-4 py-2 rounded border border-light-outline-variant font-body text-label-md text-light-primary hover:bg-light-primary-tint">
              <span className="material-symbols-outlined text-body-lg" aria-hidden="true">edit</span>
              <span>Edit Quotation</span>
            </Link>
            <Link to={`/quotations/${id}/customize`} className="inline-flex items-center gap-1.5 px-4 py-2 rounded border border-light-outline-variant font-body text-label-md text-light-primary hover:bg-light-primary-tint">
              <span className="material-symbols-outlined text-body-lg" aria-hidden="true">palette</span>
              <span>Customize Design</span>
            </Link>
            <Link to={`/quotations/${id}/preview`} className="inline-flex items-center gap-1.5 px-4 py-2 rounded border border-light-outline-variant font-body text-label-md text-light-primary hover:bg-light-primary-tint">
              <span className="material-symbols-outlined text-body-lg" aria-hidden="true">visibility</span>
              <span>Live Client Preview</span>
            </Link>
          </div>
        </section>

        <aside className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/60 shadow-sm p-gutter-lg flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-sm text-light-on-surface">Activity Timeline</h2>
          {activities.length === 0 ? (
            <ol className="flex flex-col gap-gutter-md">
              <li className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-full bg-light-primary-tint text-light-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-body-lg">add</span>
                </span>
                <div>
                  <p className="font-body text-label-md text-light-on-surface">Quotation created</p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">{new Date(quote.created_at).toLocaleString('en-IN')}</p>
                </div>
              </li>
            </ol>
          ) : (
            <ol className="flex flex-col gap-gutter-md">
              {activities.map(act => (
                <li key={act.id} className="flex items-start gap-3">
                  <span className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${toneClasses[act.tone] || toneClasses.primary}`}>
                    <span className="material-symbols-outlined text-body-lg" aria-hidden="true">{act.icon || 'check'}</span>
                  </span>
                  <div>
                    <p className="font-body text-label-md text-light-on-surface">{act.title}</p>
                    <p className="font-body text-body-sm text-light-on-surface-variant">{new Date(act.created_at).toLocaleString('en-IN')}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </aside>
      </div>
    </div>
  );
}
