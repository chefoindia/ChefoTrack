import { madeWithChefoTrack } from "../../../services/pdf-brand";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";
import { logger } from "../../../config/logger";
import type { Design, Section } from "./design";
import type { DocView } from "./view";

/* Draws a document from a template design and a DocView. The portal's preview
   is this same PDF, so what the owner sees is exactly what gets downloaded,
   printed or e-mailed.

   The built-in PDF fonts (Helvetica, Times, Courier) cover Western European
   characters only; anything else (₹, Devanagari, Odia) is swapped for a
   readable stand-in so a document never shows broken glyphs. */

type Doc = PDFKit.PDFDocument;

const FONTS: Record<Design["font"], { regular: string; bold: string; italic: string }> = {
  Helvetica: { regular: "Helvetica", bold: "Helvetica-Bold", italic: "Helvetica-Oblique" },
  Times: { regular: "Times-Roman", bold: "Times-Bold", italic: "Times-Italic" },
  Courier: { regular: "Courier", bold: "Courier-Bold", italic: "Courier-Oblique" },
};

const WIN_ANSI_EXTRA = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";
/** Text the standard PDF fonts can draw. */
export function pdfText(s: unknown): string {
  return String(s ?? "")
    .replace(/₹\s?/g, "Rs. ")
    .replace(/[\u2010-\u2012]/g, "-")
    .replace(/\u00A0/g, " ")
    .replace(/[^\n\t\x20-\x7E\xA0-\xFF]/g, (c) => (WIN_ANSI_EXTRA.includes(c) ? c : "?"));
}

