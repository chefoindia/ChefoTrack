"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import { useAuth } from "./auth";
import { useFeatureOn } from "./queries";
import type { Tone } from "./labels";
import { formatAmount } from "./money";

/* Quotation & Billing in the portal. Shapes mirror backend/src/models/business.ts.
   Money is whole paise everywhere; only the screen shows rupees. */

export const API = "/business";

/* ---------------- money on screen ---------------- */

/** 123450 → "₹1,234.50". */
export const inr = (paise?: number | null, currency = "INR") => (paise == null ? "—" : `${currency === "INR" ? "₹" : `${currency} `}${formatAmount(paise, currency)}`);
/** 123400 → "₹1,234" (whole rupees, for cards and charts). */
export const inrShort = (paise?: number | null) => {
  if (paise == null) return "—";
  const r = Math.round(paise / 100);
  const abs = Math.abs(r);
  if (abs >= 1e7) return `₹${(r / 1e7).toFixed(2).replace(/\.?0+$/, "")} Cr`;
  if (abs >= 1e5) return `₹${(r / 1e5).toFixed(2).replace(/\.?0+$/, "")} L`;
  return `₹${formatAmount(r * 100).slice(0, -3)}`;
};
/** What someone typed ("1,234.5") → paise (123450). Null when it is not a number. */
export function toPaise(v: string | number | null | undefined): number | null {
  if (v === null || v === undefined) return null;
  const s = String(v).replace(/[₹,\s]/g, "");
  if (s === "") return null;
  if (!/^-?\d*(\.\d{0,2})?$/.test(s)) return null;
  const [w, f = ""] = s.split(".");
  const neg = w.startsWith("-");
  const whole = Math.abs(Number(w || "0"));
  const p = whole * 100 + Number((f + "00").slice(0, 2));
  return neg ? -p : p;
}
/** paise → "1234.50" for an input box; empty for 0 when `blankZero`. */
export const rupeesInput = (paise?: number | null, blankZero = false) => (paise == null || (blankZero && !paise) ? "" : (paise / 100).toFixed(2).replace(/\.00$/, ""));
/** 1800 → "18". */
export const bpToPct = (bp?: number | null) => (bp == null ? "" : String(bp / 100));
export const pctToBp = (v: string | number) => Math.round(Number(v) * 100);
export const pct = (bp?: number | null) => (bp == null ? "—" : `${bp / 100}%`);

/* ---------------- shapes ---------------- */

