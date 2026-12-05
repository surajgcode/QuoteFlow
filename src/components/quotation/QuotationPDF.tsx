import { Document, Page, Text, View, StyleSheet, pdf } from '@react-pdf/renderer';
import { formatPdfMoney } from '../../lib/gst';
import type { CurrencyCode, GstMode, LineItem, PartySnapshot } from '../../types';

export interface PdfQuotationPayload {
  documentTitle?: string;
  quoteNumber: string;
  issueDate: string;
  validUntil?: string | null;
  currency: CurrencyCode;
  gstMode: GstMode;
  primaryColor?: string;
  sender: PartySnapshot;
  client: PartySnapshot;
  items: LineItem[];
  subtotal: number;
  discountAmount: number;
  totalGst: number;
  grandTotal: number;
  terms?: string | null;
}

const createStyles = (accentColor: string) =>
  StyleSheet.create({
    page: {
      fontFamily: 'Helvetica',
      fontSize: 10,
      color: '#1D1A24',
      paddingBottom: 32,
    },
    header: {
      backgroundColor: accentColor,
      color: '#FFFFFF',
      padding: 28,
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    headerTitle: {
      fontSize: 22,
      fontFamily: 'Helvetica-Bold',
      marginBottom: 4,
    },
    headerSub: {
      fontSize: 9.5,
      opacity: 0.9,
      marginTop: 2,
    },
    headerRight: {
      alignItems: 'flex-end',
      maxWidth: 220,
    },
    headerBiz: {
      fontSize: 13,
      fontFamily: 'Helvetica-Bold',
      marginBottom: 3,
      textAlign: 'right',
    },
    body: {
      padding: 28,
    },
    partyRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingBottom: 16,
      marginBottom: 16,
      borderBottomWidth: 1,
      borderBottomColor: '#CCC3D8',
    },
    partyCol: {
      width: '48%',
    },
    partyLabel: {
      fontSize: 8.5,
      color: '#4A4455',
      textTransform: 'uppercase',
      marginBottom: 4,
      fontFamily: 'Helvetica-Bold',
    },
    partyName: {
      fontSize: 12,
      fontFamily: 'Helvetica-Bold',
      marginBottom: 3,
    },
    partyMeta: {
      fontSize: 9,
      color: '#4A4455',
      lineHeight: 1.4,
    },
    tableHeader: {
      flexDirection: 'row',
      backgroundColor: '#F3EBF9',
      borderBottomWidth: 1,
      borderBottomColor: '#CCC3D8',
      paddingVertical: 8,
      paddingHorizontal: 6,
    },
    tableRow: {
      flexDirection: 'row',
      borderBottomWidth: 0.75,
      borderBottomColor: '#E7E0EE',
      paddingVertical: 8,
      paddingHorizontal: 6,
    },
    th: {
      fontSize: 8.5,
      fontFamily: 'Helvetica-Bold',
      color: '#4A4455',
    },
    td: {
      fontSize: 9,
      color: '#1D1A24',
    },
    colItem: { width: '32%' },
    colHsn: { width: '13%' },
    colQty: { width: '8%', textAlign: 'right' },
    colRate: { width: '15%', textAlign: 'right' },
    colTax: { width: '14%', textAlign: 'right' },
    colTotal: { width: '18%', textAlign: 'right', fontFamily: 'Helvetica-Bold' },
    bottomSection: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 20,
      paddingTop: 16,
      borderTopWidth: 1,
      borderTopColor: '#CCC3D8',
    },
    termsCol: {
      width: '54%',
      paddingRight: 16,
    },
    summaryCol: {
      width: '44%',
      backgroundColor: '#F9F1FF',
      padding: 14,
      borderRadius: 6,
    },
    summaryLine: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 6,
    },
    summaryTotalLine: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 8,
      paddingTop: 8,
      borderTopWidth: 1,
      borderTopColor: '#CCC3D8',
    },
    grandTotalValue: {
      fontSize: 13,
      fontFamily: 'Helvetica-Bold',
      color: accentColor,
    },
  });