/* ---------------- images ---------------- */
const imageCache = new Map<string, { at: number; buf: Buffer | null }>();
/** PNG or JPEG bytes of an image URL (Cloudinary images are asked for as PNG). Null when it cannot be had. */
export async function fetchImage(url?: string | null): Promise<Buffer | null> {
  if (!url || !/^https:\/\//.test(url)) return null;
  const hit = imageCache.get(url);
  if (hit && Date.now() - hit.at < 10 * 60_000) return hit.buf;
  let buf: Buffer | null = null;
  try {
    const u = url.includes("res.cloudinary.com") && url.includes("/upload/") && !url.includes("/upload/f_png") ? url.replace("/upload/", "/upload/f_png/") : url;
    const r = await fetch(u, { signal: AbortSignal.timeout(6000) });
    if (r.ok) {
      const b = Buffer.from(await r.arrayBuffer());
      const png = b[0] === 0x89 && b[1] === 0x50;
      const jpg = b[0] === 0xff && b[1] === 0xd8;
      if ((png || jpg) && b.length < 5_000_000) buf = b;
    }
  } catch (e) {
    logger.warn(`image fetch failed for PDF: ${(e as Error).message}`);
  }
  if (imageCache.size > 200) imageCache.delete(imageCache.keys().next().value!);
  imageCache.set(url, { at: Date.now(), buf });
  return buf;
}

/* ---------------- variables ---------------- */
/** {{customer_name}} → the value; a field the document does not have comes out empty, never as raw braces. */
export const fillVars = (text: string, vars: Record<string, string>) => text.replace(/\{\{\s*([a-z0-9_]+)\s*\}\}/gi, (_m, k: string) => vars[k.toLowerCase()] ?? "");

interface Ctx {
  doc: Doc;
  d: Design;
  v: DocView;
  x: number;
  w: number;
  y: number;
  bottom: number;
  f: { regular: string; bold: string; italic: string };
  base: number;
  images: { logo: Buffer | null; signature: Buffer | null; stamp: Buffer | null };
  qr: Buffer | null;
  /** The formal (black and white) letterhead: outlined boxes instead of tinted fills. */
  formal: boolean;
  /** Called after a page break, while a section with a background, border or padding is being drawn. */
  onNewPage?: () => void;
}

function newPage(c: Ctx) {
  c.doc.addPage();
  c.y = c.d.page.margins.top;
  c.onNewPage?.();
}
function ensure(c: Ctx, h: number) {
  if (c.y + h > c.bottom) newPage(c);
}
const fs = (c: Ctx, s: Section, rel = 1) => (s.style?.fontSize ?? c.base) * rel;

function text(c: Ctx, str: string, x: number, y: number, w: number, o: { font?: string; size?: number; color?: string; align?: "left" | "center" | "right"; lineGap?: number } = {}) {
  c.doc.font(o.font ?? c.f.regular).fontSize(o.size ?? c.base).fillColor(o.color ?? c.d.colors.text);
  c.doc.text(pdfText(str), x, y, { width: w, align: o.align ?? "left", lineGap: o.lineGap ?? 1 });
  return c.doc.y;
}
function heightOf(c: Ctx, str: string, w: number, font: string, size: number, lineGap = 1) {
  c.doc.font(font).fontSize(size);
  return c.doc.heightOfString(pdfText(str), { width: w, lineGap });
}
function hline(c: Ctx, y: number, color = c.d.colors.border, width = 0.6, x1 = c.x, x2 = c.x + c.w) {
  c.doc.moveTo(x1, y).lineTo(x2, y).lineWidth(width).strokeColor(color).stroke();
}

/* ---------------- sections ---------------- */

/** How big the logo prints: as tall as before (¾ of the set width), and a wide logo may run up to three times the
    set width instead of shrinking to a sliver. Square logos come out exactly as they always did. */
function logoSize(c: Ctx, buf: Buffer | null, lw: number) {
  const h = lw * 0.75;
  if (!buf) return { w: 0, h: 0 };
  try {
    const img = (c.doc as unknown as { openImage(b: Buffer): { width: number; height: number } }).openImage(buf);
    const k = Math.min((lw * 3) / img.width, h / img.height);
    return { w: img.width * k, h: img.height * k };
  } catch {
    return { w: 0, h: 0 };
  }
}

function header(c: Ctx, s: Section) {
  const o = s.options as { variant?: string; showAddress?: boolean; showGstin?: boolean; showContact?: boolean };
  const co = c.v.company;
  const lines: string[] = [];
  if (o.showAddress !== false) lines.push(...co.addressLines);
  const contact = [co.phone && `Ph: ${co.phone}`, co.email, co.website].filter(Boolean).join("  |  ");
  if (o.showContact !== false && contact) lines.push(contact);
  if (o.showGstin !== false && co.gstin) lines.push(`GSTIN: ${co.gstin}${co.pan ? `   PAN: ${co.pan}` : ""}`);
  const box = logoSize(c, c.d.logo.show ? c.images.logo : null, c.d.logo.width);
  const logo = box.w ? c.images.logo : null;
  const lw = box.w;
  const lh = box.h;
  const name = co.name;
  const variant = o.variant ?? "classic";
  const nameSize = fs(c, s, 1.9);

  if (variant === "band") {
    const pageW = c.doc.page.width;
    const textW = c.w - (logo ? lw + 14 : 0);
    const h = Math.max(logo ? lh + 24 : 0, heightOf(c, name, textW, c.f.bold, nameSize) + heightOf(c, lines.join("\n"), textW, c.f.regular, fs(c, s, 0.9)) + 30);
    const top = 0;
    c.doc.rect(0, top, pageW, h + c.d.page.margins.top - 14).fill(c.d.colors.primary);
    c.doc.rect(0, top + h + c.d.page.margins.top - 14, pageW, 3).fill(c.d.colors.accent);
    let tx = c.x;
    const ty = c.d.page.margins.top - 6;
    if (logo) {
      c.doc.roundedRect(c.x, ty, lw + 8, lh + 8, 4).fill("#FFFFFF");
      try {
        c.doc.image(logo, c.x + 4, ty + 4, { width: lw, height: lh });
      } catch {
        /* unreadable image: skip it */
      }
      tx += lw + 18;
    }
    let yy = text(c, name, tx, ty, c.x + c.w - tx, { font: c.f.bold, size: nameSize, color: "#FFFFFF" });
    text(c, lines.join("\n"), tx, yy + 2, c.x + c.w - tx, { size: fs(c, s, 0.9), color: "#E8EEF8" });
    c.y = h + c.d.page.margins.top + 2;
    return;
  }

  if (variant === "formal") {
    // Letterhead: logo left, the company beside it, a double rule underneath.
    const top = c.y;
    const tx = logo ? c.x + lw + 16 : c.x;
    const tw = c.x + c.w - tx;
    if (logo) {
      try {
        c.doc.image(logo, c.x, top, { width: lw, height: lh });
      } catch {
        /* skip */
      }
    }
    let y = text(c, name.toUpperCase(), tx, top + (logo ? 2 : 0), tw, { font: c.f.bold, size: nameSize * 0.92, color: c.d.colors.text });
    y = text(c, lines.join("\n"), tx, y + 3, tw, { size: fs(c, s, 0.9), color: c.d.colors.muted, lineGap: 1.5 });
    y = Math.max(y, logo ? top + lh : y);
    hline(c, y + 8, c.d.colors.text, 1.6);
    hline(c, y + 11, c.d.colors.text, 0.5);
    c.y = y + 13;
    return;
  }

  if (variant === "centered") {
    let y = c.y;
    if (logo) {
      try {
        c.doc.image(logo, c.x + (c.w - lw) / 2, y, { width: lw, height: lh });
      } catch {
        /* skip */
      }
      y += lh + 6;
    }
    y = text(c, name, c.x, y, c.w, { font: c.f.bold, size: nameSize, color: c.d.colors.primary, align: "center" });
    y = text(c, lines.join("\n"), c.x, y + 2, c.w, { size: fs(c, s, 0.9), color: c.d.colors.muted, align: "center" });
    hline(c, y + 6, c.d.colors.accent, 1.2);
    hline(c, y + 9, c.d.colors.accent, 0.4);
    c.y = y + 12;
    return;
  }

  // classic, minimal, split: logo on one side, company on the other.
  const logoRight = variant === "minimal" || c.d.logo.align === "right";
  const lx = logoRight ? c.x + c.w - lw : c.x;
  const tx = logo && !logoRight ? c.x + lw + 14 : c.x;
  const tw = c.w - (logo ? lw + 14 : 0);
  const top = c.y;
  if (logo) {
    try {
      c.doc.image(logo, lx, top, { width: lw, height: lh });
    } catch {
      /* skip */
    }
  }
  let y: number;
  if (variant === "split") {
    const half = tw / 2;
    y = text(c, name, tx, top, half, { font: c.f.bold, size: nameSize, color: c.d.colors.primary });
    const ry = text(c, lines.join("\n"), tx + half, top, half, { size: fs(c, s, 0.9), color: c.d.colors.muted, align: "right" });
    y = Math.max(y, ry);
  } else {
    y = text(c, name, tx, top, tw, { font: c.f.bold, size: variant === "minimal" ? nameSize * 0.8 : nameSize, color: c.d.colors.primary });
    y = text(c, lines.join("\n"), tx, y + 2, tw, { size: fs(c, s, 0.9), color: c.d.colors.muted });
  }
  y = Math.max(y, logo ? top + lh : y);
  if (variant === "classic") {
    hline(c, y + 6, c.d.colors.accent, 1.4);
    c.y = y + 9;
  } else if (variant === "split") {
    c.doc.rect(c.x, y + 6, c.w, 2).fill(c.d.colors.primary);
    c.y = y + 10;
  } else {
    hline(c, y + 6, c.d.colors.border, 0.6);
    c.y = y + 8;
  }
}

function title(c: Ctx, s: Section) {
  const o = s.options as { text?: string; showStatus?: boolean; copyLabel?: string };
  if (c.formal) return formalTitle(c, s, o);
  const size = fs(c, s, 1.7);
  ensure(c, size + 10);
  const align = s.style?.align ?? "left";
  const label = fillVars(o.text || c.v.title, c.v.vars);
  const chip = o.showStatus !== false ? c.v.statusLabel : "";
  if (chip) {
    c.doc.font(c.f.bold).fontSize(c.base * 0.85);
    const cw = c.doc.widthOfString(chip) + 14;
    const cx = align === "right" ? c.x : c.x + c.w - cw;
    c.doc.roundedRect(cx, c.y + 3, cw, c.base * 0.85 + 7, 3).fill(c.v.statusColor ?? c.d.colors.accent);
    text(c, chip, cx, c.y + 6.5, cw, { font: c.f.bold, size: c.base * 0.85, color: "#FFFFFF", align: "center" });
  }
  const y = text(c, label, c.x, c.y, c.w, { font: c.f.bold, size, color: s.style?.color ?? c.d.colors.primary, align });
  c.y = y + 2;
}

/** Formal title: centred, with an outlined status at the left and the copy label ("Original for recipient") at the right. */
function formalTitle(c: Ctx, s: Section, o: { text?: string; showStatus?: boolean; copyLabel?: string }) {
  const size = fs(c, s, 1.45);
  ensure(c, size + 12);
  const label = fillVars(o.text || c.v.title, c.v.vars);
  const align = s.style?.align ?? "center";
  const y0 = c.y;
  const small = c.base * 0.8;
  const copy = o.copyLabel ? fillVars(o.copyLabel, c.v.vars).toUpperCase() : "";
  if (copy) text(c, copy, c.x + c.w * 0.6, y0 + (size - small) / 2, c.w * 0.4, { size: small, color: c.d.colors.muted, align: "right" });
  const chip = o.showStatus !== false ? c.v.statusLabel : "";
  if (chip) {
    c.doc.font(c.f.bold).fontSize(small);
    const cw = c.doc.widthOfString(chip.toUpperCase()) + 12;
    const cx = align === "left" || copy ? c.x : c.x + c.w - cw;
    const col = c.v.statusColor ?? c.d.colors.text;
    c.doc.rect(cx, y0 + (size - small) / 2 - 3, cw, small + 6).lineWidth(0.9).strokeColor(col).stroke();
    text(c, chip.toUpperCase(), cx, y0 + (size - small) / 2, cw, { font: c.f.bold, size: small, color: col, align: "center" });
  }
  const y = text(c, label.toUpperCase(), c.x + c.w * 0.2, y0, c.w * 0.6, { font: c.f.bold, size, color: s.style?.color ?? c.d.colors.text, align });
  c.y = y + 6;
}

function meta(c: Ctx, s: Section) {
  const o = s.options as { layout?: "grid" | "stacked" | "box"; fields?: { key: string; show: boolean }[] };
  let rows = c.v.meta.filter((m) => m.value);
  if (o.fields?.length) {
    const order = new Map(o.fields.map((f, i) => [f.key, i]));
    rows = rows.filter((m) => o.fields!.find((f) => f.key === m.key)?.show !== false).sort((a, b) => (order.get(a.key) ?? 99) - (order.get(b.key) ?? 99));
  }
  if (!rows.length) return;
  const size = fs(c, s);
  if (o.layout === "stacked") {
    const w = Math.min(260, c.w * 0.55);
    const x = s.style?.align === "left" ? c.x : c.x + c.w - w;
    for (const m of rows) {
      const h = Math.max(heightOf(c, m.value, w * 0.55, c.f.bold, size), size + 2);
      ensure(c, h + 2);
      text(c, m.label, x, c.y, w * 0.45, { size, color: c.d.colors.muted });
      text(c, m.value, x + w * 0.45, c.y, w * 0.55, { font: c.f.bold, size, align: "right" });
      c.y += h + 2;
    }
    return;
  }
  // Fewer details than columns share the width, so a single long value does not wrap in a narrow cell.
  const cols = Math.min(c.w > 420 ? 4 : 3, rows.length);
  const cw = c.w / cols;
  const box = o.layout === "box" || c.d.table.style === "boxed";
  for (let i = 0; i < rows.length; i += cols) {
    const slice = rows.slice(i, i + cols);
    // A long value (a subject, say) wraps: the row grows to hold it instead of spilling out of the box.
    const rowH = Math.max(size * 2.6 + 6, ...slice.map((m) => heightOf(c, m.value, cw - 10, c.f.bold, size) + size + 11));
    ensure(c, rowH);
    if (box) c.doc.rect(c.x, c.y, c.w, rowH).lineWidth(0.6).strokeColor(c.d.colors.border).stroke();
    slice.forEach((m, j) => {
      const x = c.x + j * cw + 6;
      text(c, m.label.toUpperCase(), x, c.y + 4, cw - 10, { size: size * 0.78, color: c.d.colors.muted });
      text(c, m.value, x, c.y + 5 + size, cw - 10, { font: c.f.bold, size });
      if (box && j) c.doc.moveTo(c.x + j * cw, c.y).lineTo(c.x + j * cw, c.y + rowH).lineWidth(0.5).strokeColor(c.d.colors.border).stroke();
    });
    c.y += rowH + (box ? 0 : 2);
  }
  if (!box) hline(c, c.y, c.d.colors.border);
  c.y += 2;
}

function partyBlock(c: Ctx, p: { title: string; name: string; lines: string[] }, x: number, y: number, w: number, size: number) {
  let yy = text(c, p.title.toUpperCase(), x, y, w, { font: c.f.bold, size: size * 0.8, color: c.d.colors.accent === "#111827" ? c.d.colors.muted : c.d.colors.primary });
  yy = text(c, p.name, x, yy + 2, w, { font: c.f.bold, size: size * 1.1 });
  yy = text(c, p.lines.filter(Boolean).join("\n"), x, yy + 1, w, { size, color: c.d.colors.text });
  return yy;
}

function parties(c: Ctx, s: Section) {
  const o = s.options as { showServiceLocation?: boolean; billToLabel?: string };
  const size = fs(c, s);
  const blocks: { title: string; name: string; lines: string[] }[] = [];
  if (c.v.billTo) blocks.push({ ...c.v.billTo, title: o.billToLabel || c.v.billTo.title });
  if (o.showServiceLocation !== false && c.v.serviceLocation) blocks.push(c.v.serviceLocation);
  if (!blocks.length) return;
  const gap = 14;
  const w = (c.w - gap * (blocks.length - 1)) / Math.max(blocks.length, 2);
  const est = Math.max(...blocks.map((b) => heightOf(c, [b.name, ...b.lines].join("\n"), w - 16, c.f.regular, size) + size * 2.2)) + 12;
  ensure(c, est);
  const top = c.y;
  let maxY = top;
  if (c.formal) {
    // Outlined boxes with a grey heading strip.
    const head = size * 0.8 + 8;
    const bodyH = Math.max(...blocks.map((b) => heightOf(c, [b.name, ...b.lines.filter(Boolean)].join("\n"), w - 16, c.f.regular, size) + size * 0.3)) + 12;
    blocks.forEach((b, i) => {
      const x = c.x + i * (w + gap);
      c.doc.rect(x, top, w, head).fill(c.d.colors.tableHeaderBg);
      c.doc.rect(x, top, w, head + bodyH).lineWidth(0.6).strokeColor(c.d.colors.border).stroke();
      text(c, b.title.toUpperCase(), x + 8, top + 4, w - 16, { font: c.f.bold, size: size * 0.8, color: c.d.colors.text });
      let yy = text(c, b.name, x + 8, top + head + 5, w - 16, { font: c.f.bold, size: size * 1.05 });
      yy = text(c, b.lines.filter(Boolean).join("\n"), x + 8, yy + 1, w - 16, { size, color: c.d.colors.text });
      maxY = Math.max(maxY, yy);
    });
    c.y = Math.max(maxY + 6, top + head + bodyH);
    return;
  }
  blocks.forEach((b, i) => {
    const x = c.x + i * (w + gap);
    if (c.d.table.style !== "minimal") c.doc.roundedRect(x, top, w, est, 3).fill(c.d.colors.stripe);
    maxY = Math.max(maxY, partyBlock(c, b, x + 8, top + 7, w - 16, size));
  });
  c.y = Math.max(maxY + 6, top + est);
}

type Col = Design["table"]["columns"][number];
function itemCell(c: Ctx, col: Col, it: DocView["items"][number], idx: number, wo: boolean): string {
  switch (col.key) {
    case "index":
      return String(idx + 1);
    case "item":
      return it.name;
    case "hsnSac":
      return it.hsnSac;
    case "quantity":
      return wo && it.actualQuantity != null ? String(it.actualQuantity) : String(it.quantity);
    case "unit":
      return it.unit;
    case "rate":
      return it.rate;
    case "discount":
      return it.discount;
    case "taxable":
      return it.taxable;
    case "taxRate":
      return it.taxRate;
    case "tax":
      return it.tax;
    case "total":
      // With a taxable column beside it, "Amount" would only repeat it: show the line with its GST.
      return c.d.table.columns.some((k) => k.key === "taxable" && k.show) && c.v.taxMode !== "none" ? it.withTax ?? it.total : it.total;
  }
}

function items(c: Ctx, s: Section) {
  const o = s.options as { workOrder?: boolean };
  // An SAC/HSN column with nothing in it only looks unfinished on a formal document: leave it out.
  const anyHsn = c.v.items.some((it) => !!it.hsnSac?.trim());
  const cols = c.d.table.columns.filter((col) => col.show && (c.v.taxMode !== "none" || !["taxRate", "tax"].includes(col.key)) && ((c.v.showHsn && anyHsn) || col.key !== "hsnSac"));
  if (!cols.length || !c.v.items.length) return;
  const size = fs(c, s);
  const total = cols.reduce((a, col) => a + col.width, 0);
  const widths = cols.map((col) => (col.width / total) * c.w);
  const numeric = new Set(["quantity", "rate", "discount", "taxable", "taxRate", "tax", "total", "index"]);
  const style = c.d.table.style;
  const pad = 4;

  const drawHead = () => {
    const h = size + pad * 2 + 2;
    ensure(c, h + size * 3);
    if (style === "minimal") {
      hline(c, c.y + h, c.d.colors.text, 0.8);
    } else {
      c.doc.rect(c.x, c.y, c.w, h).fill(c.d.colors.tableHeaderBg);
      if (style === "boxed" || c.d.colors.tableHeaderBg.toUpperCase() === "#FFFFFF") c.doc.rect(c.x, c.y, c.w, h).lineWidth(0.6).strokeColor(c.d.colors.border).stroke();
    }
    let x = c.x;
    cols.forEach((col, i) => {
      const lbl = col.key === "total" && col.label === "Amount" && cols.some((k) => k.key === "taxable") && c.v.taxMode !== "none" ? "Total" : col.label;
      text(c, lbl, x + pad, c.y + pad + 1, widths[i] - pad * 2, { font: c.f.bold, size: size * 0.92, color: style === "minimal" ? c.d.colors.text : c.d.colors.tableHeaderText, align: numeric.has(col.key) && col.key !== "index" ? "right" : "left" });
      x += widths[i];
    });
    c.y += h;
  };

  drawHead();
  c.v.items.forEach((it, idx) => {
    const desc = c.d.table.showDescription && it.description ? it.description : "";
    const note = it.note ?? "";
    const itemIdx = cols.findIndex((col) => col.key === "item");
    const itemW = itemIdx >= 0 ? widths[itemIdx] - pad * 2 : 100;
    const cellH = cols.map((col, i) => {
      if (col.key === "item") return heightOf(c, it.name, itemW, c.f.bold, size) + (desc ? heightOf(c, desc, itemW, c.f.regular, size * 0.88) + 1 : 0) + (note ? heightOf(c, note, itemW, c.f.italic, size * 0.85) + 1 : 0);
      return heightOf(c, itemCell(c, col, it, idx, !!o.workOrder), widths[i] - pad * 2, c.f.regular, size);
    });
    const h = Math.max(...cellH) + pad * 2;
    if (c.y + h > c.bottom) {
      newPage(c);
      drawHead();
    }
    if (style === "striped" && idx % 2 === 1) c.doc.rect(c.x, c.y, c.w, h).fill(c.d.colors.stripe);
    let x = c.x;
    cols.forEach((col, i) => {
      const cw = widths[i] - pad * 2;
      if (col.key === "item") {
        let yy = text(c, it.name, x + pad, c.y + pad, cw, { font: c.f.bold, size });
        if (desc) yy = text(c, desc, x + pad, yy + 1, cw, { size: size * 0.88, color: c.d.colors.muted });
        if (note) text(c, note, x + pad, yy + 1, cw, { font: c.f.italic, size: size * 0.85, color: c.d.colors.accent === "#111827" ? c.d.colors.muted : c.d.colors.accent });
      } else {
        text(c, itemCell(c, col, it, idx, !!o.workOrder), x + pad, c.y + pad, cw, { size, align: numeric.has(col.key) && col.key !== "index" ? "right" : "left", font: col.key === "total" ? c.f.bold : c.f.regular });
      }
      if (style === "boxed") c.doc.rect(x, c.y, widths[i], h).lineWidth(0.5).strokeColor(c.d.colors.border).stroke();
      x += widths[i];
    });
    c.y += h;
    if (style === "lined" || style === "minimal") hline(c, c.y, c.d.colors.border, 0.5);
  });
  c.y += 2;
}

function rowsBlock(c: Ctx, s: Section, rows: { label: string; value: string; strong?: boolean }[], widthPct = 0.46) {
  if (!rows.length) return;
  const size = fs(c, s);
  const w = Math.max(200, c.w * widthPct);
  const x = s.style?.align === "left" ? c.x : c.x + c.w - w;
  if (c.formal) {
    // A small boxed table: every row ruled, the total in bold on grey between double rules.
    for (const r of rows) {
      const f = r.strong ? c.f.bold : c.f.regular;
      const sz = r.strong ? size * 1.05 : size;
      // A long label ("Advance on acceptance (50%)") wraps inside its cell and the row grows to hold it.
      const lh = Math.max(heightOf(c, r.label, w * 0.55 - 10, f, sz), heightOf(c, r.value, w * 0.45 - 10, f, sz));
      const h = lh + (r.strong ? 10 : 8);
      ensure(c, h);
      if (r.strong) c.doc.rect(x, c.y, w, h).fill(c.d.colors.tableHeaderBg);
      c.doc.rect(x, c.y, w, h).lineWidth(0.5).strokeColor(c.d.colors.border).stroke();
      c.doc.moveTo(x + w * 0.55, c.y).lineTo(x + w * 0.55, c.y + h).lineWidth(0.5).strokeColor(c.d.colors.border).stroke();
      text(c, r.label, x + 6, c.y + (h - lh) / 2, w * 0.55 - 10, { font: f, size: sz, color: r.strong ? c.d.colors.text : c.d.colors.muted });
      text(c, r.value, x + w * 0.55 + 4, c.y + (h - lh) / 2, w * 0.45 - 10, { font: f, size: sz, align: "right" });
      if (r.strong) hline(c, c.y + h + 1.5, c.d.colors.text, 0.5, x, x + w);
      c.y += h + (r.strong ? 2 : 0);
    }
    return;
  }
  for (const r of rows) {
    const h = size + 8;
    ensure(c, h);
    if (r.strong) {
      c.doc.rect(x, c.y, w, h + 2).fill(c.d.colors.primary);
      text(c, r.label, x + 6, c.y + 4, w * 0.55, { font: c.f.bold, size: size * 1.05, color: "#FFFFFF" });
      text(c, r.value, x + w * 0.45, c.y + 4, w * 0.55 - 6, { font: c.f.bold, size: size * 1.05, color: "#FFFFFF", align: "right" });
      c.y += h + 2;
    } else {
      text(c, r.label, x + 6, c.y + 4, w * 0.6, { size, color: c.d.colors.muted });
      text(c, r.value, x + w * 0.4, c.y + 4, w * 0.6 - 6, { size, align: "right" });
      c.y += h;
      hline(c, c.y, c.d.colors.border, 0.4, x, x + w);
    }
  }
}

function totals(c: Ctx, s: Section) {
  rowsBlock(c, s, c.v.totals);
}

function amountWords(c: Ctx, s: Section) {
  if (!c.v.words) return;
  const size = fs(c, s, 0.95);
  const str = `Amount in words: ${c.v.words}`;
  ensure(c, heightOf(c, str, c.w, c.f.italic, size) + 4);
  c.y = text(c, str, c.x, c.y, c.w, { font: c.f.italic, size, color: c.d.colors.text, align: s.style?.align ?? "left" }) + 2;
}

function simpleTable(c: Ctx, s: Section, head: string[], rows: string[][], weights: number[], rightFrom = 1, bold?: (i: number) => boolean) {
  const size = fs(c, s, 0.95);
  const total = weights.reduce((a, b) => a + b, 0);
  const widths = weights.map((w) => (w / total) * c.w);
  const pad = 4;
  const drawRow = (vals: string[], isHead: boolean, i: number) => {
    const h = Math.max(...vals.map((v, j) => heightOf(c, v, widths[j] - pad * 2, isHead ? c.f.bold : c.f.regular, size))) + pad * 2;
    if (c.y + h > c.bottom) {
      newPage(c);
      if (!isHead) drawRow(head, true, -1);
    }
    if (isHead && c.d.table.style !== "minimal") c.doc.rect(c.x, c.y, c.w, h).fill(c.d.colors.tableHeaderBg);
    else if (!isHead && c.d.table.style === "striped" && i % 2) c.doc.rect(c.x, c.y, c.w, h).fill(c.d.colors.stripe);
    let x = c.x;
    vals.forEach((v, j) => {
      text(c, v, x + pad, c.y + pad, widths[j] - pad * 2, {
        font: isHead || bold?.(i) ? c.f.bold : c.f.regular,
        size,
        color: isHead && c.d.table.style !== "minimal" ? c.d.colors.tableHeaderText : c.d.colors.text,
        align: j >= rightFrom ? "right" : "left",
      });
      if (c.d.table.style === "boxed") c.doc.rect(x, c.y, widths[j], h).lineWidth(0.5).strokeColor(c.d.colors.border).stroke();
      x += widths[j];
    });
    c.y += h;
    if (c.d.table.style === "lined" || c.d.table.style === "minimal") hline(c, c.y, c.d.colors.border, 0.4);
  };
  ensure(c, size * 5);
  drawRow(head, true, -1);
  rows.forEach((r, i) => drawRow(r, false, i));
  c.y += 2;
}

function caption(c: Ctx, s: Section, t?: string) {
  if (!t) return;
  ensure(c, fs(c, s) * 3);
  c.y = text(c, t, c.x, c.y, c.w, { font: c.f.bold, size: fs(c, s), color: s.style?.color ?? c.d.colors.primary }) + 3;
}

function taxSummary(c: Ctx, s: Section) {
  if (c.v.taxMode === "none" || !c.v.taxSummary.length) return;
  caption(c, s, (s.options.title as string) || "GST summary");
  const inter = c.v.taxMode === "inter";
  const head = inter ? ["GST rate", "Taxable value", "IGST", "Total tax"] : ["GST rate", "Taxable value", "CGST", "SGST", "Total tax"];
  const rows = c.v.taxSummary.map((t) => (inter ? [t.rate, t.taxable, t.igst, t.total] : [t.rate, t.taxable, t.cgst, t.sgst, t.total]));
  simpleTable(c, s, head, rows, inter ? [1, 1.4, 1.2, 1.2] : [1, 1.4, 1.1, 1.1, 1.2]);
}

function paymentSummary(c: Ctx, s: Section) {
  if (!c.v.paymentSummary.length) return;
  // Heading and rows stay on one page.
  ensure(c, c.v.paymentSummary.length * (fs(c, s) + 10) + (s.options.title ? fs(c, s) * 2 + 6 : 0));
  caption(c, s, s.options.title as string);
  rowsBlock(c, s, c.v.paymentSummary);
}

function receiptDetails(c: Ctx, s: Section) {
  const r = c.v.receipt;
  if (!r) return;
  const size = fs(c, s);
  const detail = [`Paid by ${r.method}`, r.reference && `Ref: ${r.reference}`, `On ${r.date}`].filter(Boolean).join("\n");
  // Tall enough for the amount on the left and the three lines on the right.
  const h = Math.max(size * 4.4, heightOf(c, detail, c.w / 2 - 12, c.f.regular, size) + 20);
  ensure(c, h + 10);
  if (c.formal) c.doc.rect(c.x, c.y, c.w, h).lineWidth(0.8).strokeColor(c.d.colors.border).stroke();
  else c.doc.roundedRect(c.x, c.y, c.w, h, 4).fill(c.d.colors.stripe);
  text(c, "AMOUNT RECEIVED", c.x + 12, c.y + 9, c.w / 2, { font: c.f.bold, size: size * 0.85, color: c.d.colors.muted });
  text(c, r.amount, c.x + 12, c.y + 9 + size * 1.2, c.w / 2, { font: c.f.bold, size: size * 2, color: c.d.colors.primary });
  text(c, detail, c.x + c.w / 2, c.y + 9, c.w / 2 - 12, { size, align: "right" });
  c.y += h + 10;
  if (r.allocations.length) {
    caption(c, s, "Applied to");
    simpleTable(c, s, ["Invoice", "Invoice date", "Amount applied"], r.allocations.map((a) => [a.invoice, a.date, a.amount]), [1.4, 1, 1.2]);
  }
  if (r.unapplied) rowsBlock(c, s, [{ label: "Kept as advance / credit", value: r.unapplied }]);
}

function statementTable(c: Ctx, s: Section) {
  const st = c.v.statement;
  if (!st) return;
  simpleTable(c, s, ["Date", "Document", "Particulars", "Debit", "Credit", "Balance"], st.rows.map((r) => [r.date, r.doc, r.text, r.debit, r.credit, r.balance]), [1, 1.3, 2.4, 1.1, 1.1, 1.2], 3, (i) => st.rows[i]?.bold === true);
}

function reportTable(c: Ctx, s: Section) {
  const t = c.v.report;
  if (!t) return;
  if (t.summary.length) rowsBlock(c, s, t.summary, 0.5);
  c.y += 6;
  simpleTable(c, s, t.columns.map((col) => col.label), t.rows.map((r) => t.columns.map((col) => String(r[col.key] ?? ""))), t.columns.map((col) => col.width ?? 10), t.columns.findIndex((col) => col.numeric) >= 0 ? t.columns.findIndex((col) => col.numeric) : t.columns.length);
}

function bank(c: Ctx, s: Section) {
  const b = c.v.bank;
  if (!b.length) return;
  caption(c, s, s.options.title as string);
  const size = fs(c, s);
  for (const [k, v] of b) {
    ensure(c, size + 4);
    text(c, k, c.x, c.y, 110, { size, color: c.d.colors.muted });
    c.y = Math.max(c.y + size + 3, text(c, v, c.x + 110, c.y, c.w - 110, { font: c.f.bold, size }) + 1);
  }
}

function qr(c: Ctx, s: Section) {
  if (!c.qr) return;
  const size = Number(s.options.size) || 84;
  ensure(c, size + 6);
  const align = s.style?.align ?? "left";
  const x = align === "right" ? c.x + c.w - size : align === "center" ? c.x + (c.w - size) / 2 : c.x;
  c.doc.image(c.qr, x, c.y, { width: size });
  const label = (s.options.label as string) || "";
  if (label) {
    const lx = align === "right" ? c.x : x + size + 8;
    text(c, label, lx, c.y + size / 2 - c.base, align === "right" ? c.w - size - 8 : c.w - size - 8, { size: fs(c, s, 0.9), color: c.d.colors.muted, align: align === "right" ? "right" : "left" });
  }
  c.y += size + 4;
}

function paragraph(c: Ctx, s: Section, body: string, ttl?: string) {
  if (!body.trim()) return;
  const size = fs(c, s, 0.95);
  const lines = pdfText(body).split("\n");
  // Keep a block that fits on one page together, so a heading is never left alone at the foot of a page.
  const whole = lines.reduce((h, l) => h + heightOf(c, l || " ", c.w, c.f.regular, size), ttl ? fs(c, s) + 6 : 0);
  if (whole < (c.bottom - c.d.page.margins.top) * 0.6) ensure(c, whole);
  caption(c, s, ttl);
  for (const line of lines) {
    const h = heightOf(c, line || " ", c.w, c.f.regular, size);
    ensure(c, h);
    c.y = text(c, line || " ", c.x, c.y, c.w, { size, color: s.style?.color ?? c.d.colors.text, align: s.style?.align ?? "left" });
  }
  c.y += 2;
}

function signature(c: Ctx, s: Section) {
  const o = s.options as { label?: string; second?: string; showImage?: boolean; showStamp?: boolean };
  const size = fs(c, s);
  ensure(c, size * 2 + 74);
  const w = Math.min(230, c.w / 2.2);
  const x = c.x + c.w - w;
  text(c, `For ${c.v.company.name}`, x, c.y, w, { font: c.f.bold, size, align: "center" });
  const top = c.y + size + 4;
  const stamp = o.showStamp !== false ? c.images.stamp : null;
  const sig = o.showImage !== false ? c.images.signature : null;
  // Side by side above the line: the stamp on the left, the signature beside it (centred when alone).
  if (stamp) {
    try {
      c.doc.opacity(0.9).image(stamp, sig ? x + 12 : x + w / 2 - 29, top, { fit: [58, 58] }).opacity(1);
    } catch {
      c.doc.opacity(1);
    }
  }
  if (sig) {
    try {
      const sx = stamp ? x + 78 : x + (w - 120) / 2;
      c.doc.image(sig, sx, top + 10, { fit: [stamp ? w - 88 : 120, 44], align: "center", valign: "bottom" });
    } catch {
      /* skip */
    }
  }
  const lineY = top + 62;
  hline(c, lineY, c.d.colors.text, 0.6, x + 10, x + w - 10);
  // Older designs put "Customer signature" in `label`: the right-hand line is always the company's.
  const own = o.label && !/customer/i.test(o.label) ? o.label : c.v.company.signatureLabel || "Authorised signatory";
  const other = o.second ? (/signatory/i.test(o.second) ? "Customer signature" : o.second) : /customer/i.test(o.label ?? "") ? o.label : "";
  text(c, own, x, lineY + 3, w, { size: size * 0.9, color: c.d.colors.muted, align: "center" });
  if (other) {
    hline(c, lineY, c.d.colors.text, 0.6, c.x + 10, c.x + w - 10);
    text(c, other, c.x, lineY + 3, w, { size: size * 0.9, color: c.d.colors.muted, align: "center" });
  }
  c.y = lineY + size + 8;
}

function divider(c: Ctx, s: Section) {
  const t = Number(s.options.thickness) || 0.8;
  ensure(c, t + 4);
  hline(c, c.y + 2, s.style?.color ?? c.d.colors.border, t);
  c.y += t + 4;
}

const DRAW: Partial<Record<Section["type"], (c: Ctx, s: Section) => void>> = {
  header,
  title,
  meta,
  parties,
  items,
  totals,
  amount_words: amountWords,
  tax_summary: taxSummary,
  payment_summary: paymentSummary,
  receipt_details: receiptDetails,
  statement_table: statementTable,
  report_table: reportTable,
  bank,
  qr,
  notes: (c, s) => paragraph(c, s, c.v.notes, s.options.title as string),
  terms: (c, s) => paragraph(c, s, [c.v.paymentTerms && `Payment terms: ${c.v.paymentTerms}`, c.v.terms].filter(Boolean).join("\n"), s.options.title as string),
  signature,
  custom_text: (c, s) => paragraph(c, s, fillVars(String(s.options.text ?? ""), c.v.vars), s.options.title ? fillVars(String(s.options.title), c.v.vars) : undefined),
  divider,
  spacer: (c, s) => {
    c.y += Math.min(200, Number(s.options.height) || 12);
  },
};

/* ---------------- section box: padding, background, border, bold ---------------- */

/** True when a section uses any of the "Text and spacing" box settings. The built-in designs set none of them. */
const hasBox = (s: Section) => !!(s.style?.padding || s.style?.background || s.style?.border || s.style?.bold);

/** Draws a section inside its box: the padding insets the content, the background and border are painted
    behind it (on every page it runs over), and Bold prints its regular text in the bold face.
    PDF has no "send to back", so the section is first laid out on a scratch document to learn its height. */
function drawBoxed(c: Ctx, s: Section, draw: (c: Ctx, s: Section) => void, scratch: () => Doc) {
  const st = s.style ?? {};
  // A background or border with no padding set keeps 4 points between the edge and the text.
  const pad = st.padding ?? (st.background || st.border ? 4 : 0);
  const outer = { x: c.x, w: c.w, bottom: c.bottom, f: c.f };
  const inset = (k: Ctx) => {
    k.x = outer.x + pad;
    k.w = outer.w - pad * 2;
    k.bottom = outer.bottom - pad;
    if (st.bold) k.f = { ...outer.f, regular: outer.f.bold };
  };
  const measure = (y: number) => {
    const m: Ctx = { ...c, doc: scratch(), y: y + pad };
    inset(m);
    let pages = 0;
    m.onNewPage = () => {
      pages++;
      m.y += pad;
    };
    draw(m, s);
    return { pages, end: m.y + pad, empty: pages === 0 && m.y === y + pad };
  };
  let r = measure(c.y);
  if (r.empty) return; // nothing to print: no empty box either
  if (r.pages > 0) {
    // Keep a box that fits on one page together rather than splitting it.
    const fresh = measure(c.d.page.margins.top);
    if (fresh.pages === 0) {
      newPage(c);
      r = fresh;
    }
  }
  let page = 0;
  const paint = (top: number) => {
    const bottom = page === r.pages ? r.end : outer.bottom;
    if (bottom <= top) return;
    if (st.background) c.doc.rect(outer.x, top, outer.w, bottom - top).fill(st.background);
    if (st.border) c.doc.rect(outer.x, top, outer.w, bottom - top).lineWidth(0.6).strokeColor(c.d.colors.border).stroke();
  };
  paint(c.y);
  c.y += pad;
  inset(c);
  c.onNewPage = () => {
    page++;
    paint(c.y);
    c.y += pad;
  };
  try {
    draw(c, s);
  } finally {
    c.onNewPage = undefined;
    Object.assign(c, outer);
  }
  c.y += pad;
}

/* ---------------- the document ---------------- */

export async function renderPdf(design: Design, view: DocView): Promise<Buffer> {
  const [logo, sig, stamp] = await Promise.all([fetchImage(design.logo.url || view.company.logoUrl), fetchImage(view.company.signatureUrl), fetchImage(view.company.stampUrl)]);
  let qrBuf: Buffer | null = null;
  const qrSection = design.sections.find((s) => s.type === "qr" && s.enabled);
  const payload = qrSection ? (qrSection.options.kind === "link" ? view.qr.link : view.qr.upi) : null;
  if (payload) {
    try {
      qrBuf = await QRCode.toBuffer(payload, { type: "png", margin: 1, width: 240, errorCorrectionLevel: "M" });
    } catch {
      qrBuf = null;
    }
  }

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: design.page.size,
      layout: design.page.orientation,
      margins: { top: 0, bottom: 0, left: 0, right: 0 },
      bufferPages: true,
      info: { Title: pdfText(`${view.title} ${view.number}`.trim()), Author: pdfText(view.company.name), Creator: "ChefoTrack" },
    });
    const chunks: Buffer[] = [];
    doc.on("data", (b: Buffer) => chunks.push(b));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    const paint = () => {
      if (design.colors.pageBg.toUpperCase() !== "#FFFFFF") doc.rect(0, 0, doc.page.width, doc.page.height).fill(design.colors.pageBg);
    };
    paint();
    doc.on("pageAdded", paint);

    const m = design.page.margins;
    const footer = design.sections.find((s) => s.type === "footer" && s.enabled);
    const reserve = (footer ? design.baseSize + 8 : 0) + (design.pageNumbers.show ? design.baseSize + 4 : 0);
    const c: Ctx = {
      doc,
      d: design,
      v: view,
      x: m.left,
      w: doc.page.width - m.left - m.right,
      y: m.top,
      // The footer and page number print inside the bottom margin; content stops above them.
      bottom: doc.page.height - Math.max(m.bottom, reserve + 14),
      f: FONTS[design.font],
      base: design.baseSize,
      images: { logo, signature: sig, stamp },
      qr: qrBuf,
      formal: design.sections.some((s) => s.type === "header" && s.enabled && (s.options as { variant?: string }).variant === "formal"),
    };
    let scratchDoc: Doc | null = null;
    const scratch = () => {
      if (!scratchDoc) {
        scratchDoc = new PDFDocument({ size: design.page.size, layout: design.page.orientation, margins: { top: 0, bottom: 0, left: 0, right: 0 } });
        scratchDoc.on("data", () => undefined);
      }
      return scratchDoc;
    };
    try {
      for (const s of design.sections) {
        if (!s.enabled || s.type === "footer") continue;
        if (s.style?.marginTop) c.y += s.style.marginTop;
        const draw = DRAW[s.type];
        if (!draw) continue;
        if (hasBox(s)) drawBoxed(c, s, draw, scratch);
        else draw(c, s);
      }
      (scratchDoc as Doc | null)?.end();
      // Footer, page numbers and the DRAFT / CANCELLED mark on every page.
      const range = doc.bufferedPageRange();
      for (let i = range.start; i < range.start + range.count; i++) {
        doc.switchToPage(i);
        const H = doc.page.height;
        if (view.watermark && design.watermark.show) {
          doc.save();
          doc.opacity(0.08).font(c.f.bold).fontSize(90).fillColor(view.statusColor ?? "#888888");
          doc.rotate(-35, { origin: [doc.page.width / 2, H / 2] });
          doc.text(pdfText(design.watermark.text || view.watermark), 0, H / 2 - 50, { width: doc.page.width, align: "center", lineBreak: false });
          doc.restore();
          doc.opacity(1);
        }
        let fy = H - m.bottom + 4;
        if (footer) {
          hline(c, fy - 4, design.colors.border, 0.4);
          doc.font(c.f.regular).fontSize(design.baseSize * 0.85).fillColor(design.colors.muted);
          doc.text(pdfText(fillVars(String(footer.options.text ?? ""), view.vars)), m.left, fy, { width: c.w, align: footer.style?.align ?? "center", lineBreak: false, height: design.baseSize * 1.2 });
          fy += design.baseSize + 3;
        }
        if (design.pageNumbers.show) {
          doc.font(c.f.regular).fontSize(design.baseSize * 0.8).fillColor(design.colors.muted);
          const label = design.pageNumbers.text.replace("{page}", String(i - range.start + 1)).replace("{pages}", String(range.count));
          doc.text(pdfText(label), m.left, fy, { width: c.w, align: design.pageNumbers.align, lineBreak: false });
        }
        // "Made with ChefoTrack", linked to the website, on the side away from the page number.
        madeWithChefoTrack(doc, m.left, Math.min(fy + 0.5, H - 12), { width: c.w, align: design.pageNumbers.show && design.pageNumbers.align === "left" ? "right" : "left" });
      }
      doc.end();
    } catch (e) {
      reject(e);
    }
  });
}
