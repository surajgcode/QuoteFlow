import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Badge } from '../components/ui/Badge';
import { formatMoney } from '../lib/gst';
import { exportPdfDocument } from '../lib/pdfExport';
import type { LineItem, Quotation, QuotationStatus } from '../types';

const STATUS_FILTERS: Array<{ label: string; value: QuotationStatus | 'All' }> = [
  { label: 'All', value: 'All' },
  { label: 'Draft', value: 'Draft' },
  { label: 'Sent', value: 'Sent' },
  { label: 'Accepted', value: 'Accepted' },
  { label: 'Rejected', value: 'Rejected' },
  { label: 'Expired', value: 'Expired' },
];

export function QuotationListPage() {
  const { user, business, refreshQuotationCount } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [quotes, setQuotes] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [statusFilter, setStatusFilter] = useState<QuotationStatus | 'All'>('All');
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const qParam = searchParams.get('q');
    if (qParam !== null) setSearch(qParam);
  }, [searchParams]);

  const load = useCallback(async () => {
    if (!user || !business?.id || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase
      .from('quotations')
      .select('*, client:clients(name, email)')
      .eq('business_id', business.id)
      .order('created_at', { ascending: false });
    if (error) {
      toast.error('Failed to load quotations');
    } else {
      setQuotes((data ?? []) as Quotation[]);
    }
    setLoading(false);
  }, [business?.id, user]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = quotes.filter(q => {
    if (statusFilter !== 'All' && q.status !== statusFilter) return false;
    if (!search.trim()) return true;
    const term = search.trim().toLowerCase();
    const clientName = ((q.client as { name?: string } | null)?.name || q.client_snapshot?.name || '').toLowerCase();
    return (
      q.quote_number.toLowerCase().includes(term) ||
      clientName.includes(term) ||
      (q.place_of_supply ?? '').toLowerCase().includes(term)
    );
  });

  const handleStatusChange = async (quote: Quotation, newStatus: QuotationStatus) => {
    if (!user || !business?.id) return;
    setBusyId(quote.id);
    const { error } = await supabase
      .from('quotations')
      .update({ status: newStatus })
      .eq('id', quote.id);
    if (error) {
      toast.error('Failed to update status');
    } else {
      await supabase.from('quotation_activities').insert({
        quotation_id: quote.id,
        business_id: business.id,
        user_id: user.id,
        icon: newStatus === 'Accepted' ? 'check' : newStatus === 'Sent' ? 'send' : newStatus === 'Rejected' ? 'close' : 'edit',
        tone: newStatus === 'Accepted' ? 'success' : newStatus === 'Sent' ? 'info' : newStatus === 'Rejected' ? 'error' : 'warning',
        title: `Status updated to ${newStatus}`,
      });
      toast.success(`Marked as ${newStatus}`);
      setQuotes(prev => prev.map(item => (item.id === quote.id ? { ...item, status: newStatus } : item)));
    }
    setBusyId(null);
  };

  const handleDuplicate = async (q: Quotation) => {
    if (!user || !business?.id) return;
    setBusyId(q.id);
    const { data: items } = await supabase
      .from('quotation_items')
      .select('*')
      .eq('quotation_id', q.id)
      .order('sort_order');

    const suffix = Math.random().toString(36).substring(2, 5).toUpperCase();
    const newNumber = `${q.quote_number}-COPY-${suffix}`;

    const { data: newQ, error } = await supabase
      .from('quotations')
      .insert({
        business_id: business.id,
        user_id: user.id,
        client_id: q.client_id,
        template_id: q.template_id,
        document_title: q.document_title,
        quote_number: newNumber,
        issue_date: new Date().toISOString().split('T')[0],
        valid_until: q.valid_until,
        status: 'Draft',
        currency: q.currency,
        gst_mode: q.gst_mode,
        place_of_supply: q.place_of_supply,
        sender_snapshot: q.sender_snapshot,
        client_snapshot: q.client_snapshot,
        template: q.template,
        primary_color: q.primary_color,
        heading_font: q.heading_font,
        body_font: q.body_font,
        logo_url: q.logo_url,
        letterhead_url: q.letterhead_url,
        footer_url: q.footer_url,
        signature_url: q.signature_url,
        subtotal: q.subtotal,
        discount_pct: q.discount_pct,
        discount_amount: q.discount_amount,
        total_cgst: q.total_cgst,
        total_sgst: q.total_sgst,
        total_igst: q.total_igst,
        total_gst: q.total_gst,
        grand_total: q.grand_total,
        terms: q.terms,
        notes: q.notes,
      })
      .select()
      .single();

    if (error || !newQ) {
      toast.error(error?.message || 'Failed to duplicate quotation');
      setBusyId(null);
      return;
    }

    if (items?.length) {
      await supabase.from('quotation_items').insert(
        items.map(({ id: _id, quotation_id: _qid, created_at: _c, updated_at: _u, ...row }) => ({
          ...row,
          quotation_id: newQ.id,
          business_id: business.id,
          user_id: user.id,
        }))
      );
    }

    await supabase.from('quotation_activities').insert({
      quotation_id: newQ.id,
      business_id: business.id,
      user_id: user.id,
      icon: 'content_copy',
      tone: 'primary',
      title: `Duplicated from ${q.quote_number}`,
    });

    toast.success(`Duplicated as ${newNumber}`);
    await refreshQuotationCount();
    await load();
    setBusyId(null);
  };

  const handleDownloadPdf = async (q: Quotation) => {
    setBusyId(q.id);
    try {
      const { data: items } = await supabase
        .from('quotation_items')
        .select('*')
        .eq('quotation_id', q.id)
        .order('sort_order');

      await exportPdfDocument({
        documentTitle: q.document_title,
        quoteNumber: q.quote_number,
        issueDate: q.issue_date,
        validUntil: q.valid_until,
        currency: q.currency,
        gstMode: q.gst_mode,
        primaryColor: q.primary_color,
        sender: q.sender_snapshot || { name: business?.name || 'Your Business' },
        client: q.client_snapshot || { name: (q.client as { name?: string } | null)?.name || 'Client' },
        items: (items ?? []) as LineItem[],
        subtotal: q.subtotal,
        discountAmount: q.discount_amount,
        totalGst: q.total_gst,
        grandTotal: q.grand_total,
        terms: q.terms,
      });
      toast.success(`Downloaded ${q.quote_number}.pdf`);
    } catch {
      toast.error('PDF generation failed — try opening Live Preview');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (q: Quotation) => {
    if (!window.confirm(`Delete quotation ${q.quote_number}? This action cannot be undone.`)) return;
    setBusyId(q.id);
    const { error } = await supabase.from('quotations').delete().eq('id', q.id);
    setBusyId(null);
    if (error) {
      toast.error('Delete failed: ' + error.message);
    } else {
      toast.success('Quotation deleted');
      setQuotes(prev => prev.filter(item => item.id !== q.id));
      await refreshQuotationCount();
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">All Quotations</h1>
          <p className="font-body text-body-md text-light-on-surface-variant mt-1">
            Search, filter, duplicate, download, and manage every client quotation.
          </p>
        </div>
        <Link
          to="/quotations/new"
          className="inline-flex items-center justify-center gap-gutter-sm px-5 py-2.5 rounded bg-light-primary text-light-on-primary font-body text-label-lg shadow-sm hover:bg-light-secondary transition-colors"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">add</span>
          <span>New Quotation</span>
        </Link>
      </div>

      <section className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/60 p-gutter-md shadow-sm flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <span aria-hidden="true" className="material-symbols-outlined text-light-outline absolute left-3 top-1/2 -translate-y-1/2 text-title-md pointer-events-none">search</span>
          <input
            type="search"
            value={search}
            onChange={e => {
              setSearch(e.target.value);
              if (e.target.value) setSearchParams({ q: e.target.value });
              else setSearchParams({});
            }}
            placeholder="Search by quotation # or client..."
            className="w-full rounded border border-light-outline-variant bg-light-surface pl-10 pr-3 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-gutter-xs">
          {STATUS_FILTERS.map(f => {
            const active = statusFilter === f.value;
            return (
              <button
                key={f.value}
                type="button"
                onClick={() => setStatusFilter(f.value)}
                className={
                  active
                    ? 'px-3 py-1.5 rounded-full bg-light-primary text-light-on-primary font-body text-label-md transition-colors'
                    : 'px-3 py-1.5 rounded-full bg-light-surface-container-low text-light-on-surface-variant font-body text-label-md hover:bg-light-primary-tint transition-colors'
                }
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </section>

      <section className="table-container">
        <table className="w-full text-left border-collapse">
          <thead className="bg-light-surface-container-low border-b border-light-outline-variant/60">
            <tr>
              <th scope="col" className="table-th">Quotation #</th>
              <th scope="col" className="table-th">Client Name</th>
              <th scope="col" className="table-th">Date</th>
              <th scope="col" className="table-th text-right">Total Amount</th>
              <th scope="col" className="table-th">Status</th>
              <th scope="col" className="table-th text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant/40">
            {loading ? (
              <tr>
                <td colSpan={6} className="table-td text-center py-12 text-light-on-surface-variant">Loading quotations…</td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="table-td text-center py-12">
                  <span className="material-symbols-outlined text-display-lg text-light-outline block mb-2">description</span>
                  <p className="text-body-md text-light-on-surface-variant">
                    {quotes.length === 0
                      ? 'You have no quotations yet. Create your first GST-ready quotation.'
                      : 'No quotations match your current search or filter.'}
                  </p>
                </td>
              </tr>
            ) : (
              filtered.map(q => (
                <tr key={q.id} className="table-row">
                  <td className="px-4 py-3.5 font-mono text-mono-md text-light-primary whitespace-nowrap">
                    <Link to={`/quotations/${q.id}`} className="hover:underline">{q.quote_number}</Link>
                  </td>
                  <td className="px-4 py-3.5 font-body text-body-md text-light-on-surface">
                    {(q.client as { name?: string } | null)?.name || q.client_snapshot?.name || '—'}
                  </td>
                  <td className="px-4 py-3.5 font-body text-body-md text-light-on-surface-variant whitespace-nowrap">
                    {new Date(q.issue_date || q.created_at).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </td>
                  <td className="px-4 py-3.5 text-right font-body text-label-lg text-light-on-surface tabular-nums whitespace-nowrap">
                    {formatMoney(q.grand_total, q.currency)}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <Badge label={q.status} />
                      <select
                        aria-label={`Change status for ${q.quote_number}`}
                        value={q.status}
                        disabled={busyId === q.id}
                        onChange={e => handleStatusChange(q, e.target.value as QuotationStatus)}
                        className="rounded border border-light-outline-variant/70 bg-light-surface px-1.5 py-0.5 text-label-sm text-light-on-surface-variant focus:border-brand-primary focus:outline-none"
                      >
                        <option value="Draft">Draft</option>
                        <option value="Sent">Sent</option>
                        <option value="Accepted">Accepted</option>
                        <option value="Rejected">Rejected</option>
                        <option value="Expired">Expired</option>
                      </select>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button type="button" title="View Details" onClick={() => navigate(`/quotations/${q.id}`)} className="p-1.5 rounded text-light-on-surface-variant hover:text-light-primary hover:bg-light-primary-tint/50">
                        <span className="material-symbols-outlined text-title-md">visibility</span>
                      </button>
                      <button type="button" title="Edit Quotation" onClick={() => navigate(`/quotations/${q.id}/edit`)} className="p-1.5 rounded text-light-on-surface-variant hover:text-light-primary hover:bg-light-primary-tint/50">
                        <span className="material-symbols-outlined text-title-md">edit</span>
                      </button>
                      <button type="button" title="Duplicate Quotation" disabled={busyId === q.id} onClick={() => handleDuplicate(q)} className="p-1.5 rounded text-light-on-surface-variant hover:text-light-primary hover:bg-light-primary-tint/50">
                        <span className="material-symbols-outlined text-title-md">content_copy</span>
                      </button>
                      <button type="button" title="Download PDF" disabled={busyId === q.id} onClick={() => handleDownloadPdf(q)} className="p-1.5 rounded text-light-on-surface-variant hover:text-light-primary hover:bg-light-primary-tint/50">
                        <span className="material-symbols-outlined text-title-md">download</span>
                      </button>
                      <button type="button" title="Delete Quotation" disabled={busyId === q.id} onClick={() => handleDelete(q)} className="p-1.5 rounded text-light-on-surface-variant hover:text-light-error hover:bg-light-error-container/60">
                        <span className="material-symbols-outlined text-title-md">delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
