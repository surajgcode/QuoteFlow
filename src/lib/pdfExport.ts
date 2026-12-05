import type { PdfQuotationPayload } from '../components/quotation/QuotationPDF';

export async function exportPdfDocument(payload: PdfQuotationPayload, filename?: string): Promise<void> {
  const { downloadQuotationPdf } = await import('../components/quotation/QuotationPDF');
  await downloadQuotationPdf(payload, filename);
}
