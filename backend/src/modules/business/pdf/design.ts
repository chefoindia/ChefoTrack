import { z } from "zod";
import type { DocType } from "../../../models";

/* A document template: page setup, look, and an ordered list of sections.
   The designer in the portal edits this; the PDF renderer draws it. The same
   renderer makes the preview and the download, so they always match. */

export const SECTION_TYPES = [
  "header",
  "title",
  "meta",
  "parties",
  "items",
  "totals",
  "amount_words",
  "tax_summary",
  "payment_summary",
  "receipt_details",
  "statement_table",
  "report_table",
  "bank",
  "qr",
  "notes",
  "terms",
  "signature",
  "custom_text",
  "divider",
  "spacer",
  "footer",
] as const;
export type SectionType = (typeof SECTION_TYPES)[number];

export const ITEM_COLUMNS = ["index", "item", "hsnSac", "quantity", "unit", "rate", "discount", "taxable", "taxRate", "tax", "total"] as const;
export type ItemColumn = (typeof ITEM_COLUMNS)[number];

const color = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a colour like #1F5FAF");
const style = z
  .object({
    fontSize: z.number().min(5).max(40).optional(),
    align: z.enum(["left", "center", "right"]).optional(),
    color: color.optional(),
    background: color.nullable().optional(),
    marginTop: z.number().min(0).max(200).optional(),
    padding: z.number().min(0).max(60).optional(),
    border: z.boolean().optional(),
    bold: z.boolean().optional(),
  })
  .partial();

export const sectionSchema = z.object({
  id: z.string().min(1).max(40),
  type: z.enum(SECTION_TYPES),
  enabled: z.boolean().default(true),
  options: z.record(z.unknown()).default({}),
  style: style.default({}),
});
export type Section = z.infer<typeof sectionSchema>;

export const designSchema = z.object({
  page: z.object({
    size: z.enum(["A4", "LETTER", "LEGAL", "A5"]).default("A4"),
    orientation: z.enum(["portrait", "landscape"]).default("portrait"),
    margins: z.object({ top: z.number().min(10).max(150), right: z.number().min(10).max(150), bottom: z.number().min(10).max(150), left: z.number().min(10).max(150) }),
  }),
  font: z.enum(["Helvetica", "Times", "Courier"]).default("Helvetica"),
  baseSize: z.number().min(6).max(14).default(9),
  colors: z.object({
    primary: color,
    accent: color,
    text: color,
    muted: color,
    border: color,
    tableHeaderBg: color,
    tableHeaderText: color,
    stripe: color,
    pageBg: color,
  }),
  table: z.object({
    style: z.enum(["lined", "striped", "boxed", "minimal"]).default("lined"),
    columns: z.array(z.object({ key: z.enum(ITEM_COLUMNS), label: z.string().max(40), show: z.boolean(), width: z.number().min(1).max(100) })).min(2),
    showDescription: z.boolean().default(true),
  }),
  logo: z.object({ show: z.boolean(), width: z.number().min(20).max(240), align: z.enum(["left", "center", "right"]), url: z.string().url().nullable().optional() }),
  pageNumbers: z.object({ show: z.boolean(), align: z.enum(["left", "center", "right"]), text: z.string().max(60) }),
  watermark: z.object({ show: z.boolean(), text: z.string().max(30) }).default({ show: true, text: "" }),
  sections: z.array(sectionSchema).max(40),
});
export type Design = z.infer<typeof designSchema>;

/* ---------------- building blocks ---------------- */

const DEFAULT_COLS: Design["table"]["columns"] = [
  { key: "index", label: "#", show: true, width: 4 },
  { key: "item", label: "Service / description", show: true, width: 34 },
  { key: "hsnSac", label: "SAC/HSN", show: true, width: 9 },
  { key: "quantity", label: "Qty", show: true, width: 7 },
  { key: "unit", label: "Unit", show: true, width: 7 },
  { key: "rate", label: "Rate", show: true, width: 11 },
  { key: "discount", label: "Disc.", show: false, width: 8 },
  { key: "taxable", label: "Taxable", show: false, width: 11 },
  { key: "taxRate", label: "GST", show: true, width: 6 },
  { key: "tax", label: "Tax", show: false, width: 9 },
  { key: "total", label: "Amount", show: true, width: 13 },
];

