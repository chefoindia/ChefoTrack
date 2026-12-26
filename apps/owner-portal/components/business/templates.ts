import type { Tone } from "@/lib/labels";

/* Types for document templates and the designer. Kept out of page files. */

export const DOC_TYPES = ["quotation", "invoice", "receipt", "work_order", "credit_note", "statement", "report"] as const;
export type DocType = (typeof DOC_TYPES)[number];
export const DOC_LABEL: Record<DocType, string> = {
  quotation: "Quotation",
  invoice: "Invoice",
  receipt: "Payment receipt",
  work_order: "Work order",
  credit_note: "Credit note",
  statement: "Customer statement",
  report: "Financial report",
};

export type Align = "left" | "center" | "right";
export interface SectionStyle {
  fontSize?: number;
  align?: Align;
  color?: string;
  background?: string | null;
  marginTop?: number;
  padding?: number;
  border?: boolean;
  bold?: boolean;
}
export interface Section {
  id: string;
  type: string;
  enabled: boolean;
  options: Record<string, unknown>;
  style: SectionStyle;
}
export interface Column {
  key: string;
  label: string;
  show: boolean;
  width: number;
}
export interface Design {
  page: { size: "A4" | "LETTER" | "LEGAL" | "A5"; orientation: "portrait" | "landscape"; margins: { top: number; right: number; bottom: number; left: number } };
  font: "Helvetica" | "Times" | "Courier";
  baseSize: number;
  colors: Record<"primary" | "accent" | "text" | "muted" | "border" | "tableHeaderBg" | "tableHeaderText" | "stripe" | "pageBg", string>;
  table: { style: "lined" | "striped" | "boxed" | "minimal"; columns: Column[]; showDescription: boolean };
  logo: { show: boolean; width: number; align: Align; url?: string | null };
  pageNumbers: { show: boolean; align: Align; text: string };
  watermark: { show: boolean; text: string };
  sections: Section[];
}
export interface DocTemplate {
  _id: string;
  docType: DocType;
  name: string;
  preset: string;
  design: Design;
  draft?: Design | null;
  isDefault: boolean;
  version: number;
  versions?: { version: number; design: Design; savedAt: string; savedBy: string; note: string }[];
  archivedAt: string | null;
  updatedAt: string;
}
export interface PresetInfo {
  key: string;
  name: string;
  description: string;
  design: Design;
}
export interface PresetsResp {
  presets: Record<DocType, PresetInfo[]>;
  sectionTypes: string[];
  itemColumns: string[];
  variables: { key: string; label: string; group: string }[];
}

export const SECTION_LABEL: Record<string, { label: string; hint: string }> = {
  header: { label: "Letterhead", hint: "Logo, company name, address, GSTIN" },
  title: { label: "Document title", hint: "QUOTATION, TAX INVOICE…" },
  meta: { label: "Number and dates", hint: "Number, date, due date, reference" },
  parties: { label: "Customer / bill to", hint: "Billing and service address" },
  items: { label: "Items table", hint: "Services, quantities, rates" },
  totals: { label: "Totals", hint: "Subtotal, GST, grand total" },
  amount_words: { label: "Amount in words", hint: "Rupees … only" },
  tax_summary: { label: "GST summary", hint: "Tax by rate and SAC/HSN" },
  payment_summary: { label: "Payment summary", hint: "Advance, paid, balance" },
  receipt_details: { label: "Receipt details", hint: "Amount, method, invoices paid" },
  statement_table: { label: "Statement table", hint: "Running balance" },
  report_table: { label: "Report table", hint: "The report rows" },
  bank: { label: "Bank details", hint: "Account, IFSC, UPI" },
  qr: { label: "QR code", hint: "UPI payment or document link" },
  notes: { label: "Notes", hint: "The document's notes" },
  terms: { label: "Terms", hint: "Terms and payment terms" },
  signature: { label: "Signature", hint: "Authorised signatory, stamp" },
  custom_text: { label: "Custom text", hint: "Your own text with fields" },
  divider: { label: "Divider line", hint: "" },
  spacer: { label: "Space", hint: "" },
  footer: { label: "Footer", hint: "Printed at the bottom of each page" },
};

export const COLOR_LABEL: Record<keyof Design["colors"], string> = {
  primary: "Main colour",
  accent: "Accent",
  text: "Text",
  muted: "Secondary text",
  border: "Lines",
  tableHeaderBg: "Table header",
  tableHeaderText: "Table header text",
  stripe: "Row stripe",
  pageBg: "Page background",
};

export const templateTone = (t: DocTemplate): Tone => (t.archivedAt ? "neutral" : t.isDefault ? "success" : "info");
