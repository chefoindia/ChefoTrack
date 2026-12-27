import { DateTime } from "luxon";
import type { Tone } from "@/lib/labels";

/* Billing: ₹ per active employee per month, prorated by day. No plans, no
   limits, nothing is ever blocked. Shapes mirror backend/src/modules/billing. */

export interface Pricing {
  pricePerEmployee: number;
  gstPercent: number;
  currency: string;
  freeTrialDays: number;
  /** Paid modules: flat price per company per month. */
  addons?: Record<string, { name: string; price: number }>;
}

/** A paid module's charge for a month (Quotation & Billing). */
export interface AddonLine {
  key: string;
  name: string;
  price: number;
  days: number;
  freeDays: number;
  firstDay: string | null;
  lastDay: string | null;
  amount: number;
  on?: boolean;
  projectedDays?: number;
  projectedAmount?: number;
}

export interface UsageLine {
  employeeId: string;
  name: string;
  code: string;
  status?: string;
  days: number;
  freeDays: number;
  firstDay: string | null;
  lastDay: string | null;
  amount: number;
  projectedDays?: number;
  projectedAmount?: number;
}

export interface MonthUsage {
  period: string;
  periodStart: string;
  periodEnd: string;
  daysInMonth: number;
  countedUpTo: string;
  running: boolean;
  pricePerEmployee: number;
  gstPercent: number;
  trialEndsOn: string | null;
  lines: UsageLine[];
  employees: number;
  activeNow?: number;
  employeeDays: number;
  freeEmployeeDays: number;
  addons?: AddonLine[];
  employeeSubtotal?: number;
  addonSubtotal?: number;
  subtotal: number;
  gstAmount: number;
  total: number;
  projectedTotal: number;
}

export interface DailyUsage {
  day: string;
  count: number;
  estimated: boolean;
}

export interface Party {
  name?: string;
  address?: string;
  phone?: string;
  email?: string;
  gstin?: string;
  code?: string;
  upi?: string;
}

export interface Invoice {
  _id: string;
  number: string;
  period: string;
  periodStart: string;
  periodEnd: string;
  daysInMonth: number;
  pricePerEmployee: number;
  currency: string;
  lines?: UsageLine[];
  addons?: AddonLine[];
  employees: number;
  employeeDays: number;
  freeEmployeeDays: number;
  trialEndsOn?: string | null;
  subtotal: number;
  gstPercent: number;
  gstAmount: number;
  total: number;
  status: "unpaid" | "paid" | "void";
  issuedAt: string;
  dueOn?: string | null;
  paidAt?: string | null;
  paymentNote?: string;
  billTo?: Party;
  seller?: Party;
  paidAmount?: number;
  companyId?: string;
}

export interface PaymentRow {
  _id: string;
  invoiceId: string;
  amount: number;
  method: string;
  status: string;
  provider: string;
  reference?: string;
  note?: string;
  paidAt: string;
  recordedBy?: string;
  invoice?: { _id: string; number: string; period: string } | null;
}

export interface Gateway {
  provider: string | null;
  active: boolean;
  configured: boolean;
  methods: readonly { key: string; label: string; hint: string }[];
  message: string;
}

export interface BillingSummary {
  pricing: Pricing;
  seller: Party;
  gateway: Gateway;
  trialEndsOn: string | null;
  customerSince: string | null;
  today: string;
  month: MonthUsage;
  daily: DailyUsage[];
  invoices: Invoice[];
  due: { count: number; amount: number };
  lifetime: { invoices: number; billed: number; paid: number };
  nextInvoiceOn: string;
}

export interface BillingProfile {
  legalName: string;
  address: string;
  gstin: string;
  email: string;
  phone: string;
}

const inrFmt = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const inrWhole = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
/** ₹1,230.90 */
export const inr = (n?: number | null) => (n == null ? "—" : inrFmt.format(n));
/** ₹99 (no paise when whole) */
export const inrShort = (n?: number | null) => (n == null ? "—" : Number.isInteger(n) ? inrWhole.format(n) : inrFmt.format(n));

/** "2026-11" → "November 2026" */
export const monthName = (period: string, fmt = "LLLL yyyy") => DateTime.fromISO(`${period}-01`).toFormat(fmt);

export const invoiceStatus: Record<string, { label: string; tone: Tone }> = {
  unpaid: { label: "Unpaid", tone: "warning" },
  paid: { label: "Paid", tone: "success" },
  void: { label: "Cancelled", tone: "neutral" },
};

export const paymentMethod: Record<string, string> = {
  upi: "UPI",
  bank_transfer: "Bank transfer",
  cash: "Cash",
  cheque: "Cheque",
  card: "Card",
  netbanking: "Net banking",
  other: "Other",
};

/** "1–31 Dec" style range for a usage line. */
export function dayRange(a?: string | null, b?: string | null) {
  if (!a || !b) return "—";
  const x = DateTime.fromISO(a);
  const y = DateTime.fromISO(b);
  if (a === b) return x.toFormat("d LLL");
  return x.month === y.month ? `${x.toFormat("d")}–${y.toFormat("d LLL")}` : `${x.toFormat("d LLL")} – ${y.toFormat("d LLL")}`;
}
