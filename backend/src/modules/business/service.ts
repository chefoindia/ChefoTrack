import type { NextFunction, Request, Response } from "express";
import mongoose, { type ClientSession, Types } from "mongoose";
import { DateTime } from "luxon";
import { z } from "zod";
import { BizInvoice, BizPayment, BizSettings, Company, Counter, CreditNote, Customer, Quotation, type BizSettingsDoc, type SeriesKey } from "../../models";
import { badRequest, forbidden, notFound } from "../../utils/errors";
import { dateIn } from "../../utils/time";
import { loadSettings } from "../settings/settings.service";
import { computeDocument, isValidGstin, stateCodeOf, type TaxMode } from "./money";

/* ---------------- module switch ---------------- */

/** Quotation & Billing (and the customer list it needs) must be switched on for any change. Reading stays open, so nothing is lost while it is off. */
export function requireBusiness(module: "billing" | "customers" = "billing") {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (req.method === "GET" || req.method === "HEAD") return next();
    const companyId = req.auth?.companyId;
    if (!companyId) return next(forbidden());
    loadSettings(companyId as Types.ObjectId)
      .then(({ settings }) => {
        const f = (settings as unknown as { features?: Record<string, unknown> }).features ?? {};
        const on = module === "customers" ? f.customers === true || f.billing === true : f.billing === true;
        if (on) return next();
        const what = module === "customers" ? "Customer management" : "Quotation & Billing";
        next(forbidden(`${what} is turned off for your company. Turn it on under Settings → Modules & features. Nothing you saved earlier was deleted.`, "FEATURE_DISABLED"));
      })
      .catch(next);
  };
}

export type BizSection = "quotations" | "workOrders" | "invoices" | "payments" | "creditNotes" | "financeReports";
const SECTION_LABEL: Record<BizSection, string> = {
  quotations: "Quotations are",
  workOrders: "Work orders are",
  invoices: "Invoices are",
  payments: "Payments are",
  creditNotes: "Credit notes and refunds are",
  financeReports: "Financial reports are",
};

/** A section of Quotation & Billing is on unless the owner turned it off. Credit notes need invoices. */
export function bizSectionOn(features: Record<string, unknown> | undefined, s: BizSection): boolean {
  const f = features ?? {};
  if (f.billing !== true) return false;
  if (s === "creditNotes" && f.invoices === false) return false;
  return f[s] !== false;
}

/** Changes in a switched-off section are refused. Reading stays open, so links to old documents keep working. */
export function requireBizSection(...sections: BizSection[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (req.method === "GET" || req.method === "HEAD") return next();
    const companyId = req.auth?.companyId;
    if (!companyId) return next(forbidden());
    loadSettings(companyId as Types.ObjectId)
      .then(({ settings }) => {
        const f = (settings as unknown as { features?: Record<string, unknown> }).features;
        const off = sections.find((s) => !bizSectionOn(f, s));
        if (!off) return next();
        next(forbidden(`${SECTION_LABEL[off]} turned off for your company. Turn them on under Settings → Modules & features → Quotation & Billing. Nothing you saved earlier was deleted.`, "FEATURE_DISABLED"));
      })
      .catch(next);
  };
}

/* ---------------- settings ---------------- */

export async function bizSettings(companyId: Types.ObjectId, session?: ClientSession): Promise<BizSettingsDoc> {
  let s = await BizSettings.findOne({ companyId }).session(session ?? null);
  if (!s) {
    const company = await Company.findById(companyId).lean();
    try {
      s = await BizSettings.create(
        [
          {
            companyId,
            legalName: company?.name ?? "",
            phone: company?.phone ?? "",
            email: company?.email ?? "",
            address: { line: company?.address?.line ?? "", city: company?.address?.city ?? "", state: company?.address?.state ?? "", stateCode: stateCodeOf(company?.address?.state), pin: company?.address?.pin ?? "", country: "India" },
            stateCode: stateCodeOf(company?.address?.state),
          },
        ],
        { session },
      ).then((r) => r[0]);
    } catch {
      // Two first requests at once: the other one created it.
      s = await BizSettings.findOne({ companyId }).session(session ?? null);
    }
  }
  return s!;
}

export async function companyTz(companyId: Types.ObjectId) {
  return (await loadSettings(companyId)).tz;
}

export async function today(companyId: Types.ObjectId) {
  return dateIn(await companyTz(companyId));
}

/* ---------------- transactions ---------------- */

/** Runs `fn` in one database transaction: either every write happens or none does. */
export async function tx<T>(fn: (session: ClientSession) => Promise<T>): Promise<T> {
  const session = await mongoose.startSession();
  try {
    let out: T;
    await session.withTransaction(async () => {
      out = await fn(session);
    });
    return out!;
  } finally {
    await session.endSession();
  }
}

