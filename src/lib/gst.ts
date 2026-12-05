import type { CurrencyCode, GstMode, GstSummary, LineItem } from '../types';

export const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

export const CURRENCY_META: Record<CurrencyCode, { symbol: string; locale: string; label: string }> = {
  INR: { symbol: '₹', locale: 'en-IN', label: 'INR (₹) — Indian Rupee' },
  USD: { symbol: '$', locale: 'en-US', label: 'USD ($) — US Dollar' },
  EUR: { symbol: '€', locale: 'en-IE', label: 'EUR (€) — Euro' },
  GBP: { symbol: '£', locale: 'en-GB', label: 'GBP (£) — British Pound' },
};

export const GST_RATES = [0, 5, 12, 18, 28] as const;

/**
 * Calculate line item amounts with optional line discount% and GST mode.
 */
export function calcLineItem(
  qty: number,
  rate: number,
  discountPct: number,
  gstRate: number,
  gstMode: GstMode
): Pick<LineItem, 'subtotal' | 'cgst' | 'sgst' | 'igst' | 'total'> {
  const safeQty = Math.max(0, Number(qty) || 0);
  const safeRate = Math.max(0, Number(rate) || 0);
  const safeDisc = Math.max(0, Math.min(100, Number(discountPct) || 0));
  const safeGst = gstMode === 'none' ? 0 : Math.max(0, Number(gstRate) || 0);

  const base = round2(safeQty * safeRate);
  const lineDiscount = round2(base * (safeDisc / 100));
  const taxable = round2(base - lineDiscount);
  const totalTax = round2(taxable * (safeGst / 100));

  if (gstMode === 'none') {
    return { subtotal: taxable, cgst: 0, sgst: 0, igst: 0, total: taxable };
  }
  if (gstMode === 'igst') {
    return {
      subtotal: taxable,
      cgst: 0,
      sgst: 0,
      igst: totalTax,
      total: round2(taxable + totalTax),
    };
  }
  const half = round2(totalTax / 2);
  const otherHalf = round2(totalTax - half);
  return {
    subtotal: taxable,
    cgst: half,
    sgst: otherHalf,
    igst: 0,
    total: round2(taxable + totalTax),
  };
}

/**
 * Compute quotation-level totals.
 * Matches Stitch formula: document discount % reduces taxable amount and tax proportionally.
 */
export function calcQuotationSummary(
  items: LineItem[],
  discountPct = 0,
  gstMode: GstMode = 'cgst_sgst'
): GstSummary {
  const safeDiscPct = Math.max(0, Math.min(100, Number(discountPct) || 0));
  const subtotal = round2(items.reduce((sum, item) => sum + (Number(item.subtotal) || 0), 0));
  const discount_amount = round2(subtotal * (safeDiscPct / 100));
  const taxable = round2(subtotal - discount_amount);
  const factor = 1 - safeDiscPct / 100;

  if (gstMode === 'none') {
    return {
      subtotal,
      discount_pct: safeDiscPct,
      discount_amount,
      taxable,
      total_cgst: 0,
      total_sgst: 0,
      total_igst: 0,
      total_gst: 0,
      grand_total: taxable,
    };
  }

  if (gstMode === 'igst') {
    const rawIgst = items.reduce((sum, item) => sum + (Number(item.igst) || 0), 0);
    const total_igst = round2(rawIgst * factor);
    return {
      subtotal,
      discount_pct: safeDiscPct,
      discount_amount,
      taxable,
      total_cgst: 0,
      total_sgst: 0,
      total_igst,
      total_gst: total_igst,
      grand_total: round2(taxable + total_igst),
    };
  }

  const rawCgst = items.reduce((sum, item) => sum + (Number(item.cgst) || 0), 0);
  const rawSgst = items.reduce((sum, item) => sum + (Number(item.sgst) || 0), 0);
  const total_cgst = round2(rawCgst * factor);
  const total_sgst = round2(rawSgst * factor);
  const total_gst = round2(total_cgst + total_sgst);

  return {
    subtotal,
    discount_pct: safeDiscPct,
    discount_amount,
    taxable,
    total_cgst,
    total_sgst,
    total_igst: 0,
    total_gst,
    grand_total: round2(taxable + total_gst),
  };
}

export function formatMoney(amount: number, currency: CurrencyCode = 'INR'): string {
  const meta = CURRENCY_META[currency] ?? CURRENCY_META.INR;
  const formatted = Math.abs(amount).toLocaleString(meta.locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return amount < 0 ? `- ${meta.symbol} ${formatted}` : `${meta.symbol} ${formatted}`;
}

/** Compact display without .00 when whole, or standard INR format */
export function formatINR(amount: number, decimals = 2): string {
  const formatted = Math.abs(amount).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return amount < 0 ? `- ₹ ${formatted}` : `₹ ${formatted}`;
}

/** PDF-safe money string (avoids glyph issues in Helvetica if font unavailable) */
export function formatPdfMoney(amount: number, currency: CurrencyCode = 'INR'): string {
  const prefix = currency === 'INR' ? 'Rs.' : CURRENCY_META[currency]?.symbol ?? currency;
  const locale = CURRENCY_META[currency]?.locale ?? 'en-IN';
  const formatted = Math.abs(amount).toLocaleString(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return amount < 0 ? `- ${prefix} ${formatted}` : `${prefix} ${formatted}`;
}
