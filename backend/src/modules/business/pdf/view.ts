import { DateTime } from "luxon";
import type { Types } from "mongoose";
import { BizInvoice, BizPayment, Company, Customer, CreditNote, DocTemplate, Quotation, User, WorkOrder, type BizSettingsDoc, type DocType } from "../../../models";
import { env } from "../../../config/env";
import { notFound } from "../../../utils/errors";
import { amountInWords, formatAmount, money, percent, stateName } from "../money";
import { bizSettings, displayStatus, today, unallocated } from "../service";
import { designSchema, docTitle, presetDesign, type Design } from "./design";
import { renderPdf } from "./render";

/* A document as the PDF renderer sees it: plain strings, already formatted.
   Built from a quotation, invoice, payment, work order, credit note, a
   customer statement or a report, or from sample data for the designer. */

export interface DocView {
  docType: DocType;
  title: string;
  number: string;
  statusLabel: string;
  statusColor?: string;
  watermark: string;
  company: {
    name: string;
    addressLines: string[];
    gstin: string;
    pan: string;
    phone: string;
    email: string;
    website: string;
    logoUrl: string | null;
    signatureUrl: string | null;
    stampUrl: string | null;
    signatureLabel: string;
  };
  meta: { key: string; label: string; value: string }[];
  billTo: { title: string; name: string; lines: string[] } | null;
  serviceLocation: { title: string; name: string; lines: string[] } | null;
  taxMode: "intra" | "inter" | "none";
  showHsn: boolean;
  items: {
    name: string;
    description: string;
    note?: string;
    hsnSac: string;
    quantity: number;
    actualQuantity?: number | null;
    unit: string;
    rate: string;
    discount: string;
    taxable: string;
    taxRate: string;
    tax: string;
    total: string;
    /** The line including its GST. */
    withTax?: string;
  }[];
  totals: { label: string; value: string; strong?: boolean }[];
  words: string;
  taxSummary: { rate: string; taxable: string; cgst: string; sgst: string; igst: string; total: string }[];
  paymentSummary: { label: string; value: string; strong?: boolean }[];
  receipt?: { amount: string; method: string; reference: string; date: string; allocations: { invoice: string; date: string; amount: string }[]; unapplied: string };
  statement?: { rows: { date: string; doc: string; text: string; debit: string; credit: string; balance: string; bold?: boolean }[] };
  report?: { columns: { key: string; label: string; width?: number; numeric?: boolean }[]; rows: Record<string, unknown>[]; summary: { label: string; value: string; strong?: boolean }[] };
  bank: [string, string][];
  qr: { upi: string | null; link: string | null };
  notes: string;
  terms: string;
  paymentTerms: string;
  vars: Record<string, string>;
}

const STATUS_COLORS: Record<string, string> = {
  draft: "#6B7280",
  sent: "#1F5FAF",
  viewed: "#0E7490",
  approved: "#15803D",
  rejected: "#B91C1C",
  expired: "#92400E",
  revised: "#6B7280",
  cancelled: "#B91C1C",
  issued: "#1F5FAF",
  partially_paid: "#B45309",
  paid: "#15803D",
  overdue: "#B91C1C",
  credited: "#6B21A8",
  pending: "#B45309",
  confirmed: "#15803D",
  failed: "#B91C1C",
  reversed: "#B91C1C",
  refunded: "#6B21A8",
  scheduled: "#1F5FAF",
  in_progress: "#0E7490",
  on_hold: "#B45309",
  completed: "#15803D",
};
const label = (s: string) => s.replace(/_/g, " ").toUpperCase();

export function fmtDay(day: string | null | undefined, fmt: string) {
  if (!day) return "";
  const d = DateTime.fromISO(day);
  return d.isValid ? d.toFormat(fmt) : day;
}