function QuotationPdfDoc({ data }: { data: PdfQuotationPayload }) {
  const color = data.primaryColor || '#7538E8';
  const styles = createStyles(color);

  return (
    <Document title={`${data.documentTitle || 'Quotation'} ${data.quoteNumber}`}>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>{data.documentTitle || 'QUOTATION'}</Text>
            <Text style={styles.headerSub}>Document # {data.quoteNumber}</Text>
            <Text style={styles.headerSub}>
              Issue Date: {data.issueDate}
              {data.validUntil ? `  |  Valid Until: ${data.validUntil}` : ''}
            </Text>
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.headerBiz}>{data.sender.name || 'Your Business'}</Text>
            {data.sender.address && <Text style={styles.headerSub}>{data.sender.address}</Text>}
            {data.sender.gstin && <Text style={styles.headerSub}>GSTIN: {data.sender.gstin}</Text>}
          </View>
        </View>

        <View style={styles.body}>
          {/* Parties */}
          <View style={styles.partyRow}>
            <View style={styles.partyCol}>
              <Text style={styles.partyLabel}>Quoted By</Text>
              <Text style={styles.partyName}>{data.sender.name || '—'}</Text>
              <Text style={styles.partyMeta}>
                {[data.sender.email, data.sender.phone, data.sender.city].filter(Boolean).join(' • ') || '—'}
              </Text>
            </View>
            <View style={styles.partyCol}>
              <Text style={styles.partyLabel}>Quoted To</Text>
              <Text style={styles.partyName}>{data.client.name || '—'}</Text>
              <Text style={styles.partyMeta}>
                {[
                  data.client.address,
                  data.client.city,
                  data.client.gstin ? `GSTIN: ${data.client.gstin}` : '',
                  data.client.email,
                ]
                  .filter(Boolean)
                  .join('\n') || '—'}
              </Text>
            </View>
          </View>

          {/* Items Table */}
          <View style={styles.tableHeader}>
            <Text style={[styles.th, styles.colItem]}>Item</Text>
            <Text style={[styles.th, styles.colHsn]}>HSN/SAC</Text>
            <Text style={[styles.th, styles.colQty]}>Qty</Text>
            <Text style={[styles.th, styles.colRate]}>Rate</Text>
            <Text style={[styles.th, styles.colTax]}>
              {data.gstMode === 'igst' ? 'IGST' : data.gstMode === 'none' ? 'Tax' : 'CGST+SGST'}
            </Text>
            <Text style={[styles.th, styles.colTotal]}>Total</Text>
          </View>

          {data.items.map((item, idx) => {
            const taxTotal = item.cgst + item.sgst + item.igst;
            return (
              <View key={idx} style={styles.tableRow} wrap={false}>
                <Text style={[styles.td, styles.colItem]}>{item.description || '—'}</Text>
                <Text style={[styles.td, styles.colHsn]}>{item.hsn_sac || '—'}</Text>
                <Text style={[styles.td, styles.colQty]}>{item.qty}</Text>
                <Text style={[styles.td, styles.colRate]}>{formatPdfMoney(item.rate, data.currency)}</Text>
                <Text style={[styles.td, styles.colTax]}>
                  {formatPdfMoney(taxTotal, data.currency)} ({item.gst_rate}%)
                </Text>
                <Text style={[styles.td, styles.colTotal]}>{formatPdfMoney(item.total, data.currency)}</Text>
              </View>
            );
          })}

          {/* Bottom Summary & Terms */}
          <View style={styles.bottomSection} wrap={false}>
            <View style={styles.termsCol}>
              <Text style={styles.partyLabel}>Terms & Conditions</Text>
              <Text style={styles.partyMeta}>{data.terms || 'Standard payment and validity terms apply.'}</Text>
              <View style={{ marginTop: 22 }}>
                <Text style={{ fontSize: 11, fontFamily: 'Helvetica-Bold', color }}>
                  {data.sender.signatory_name || data.sender.name || 'Authorized Signatory'}
                </Text>
                <Text style={styles.partyMeta}>Authorized Signatory</Text>
              </View>
            </View>

            <View style={styles.summaryCol}>
              <View style={styles.summaryLine}>
                <Text style={styles.partyMeta}>Subtotal</Text>
                <Text style={styles.td}>{formatPdfMoney(data.subtotal, data.currency)}</Text>
              </View>
              <View style={styles.summaryLine}>
                <Text style={styles.partyMeta}>Discount</Text>
                <Text style={styles.td}>- {formatPdfMoney(data.discountAmount, data.currency)}</Text>
              </View>
              <View style={styles.summaryLine}>
                <Text style={styles.partyMeta}>Total Tax (GST)</Text>
                <Text style={styles.td}>{formatPdfMoney(data.totalGst, data.currency)}</Text>
              </View>
              <View style={styles.summaryTotalLine}>
                <Text style={{ fontSize: 11, fontFamily: 'Helvetica-Bold' }}>Grand Total</Text>
                <Text style={styles.grandTotalValue}>
                  {formatPdfMoney(data.grandTotal, data.currency)}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}

export async function downloadQuotationPdf(payload: PdfQuotationPayload, filename?: string): Promise<void> {
  const blob = await pdf(<QuotationPdfDoc data={payload} />).toBlob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename || `${payload.quoteNumber}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