let n = 0;
const sec = (type: SectionType, options: Record<string, unknown> = {}, sty: Section["style"] = {}, enabled = true): Section => ({ id: `${type}-${++n}`, type, enabled, options, style: sty });

const TITLES: Record<DocType, string> = {
  quotation: "QUOTATION",
  invoice: "TAX INVOICE",
  receipt: "PAYMENT RECEIPT",
  work_order: "WORK ORDER",
  credit_note: "CREDIT NOTE",
  statement: "STATEMENT OF ACCOUNT",
  report: "FINANCIAL REPORT",
};
export const docTitle = (t: DocType) => TITLES[t];

/** The body sections each document type needs, between the header and the footer. */
function body(t: DocType, opts: { compact?: boolean } = {}): Section[] {
  switch (t) {
    case "quotation":
      return [
        sec("meta", { layout: "grid" }, { marginTop: 10 }),
        sec("parties", { showServiceLocation: true }, { marginTop: 12 }),
        sec("custom_text", { title: "", text: "{{greeting}}\nThank you for your enquiry. We are pleased to submit our quotation{{subject_for}} as detailed below. We trust our offer meets your requirements and look forward to your confirmation." }, { marginTop: 12 }),
        sec("items", {}, { marginTop: 14 }),
        sec("totals", { showWords: false }, { marginTop: 6 }),
        sec("amount_words", {}, { marginTop: 4 }),
        sec("tax_summary", {}, { marginTop: 10 }, false),
        sec("payment_summary", { title: "" }, { marginTop: 10 }),
        sec("terms", { title: "Terms & conditions" }, { marginTop: 14 }),
        sec("notes", { title: "Notes" }, { marginTop: 8 }),
        sec("bank", { title: "Bank details" }, { marginTop: 12 }),
        sec("signature", { label: "" }, { marginTop: 18 }),
      ];
    case "invoice":
      return [
        sec("meta", { layout: "grid" }, { marginTop: 10 }),
        sec("parties", { showServiceLocation: true }, { marginTop: 12 }),
        sec("items", {}, { marginTop: 14 }),
        sec("totals", {}, { marginTop: 6 }),
        sec("amount_words", {}, { marginTop: 4 }),
        sec("tax_summary", {}, { marginTop: 10 }),
        sec("payment_summary", { title: "Payment summary" }, { marginTop: 10 }),
        sec("bank", { title: "How to pay" }, { marginTop: 12 }),
        sec("qr", { kind: "upi", size: 84, label: "Scan to pay with any UPI app" }, { marginTop: 8 }),
        sec("terms", { title: "Terms" }, { marginTop: 12 }),
        sec("notes", { title: "Notes" }, { marginTop: 8 }),
        sec("signature", { label: "" }, { marginTop: 18 }),
      ];
    case "receipt":
      return [
        sec("meta", { layout: opts.compact ? "stacked" : "grid" }, { marginTop: 10 }),
        sec("parties", { showServiceLocation: false, billToLabel: "Received from" }, { marginTop: 12 }),
        sec("receipt_details", {}, { marginTop: 14 }),
        sec("amount_words", {}, { marginTop: 6 }),
        sec("notes", { title: "Notes" }, { marginTop: 10 }),
        sec("signature", { label: "" }, { marginTop: opts.compact ? 10 : 24 }),
      ];
    case "work_order":
      return [
        sec("meta", { layout: "grid" }, { marginTop: 10 }),
        sec("parties", { showServiceLocation: true }, { marginTop: 12 }),
        sec("custom_text", { title: "Work description", text: "{{work_description}}" }, { marginTop: 12 }),
        sec("items", { workOrder: true }, { marginTop: 14 }),
        sec("totals", {}, { marginTop: 6 }),
        sec("notes", { title: "Completion notes" }, { marginTop: 12 }),
        sec("signature", { label: "", second: "Customer signature" }, { marginTop: 30 }),
      ];
    case "credit_note":
      return [
        sec("meta", { layout: "grid" }, { marginTop: 10 }),
        sec("parties", { showServiceLocation: false }, { marginTop: 12 }),
        sec("items", { creditNote: true }, { marginTop: 14 }),
        sec("totals", {}, { marginTop: 6 }),
        sec("amount_words", {}, { marginTop: 4 }),
        sec("notes", { title: "Reason" }, { marginTop: 12 }),
        sec("signature", { label: "" }, { marginTop: 18 }),
      ];
    case "statement":
      return [sec("meta", { layout: "grid" }, { marginTop: 10 }), sec("parties", {}, { marginTop: 12 }), sec("statement_table", {}, { marginTop: 14 }), sec("payment_summary", { title: "Summary" }, { marginTop: 10 })];
    case "report":
      return [sec("meta", { layout: "stacked" }, { marginTop: 10 }), sec("report_table", {}, { marginTop: 12 })];
  }
}