/* ---------------- financial year ---------------- */

/** The first day (YYYY-MM-DD) of the financial year that `day` falls in, for a year starting in `fyStartMonth` (1–12). */
export function financialYearStart(day: string, fyStartMonth = 4): string {
  const m = Math.min(12, Math.max(1, Math.round(fyStartMonth) || 4));
  const y = Number(day.slice(0, 4));
  const start = Number(day.slice(5, 7)) >= m ? y : y - 1;
  return `${start}-${String(m).padStart(2, "0")}-01`;
}

/* ---------------- document numbers ---------------- */

function yearPart(fmt: string, date: string, fyStartMonth: number): string {
  const d = DateTime.fromISO(date);
  if (fmt === "none") return "";
  if (fmt === "calendar") return String(d.year);
  const start = d.month >= fyStartMonth ? d.year : d.year - 1;
  if (fyStartMonth === 1) return String(start);
  return fmt === "fy_short" ? `${String(start).slice(2)}-${String(start + 1).slice(2)}` : `${start}-${String(start + 1).slice(2)}`;
}

/**
 * The next number of a series (QUO-2026-0001). The counter only ever goes up, inside the caller's
 * transaction, so a number is never given twice, even after a document is cancelled.
 */
export async function nextNumber(companyId: Types.ObjectId, key: SeriesKey, date: string, session: ClientSession, settings?: BizSettingsDoc): Promise<string> {
  const st = settings ?? (await bizSettings(companyId, session));
  const series = (st.numbering as unknown as Record<string, { prefix: string; start: number; pad: number; yearFormat: string; separator: string }>)[key];
  const year = yearPart(series.yearFormat, date, st.fyStartMonth ?? 4);
  const id = `biz:${companyId}:${key}:${series.prefix}:${year || "all"}`;
  const start = Math.max(1, series.start ?? 1);
  const c = await Counter.findOneAndUpdate(
    { _id: id },
    [{ $set: { seq: { $add: [{ $max: [{ $ifNull: ["$seq", 0] }, start - 1] }, 1] } } }],
    { new: true, upsert: true, session },
  ).lean();
  const sep = series.separator ?? "-";
  return [series.prefix, year, String(c!.seq).padStart(Math.min(8, Math.max(1, series.pad ?? 4)), "0")].filter(Boolean).join(sep);
}

/** The number the next document of a series will get, without using it up (for forms and settings). */
export async function previewNumber(companyId: Types.ObjectId, key: SeriesKey, date: string, st: BizSettingsDoc): Promise<string> {
  const series = (st.numbering as unknown as Record<string, { prefix: string; start: number; pad: number; yearFormat: string; separator: string }>)[key];
  const year = yearPart(series.yearFormat, date, st.fyStartMonth ?? 4);
  const c = await Counter.findById(`biz:${companyId}:${key}:${series.prefix}:${year || "all"}`).lean();
  const seq = Math.max((c as { seq?: number } | null)?.seq ?? 0, Math.max(1, series.start ?? 1) - 1) + 1;
  return [series.prefix, year, String(seq).padStart(Math.min(8, Math.max(1, series.pad ?? 4)), "0")].filter(Boolean).join(series.separator ?? "-");
}

/* ---------------- who did it ---------------- */

export const actor = (req: Request) => ({ by: req.auth?.userId ?? null, byName: req.auth?.name ?? "" });
export const historyEntry = (req: Request, action: string, note = "", meta: unknown = null) => ({ at: new Date(), action, ...actor(req), note, meta });

/* ---------------- inputs shared by quotations, work orders and invoices ---------------- */

const paise = z.number().int("Use whole paise").min(0).max(1e13);
const bp = z.number().int().min(0).max(10000);
export const addressInput = z
  .object({
    line: z.string().trim().max(300).default(""),
    city: z.string().trim().max(80).default(""),
    state: z.string().trim().max(80).default(""),
    stateCode: z.string().trim().max(2).default(""),
    pin: z.string().trim().max(12).default(""),
    country: z.string().trim().max(60).default("India"),
  })
  .partial()
  .transform((a) => ({ ...a, stateCode: a.stateCode || stateCodeOf(a.state) }));