export interface Address {
  line?: string;
  city?: string;
  state?: string;
  stateCode?: string;
  pin?: string;
  country?: string;
}
export interface CustomerLocation extends Address {
  _id?: string;
  label: string;
  contactPerson?: string;
  phone?: string;
  notes?: string;
}
export interface Customer {
  _id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  billingAddress: Address;
  locations: CustomerLocation[];
  gstin: string;
  type: "individual" | "business" | "government" | "other";
  notes: string;
  status: "active" | "inactive";
  outstanding?: number;
  openInvoices?: number;
  createdAt: string;
}
export interface ServiceItem {
  _id: string;
  name: string;
  description: string;
  category: string;
  unit: string;
  rate: number;
  taxRateBp: number;
  hsnSac: string;
  active: boolean;
}
export interface Line {
  _id?: string;
  catalogItemId?: string | null;
  name: string;
  description?: string;
  category?: string;
  hsnSac?: string;
  quantity: number;
  unit?: string;
  rate: number;
  discountType?: "percent" | "amount" | null;
  discountValue?: number;
  taxRateBp?: number;
  gross?: number;
  discount?: number;
  docDiscount?: number;
  taxable?: number;
  cgst?: number;
  sgst?: number;
  igst?: number;
  total?: number;
  actualQuantity?: number | null;
  source?: "quotation" | "additional" | "manual";
  approvalStatus?: "approved" | "pending" | "rejected";
  approval?: Approval | null;
  /** Work-order line taken off the job: kept, struck through, never billed. */
  removed?: boolean;
  removedNote?: string;
}
export interface Charge {
  _id?: string;
  label: string;
  amount: number;
  taxRateBp?: number;
  total?: number;
}
export interface Totals {
  subtotal: number;
  itemDiscount: number;
  docDiscount: number;
  taxable: number;
  chargesTaxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  tax: number;
  roundOff: number;
  grandTotal: number;
  taxBreakup: { rateBp: number; taxable: number; cgst: number; sgst: number; igst: number }[];
}
export interface Party {
  name: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  gstin?: string;
  billingAddress?: Address;
}
export interface Approval {
  at: string;
  method: string;
  approverName: string;
  note?: string;
  attachmentUrl?: string | null;
  recordedByName?: string;
}
export interface HistoryEntry {
  at: string;
  action: string;
  byName?: string;
  note?: string;
}
export type TaxMode = "intra" | "inter" | "none";
interface Commercial {
  items: Line[];
  charges: Charge[];
  discount?: { type: "percent" | "amount" | null; value: number } | null;
  taxMode: TaxMode;
  placeOfSupply: string;
  reverseCharge: boolean;
  roundOff: boolean;
  totals: Totals;
  notes: string;
  terms: string;
  paymentTerms: string;
}
interface Common extends Commercial {
  _id: string;
  customerId: string;
  customer: Party;
  serviceLocation?: (Address & { label?: string }) | null;
  history: HistoryEntry[];
  createdAt: string;
  updatedAt: string;
}
export interface Quotation extends Common {
  number: string;
  baseNumber: string;
  revision: number;
  rootId: string | null;
  isLatest: boolean;
  changeNote: string;
  status: string;
  date: string;
  validUntil: string;
  reference: string;
  title: string;
  assignedEmployeeId?: { _id: string; name: string; code?: string } | string | null;
  advance: { type: "none" | "fixed" | "percent"; value: number; amount: number };
  sentAt?: string | null;
  sentTo?: string;
  viewedAt?: string | null;
  approval?: Approval | null;
  rejection?: { at?: string | null; reason?: string; by?: string };
  workOrderId?: string | null;
}
export interface Employee {
  _id: string;
  name: string;
  code?: string;
  photoUrl?: string | null;
  phone?: string;
}
export interface WorkOrder extends Common {
  number: string;
  quotationId: string | null;
  quotationNumber: string;
  title: string;
  description: string;
  status: string;
  scheduledDate: string | null;
  actualDate: string | null;
  completedAt: string | null;
  assignedEmployeeIds: Employee[];
  quotedTotal: number;
  completionNotes: string;
  attachments: { url: string; name: string; kind: string; at: string }[];
  invoiceId?: string | null;
  pendingApprovals?: number;
}
export interface Invoice extends Common {
  number: string | null;
  status: string;
  displayStatus?: string;
  date: string;
  dueDate: string;
  quotationIds: string[];
  workOrderIds: string[];
  reference: string;
  title: string;
  amountPaid: number;
  creditedAmount: number;
  balance: number;
  issuedAt?: string | null;
  cancelReason?: string;
  lastReminderAt?: string | null;
}
export interface Allocation {
  _id: string;
  invoiceId: string;
  invoiceNumber: string;
  amount: number;
  releasedAmount?: number;
  releasedNote?: string;
  at: string;
}
export interface Payment {
  _id: string;
  customerId: string;
  customerName: string;
  number: string;
  receiptNumber: string | null;
  date: string;
  amount: number;
  method: string;
  reference: string;
  notes: string;
  status: string;
  kind: "advance" | "invoice" | "on_account";
  quotationId?: string | null;
  workOrderId?: string | null;
  allocations: Allocation[];
  refundedAmount: number;
  recordedByName?: string;
  confirmedAt?: string | null;
  reversal?: { at?: string | null; reason?: string; byName?: string };
  history: HistoryEntry[];
  unallocated?: number;
  createdAt: string;
}
export interface CreditNote {
  _id: string;
  customerId: string;
  customer: Party;
  number: string;
  invoiceId: string;
  invoiceNumber: string;
  date: string;
  kind: "full" | "partial";
  reason: string;
  taxable: number;
  tax: number;
  amount: number;
  createdByName?: string;
}
export interface Refund {
  _id: string;
  customerId: string;
  customerName: string;
  number: string;
  paymentId: string;
  paymentNumber: string;
  invoiceId?: string | null;
  date: string;
  amount: number;
  method: string;
  reference: string;
  reason: string;
  approvedByName?: string;
}
export interface Paged<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
}