type Look = Pick<Design, "font" | "baseSize" | "colors"> & { table: Design["table"]["style"]; header: string; margins?: number; footer?: string };

const LOOKS: Record<string, Look> = {
  /* The default: a formal business document. White page, black type, grey rules,
     boxed tables with a light grey head, no coloured bands or fills. */
  formal: {
    font: "Helvetica",
    baseSize: 9,
    colors: { primary: "#111111", accent: "#111111", text: "#111111", muted: "#555555", border: "#A6A6A6", tableHeaderBg: "#EDEDED", tableHeaderText: "#111111", stripe: "#F6F6F6", pageBg: "#FFFFFF" },
    table: "boxed",
    header: "formal",
  },
  classic: {
    font: "Times",
    baseSize: 9.5,
    colors: { primary: "#1B2A4A", accent: "#9C7A2B", text: "#1A1A1A", muted: "#5F6670", border: "#C9CED6", tableHeaderBg: "#1B2A4A", tableHeaderText: "#FFFFFF", stripe: "#F3F4F6", pageBg: "#FFFFFF" },
    table: "boxed",
    header: "classic",
  },
  modern: {
    font: "Helvetica",
    baseSize: 9,
    colors: { primary: "#1F5FAF", accent: "#F2B705", text: "#0F1B33", muted: "#5B6880", border: "#DDE4F0", tableHeaderBg: "#1F5FAF", tableHeaderText: "#FFFFFF", stripe: "#F4F7FC", pageBg: "#FFFFFF" },
    table: "striped",
    header: "band",
  },
  minimal: {
    font: "Helvetica",
    baseSize: 9,
    colors: { primary: "#111827", accent: "#111827", text: "#111827", muted: "#6B7280", border: "#E5E7EB", tableHeaderBg: "#FFFFFF", tableHeaderText: "#111827", stripe: "#F9FAFB", pageBg: "#FFFFFF" },
    table: "minimal",
    header: "minimal",
  },
  elegant: {
    font: "Times",
    baseSize: 10,
    colors: { primary: "#3B2F5C", accent: "#B08D57", text: "#22202A", muted: "#6E6A78", border: "#DCD6E6", tableHeaderBg: "#F1ECF7", tableHeaderText: "#3B2F5C", stripe: "#FAF8FC", pageBg: "#FFFFFF" },
    table: "lined",
    header: "centered",
  },
  detailed: {
    font: "Helvetica",
    baseSize: 8.5,
    colors: { primary: "#0E5C4A", accent: "#0E5C4A", text: "#13201C", muted: "#56635F", border: "#CCD8D4", tableHeaderBg: "#E6F1EE", tableHeaderText: "#0E5C4A", stripe: "#F5FAF8", pageBg: "#FFFFFF" },
    table: "boxed",
    header: "split",
  },
  compact: {
    font: "Helvetica",
    baseSize: 8.5,
    colors: { primary: "#1F5FAF", accent: "#1F5FAF", text: "#0F1B33", muted: "#5B6880", border: "#DDE4F0", tableHeaderBg: "#EEF3FB", tableHeaderText: "#0F1B33", stripe: "#F7F9FD", pageBg: "#FFFFFF" },
    table: "lined",
    header: "minimal",
    margins: 28,
  },
};

