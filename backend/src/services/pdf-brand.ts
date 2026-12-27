/* The small "Made with ChefoTrack" credit printed at the foot of every page of every PDF
   the system makes (quotations, invoices, receipts, work orders, credit notes, statements,
   financial and attendance reports). "ChefoTrack" is a link to the website, so a reader who
   clicks it in a PDF viewer lands on track.chefo.in. Kept quiet: small, grey, one line. */
import type PDFDocument from "pdfkit";

type Doc = InstanceType<typeof PDFDocument>;

export const CHEFOTRACK_URL = "https://track.chefo.in";
const BRAND = "#1F5FAF";

/** Draws the credit on the current page with its left edge at x (or its right edge at x + width). */
export function madeWithChefoTrack(doc: Doc, x: number, y: number, o: { width: number; align?: "left" | "right" | "center"; size?: number; color?: string }) {
  const size = o.size ?? 6.5;
  const a = "Made with ";
  const b = "ChefoTrack";
  doc.font("Helvetica").fontSize(size);
  const wa = doc.widthOfString(a);
  doc.font("Helvetica-Bold").fontSize(size);
  const wb = doc.widthOfString(b);
  const total = wa + wb;
  const sx = o.align === "right" ? x + o.width - total : o.align === "center" ? x + (o.width - total) / 2 : x;
  // Writing below the bottom margin would make pdfkit start a new page: lift the margin while drawing.
  const bottom = doc.page.margins.bottom;
  doc.page.margins.bottom = 0;
  try {
    doc.font("Helvetica").fontSize(size).fillColor(o.color ?? "#94A3B8").text(a, sx, y, { lineBreak: false });
    doc.font("Helvetica-Bold").fontSize(size).fillColor(BRAND).text(b, sx + wa, y, { lineBreak: false });
    doc.link(sx, y - 1, total, size + 2, CHEFOTRACK_URL);
  } finally {
    doc.page.margins.bottom = bottom;
  }
}