type AddressLike = { line?: string | null; city?: string | null; state?: string | null; stateCode?: string | null; pin?: string | null; country?: string | null } | null | undefined;
export function addressLines(a: AddressLike): string[] {
  if (!a) return [];
  const cityLine = [a.city, [a.state || stateName(a.stateCode), a.pin].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  return [a.line ?? "", cityLine, a.country && a.country !== "India" ? a.country : ""].filter((x) => !!x && x.trim().length > 0) as string[];
}

/* ---------------- company ---------------- */

async function companyBlock(companyId: Types.ObjectId, st: BizSettingsDoc) {
  const co = await Company.findById(companyId).lean();
  const addr = st.address?.line || st.address?.city ? st.address : { ...co?.address, stateCode: st.stateCode };
  return {
    name: st.legalName || co?.name || "",
    addressLines: addressLines(addr as AddressLike),
    gstin: st.tax?.regime === "gst" ? st.gstin ?? "" : "",
    pan: st.pan ?? "",
    phone: st.phone || co?.phone || "",
    email: st.email || co?.email || "",
    website: st.website ?? "",
    logoUrl: co?.logoUrl ?? null,
    signatureUrl: st.signature?.imageUrl ?? null,
    stampUrl: st.signature?.stampUrl ?? null,
    signatureLabel: st.signature?.label || "Authorised signatory",
  };
}

function bankRows(st: BizSettingsDoc): [string, string][] {
  const b = st.bank ?? ({} as BizSettingsDoc["bank"]);
  return (
    [
      ["Account name", b?.accountName],
      ["Account number", b?.accountNumber],
      ["IFSC", b?.ifsc],
      ["Bank", [b?.bankName, b?.branch].filter(Boolean).join(", ")],
      ["UPI ID", b?.upiId],
    ] as [string, string | undefined][]
  ).filter(([, v]) => !!v) as [string, string][];
}

function upiLink(st: BizSettingsDoc, name: string, amount: number, note: string) {
  const upi = st.bank?.upiId;
  if (!upi || st.currency !== "INR") return null;
  const q = new URLSearchParams({ pa: upi, pn: name.slice(0, 40), cu: "INR", tn: note.slice(0, 60) });
  if (amount > 0) q.set("am", (amount / 100).toFixed(2));
  return `upi://pay?${q.toString()}`;
}

/* ---------------- commercial documents ---------------- */

type Commercial = {
  items: { name: string; description?: string | null; hsnSac?: string | null; quantity: number; actualQuantity?: number | null; unit?: string | null; rate: number; discount?: number; docDiscount?: number; taxable?: number; taxRateBp?: number; cgst?: number; sgst?: number; igst?: number; total?: number; source?: string | null; approvalStatus?: string | null; removed?: boolean | null; approval?: unknown }[];
  charges: { label: string; amount: number; taxRateBp?: number; total?: number }[];
  totals: { subtotal?: number; itemDiscount?: number; docDiscount?: number; taxable?: number; chargesTaxable?: number; cgst?: number; sgst?: number; igst?: number; tax?: number; roundOff?: number; grandTotal?: number; taxBreakup?: { rateBp: number; taxable: number; cgst: number; sgst: number; igst: number }[] } | null;
  taxMode: string;
  placeOfSupply?: string | null;
  reverseCharge?: boolean | null;
  customer?: { name?: string | null; contactPerson?: string | null; phone?: string | null; email?: string | null; gstin?: string | null; billingAddress?: AddressLike } | null;
  serviceLocation?: ({ label?: string | null } & NonNullable<AddressLike>) | null;
  notes?: string | null;
  terms?: string | null;
  paymentTerms?: string | null;
};

function commercialParts(doc: Commercial, cur: string, opts: { workOrder?: boolean } = {}) {
  const t = doc.totals ?? {};
  const mode = (doc.taxMode as DocView["taxMode"]) ?? "intra";
  const items: DocView["items"] = doc.items.filter((l) => !(opts.workOrder && l.removed)).map((l) => ({
    name: l.name,
    description: l.description ?? "",
    note:
      [
        opts.workOrder && l.source === "additional" ? (l.approvalStatus === "approved" ? (l.approval ? "Additional work, approved by the customer" : "Additional work") : l.approvalStatus === "rejected" ? "Additional work, declined by the customer" : "Additional work, waiting for the customer's approval") : "",
        opts.workOrder && l.actualQuantity != null && l.actualQuantity !== l.quantity ? `Quoted ${l.quantity}, done ${l.actualQuantity}` : "",
      ]
        .filter(Boolean)
        .join(" · ") || undefined,
    hsnSac: l.hsnSac ?? "",
    quantity: l.quantity,
    actualQuantity: l.actualQuantity ?? null,
    unit: l.unit ?? "",
    rate: formatAmount(l.rate, cur),
    discount: (l.discount ?? 0) + (l.docDiscount ?? 0) ? formatAmount((l.discount ?? 0) + (l.docDiscount ?? 0), cur) : "-",
    taxable: formatAmount(l.taxable ?? 0, cur),
    taxRate: mode === "none" ? "-" : percent(l.taxRateBp ?? 0),
    tax: formatAmount((l.cgst ?? 0) + (l.sgst ?? 0) + (l.igst ?? 0), cur),
    total: formatAmount(l.taxable ?? 0, cur),
    withTax: formatAmount((l.taxable ?? 0) + (l.cgst ?? 0) + (l.sgst ?? 0) + (l.igst ?? 0), cur),
  }));
  const rows: DocView["totals"] = [{ label: "Subtotal", value: money(t.subtotal ?? 0, cur) }];
  const disc = (t.itemDiscount ?? 0) + (t.docDiscount ?? 0);
  if (disc) rows.push({ label: "Discount", value: `- ${money(disc, cur)}` });
  for (const ch of doc.charges) rows.push({ label: ch.label, value: money(ch.amount, cur) });
  if (disc || doc.charges.length) rows.push({ label: "Taxable value", value: money((t.taxable ?? 0) + (t.chargesTaxable ?? 0), cur) });
  if (mode === "intra" && (t.tax ?? 0) > 0) {
    rows.push({ label: "CGST", value: money(t.cgst ?? 0, cur) });
    rows.push({ label: "SGST", value: money(t.sgst ?? 0, cur) });
  } else if (mode === "inter" && (t.tax ?? 0) > 0) rows.push({ label: "IGST", value: money(t.igst ?? 0, cur) });
  if (t.roundOff) rows.push({ label: "Round off", value: `${t.roundOff > 0 ? "+" : "-"} ${money(Math.abs(t.roundOff), cur)}` });
  rows.push({ label: "Grand total", value: money(t.grandTotal ?? 0, cur), strong: true });
  const taxSummary = (t.taxBreakup ?? []).map((b) => ({
    rate: percent(b.rateBp),
    taxable: formatAmount(b.taxable, cur),
    cgst: formatAmount(b.cgst, cur),
    sgst: formatAmount(b.sgst, cur),
    igst: formatAmount(b.igst, cur),
    total: formatAmount(b.cgst + b.sgst + b.igst, cur),
  }));
  const c = doc.customer;
  const billTo = c?.name
    ? {
        title: "Bill to",
        name: c.name,
        lines: [...addressLines(c.billingAddress), c.contactPerson ? `Attn: ${c.contactPerson}` : "", [c.phone, c.email].filter(Boolean).join("  |  "), c.gstin ? `GSTIN: ${c.gstin}` : ""].filter(Boolean),
      }
    : null;
  const loc = doc.serviceLocation;
  const serviceLocation = loc && (loc.line || loc.city || loc.label) ? { title: "Service location", name: loc.label || c?.name || "", lines: addressLines(loc) } : null;
  return { items, totals: rows, taxSummary, billTo, serviceLocation, taxMode: mode };
}

function baseVars(company: DocView["company"], st: BizSettingsDoc, extra: Record<string, string>): Record<string, string> {
  return {
    company_name: company.name,
    company_address: company.addressLines.join(", "),
    company_gstin: company.gstin,
    company_phone: company.phone,
    company_email: company.email,
    company_website: company.website,
    upi_id: st.bank?.upiId ?? "",
    bank_details: bankRows(st)
      .map(([k, v]) => `${k}: ${v}`)
      .join("\n"),
    authorized_signature: company.signatureLabel,
    ...extra,
  };
}

/** The opening of a formal letter: "Dear Mr. A. Mohanty," when there is a contact person, else "Dear Sir/Madam,". */
function letterVars(contact?: string | null, subject?: string | null, preparedBy?: string | null): Record<string, string> {
  // "Mr. Ravi Kumar (Facility Manager)" is greeted as "Dear Mr. Ravi Kumar,".
  const who = (contact ?? "").replace(/\s*\([^)]*\)/g, "").trim();
  const sub = (subject ?? "").trim();
  return {
    greeting: who ? `Dear ${who},` : "Dear Sir/Madam,",
    contact_person: who,
    subject: sub,
    subject_for: sub ? ` for ${sub}` : "",
    prepared_by: (preparedBy ?? "").trim(),
  };
}

