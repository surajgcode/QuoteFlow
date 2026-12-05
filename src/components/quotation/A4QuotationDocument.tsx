import { formatMoney } from '../../lib/gst';
import type { Business, CurrencyCode, GstMode, LineItem, PartySnapshot } from '../../types';

export interface A4PreviewData {
  documentTitle?: string;
  quoteNumber: string;
  issueDate: string;
  validUntil?: string | null;
  currency: CurrencyCode;
  gstMode: GstMode;
  template?: string;
  primaryColor?: string;
  headingFont?: string;
  bodyFont?: string;
  logoUrl?: string | null;
  letterheadUrl?: string | null;
  footerUrl?: string | null;
  signatureUrl?: string | null;
  sender: PartySnapshot;
  client: PartySnapshot;
  items: LineItem[];
  subtotal: number;
  discountPct: number;
  discountAmount: number;
  totalGst: number;
  grandTotal: number;
  terms?: string | null;
  business?: Business | null;
  compact?: boolean;
}

export function A4QuotationDocument({ data }: { data: A4PreviewData }) {
  const color = data.primaryColor || '#7538E8';
  const headFont = data.headingFont || 'Mulish';
  const bodyFont = data.bodyFont || 'Radio Canada Big';
  const layout = data.template || 'Modern Violet';
  const isClassic = layout.toLowerCase().includes('classic');
  const isMinimal = layout.toLowerCase().includes('minimal') || layout.toLowerCase().includes('business');
  const pad = data.compact ? 'p-5 sm:p-6' : 'p-6 sm:p-8 lg:p-10';

  return (
    <article
      className="w-full max-w-4xl bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/60 shadow-md overflow-hidden flex flex-col print:shadow-none print:border-0 print:rounded-none"
      style={{ fontFamily: `"${bodyFont}", sans-serif` }}
    >
      {/* Optional Uploaded Letterhead */}
      {data.letterheadUrl && (
        <div className="w-full border-b border-light-outline-variant/40 bg-white">
          <img
            src={data.letterheadUrl}
            alt="Business Letterhead"
            className="w-full max-h-28 object-contain mx-auto"
          />
        </div>
      )}

      {/* A4 Header */}
      <header
        className={`${pad} flex flex-wrap items-start justify-between gap-gutter-md`}
        style={
          isMinimal
            ? { backgroundColor: '#F3EBF9', color: '#1D1A24', borderBottom: `3px solid ${color}` }
            : { backgroundColor: color, color: '#FFFFFF' }
        }
      >
        <div className="flex items-start gap-4">
          {data.logoUrl && (
            <img
              src={data.logoUrl}
              alt="Business Logo"
              className="w-12 h-12 rounded bg-white/95 object-contain p-1 shrink-0"
            />
          )}
          <div>
            <h1
              className={isClassic ? 'tracking-widest uppercase text-headline-md' : 'text-headline-lg'}
              style={{ fontFamily: `"${headFont}", sans-serif`, fontWeight: 700 }}
            >
              {data.documentTitle || 'QUOTATION'}
            </h1>
            <p className="font-mono text-mono-md mt-1 opacity-95">
              Quotation # {data.quoteNumber}
            </p>
            <p className="text-body-sm mt-0.5 opacity-85">
              Issue Date: {data.issueDate ? new Date(data.issueDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
              {data.validUntil
                ? ` • Valid Until: ${new Date(data.validUntil).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`
                : ''}
            </p>
          </div>
        </div>

        <div className="text-left sm:text-right">
          <p className="text-headline-sm font-bold" style={{ fontFamily: `"${headFont}", sans-serif` }}>
            {data.sender.name || 'Your Business Name'}
          </p>
          {(data.sender.address || data.sender.city) && (
            <p className="text-body-sm mt-1 opacity-90">
              {[data.sender.address, data.sender.city, data.sender.state].filter(Boolean).join(', ')}
            </p>
          )}
          {(data.sender.gstin || data.sender.pan) && (
            <p className="font-mono text-mono-sm mt-0.5 opacity-90">
              {[data.sender.gstin ? `GSTIN: ${data.sender.gstin}` : '', data.sender.pan ? `PAN: ${data.sender.pan}` : '']
                .filter(Boolean)
                .join(' • ')}
            </p>
          )}
        </div>
      </header>

      <div className={`${pad} flex flex-col gap-gutter-lg`}>
        {/* Business & Client Info */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-lg pb-gutter-lg border-b border-light-outline-variant/60">
          <div>
            <p className="font-body text-label-md text-light-on-surface-variant">Quoted By</p>
            <p
              className="text-title-md font-semibold text-light-on-surface mt-1"
              style={{ fontFamily: `"${headFont}", sans-serif` }}
            >
              {data.sender.name || '—'}
            </p>
            <p className="text-body-sm text-light-on-surface-variant mt-1">
              {[data.sender.email, data.sender.phone].filter(Boolean).join(' • ') || 'Configure in Business Settings'}
            </p>
          </div>

          <div>
            <p className="font-body text-label-md text-light-on-surface-variant">Quoted To</p>
            <p
              className="text-title-md font-semibold text-light-on-surface mt-1"
              style={{ fontFamily: `"${headFont}", sans-serif` }}
            >
              {data.client.name || 'Select Client'}
            </p>
            <p className="text-body-sm text-light-on-surface-variant mt-1">
              {[
                data.client.address,
                data.client.city,
                data.client.gstin ? `GSTIN: ${data.client.gstin}` : '',
              ]
                .filter(Boolean)
                .join(' • ') || data.client.email || '—'}
            </p>
          </div>
        </section>

        {/* Itemized GST Table */}
        <section className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low border-b border-light-outline-variant/60">
              <tr>
                <th className="px-3 py-3 font-body text-label-md text-light-on-surface-variant">Item</th>
                <th className="px-3 py-3 font-body text-label-md text-light-on-surface-variant">HSN/SAC</th>
                <th className="px-3 py-3 font-body text-label-md text-light-on-surface-variant text-right">Qty</th>
                <th className="px-3 py-3 font-body text-label-md text-light-on-surface-variant text-right">Rate</th>
                {data.gstMode === 'cgst_sgst' && (
                  <>
                    <th className="px-3 py-3 font-body text-label-md text-light-on-surface-variant text-right">CGST</th>
                    <th className="px-3 py-3 font-body text-label-md text-light-on-surface-variant text-right">SGST</th>
                  </>
                )}
                {data.gstMode === 'igst' && (
                  <th className="px-3 py-3 font-body text-label-md text-light-on-surface-variant text-right">IGST</th>
                )}
                <th className="px-3 py-3 font-body text-label-md text-light-on-surface-variant text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant/40">
              {data.items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-3 py-6 text-center text-body-sm text-light-on-surface-variant">
                    No line items added.
                  </td>
                </tr>
              ) : (
                data.items.map((item, idx) => (
                  <tr key={item.id ?? idx}>
                    <td className="px-3 py-3.5 text-body-md text-light-on-surface">{item.description || '—'}</td>
                    <td className="px-3 py-3.5 font-mono text-mono-sm text-light-on-surface-variant">
                      {item.hsn_sac || '—'}
                    </td>
                    <td className="px-3 py-3.5 text-right tabular-nums">{item.qty}</td>
                    <td className="px-3 py-3.5 text-right tabular-nums whitespace-nowrap">
                      {formatMoney(item.rate, data.currency)}
                    </td>
                    {data.gstMode === 'cgst_sgst' && (
                      <>
                        <td className="px-3 py-3.5 text-right tabular-nums whitespace-nowrap">
                          {formatMoney(item.cgst, data.currency)}
                          <span className="text-body-sm text-light-outline ml-1">({item.gst_rate / 2}%)</span>
                        </td>
                        <td className="px-3 py-3.5 text-right tabular-nums whitespace-nowrap">
                          {formatMoney(item.sgst, data.currency)}
                          <span className="text-body-sm text-light-outline ml-1">({item.gst_rate / 2}%)</span>
                        </td>
                      </>
                    )}
                    {data.gstMode === 'igst' && (
                      <td className="px-3 py-3.5 text-right tabular-nums whitespace-nowrap">
                        {formatMoney(item.igst, data.currency)}
                        <span className="text-body-sm text-light-outline ml-1">({item.gst_rate}%)</span>
                      </td>
                    )}
                    <td className="px-3 py-3.5 text-right text-label-lg tabular-nums whitespace-nowrap">
                      {formatMoney(item.total, data.currency)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>

        {/* Summary & Terms */}
        <section className="grid grid-cols-1 md:grid-cols-12 gap-gutter-xl pt-gutter-md border-t border-light-outline-variant/60">
          <div className="md:col-span-7 flex flex-col gap-gutter-md">
            {data.terms && (
              <div>
                <h2 className="font-body text-label-md text-light-on-surface">Terms &amp; Conditions</h2>
                <p className="text-body-sm text-light-on-surface-variant mt-1 whitespace-pre-line">{data.terms}</p>
              </div>
            )}

            {(data.business?.bank_name || data.business?.bank_account) && (
              <div>
                <h2 className="font-body text-label-md text-light-on-surface">Bank Details</h2>
                <p className="text-body-sm text-light-on-surface-variant mt-0.5 font-mono">
                  {[
                    data.business.bank_name,
                    data.business.bank_account ? `A/C: ${data.business.bank_account}` : '',
                    data.business.bank_ifsc ? `IFSC: ${data.business.bank_ifsc}` : '',
                  ]
                    .filter(Boolean)
                    .join(' • ')}
                </p>
              </div>
            )}

            <div className="pt-gutter-sm">
              {data.signatureUrl ? (
                <img src={data.signatureUrl} alt="Authorized Signature" className="h-12 object-contain mb-1" />
              ) : (
                <p className="text-title-md italic font-bold" style={{ fontFamily: `"${headFont}", sans-serif`, color }}>
                  {data.sender.signatory_name || data.sender.name || 'Authorized Signatory'}
                </p>
              )}
              <p className="text-body-sm text-light-on-surface-variant">
                Authorized Signatory{data.sender.name ? ` • ${data.sender.name}` : ''}
              </p>
            </div>
          </div>

          <div className="md:col-span-5 rounded-md bg-light-surface-container-low p-gutter-lg flex flex-col gap-gutter-sm">
            <div className="flex justify-between">
              <span className="text-body-md text-light-on-surface-variant">Subtotal</span>
              <span className="text-label-lg tabular-nums">{formatMoney(data.subtotal, data.currency)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-body-md text-light-on-surface-variant">
                Discount {data.discountPct > 0 ? `(${data.discountPct}%)` : ''}
              </span>
              <span className="text-body-md tabular-nums">- {formatMoney(data.discountAmount, data.currency)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-body-md text-light-on-surface-variant">Total Tax (GST)</span>
              <span className="text-label-lg tabular-nums">{formatMoney(data.totalGst, data.currency)}</span>
            </div>
            <div className="border-t border-light-outline-variant pt-gutter-sm mt-1 flex justify-between items-center">
              <span className="text-title-md font-semibold text-light-on-surface">Grand Total</span>
              <span
                className="text-headline-md font-bold tabular-nums"
                style={{ fontFamily: `"${headFont}", sans-serif`, color }}
              >
                {formatMoney(data.grandTotal, data.currency)}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Optional Footer Asset */}
      {data.footerUrl && (
        <div className="w-full border-t border-light-outline-variant/40 bg-white">
          <img
            src={data.footerUrl}
            alt="Document Footer"
            className="w-full max-h-24 object-contain mx-auto"
          />
        </div>
      )}
    </article>
  );
}