function make(t: DocType, look: Look, opts: { columns?: Partial<Record<ItemColumn, boolean>>; compact?: boolean; pageSize?: Design["page"]["size"] } = {}): Design {
  const m = look.margins ?? 36;
  const columns = DEFAULT_COLS.map((c) => ({ ...c, show: opts.columns?.[c.key] ?? c.show }));
  return {
    page: { size: opts.pageSize ?? "A4", orientation: t === "report" ? "landscape" : "portrait", margins: { top: m, right: m, bottom: m + 14, left: m } },
    font: look.font,
    baseSize: look.baseSize,
    colors: look.colors,
    table: { style: look.table, columns, showDescription: true },
    logo: { show: true, width: 64, align: "left", url: null },
    pageNumbers: { show: true, align: "right", text: "Page {page} of {pages}" },
    watermark: { show: true, text: "" },
    sections: [
      sec("header", { variant: look.header, showAddress: true, showGstin: true, showContact: true }),
      sec("title", { text: docTitle(t), showStatus: true, ...(t === "invoice" && look.header === "formal" ? { copyLabel: "Original for recipient" } : {}) }, { marginTop: look.header === "band" ? 4 : 10, ...(look.header === "formal" ? { align: "center" as const } : {}) }),
      // The formal look shows a report's details in the same boxed grid as every other document.
      ...body(t, { compact: opts.compact }).map((x) => (look.header === "formal" && t === "report" && x.type === "meta" ? { ...x, options: { ...x.options, layout: "grid" } } : x)),
      sec("footer", { text: look.footer ?? "{{company_name}} · {{company_phone}} · {{company_email}}" }),
    ],
  };
}

export interface Preset {
  key: string;
  name: string;
  description: string;
  design: () => Design;
}

/** The ready-made designs, per document type. The first of each list is the default. */
export const PRESETS: Record<DocType, Preset[]> = {
  quotation: [
    { key: "formal", name: "Formal", description: "Black and white letterhead, boxed table, grey rules. Formal and print-ready.", design: () => make("quotation", LOOKS.formal) },
    { key: "classic_corporate", name: "Classic Corporate", description: "Serif type, navy and gold, boxed table. Formal and traditional.", design: () => make("quotation", LOOKS.classic) },
    { key: "modern_business", name: "Modern Business", description: "Blue band header, striped rows, clean sans-serif.", design: () => make("quotation", LOOKS.modern) },
    { key: "minimal_professional", name: "Minimal Professional", description: "Black and white, lots of space, hairline rules.", design: () => make("quotation", LOOKS.minimal, { columns: { hsnSac: false } }) },
    { key: "elegant_proposal", name: "Elegant Service Proposal", description: "Centred letterhead, a short covering note, plum and bronze.", design: () => {
      const d = make("quotation", LOOKS.elegant);
      d.sections = d.sections.map((s) => (s.type === "custom_text" ? { ...s, enabled: true } : s));
      return d;
    } },
  ],
  invoice: [
    { key: "formal_tax", name: "Formal Tax Invoice", description: "Black and white GST tax invoice: letterhead, boxed table, taxable value, tax summary, \"Original for recipient\".", design: () => make("invoice", LOOKS.formal, { columns: { taxable: true } }) },
    { key: "standard_tax", name: "Modern Blue Tax Invoice", description: "Blue band header, striped rows. Everything a GST tax invoice needs.", design: () => make("invoice", LOOKS.modern, { columns: { taxable: true } }) },
    { key: "classic_corporate", name: "Classic Corporate Invoice", description: "Serif letterhead, boxed table, navy and gold.", design: () => make("invoice", LOOKS.classic) },
    { key: "modern_minimal", name: "Modern Minimal Invoice", description: "Quiet black and white with hairline rules.", design: () => make("invoice", LOOKS.minimal, { columns: { hsnSac: false } }) },
    { key: "detailed_service", name: "Detailed Service Invoice", description: "Every column: discount, taxable value, tax per line.", design: () => make("invoice", LOOKS.detailed, { columns: { discount: true, taxable: true, tax: true } }) },
  ],
  receipt: [
    { key: "formal", name: "Formal Payment Receipt", description: "Black and white: amount, method and the invoices it paid.", design: () => make("receipt", LOOKS.formal) },
    { key: "standard", name: "Modern Blue Receipt", description: "Blue band header. Amount, method and the invoices it paid.", design: () => make("receipt", LOOKS.modern) },
    { key: "corporate", name: "Corporate Receipt", description: "Serif letterhead in navy and gold.", design: () => make("receipt", LOOKS.classic) },
    { key: "compact", name: "Compact Receipt", description: "Half-page A5, quick to print.", design: () => make("receipt", LOOKS.compact, { compact: true, pageSize: "A5" }) },
  ],
  work_order: [
    { key: "formal", name: "Formal Work Order", description: "Black and white job sheet with quoted and actual quantities and signatures.", design: () => make("work_order", LOOKS.formal, { columns: { hsnSac: false, taxRate: false } }) },
    { key: "standard", name: "Modern Blue Work Order", description: "Blue band header job sheet.", design: () => make("work_order", LOOKS.modern, { columns: { hsnSac: false, taxRate: false } }) },
  ],
  credit_note: [
    { key: "formal", name: "Formal Credit Note", description: "Black and white: the invoice it corrects, the reason, and the GST reversed.", design: () => make("credit_note", LOOKS.formal) },
    { key: "standard", name: "Modern Blue Credit Note", description: "Blue band header.", design: () => make("credit_note", LOOKS.modern) },
  ],
  statement: [
    { key: "formal", name: "Formal Statement", description: "Black and white statement of account with a running balance.", design: () => make("statement", LOOKS.formal) },
    { key: "standard", name: "Modern Blue Statement", description: "Blue band header.", design: () => make("statement", LOOKS.modern) },
  ],
  report: [
    { key: "formal", name: "Formal Report", description: "Black and white landscape table with your letterhead.", design: () => make("report", LOOKS.formal) },
    { key: "standard", name: "Modern Blue Report", description: "Blue band header.", design: () => make("report", LOOKS.modern) },
  ],
};