function placeLine(code?: string | null) {
  return code ? `${stateName(code) || code} (${code})` : "";
}

/* ---------------- builders, one per document type ---------------- */

export async function quotationView(companyId: Types.ObjectId, id: string | Types.ObjectId): Promise<DocView> {
  const q = await Quotation.findOne({ _id: id, companyId }).lean();
  if (!q) throw notFound("Quotation");
  const st = await bizSettings(companyId);
  const cur = st.currency ?? "INR";
  const company = await companyBlock(companyId, st);
  const p = commercialParts(q as unknown as Commercial, cur);
  const f = st.dateFormat ?? "dd/MM/yyyy";
  const advance = q.advance?.amount ?? 0;
  const link = q.shareToken ? `${env.OWNER_PORTAL_URL.replace(/\/$/, "")}/q/${q.shareToken}` : null;
  const preparedBy = q.createdBy ? ((await User.findById(q.createdBy, { name: 1 }).lean()) as { name?: string } | null)?.name ?? "" : "";
  return {
    docType: "quotation",
    title: docTitle("quotation"),
    number: q.number,
    statusLabel: ["draft", "approved", "rejected", "expired", "cancelled", "revised"].includes(q.status) ? label(q.status) : "",
    statusColor: STATUS_COLORS[q.status],
    watermark: q.status === "draft" ? "DRAFT" : q.status === "cancelled" ? "CANCELLED" : q.status === "revised" ? "SUPERSEDED" : "",
    company,
    meta: [
      { key: "number", label: "Quotation no.", value: q.number },
      { key: "date", label: "Date", value: fmtDay(q.date, f) },
      { key: "validUntil", label: "Valid until", value: fmtDay(q.validUntil, f) },
      { key: "reference", label: "Reference", value: q.reference ?? "" },
      { key: "revision", label: "Revision", value: q.revision > 1 ? `R${q.revision}` : "" },
      { key: "placeOfSupply", label: "Place of supply", value: p.taxMode === "none" ? "" : placeLine(q.placeOfSupply) },
      { key: "subject", label: "Subject", value: q.title ?? "" },
      { key: "preparedBy", label: "Prepared by", value: preparedBy },
    ],
    billTo: p.billTo,
    serviceLocation: p.serviceLocation,
    taxMode: p.taxMode,
    showHsn: st.tax?.showHsnSac !== false,
    items: p.items,
    totals: p.totals,
    words: amountInWords(q.totals?.grandTotal ?? 0, cur),
    taxSummary: p.taxSummary,
    paymentSummary: advance ? [{ label: q.advance?.type === "percent" ? `Advance on acceptance (${percent(q.advance.value)})` : "Advance on acceptance", value: money(advance, cur), strong: true }] : [],
    bank: bankRows(st),
    qr: { upi: upiLink(st, company.name, advance, `Advance ${q.number}`), link },
    notes: q.notes ?? "",
    terms: q.terms ?? "",
    paymentTerms: q.paymentTerms ?? "",
    vars: baseVars(company, st, {
      customer_name: q.customer?.name ?? "",
      customer_address: addressLines(q.customer?.billingAddress).join(", "),
      customer_gstin: q.customer?.gstin ?? "",
      customer_phone: q.customer?.phone ?? "",
      ...letterVars(q.customer?.contactPerson, q.title, preparedBy),
      document_number: q.number,
      quotation_number: q.number,
      document_date: fmtDay(q.date, f),
      valid_until: fmtDay(q.validUntil, f),
      subtotal: money(q.totals?.subtotal ?? 0, cur),
      tax_amount: money(q.totals?.tax ?? 0, cur),
      grand_total: money(q.totals?.grandTotal ?? 0, cur),
      amount_in_words: amountInWords(q.totals?.grandTotal ?? 0, cur),
    }),
  };
}