export const lineInput = z
  .object({
    catalogItemId: z.string().regex(/^[a-f\d]{24}$/i).nullish(),
    name: z.string().trim().min(1, "Every line needs a service name").max(200),
    description: z.string().trim().max(2000).default(""),
    category: z.string().trim().max(80).default(""),
    hsnSac: z.string().trim().max(12).default(""),
    quantity: z.number().positive("Quantity must be more than 0").max(1e6),
    unit: z.string().trim().max(20).default("nos"),
    rate: paise,
    discountType: z.enum(["percent", "amount"]).nullish(),
    discountValue: z.number().int().min(0).default(0),
    taxRateBp: bp.default(0),
    actualQuantity: z.number().min(0).max(1e6).nullish(),
  })
  .refine((l) => l.discountType !== "percent" || l.discountValue <= 10000, { message: "A discount cannot be more than 100%.", path: ["discountValue"] });

export const chargeInput = z.object({ label: z.string().trim().min(1).max(120), amount: paise, taxRateBp: bp.default(0) });

export const commercialInput = {
  items: z.array(lineInput).min(1, "Add at least one service line.").max(300),
  charges: z.array(chargeInput).max(20).default([]),
  discount: z.object({ type: z.enum(["percent", "amount"]).nullable(), value: z.number().int().min(0) }).nullish(),
  taxMode: z.enum(["intra", "inter", "none"]).optional(),
  placeOfSupply: z.string().trim().max(2).optional(),
  reverseCharge: z.boolean().default(false),
  roundOff: z.boolean().optional(),
  notes: z.string().trim().max(4000).optional(),
  terms: z.string().trim().max(6000).optional(),
  paymentTerms: z.string().trim().max(1000).optional(),
};

export const serviceLocationInput = z
  .object({ label: z.string().trim().max(120).default(""), ...addressInput.innerType().shape })
  .partial()
  .nullish();

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
export const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

/** Same state = CGST + SGST; different state = IGST; not GST-registered = no tax. A suggestion: the person can change it. */
export function suggestTaxMode(st: BizSettingsDoc, placeOfSupply: string): TaxMode {
  if (st.tax?.regime === "none") return "none";
  if (!st.stateCode || !placeOfSupply) return "intra";
  return st.stateCode === placeOfSupply ? "intra" : "inter";
}

type CommercialBody = {
  items: z.infer<typeof lineInput>[];
  charges?: z.infer<typeof chargeInput>[];
  discount?: { type: "percent" | "amount" | null; value: number } | null;
  taxMode?: TaxMode;
  placeOfSupply?: string;
  reverseCharge?: boolean;
  roundOff?: boolean;
};

/** Lines and totals worked out on the server from what was typed. */
export function buildCommercial(body: CommercialBody, st: BizSettingsDoc, fallbackPlace: string) {
  const placeOfSupply = body.placeOfSupply || fallbackPlace || st.stateCode || "";
  const taxMode: TaxMode = st.tax?.regime === "none" ? "none" : (body.taxMode ?? suggestTaxMode(st, placeOfSupply));
  const roundOff = body.roundOff ?? st.tax?.roundOff ?? true;
  const items = body.items.map((l) => ({ ...l, quantity: Math.round(l.quantity * 1000) / 1000 }));
  // Work orders bill what was actually done where it differs from the quote.
  const billed = items.map((l) => ({ ...l, quantity: l.actualQuantity ?? l.quantity }));
  const r = computeDocument(billed, body.charges ?? [], body.discount ?? null, taxMode, roundOff);
  return {
    items: items.map((l, i) => ({ ...l, catalogItemId: l.catalogItemId ? new Types.ObjectId(l.catalogItemId) : null, discountType: l.discountType ?? null, ...r.items[i] })),
    charges: (body.charges ?? []).map((c, i) => ({ ...c, ...r.charges[i] })),
    discount: body.discount?.type ? body.discount : { type: null, value: 0 },
    taxMode,
    placeOfSupply,
    reverseCharge: !!body.reverseCharge,
    roundOff,
    totals: r.totals,
  };
}

/** The customer as printed on a document, from the customer record. */
export async function customerSnapshot(companyId: Types.ObjectId, customerId: string | Types.ObjectId, session?: ClientSession) {
  const c = await Customer.findOne({ _id: customerId, companyId }).session(session ?? null).lean();
  if (!c) throw notFound("Customer");
  return {
    customer: c,
    snapshot: { name: c.name, contactPerson: c.contactPerson, phone: c.phone, email: c.email, gstin: c.gstin, billingAddress: c.billingAddress },
    place: c.gstin && isValidGstin(c.gstin) ? c.gstin.slice(0, 2) : (c.billingAddress?.stateCode ?? ""),
  };
}

/* ---------------- invoice balances ---------------- */