export interface Series {
  prefix: string;
  start: number;
  pad: number;
  yearFormat: "calendar" | "fy" | "fy_short" | "none";
  separator: "-" | "/" | "" | "_";
}
export interface BizSettings {
  legalName: string;
  gstin: string;
  pan: string;
  stateCode: string;
  address: Address;
  phone: string;
  email: string;
  website: string;
  currency: string;
  dateFormat: string;
  fyStartMonth: number;
  numbering: Record<SeriesKey, Series>;
  tax: { regime: "gst" | "none"; rates: number[]; defaultRateBp: number; roundOff: boolean; showHsnSac: boolean };
  defaults: {
    quotationValidityDays: number;
    invoiceDueDays: number;
    quotationTerms: string;
    invoiceTerms: string;
    paymentTerms: string;
    notes: string;
    advanceType: "none" | "fixed" | "percent";
    advanceValue: number;
    /** Extra work on a work order waits for the customer's approval before it is billed. */
    additionalWorkNeedsApproval?: boolean;
  };
  bank: { accountName: string; accountNumber: string; ifsc: string; bankName: string; branch: string; upiId: string };
  signature: { imageUrl: string | null; stampUrl: string | null; label: string };
  paymentMethods: { key: string; label: string; active: boolean }[];
  units: string[];
  categories: string[];
}
export type SeriesKey = "quotation" | "invoice" | "payment" | "receipt" | "work_order" | "credit_note" | "refund";
export const SERIES_LABEL: Record<SeriesKey, string> = {
  quotation: "Quotations",
  invoice: "Invoices",
  payment: "Payments",
  receipt: "Receipts",
  work_order: "Work orders",
  credit_note: "Credit notes",
  refund: "Refunds",
};

export interface BizMeta {
  today: string;
  currency: string;
  states: { code: string; name: string }[];
  company: { legalName: string; gstin: string; stateCode: string; stateName: string; registered: boolean };
  tax: BizSettings["tax"];
  defaults: BizSettings["defaults"];
  paymentMethods: { key: string; label: string }[];
  units: string[];
  categories: string[];
  dateFormat: string;
  /** Month the financial year starts (1–12), from Billing settings. */
  fyStartMonth?: number;
  /** First day of the current financial year (YYYY-MM-DD). */
  fyStart?: string;
  hasBank: boolean;
  uploads: boolean;
  nextNumbers: Record<SeriesKey, string>;
}

/* ---------------- shared lookups ---------------- */

/** Tax rates, units, states, payment methods and next numbers. */
export function useBizMeta(enabled = true) {
  const featureOn = useFeatureOn();
  return useQuery({
    queryKey: ["biz", "meta"],
    queryFn: () => api.get<BizMeta>(`${API}/meta`),
    enabled: enabled && featureOn("billing"),
    staleTime: 60_000,
  });
}

export function useCustomerOptions(enabled = true) {
  return useQuery({
    queryKey: ["biz", "customers", "options"],
    queryFn: () => api.get<Paged<Customer>>(`${API}/customers`, { limit: 200 }),
    enabled,
    staleTime: 30_000,
    select: (d) => d.items,
  });
}

export function useCatalog(enabled = true) {
  return useQuery({
    queryKey: ["biz", "catalog"],
    queryFn: () => api.get<{ items: ServiceItem[] }>(`${API}/catalog`),
    enabled,
    staleTime: 60_000,
    select: (d) => d.items,
  });
}

/** Whether the module is on; with a section, whether that section of it is on (each has its own switch). */
export function useBillingOn(section?: "quotations" | "workOrders" | "invoices" | "payments" | "creditNotes" | "financeReports") {
  const featureOn = useFeatureOn();
  return featureOn(section ?? "billing");
}

export const methodLabel = (key: string, meta?: BizMeta) =>
  meta?.paymentMethods.find((m) => m.key === key)?.label ?? ({ cash: "Cash", upi: "UPI", bank_transfer: "Bank transfer", neft_rtgs: "NEFT / RTGS", cheque: "Cheque", card: "Card", other: "Other" } as Record<string, string>)[key] ?? key;