export async function invoiceView(companyId: Types.ObjectId, id: string | Types.ObjectId): Promise<DocView> {
  const inv = await BizInvoice.findOne({ _id: id, companyId }).lean();
  if (!inv) throw notFound("Invoice");
  const st = await bizSettings(companyId);
  const cur = st.currency ?? "INR";
  const company = await companyBlock(companyId, st);
  const p = commercialParts(inv as unknown as Commercial, cur);
  const f = st.dateFormat ?? "dd/MM/yyyy";
  const day = await today(companyId);
  const status = displayStatus(inv, day);
  // The advance shown separately from later payments, as customers ask for it.
  const pays = await BizPayment.find({ "allocations.invoiceId": inv._id, status: { $in: ["confirmed", "refunded"] } }, { kind: 1, allocations: 1 }).lean();
  let advance = 0;
  let other = 0;
  for (const pmt of pays) for (const a of pmt.allocations) if (String(a.invoiceId) === String(inv._id)) (pmt.kind === "advance" ? (advance += a.amount - (a.releasedAmount ?? 0)) : (other += a.amount - (a.releasedAmount ?? 0)));
  const [quotes, wos] = await Promise.all([
    Quotation.find({ _id: { $in: inv.quotationIds ?? [] } }, { number: 1 }).lean(),
    WorkOrder.find({ _id: { $in: inv.workOrderIds ?? [] } }, { number: 1 }).lean(),
  ]);
  const summary: DocView["paymentSummary"] = [{ label: "Invoice total", value: money(inv.totals?.grandTotal ?? 0, cur) }];
  if (advance) summary.push({ label: "Less: advance received", value: `- ${money(advance, cur)}` });
  if (other) summary.push({ label: "Less: payments received", value: `- ${money(other, cur)}` });
  if (inv.creditedAmount) summary.push({ label: "Less: credit notes", value: `- ${money(inv.creditedAmount, cur)}` });
  summary.push({ label: (inv.balance ?? 0) < 0 ? "Paid in excess" : "Balance due", value: money(Math.abs(inv.balance ?? 0), cur), strong: true });
  const showSummary = inv.status !== "draft" || advance || other;
  const number = inv.number ?? "DRAFT";
  return {
    docType: "invoice",
    title: p.taxMode === "none" ? "INVOICE" : st.tax?.regime === "gst" ? docTitle("invoice") : "INVOICE",
    number,
    statusLabel: ["draft", "paid", "cancelled", "credited", "overdue", "partially_paid"].includes(status) ? label(status) : "",
    statusColor: STATUS_COLORS[status],
    watermark: inv.status === "draft" ? "DRAFT" : inv.status === "cancelled" ? "CANCELLED" : "",
    company,
    meta: [
      { key: "number", label: "Invoice no.", value: number },
      { key: "date", label: "Invoice date", value: fmtDay(inv.date, f) },
      { key: "dueDate", label: "Due date", value: fmtDay(inv.dueDate, f) },
      { key: "placeOfSupply", label: "Place of supply", value: p.taxMode === "none" ? "" : placeLine(inv.placeOfSupply) },
      { key: "reverseCharge", label: "Reverse charge", value: p.taxMode === "none" ? "" : inv.reverseCharge ? "Yes" : "No" },
      { key: "quotation", label: "Quotation", value: quotes.map((x) => x.number).join(", ") },
      { key: "workOrder", label: "Work order", value: wos.map((x) => x.number).join(", ") },
      { key: "reference", label: "Reference", value: inv.reference ?? "" },
    ],
    billTo: p.billTo,
    serviceLocation: p.serviceLocation,
    taxMode: p.taxMode,
    showHsn: st.tax?.showHsnSac !== false,
    items: p.items,
    totals: p.totals,
    words: amountInWords(inv.totals?.grandTotal ?? 0, cur),
    taxSummary: p.taxSummary,
    paymentSummary: showSummary ? summary : [],
    bank: bankRows(st),
    qr: { upi: (inv.balance ?? 0) > 0 && inv.status !== "draft" && inv.status !== "cancelled" ? upiLink(st, company.name, inv.balance ?? 0, `Invoice ${number}`) : null, link: null },
    notes: [inv.notes, inv.reverseCharge ? "Tax on this invoice is payable by the recipient under reverse charge." : ""].filter(Boolean).join("\n"),
    terms: inv.terms ?? "",
    paymentTerms: inv.paymentTerms ?? "",
    vars: baseVars(company, st, {
      customer_name: inv.customer?.name ?? "",
      customer_address: addressLines(inv.customer?.billingAddress).join(", "),
      customer_gstin: inv.customer?.gstin ?? "",
      customer_phone: inv.customer?.phone ?? "",
      document_number: number,
      invoice_number: number,
      quotation_number: quotes.map((x) => x.number).join(", "),
      document_date: fmtDay(inv.date, f),
      invoice_date: fmtDay(inv.date, f),
      due_date: fmtDay(inv.dueDate, f),
      subtotal: money(inv.totals?.subtotal ?? 0, cur),
      tax_amount: money(inv.totals?.tax ?? 0, cur),
      grand_total: money(inv.totals?.grandTotal ?? 0, cur),
      advance_paid: money(advance, cur),
      amount_paid: money(inv.amountPaid ?? 0, cur),
      remaining_balance: money(inv.balance ?? 0, cur),
      amount_in_words: amountInWords(inv.totals?.grandTotal ?? 0, cur),
    }),
  };
}