export const presetDesign = (t: DocType, key?: string | null): Design => (PRESETS[t].find((p) => p.key === key) ?? PRESETS[t][0]).design();

/** The fields a template may print, for the designer's "Insert field" list. Never printed raw: unknown ones come out empty. */
export const VARIABLES: { key: string; label: string; group: string }[] = [
  { key: "company_name", label: "Company name", group: "Company" },
  { key: "company_address", label: "Company address", group: "Company" },
  { key: "company_gstin", label: "Company GSTIN", group: "Company" },
  { key: "company_phone", label: "Company phone", group: "Company" },
  { key: "company_email", label: "Company e-mail", group: "Company" },
  { key: "company_website", label: "Website", group: "Company" },
  { key: "customer_name", label: "Customer name", group: "Customer" },
  { key: "customer_address", label: "Customer address", group: "Customer" },
  { key: "customer_gstin", label: "Customer GSTIN", group: "Customer" },
  { key: "customer_phone", label: "Customer phone", group: "Customer" },
  { key: "contact_person", label: "Contact person", group: "Customer" },
  { key: "greeting", label: "Greeting (Dear …,)", group: "Customer" },
  { key: "subject", label: "Subject", group: "Document" },
  { key: "subject_for", label: "\" for <subject>\" (blank when none)", group: "Document" },
  { key: "prepared_by", label: "Prepared by", group: "Document" },
  { key: "document_number", label: "Document number", group: "Document" },
  { key: "quotation_number", label: "Quotation number", group: "Document" },
  { key: "invoice_number", label: "Invoice number", group: "Document" },
  { key: "document_date", label: "Date", group: "Document" },
  { key: "invoice_date", label: "Invoice date", group: "Document" },
  { key: "due_date", label: "Due date", group: "Document" },
  { key: "valid_until", label: "Valid until", group: "Document" },
  { key: "work_description", label: "Work description", group: "Document" },
  { key: "subtotal", label: "Subtotal", group: "Amounts" },
  { key: "tax_amount", label: "Tax amount", group: "Amounts" },
  { key: "grand_total", label: "Grand total", group: "Amounts" },
  { key: "advance_paid", label: "Advance paid", group: "Amounts" },
  { key: "amount_paid", label: "Amount paid", group: "Amounts" },
  { key: "remaining_balance", label: "Remaining balance", group: "Amounts" },
  { key: "amount_in_words", label: "Amount in words", group: "Amounts" },
  { key: "payment_method", label: "Payment method", group: "Payment" },
  { key: "bank_details", label: "Bank details", group: "Payment" },
  { key: "upi_id", label: "UPI ID", group: "Payment" },
  { key: "authorized_signature", label: "Signatory label", group: "Payment" },
];