/** Paid, credited and balance of an invoice, worked out from confirmed payments and credit notes, then saved. */
export async function recomputeInvoice(invoiceId: Types.ObjectId, session: ClientSession) {
  const inv = await BizInvoice.findById(invoiceId).session(session);
  if (!inv) return null;
  const pays = await BizPayment.find({ "allocations.invoiceId": invoiceId, status: { $in: ["confirmed", "refunded"] } }, { allocations: 1 }).session(session).lean();
  const paid = pays.reduce(
    (a, p) => a + p.allocations.filter((x) => String(x.invoiceId) === String(invoiceId)).reduce((s, x) => s + x.amount - (x.releasedAmount ?? 0), 0),
    0,
  );
  const credits = await CreditNote.find({ invoiceId }, { amount: 1 }).session(session).lean();
  const credited = credits.reduce((a, c) => a + c.amount, 0);
  inv.amountPaid = paid;
  inv.creditedAmount = credited;
  inv.balance = (inv.totals?.grandTotal ?? 0) - paid - credited;
  if (inv.status !== "draft" && inv.status !== "cancelled") {
    if (credited > 0 && credited >= (inv.totals?.grandTotal ?? 0)) inv.status = "credited";
    else if (inv.balance <= 0) inv.status = "paid";
    else if (paid > 0 || credited > 0) inv.status = "partially_paid";
    else inv.status = "issued";
  }
  await inv.save({ session });
  return inv;
}

/** How much of a confirmed payment is not yet applied to an invoice nor refunded. */
export function unallocated(p: { amount: number; refundedAmount?: number | null; allocations?: { amount: number; releasedAmount?: number | null }[] }) {
  const applied = (p.allocations ?? []).reduce((a, x) => a + x.amount - (x.releasedAmount ?? 0), 0);
  return p.amount - applied - (p.refundedAmount ?? 0);
}

/** Overdue = issued, money still owed, due date gone by. Shown as a status; worked out on reading. */
export function displayStatus(inv: { status: string; balance?: number | null; dueDate?: string | null }, day: string) {
  if ((inv.status === "issued" || inv.status === "partially_paid") && (inv.balance ?? 0) > 0 && inv.dueDate && inv.dueDate < day) return "overdue";
  return inv.status;
}

/* ---------------- quotation expiry ---------------- */

/** Sent quotations past their "valid until" date become expired. Cheap; runs before lists and reads. */
export async function expireQuotations(companyId: Types.ObjectId, day: string) {
  await Quotation.updateMany(
    { companyId, status: { $in: ["sent", "viewed"] }, validUntil: { $lt: day } },
    { $set: { status: "expired" }, $push: { history: { at: new Date(), action: "expired", byName: "ChefoTrack", note: "Passed its valid-until date." } } },
  );
}

export const assertGstin = (g?: string | null) => {
  if (g && !isValidGstin(g)) throw badRequest("That GSTIN is not valid. It has 15 characters, like 21AAACB1234C1Z5, and the last one is a check digit.", [{ path: "gstin", message: "Not a valid GSTIN" }], "VALIDATION");
};

/* ---------------- notifying the team ---------------- */

/** In-app notice to the owner and every staff member whose role holds `perm` (a quotation approved on the link, …). */
export async function notifyHolders(companyId: Types.ObjectId, perm: string, type: string, title: string, body: string, data: Record<string, unknown> = {}) {
  const { CompanySettings, DEFAULT_ROLE_PERMISSIONS, User } = await import("../../models");
  const { notifyUser } = await import("../../services/notify");
  const s = await CompanySettings.findOne({ companyId }, { permissions: 1 }).lean();
  const saved = (s?.permissions ?? {}) as Record<string, string[] | undefined>;
  const roles = ["company_owner", ...(["company_admin", "supervisor", "accountant", "manager"] as const).filter((r) => (saved[r] ?? DEFAULT_ROLE_PERMISSIONS[r]).includes(perm))];
  const users = await User.find({ companyId, status: "active", role: { $in: roles } }, { _id: 1 }).lean();
  await Promise.all(users.map((u) => notifyUser(companyId, u._id, type, title, body, data).catch(() => undefined)));
}

/**
 * Every version of a quotation (the original and its revisions). A revised approved quotation stays
 * approved, so "is there already a work order / invoice" and "which advances belong to this job"
 * must be asked of the whole family, not of one version.
 */
export async function quotationFamily(companyId: Types.ObjectId, q: { _id: Types.ObjectId; rootId?: Types.ObjectId | null }, session?: ClientSession) {
  const root = q.rootId ?? q._id;
  return Quotation.find({ companyId, $or: [{ _id: root }, { rootId: root }] }, { _id: 1, number: 1, workOrderId: 1, revision: 1 })
    .sort({ revision: 1 })
    .session(session ?? null)
    .lean();
}