export async function workOrderView(companyId: Types.ObjectId, id: string | Types.ObjectId): Promise<DocView> {
  const w = await WorkOrder.findOne({ _id: id, companyId }).populate("assignedEmployeeIds", "name code").lean();
  if (!w) throw notFound("Work order");
  const st = await bizSettings(companyId);
  const cur = st.currency ?? "INR";
  const company = await companyBlock(companyId, st);
  const p = commercialParts(w as unknown as Commercial, cur, { workOrder: true });
  const f = st.dateFormat ?? "dd/MM/yyyy";
  const team = (w.assignedEmployeeIds as unknown as { name: string; code: string }[]).map((e) => e.name).join(", ");
  const diff = (w.totals?.grandTotal ?? 0) - (w.quotedTotal ?? 0);
  return {
    docType: "work_order",
    title: docTitle("work_order"),
    number: w.number,
    statusLabel: label(w.status),
    statusColor: STATUS_COLORS[w.status],
    watermark: w.status === "cancelled" ? "CANCELLED" : "",
    company,
    meta: [
      { key: "number", label: "Work order no.", value: w.number },
      { key: "quotation", label: "Quotation", value: w.quotationNumber ?? "" },
      { key: "scheduledDate", label: "Scheduled", value: fmtDay(w.scheduledDate, f) },
      { key: "actualDate", label: "Done on", value: fmtDay(w.actualDate, f) },
      { key: "team", label: "Assigned to", value: team },
      { key: "subject", label: "Job", value: w.title ?? "" },
    ],
    billTo: p.billTo ? { ...p.billTo, title: "Customer" } : null,
    serviceLocation: p.serviceLocation,
    taxMode: p.taxMode,
    showHsn: false,
    items: p.items,
    totals: [
      ...p.totals,
      ...(w.quotedTotal ? [{ label: "Quoted total", value: money(w.quotedTotal, cur) }, { label: diff >= 0 ? "More than quoted" : "Less than quoted", value: money(Math.abs(diff), cur) }] : []),
    ],
    words: "",
    taxSummary: [],
    paymentSummary: [],
    bank: [],
    qr: { upi: null, link: null },
    notes: w.completionNotes ?? "",
    terms: "",
    paymentTerms: "",
    vars: baseVars(company, st, {
      customer_name: w.customer?.name ?? "",
      customer_address: addressLines(w.customer?.billingAddress).join(", "),
      customer_phone: w.customer?.phone ?? "",
      document_number: w.number,
      quotation_number: w.quotationNumber ?? "",
      work_description: w.description ?? "",
      grand_total: money(w.totals?.grandTotal ?? 0, cur),
    }),
  };
}

