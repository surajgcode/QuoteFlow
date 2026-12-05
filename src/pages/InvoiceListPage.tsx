import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Badge } from '../components/ui/Badge';
import { formatMoney } from '../lib/gst';
import { exportPdfDocument } from '../lib/pdfExport';
import type { Invoice, LineItem, PaymentStatus, Quotation } from '../types';

export function InvoiceListPage() {
  const { user, business } = useAuth();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user || !business?.id || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase
      .from('invoices')
      .select('*, client:clients(name), quotation:quotations(id, quote_number, client_snapshot, client_id)')
      .eq('business_id', business.id)
      .order('created_at', { ascending: false });

    if (error) toast.error('Failed to load invoices');
    else setInvoices((data ?? []) as Invoice[]);
    setLoading(false);
  }, [business?.id, user]);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatusChange = async (inv: Invoice, status: PaymentStatus) => {
    setBusyId(inv.id);
    const { error } = await supabase
      .from('invoices')
      .update({ payment_status: status })
      .eq('id', inv.id);
    setBusyId(null);
    if (error) {
      toast.error('Failed to update status');
    } else {
      toast.success(`Invoice marked as ${status}`);
      setInvoices(prev => prev.map(i => (i.id === inv.id ? { ...i, payment_status: status } : i)));
    }
  };

  const handleDownloadInvoicePdf = async (inv: Invoice) => {
    setBusyId(inv.id);
    try {
      let quote: Quotation | null = null;
      let items: LineItem[] = [];
      if (inv.quotation_id) {
        const [qRes, liRes] = await Promise.all([
          supabase.from('quotations').select('*').eq('id', inv.quotation_id).maybeSingle(),
          supabase.from('quotation_items').select('*').eq('quotation_id', inv.quotation_id).order('sort_order'),
        ]);
        quote = (qRes.data as Quotation | null) ?? null;
        items = (liRes.data as LineItem[]) ?? [];
      }

      await exportPdfDocument(
        {
          documentTitle: 'TAX INVOICE',
          quoteNumber: inv.invoice_number,
          issueDate: inv.issue_date,
          validUntil: inv.due_date,
          currency: inv.currency,
          gstMode: quote?.gst_mode ?? 'cgst_sgst',
          primaryColor: quote?.primary_color ?? '#7538E8',
          sender: quote?.sender_snapshot || {
            name: business?.name || 'Your Business',
            gstin: business?.gstin || '',
            pan: business?.pan || '',
            address: business?.address || '',
            email: business?.email || user?.email || '',
            phone: business?.phone || '',
          },
          client: quote?.client_snapshot || { name: inv.client?.name || 'Client' },
          items:
            items.length > 0
              ? items
              : [
                  {
                    description: `Invoice for ${quote?.quote_number ?? inv.invoice_number}`,
                    hsn_sac: null,
                    qty: 1,
                    rate: inv.amount,
                    discount_pct: 0,
                    gst_rate: 0,
                    subtotal: inv.amount,
                    cgst: 0,
                    sgst: 0,
                    igst: 0,
                    total: inv.amount,
                  },
                ],
          subtotal: quote?.subtotal ?? inv.subtotal ?? inv.amount,
          discountAmount: quote?.discount_amount ?? 0,
          totalGst: quote?.total_gst ?? inv.total_gst ?? 0,
          grandTotal: inv.amount,
          terms: quote?.terms,
        },
        `${inv.invoice_number}.pdf`
      );
      toast.success(`Downloaded ${inv.invoice_number}.pdf`);
    } catch {
      toast.error('Could not generate invoice PDF');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (inv: Invoice) => {
    if (!window.confirm(`Delete invoice ${inv.invoice_number}?`)) return;
    setBusyId(inv.id);
    const { error } = await supabase.from('invoices').delete().eq('id', inv.id);
    setBusyId(null);
    if (error) toast.error('Delete failed');
    else {
      toast.success('Invoice deleted');
      setInvoices(prev => prev.filter(i => i.id !== inv.id));
    }
  };

  const currency = business?.currency ?? 'INR';
  const paidTotal = invoices
    .filter(i => i.payment_status === 'Paid')
    .reduce((sum, i) => sum + (Number(i.amount) || 0), 0);
  const unpaidTotal = invoices
    .filter(i => i.payment_status === 'Unpaid' || i.payment_status === 'Draft')
    .reduce((sum, i) => sum + (Number(i.amount) || 0), 0);
  const overdueTotal = invoices
    .filter(i => i.payment_status === 'Overdue')
    .reduce((sum, i) => sum + (Number(i.amount) || 0), 0);

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">Invoices</h1>
          <p className="font-body text-body-md text-light-on-surface-variant mt-1">
            Track GST invoices converted from accepted quotations and monitor payment settlements.
          </p>
        </div>
        <Link to="/quotations" className="btn-primary">
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">swap_horiz</span>
          <span>Convert from Quote</span>
        </Link>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md items-stretch">
        <article className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/60 p-gutter-lg shadow-sm">
          <p className="font-body text-label-md text-light-on-surface-variant">Paid Total</p>
          <p className="font-headline text-headline-lg text-success tabular-nums mt-1">
            {loading ? '—' : formatMoney(paidTotal, currency)}
          </p>
        </article>

        <article className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/60 p-gutter-lg shadow-sm">
          <p className="font-body text-label-md text-light-on-surface-variant">Unpaid &amp; Draft</p>
          <p className="font-headline text-headline-lg text-warning tabular-nums mt-1">
            {loading ? '—' : formatMoney(unpaidTotal, currency)}
          </p>
        </article>

        <article className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/60 p-gutter-lg shadow-sm">
          <p className="font-body text-label-md text-light-on-surface-variant">Overdue</p>
          <p className="font-headline text-headline-lg text-light-error tabular-nums mt-1">
            {loading ? '—' : formatMoney(overdueTotal, currency)}
          </p>
        </article>
      </section>

      <section className="table-container">
        <table className="w-full text-left border-collapse">
          <thead className="bg-light-surface-container-low border-b border-light-outline-variant/60">
            <tr>
              <th scope="col" className="table-th">Invoice #</th>
              <th scope="col" className="table-th">Source Quote</th>
              <th scope="col" className="table-th">Client</th>
              <th scope="col" className="table-th">Due Date</th>
              <th scope="col" className="table-th text-right">Amount</th>
              <th scope="col" className="table-th">Status</th>
              <th scope="col" className="table-th text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant/40">
            {loading ? (
              <tr>
                <td colSpan={7} className="table-td text-center py-12 text-light-on-surface-variant">Loading invoices…</td>
              </tr>
            ) : invoices.length === 0 ? (
              <tr>
                <td colSpan={7} className="table-td text-center py-12">
                  <span className="material-symbols-outlined text-display-lg text-light-outline block mb-2">receipt_long</span>
                  <p className="text-body-md text-light-on-surface-variant mb-3">
                    No invoices yet. Open any quotation and click &ldquo;Convert to Invoice&rdquo;.
                  </p>
                  <Link to="/quotations" className="btn-primary text-label-md">Browse Quotations</Link>
                </td>
              </tr>
            ) : (
              invoices.map(inv => {
                const clientName = inv.client?.name || inv.quotation?.client_snapshot?.name || '—';
                const quoteNum = inv.quotation?.quote_number;
                return (
                  <tr key={inv.id} className="table-row">
                    <td className="px-4 py-3.5 font-mono text-mono-md text-light-primary whitespace-nowrap">{inv.invoice_number}</td>
                    <td className="px-4 py-3.5 font-mono text-mono-sm text-light-on-surface-variant whitespace-nowrap">
                      {inv.quotation_id && quoteNum ? (
                        <Link to={`/quotations/${inv.quotation_id}`} className="hover:text-light-primary hover:underline">{quoteNum}</Link>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-body text-body-md text-light-on-surface">{clientName}</td>
                    <td className="px-4 py-3.5 font-body text-body-md text-light-on-surface-variant whitespace-nowrap">
                      {inv.due_date ? new Date(inv.due_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right font-body text-label-lg text-light-on-surface tabular-nums whitespace-nowrap">
                      {formatMoney(inv.amount, inv.currency)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Badge label={inv.payment_status} />
                        <select
                          aria-label={`Payment status for ${inv.invoice_number}`}
                          value={inv.payment_status}
                          disabled={busyId === inv.id}
                          onChange={e => handleStatusChange(inv, e.target.value as PaymentStatus)}
                          className="rounded border border-light-outline-variant/70 bg-light-surface px-1.5 py-0.5 text-label-sm text-light-on-surface-variant focus:border-brand-primary focus:outline-none"
                        >
                          <option value="Draft">Draft</option>
                          <option value="Unpaid">Unpaid</option>
                          <option value="Paid">Paid</option>
                          <option value="Overdue">Overdue</option>
                        </select>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button type="button" disabled={busyId === inv.id} onClick={() => handleDownloadInvoicePdf(inv)} title="Download Invoice PDF" className="p-1.5 rounded text-light-on-surface-variant hover:text-light-primary">
                          <span className="material-symbols-outlined text-title-md">download</span>
                        </button>
                        <button type="button" disabled={busyId === inv.id} onClick={() => handleDelete(inv)} aria-label={`Delete ${inv.invoice_number}`} className="p-1.5 rounded text-light-on-surface-variant hover:text-light-error">
                          <span className="material-symbols-outlined text-title-md">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
