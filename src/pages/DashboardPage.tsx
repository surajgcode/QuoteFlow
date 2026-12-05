import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Badge } from '../components/ui/Badge';
import { formatMoney } from '../lib/gst';
import type { Invoice, Quotation } from '../types';

export function DashboardPage() {
  const { user, profile, business } = useAuth();
  const [recentQuotes, setRecentQuotes] = useState<Quotation[]>([]);
  const [allQuotes, setAllQuotes] = useState<Pick<Quotation, 'id' | 'status' | 'grand_total' | 'currency'>[]>([]);
  const [invoices, setInvoices] = useState<Pick<Invoice, 'id' | 'amount' | 'payment_status'>[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !business?.id || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    async function load() {
      const [recentRes, allRes, invRes] = await Promise.all([
        supabase
          .from('quotations')
          .select('*, client:clients(name)')
          .eq('business_id', business!.id)
          .order('created_at', { ascending: false })
          .limit(5),
        supabase
          .from('quotations')
          .select('id, status, grand_total, currency')
          .eq('business_id', business!.id),
        supabase
          .from('invoices')
          .select('id, amount, payment_status')
          .eq('business_id', business!.id),
      ]);

      if (recentRes.data) setRecentQuotes(recentRes.data as Quotation[]);
      if (allRes.data) setAllQuotes(allRes.data as Pick<Quotation, 'id' | 'status' | 'grand_total' | 'currency'>[]);
      if (invRes.data) setInvoices(invRes.data as Pick<Invoice, 'id' | 'amount' | 'payment_status'>[]);
      setLoading(false);
    }

    load();
  }, [business?.id, user]);

  const firstName =
    (profile?.name || (user?.user_metadata?.name as string) || 'there').split(/\s+/)[0];
  const currency = business?.currency ?? 'INR';

  const totalCount = allQuotes.length;
  const totalQuoted = allQuotes.reduce((sum, q) => sum + (Number(q.grand_total) || 0), 0);
  const acceptedQuotes = allQuotes.filter(q => q.status === 'Accepted');
  const openSentQuotes = allQuotes.filter(q => q.status === 'Sent' || q.status === 'Draft');
  const openValue = openSentQuotes.reduce((sum, q) => sum + (Number(q.grand_total) || 0), 0);
  const convertedValue = invoices.reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);
  const paidInvoicesCount = invoices.filter(inv => inv.payment_status === 'Paid').length;
  const acceptanceRate = totalCount > 0 ? ((acceptedQuotes.length / totalCount) * 100).toFixed(1) : '0.0';

  const pipeline = [
    { label: 'Accepted', count: acceptedQuotes.length, barColor: 'bg-success' },
    { label: 'Sent', count: allQuotes.filter(q => q.status === 'Sent').length, barColor: 'bg-info' },
    { label: 'Draft', count: allQuotes.filter(q => q.status === 'Draft').length, barColor: 'bg-light-outline' },
    { label: 'Rejected', count: allQuotes.filter(q => q.status === 'Rejected').length, barColor: 'bg-light-error' },
    { label: 'Expired', count: allQuotes.filter(q => q.status === 'Expired').length, barColor: 'bg-warning' },
  ];

  const latestQuoteId = recentQuotes[0]?.id;

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Page Title Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Welcome back, {firstName}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant mt-1">
            Track your active quotations, GST billing pipeline, and client approvals.
          </p>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <Link to="/templates" className="btn-secondary">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              style
            </span>
            <span>Browse Templates</span>
          </Link>
        </div>
      </div>

      {/* KPI Metrics Grid */}
      <section
        aria-label="Key performance metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md items-stretch"
      >
        <article className="h-full bg-light-surface-container-lowest rounded-md border border-light-outline-variant/60 p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-body text-label-md text-light-on-surface-variant">Total Quoted Value</h2>
            <span className="w-9 h-9 shrink-0 rounded bg-light-primary-tint text-light-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                request_quote
              </span>
            </span>
          </header>
          <div>
            <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
              {loading ? '—' : formatMoney(totalQuoted, currency)}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
              Across {totalCount} total quotation{totalCount === 1 ? '' : 's'}
            </p>
          </div>
        </article>

        <article className="h-full bg-light-surface-container-lowest rounded-md border border-light-outline-variant/60 p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-body text-label-md text-light-on-surface-variant">Acceptance Rate</h2>
            <span className="w-9 h-9 shrink-0 rounded bg-success-container text-on-success-container flex items-center justify-center">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                verified
              </span>
            </span>
          </header>
          <div>
            <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
              {loading ? '—' : `${acceptanceRate}%`}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
              {acceptedQuotes.length} of {totalCount} quotes accepted
            </p>
          </div>
        </article>

        <article className="h-full bg-light-surface-container-lowest rounded-md border border-light-outline-variant/60 p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-body text-label-md text-light-on-surface-variant">Open Pipeline</h2>
            <span className="w-9 h-9 shrink-0 rounded bg-warning-container text-on-warning-container flex items-center justify-center">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                schedule
              </span>
            </span>
          </header>
          <div>
            <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
              {loading ? '—' : formatMoney(openValue, currency)}
            </p>
            <p className="font-body text-body-sm text-warning mt-1">
              {openSentQuotes.length} draft/sent quotation{openSentQuotes.length === 1 ? '' : 's'}
            </p>
          </div>
        </article>

        <article className="h-full bg-light-surface-container-lowest rounded-md border border-light-outline-variant/60 p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-body text-label-md text-light-on-surface-variant">Converted to Invoices</h2>
            <span className="w-9 h-9 shrink-0 rounded bg-accent-container text-on-accent-container flex items-center justify-center">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                receipt_long
              </span>
            </span>
          </header>
          <div>
            <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
              {loading ? '—' : formatMoney(convertedValue, currency)}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
              {paidInvoicesCount} of {invoices.length} GST invoices settled
            </p>
          </div>
        </article>
      </section>

      {/* Main Two-Column Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-gutter-lg items-start">
        <section className="xl:col-span-2 bg-light-surface-container-lowest rounded-md border border-light-outline-variant/60 shadow-sm overflow-hidden">
          <header className="px-gutter-lg py-gutter-md border-b border-light-outline-variant/60 flex items-center justify-between gap-gutter-md">
            <div>
              <h2 className="font-headline text-headline-sm text-light-on-surface">Recent Quotations</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Latest proposals issued to clients
              </p>
            </div>
            <Link
              to="/quotations"
              className="inline-flex items-center gap-1 font-body text-label-md text-light-primary hover:underline"
            >
              <span>View All</span>
              <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                arrow_forward
              </span>
            </Link>
          </header>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant/60">
                <tr>
                  <th scope="col" className="px-3 py-3 font-body text-label-md text-light-on-surface-variant whitespace-nowrap">Quote #</th>
                  <th scope="col" className="px-3 py-3 font-body text-label-md text-light-on-surface-variant">Client</th>
                  <th scope="col" className="px-3 py-3 font-body text-label-md text-light-on-surface-variant whitespace-nowrap">Date</th>
                  <th scope="col" className="px-3 py-3 font-body text-label-md text-light-on-surface-variant text-right whitespace-nowrap">Total</th>
                  <th scope="col" className="px-3 py-3 font-body text-label-md text-light-on-surface-variant">Status</th>
                  <th scope="col" className="px-3 py-3 font-body text-label-md text-light-on-surface-variant text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/40">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-light-on-surface-variant">
                      Loading quotations…
                    </td>
                  </tr>
                ) : recentQuotes.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <span className="material-symbols-outlined text-display-lg text-light-outline" aria-hidden="true">
                          description
                        </span>
                        <p className="font-body text-body-md text-light-on-surface-variant">
                          No quotations created yet.
                        </p>
                        <Link to="/quotations/new" className="btn-primary text-label-md mt-1">
                          Create First Quotation
                        </Link>
                      </div>
                    </td>
                  </tr>
                ) : (
                  recentQuotes.map(q => (
                    <tr key={q.id} className="hover:bg-light-surface-container-low/60 transition-colors duration-state-change">
                      <td className="px-3 py-3 font-mono text-mono-md text-light-primary whitespace-nowrap">
                        {q.quote_number}
                      </td>
                      <td className="px-3 py-3 font-body text-body-md text-light-on-surface">
                        {(q.client as { name?: string } | null)?.name || q.client_snapshot?.name || '—'}
                      </td>
                      <td className="px-3 py-3 font-body text-body-md text-light-on-surface-variant whitespace-nowrap">
                        {new Date(q.issue_date || q.created_at).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="px-3 py-3 font-body text-label-lg text-light-on-surface text-right tabular-nums whitespace-nowrap">
                        {formatMoney(q.grand_total, q.currency)}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <Badge label={q.status} />
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap">
                        <Link to={`/quotations/${q.id}`} className="font-body text-label-md text-light-primary hover:underline">
                          Inspect
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <div className="flex flex-col gap-gutter-lg">
          <section className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/60 p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-light-on-surface">Quick Actions</h2>
            <div className="grid grid-cols-1 gap-gutter-sm">
              <Link
                to="/quotations/new"
                className="flex items-center justify-between p-3 rounded border border-light-outline-variant/60 hover:border-brand-primary hover:bg-light-primary-tint/50 transition-colors duration-state-change"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 shrink-0 rounded bg-light-primary-tint text-light-primary flex items-center justify-center">
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">post_add</span>
                  </span>
                  <span className="flex flex-col min-w-0">
                    <span className="font-body text-label-lg text-light-on-surface">New GST Quotation</span>
                    <span className="font-body text-body-sm text-light-on-surface-variant">Start with HSN/SAC &amp; tax rows</span>
                  </span>
                </span>
                <span className="material-symbols-outlined text-light-primary shrink-0" aria-hidden="true">chevron_right</span>
              </Link>

              <Link
                to={latestQuoteId ? `/quotations/${latestQuoteId}/customize` : '/templates'}
                className="flex items-center justify-between p-3 rounded border border-light-outline-variant/60 hover:border-brand-primary hover:bg-light-primary-tint/50 transition-colors duration-state-change"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 shrink-0 rounded bg-accent-container text-on-accent-container flex items-center justify-center">
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">palette</span>
                  </span>
                  <span className="flex flex-col min-w-0">
                    <span className="font-body text-label-lg text-light-on-surface">Customize Design</span>
                    <span className="font-body text-body-sm text-light-on-surface-variant">Brand fonts, colors &amp; footer</span>
                  </span>
                </span>
                <span className="material-symbols-outlined text-light-primary shrink-0" aria-hidden="true">chevron_right</span>
              </Link>

              <Link
                to="/clients"
                className="flex items-center justify-between p-3 rounded border border-light-outline-variant/60 hover:border-brand-primary hover:bg-light-primary-tint/50 transition-colors duration-state-change"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 shrink-0 rounded bg-light-primary-tint text-light-primary flex items-center justify-center">
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">person_add</span>
                  </span>
                  <span className="flex flex-col min-w-0">
                    <span className="font-body text-label-lg text-light-on-surface">Add New Client</span>
                    <span className="font-body text-body-sm text-light-on-surface-variant">Save GSTIN, PAN &amp; billing address</span>
                  </span>
                </span>
                <span className="material-symbols-outlined text-light-primary shrink-0" aria-hidden="true">chevron_right</span>
              </Link>
            </div>
          </section>

          <section className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/60 p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-light-on-surface">Pipeline Status</h2>
              <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">{totalCount} total</span>
            </div>

            <div className="flex flex-col gap-gutter-md">
              {pipeline.map(row => {
                const pct = totalCount > 0 ? Math.round((row.count / totalCount) * 100) : 0;
                return (
                  <div key={row.label} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-body text-label-md text-light-on-surface">{row.label}</span>
                      <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                        {row.count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
                      <div className={`h-full ${row.barColor} rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