export async function receiptView(companyId: Types.ObjectId, id: string | Types.ObjectId): Promise<DocView> {
  const pmt = await BizPayment.findOne({ _id: id, companyId }).lean();
  if (!pmt) throw notFound("Payment");
  const st = await bizSettings(companyId);
  const cur = st.currency ?? "INR";
  const company = await companyBlock(companyId, st);
  const f = st.dateFormat ?? "dd/MM/yyyy";
  const customer = await Customer.findById(pmt.customerId).lean();
  const invoices = await BizInvoice.find({ _id: { $in: pmt.allocations.map((a) => a.invoiceId) } }, { number: 1, date: 1 }).lean();
  const byId = new Map(invoices.map((i) => [String(i._id), i]));
  const method = st.paymentMethods?.find((m) => m.key === pmt.method)?.label ?? pmt.method.replace(/_/g, " ");
  const free = Math.max(0, unallocated(pmt));
  const confirmed = pmt.status === "confirmed" || pmt.status === "refunded";
  const number = pmt.receiptNumber ?? pmt.number;
  return {
    docType: "receipt",
    title: confirmed ? docTitle("receipt") : "PAYMENT ACKNOWLEDGEMENT",
    number,
    // A payment refunded in full is "REFUNDED", not "PARTLY REFUNDED".
    statusLabel: confirmed ? (pmt.status === "refunded" || (pmt.refundedAmount ?? 0) >= pmt.amount ? "REFUNDED" : pmt.refundedAmount ? "PARTLY REFUNDED" : "RECEIVED") : label(pmt.status),
    statusColor: STATUS_COLORS[pmt.status],
    watermark: confirmed ? "" : pmt.status === "pending" ? "NOT CONFIRMED" : label(pmt.status),
    company,
    meta: [
      { key: "number", label: "Receipt no.", value: pmt.receiptNumber ?? "-" },
      { key: "paymentRef", label: "Payment ref.", value: pmt.number },
      { key: "date", label: "Date", value: fmtDay(pmt.date, f) },
      { key: "method", label: "Method", value: method },
      { key: "reference", label: "Transaction ref.", value: pmt.reference ?? "" },
    ],
    billTo: customer ? { title: "Received from", name: customer.name, lines: [...addressLines(customer.billingAddress), customer.phone, customer.gstin ? `GSTIN: ${customer.gstin}` : ""].filter(Boolean) as string[] } : null,
    serviceLocation: null,
    taxMode: "none",
    showHsn: false,
    items: [],
    totals: [],
    words: amountInWords(pmt.amount, cur),
    taxSummary: [],
    paymentSummary: [],
    receipt: {
      amount: money(pmt.amount, cur),
      method,
      reference: pmt.reference ?? "",
      date: fmtDay(pmt.date, f),
      allocations: pmt.allocations
        .filter((a) => a.amount - (a.releasedAmount ?? 0) > 0)
        .map((a) => ({ invoice: byId.get(String(a.invoiceId))?.number ?? a.invoiceNumber ?? "", date: fmtDay(byId.get(String(a.invoiceId))?.date, f), amount: money(a.amount - (a.releasedAmount ?? 0), cur) })),
      unapplied: free > 0 ? money(free, cur) : "",
    },
    bank: [],
    qr: { upi: null, link: null },
    notes: [pmt.notes, pmt.refundedAmount ? `Refunded: ${money(pmt.refundedAmount, cur)}` : ""].filter(Boolean).join("\n"),
    terms: "",
    paymentTerms: "",
    vars: baseVars(company, st, {
      customer_name: customer?.name ?? "",
      customer_phone: customer?.phone ?? "",
      document_number: number,
      document_date: fmtDay(pmt.date, f),
      amount_paid: money(pmt.amount, cur),
      payment_method: method,
      amount_in_words: amountInWords(pmt.amount, cur),
    }),
  };
}

export async function creditNoteView(companyId: Types.ObjectId, id: string | Types.ObjectId): Promise<DocView> {
  const cn = await CreditNote.findOne({ _id: id, companyId }).lean();
  if (!cn) throw notFound("Credit note");
  const st = await bizSettings(companyId);
  const cur = st.currency ?? "INR";
  const company = await companyBlock(companyId, st);
  const f = st.dateFormat ?? "dd/MM/yyyy";
  const inv = await BizInvoice.findById(cn.invoiceId, { date: 1, placeOfSupply: 1 }).lean();
  const mode = cn.taxMode as DocView["taxMode"];
  const cgst = cn.lines.reduce((a, l) => a + (l.cgst ?? 0), 0);
  const sgst = cn.lines.reduce((a, l) => a + (l.sgst ?? 0), 0);
  const igst = cn.lines.reduce((a, l) => a + (l.igst ?? 0), 0);
  const totals: DocView["totals"] = [{ label: "Taxable value", value: money(cn.taxable, cur) }];
  if (mode === "intra" && cn.tax) totals.push({ label: "CGST", value: money(cgst, cur) }, { label: "SGST", value: money(sgst, cur) });
  if (mode === "inter" && cn.tax) totals.push({ label: "IGST", value: money(igst, cur) });
  totals.push({ label: "Total credit", value: money(cn.amount, cur), strong: true });
  return {
    docType: "credit_note",
    title: docTitle("credit_note"),
    number: cn.number,
    statusLabel: cn.kind === "full" ? "FULL CREDIT" : "",
    watermark: "",
    company,
    meta: [
      { key: "number", label: "Credit note no.", value: cn.number },
      { key: "date", label: "Date", value: fmtDay(cn.date, f) },
      { key: "invoice", label: "Against invoice", value: cn.invoiceNumber ?? "" },
      { key: "invoiceDate", label: "Invoice date", value: fmtDay(inv?.date, f) },
      { key: "placeOfSupply", label: "Place of supply", value: mode === "none" ? "" : placeLine(inv?.placeOfSupply) },
    ],
    billTo: cn.customer?.name ? { title: "Issued to", name: cn.customer.name, lines: [...addressLines(cn.customer.billingAddress), cn.customer.gstin ? `GSTIN: ${cn.customer.gstin}` : ""].filter(Boolean) } : null,
    serviceLocation: null,
    taxMode: mode,
    showHsn: false,
    items: cn.lines.map((l) => ({
      name: l.description ?? "Credit",
      description: "",
      hsnSac: "",
      quantity: 1,
      unit: "",
      rate: formatAmount(l.taxable ?? 0, cur),
      discount: "-",
      taxable: formatAmount(l.taxable ?? 0, cur),
      taxRate: mode === "none" ? "-" : percent(l.taxRateBp ?? 0),
      tax: formatAmount((l.cgst ?? 0) + (l.sgst ?? 0) + (l.igst ?? 0), cur),
      total: formatAmount(l.taxable ?? 0, cur),
    })),
    totals,
    words: amountInWords(cn.amount, cur),
    taxSummary: [],
    paymentSummary: [],
    bank: [],
    qr: { upi: null, link: null },
    notes: cn.reason,
    terms: "",
    paymentTerms: "",
    vars: baseVars(company, st, { customer_name: cn.customer?.name ?? "", document_number: cn.number, invoice_number: cn.invoiceNumber ?? "", document_date: fmtDay(cn.date, f), grand_total: money(cn.amount, cur) }),
  };
}