export const addressText = (a?: Address | null) =>
  a ? [a.line, a.city, a.state, a.pin].filter(Boolean).join(", ") : "";

export const refName = (v: unknown) => (v && typeof v === "object" && "name" in (v as object) ? (v as { name: string }).name : "");

/** A new id for the browser's "create" call, so pressing Save twice makes one record. */
export const requestId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

/* ---------------- labels ---------------- */

export const quotationStatus: Record<string, { label: string; tone: Tone }> = {
  draft: { label: "Draft", tone: "neutral" },
  sent: { label: "Sent", tone: "info" },
  viewed: { label: "Viewed", tone: "brand" },
  approved: { label: "Approved", tone: "success" },
  rejected: { label: "Rejected", tone: "danger" },
  expired: { label: "Expired", tone: "warning" },
  revised: { label: "Revised", tone: "neutral" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};
export const workOrderStatus: Record<string, { label: string; tone: Tone }> = {
  pending: { label: "Pending", tone: "neutral" },
  scheduled: { label: "Scheduled", tone: "info" },
  in_progress: { label: "In progress", tone: "brand" },
  on_hold: { label: "On hold", tone: "warning" },
  completed: { label: "Completed", tone: "success" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};
export const invoiceStatus: Record<string, { label: string; tone: Tone }> = {
  draft: { label: "Draft", tone: "neutral" },
  issued: { label: "Unpaid", tone: "info" },
  partially_paid: { label: "Part paid", tone: "accent" },
  paid: { label: "Paid", tone: "success" },
  overdue: { label: "Overdue", tone: "danger" },
  cancelled: { label: "Cancelled", tone: "neutral" },
  credited: { label: "Credited", tone: "neutral" },
};
export const paymentStatus: Record<string, { label: string; tone: Tone }> = {
  pending: { label: "Pending", tone: "warning" },
  confirmed: { label: "Confirmed", tone: "success" },
  failed: { label: "Failed", tone: "danger" },
  reversed: { label: "Reversed", tone: "danger" },
  refunded: { label: "Refunded", tone: "neutral" },
};
export const paymentKind: Record<string, string> = { advance: "Advance", invoice: "Against invoice", on_account: "On account" };
export const approvalMethods: { value: string; label: string }[] = [
  { value: "signed_document", label: "Signed document" },
  { value: "email", label: "E-mail" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "verbal", label: "Verbal / phone call" },
  { value: "in_person", label: "In person" },
  { value: "other", label: "Other" },
];
export const approvalMethodLabel = (m?: string) => (m === "approval_link" ? "Approval link" : approvalMethods.find((a) => a.value === m)?.label ?? m ?? "");
export const customerType: Record<string, string> = { business: "Business", individual: "Individual", government: "Government", other: "Other" };

/** "status:in_progress" → "Status: in progress", "approved" → "Approved". */
export const historyLabel = (a: string) => {
  if (a.startsWith("status:")) return `Moved to ${a.slice(7).replace(/_/g, " ")}`;
  const m: Record<string, string> = {
    created: "Created",
    updated: "Edited",
    sent: "Sent",
    viewed: "Opened by customer",
    approved: "Approved",
    rejected: "Rejected",
    expired: "Expired",
    cancelled: "Cancelled",
    revised: "Revised",
    converted: "Converted to work order",
    issued: "Issued",
    reminder: "Reminder sent",
    credited: "Credit note",
    confirmed: "Confirmed",
    failed: "Marked failed",
    reversed: "Reversed",
    allocated: "Applied to invoice",
    unallocated: "Taken off invoice",
    refunded: "Refunded",
    additional: "Additional work added",
    attachment: "File attached",
    tasks: "Tasks created",
    duplicated: "Duplicated",
  };
  return m[a] ?? a.replace(/[_.:]/g, " ").replace(/^\w/, (c) => c.toUpperCase());
};

/** Who may do what in Quotation & Billing (the server checks every call; this only hides buttons). */
export function useBizCan() {
  const { can } = useAuth();
  return can;
}