/* ---------------- statements and reports ---------------- */

/** The starting view for a customer statement or a financial report: the real company, bank details and
    signatory, and nothing else. The caller fills in the rest. Fields that do not apply to the document
    (quotation number, due date, grand total…) stay empty: never the designer's sample values. */
export async function blankView(companyId: Types.ObjectId, docType: "statement" | "report", extraVars: Record<string, string> = {}): Promise<DocView> {
  const st = await bizSettings(companyId);
  const company = await companyBlock(companyId, st);
  return {
    docType,
    title: docTitle(docType),
    number: "",
    statusLabel: "",
    watermark: "",
    company,
    meta: [],
    billTo: null,
    serviceLocation: null,
    taxMode: "none",
    showHsn: false,
    items: [],
    totals: [],
    words: "",
    taxSummary: [],
    paymentSummary: [],
    bank: bankRows(st),
    qr: { upi: null, link: null },
    notes: "",
    terms: "",
    paymentTerms: "",
    vars: baseVars(company, st, extraVars),
  };
}

/* ---------------- sample data for the designer ---------------- */

export async function sampleView(companyId: Types.ObjectId, docType: DocType): Promise<DocView> {
  const st = await bizSettings(companyId);
  const cur = st.currency ?? "INR";
  const company = await companyBlock(companyId, st);
  const f = st.dateFormat ?? "dd/MM/yyyy";
  const d = DateTime.now().toISODate()!;
  const items = [
    { name: "Electrical wiring", description: "Concealed wiring for 3 rooms, ISI-marked copper wire", hsnSac: "995461", quantity: 1, unit: "job", rate: 500000, taxable: 500000, taxRateBp: 1800, cgst: 45000, sgst: 45000 },
    { name: "Switch replacement", description: "Modular switches and sockets", hsnSac: "995461", quantity: 10, unit: "pieces", rate: 20000, taxable: 200000, taxRateBp: 1800, cgst: 18000, sgst: 18000 },
    { name: "Labour", description: "Two technicians", hsnSac: "998719", quantity: 2, unit: "days", rate: 150000, taxable: 300000, taxRateBp: 1800, cgst: 27000, sgst: 27000 },
  ];
  const mode = st.tax?.regime === "none" ? "none" : "intra";
  const tax = mode === "none" ? 0 : 180000;
  const doc: Commercial = {
    items: items.map((i) => (mode === "none" ? { ...i, cgst: 0, sgst: 0 } : i)),
    charges: [],
    totals: { subtotal: 1000000, taxable: 1000000, cgst: tax / 2, sgst: tax / 2, igst: 0, tax, grandTotal: 1000000 + tax, taxBreakup: mode === "none" ? [] : [{ rateBp: 1800, taxable: 1000000, cgst: 90000, sgst: 90000, igst: 0 }] },
    taxMode: mode,
    placeOfSupply: st.stateCode,
    customer: { name: "Sunrise Apartments RWA", contactPerson: "Mr. A. Mohanty", phone: "9876543210", email: "rwa@example.com", gstin: "", billingAddress: { line: "Plot 12, Saheed Nagar", city: "Bhubaneswar", state: "Odisha", pin: "751007" } },
    serviceLocation: { label: "Block C, Basement", line: "Plot 12, Saheed Nagar", city: "Bhubaneswar", state: "Odisha", pin: "751007" },
    notes: st.defaults?.notes ?? "",
    terms: docType === "invoice" ? st.defaults?.invoiceTerms ?? "" : st.defaults?.quotationTerms ?? "",
    paymentTerms: st.defaults?.paymentTerms ?? "",
  };
  const p = commercialParts(doc, cur, { workOrder: docType === "work_order" });
  const total = 1000000 + tax;
  const base: DocView = {
    docType,
    title: docTitle(docType),
    number: docType === "invoice" ? "INV-2026-0042" : docType === "receipt" ? "REC-2026-0017" : docType === "work_order" ? "WO-2026-0009" : docType === "credit_note" ? "CN-2026-0002" : "QUO-2026-0101",
    statusLabel: "",
    watermark: "",
    company,
    meta: [
      { key: "number", label: docType === "invoice" ? "Invoice no." : docType === "quotation" ? "Quotation no." : "Number", value: "SAMPLE-0001" },
      { key: "date", label: "Date", value: fmtDay(d, f) },
      { key: docType === "quotation" ? "validUntil" : "dueDate", label: docType === "quotation" ? "Valid until" : "Due date", value: fmtDay(DateTime.now().plus({ days: 15 }).toISODate(), f) },
      { key: "placeOfSupply", label: "Place of supply", value: mode === "none" ? "" : placeLine(st.stateCode || "21") },
      ...(docType === "quotation"
        ? [
            { key: "subject", label: "Subject", value: "Rewiring of Block C basement" },
            { key: "preparedBy", label: "Prepared by", value: "Priya Das" },
          ]
        : []),
    ],
    billTo: p.billTo,
    serviceLocation: p.serviceLocation,
    taxMode: p.taxMode,
    showHsn: st.tax?.showHsnSac !== false,
    items: p.items,
    totals: p.totals,
    words: amountInWords(total, cur),
    taxSummary: p.taxSummary,
    paymentSummary:
      docType === "invoice"
        ? [{ label: "Invoice total", value: money(total, cur) }, { label: "Less: advance received", value: `- ${money(400000, cur)}` }, { label: "Balance due", value: money(total - 400000, cur), strong: true }]
        : docType === "quotation"
          ? [{ label: "Advance on acceptance (40%)", value: money(Math.round(total * 0.4), cur), strong: true }]
          : [],
    bank: bankRows(st).length ? bankRows(st) : [["Account name", company.name], ["Account number", "XXXXXXXX1234"], ["IFSC", "SBIN0000000"], ["UPI ID", "business@upi"]],
    qr: { upi: upiLink(st, company.name, total - 400000, "Invoice INV-2026-0042") ?? "upi://pay?pa=business@upi&pn=Sample&cu=INR", link: "https://track.chefo.in" },
    notes: doc.notes ?? "",
    terms: doc.terms ?? "",
    paymentTerms: doc.paymentTerms ?? "",
    vars: baseVars(company, st, {
      customer_name: "Sunrise Apartments RWA",
      customer_address: "Plot 12, Saheed Nagar, Bhubaneswar",
      ...letterVars("Mr. A. Mohanty", "Rewiring of Block C basement", "Priya Das"),
      document_number: "SAMPLE-0001",
      quotation_number: "QUO-2026-0101",
      invoice_number: "INV-2026-0042",
      document_date: fmtDay(d, f),
      invoice_date: fmtDay(d, f),
      due_date: fmtDay(DateTime.now().plus({ days: 7 }).toISODate(), f),
      valid_until: fmtDay(DateTime.now().plus({ days: 15 }).toISODate(), f),
      work_description: "Rewire Block C basement and replace damaged switches. Shut-off needed for 2 hours on day one.",
      subtotal: money(1000000, cur),
      tax_amount: money(tax, cur),
      grand_total: money(total, cur),
      advance_paid: money(400000, cur),
      amount_paid: money(400000, cur),
      remaining_balance: money(total - 400000, cur),
      amount_in_words: amountInWords(total, cur),
      payment_method: "UPI",
    }),
  };
  if (docType === "receipt") {
    base.items = [];
    base.totals = [];
    base.billTo = base.billTo ? { ...base.billTo, title: "Received from" } : null;
    base.receipt = { amount: money(400000, cur), method: "UPI", reference: "UTR 412345678901", date: fmtDay(d, f), allocations: [{ invoice: "INV-2026-0042", date: fmtDay(d, f), amount: money(400000, cur) }], unapplied: "" };
    base.words = amountInWords(400000, cur);
  }
  if (docType === "statement") {
    base.statement = {
      rows: [
        { date: fmtDay(d, f), doc: "Opening", text: "Opening balance", debit: "", credit: "", balance: money(0, cur) },
        { date: fmtDay(d, f), doc: "INV-2026-0042", text: "Invoice", debit: money(total, cur), credit: "", balance: money(total, cur) },
        { date: fmtDay(d, f), doc: "REC-2026-0017", text: "Payment (UPI)", debit: "", credit: money(400000, cur), balance: money(total - 400000, cur) },
        { date: "", doc: "", text: "Closing balance", debit: "", credit: "", balance: money(total - 400000, cur), bold: true },
      ],
    };
  }
  if (docType === "report") {
    base.report = {
      columns: [{ key: "customer", label: "Customer", width: 20 }, { key: "invoiced", label: "Invoiced", width: 10, numeric: true }, { key: "received", label: "Received", width: 10, numeric: true }, { key: "outstanding", label: "Outstanding", width: 10, numeric: true }],
      rows: [{ customer: "Sunrise Apartments RWA", invoiced: formatAmount(total, cur), received: formatAmount(400000, cur), outstanding: formatAmount(total - 400000, cur) }],
      summary: [{ label: "Total invoiced", value: money(total, cur), strong: true }],
    };
  }
  return base;
}

/* ---------------- template lookup + PDF ---------------- */

/** The design a company prints a document type with: its default template, else the built-in default. */
export async function designFor(companyId: Types.ObjectId, docType: DocType, templateId?: string | null): Promise<Design> {
  const t = templateId
    ? await DocTemplate.findOne({ _id: templateId, companyId, docType, archivedAt: null }).lean()
    : await DocTemplate.findOne({ companyId, docType, isDefault: true, archivedAt: null }).lean();
  if (t?.design) {
    const parsed = designSchema.safeParse(t.design);
    if (parsed.success) return parsed.data;
  }
  return presetDesign(docType);
}

const BUILDERS: Partial<Record<DocType, (c: Types.ObjectId, id: string | Types.ObjectId) => Promise<DocView>>> = {
  quotation: quotationView,
  invoice: invoiceView,
  receipt: receiptView,
  work_order: workOrderView,
  credit_note: creditNoteView,
};

export async function documentPdf(companyId: Types.ObjectId, docType: DocType, id: string | Types.ObjectId, templateId?: string | null) {
  const view = await BUILDERS[docType]!(companyId, id);
  const design = await designFor(companyId, docType, templateId);
  return { pdf: await renderPdf(design, view), view };
}

export const safeFilename = (s: string) => s.replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, " ").trim().slice(0, 120) || "document";
