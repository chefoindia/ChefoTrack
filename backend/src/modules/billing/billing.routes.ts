import { Router } from "express";
import { DateTime } from "luxon";
import { Types } from "mongoose";
import { z } from "zod";
import { authenticate, cid, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { Company, Invoice, Payment, Subscription } from "../../models";
import { ah, badRequest, notFound } from "../../utils/errors";
import { audit } from "../../utils/audit";
import { dateIn } from "../../utils/time";
import { billTo, computeMonth, dailyUsage, monthOf, pricing, seller } from "./billing.service";
import { createOrder, gatewayStatus } from "./payments.service";
import { isValidGstin } from "../business/money";

/* The company's own billing. Owners and admins only. Nothing here can block
   the company: an unpaid invoice is only ever shown as unpaid. */
const r = Router();
r.use(authenticate, requireRole("company_owner", "company_admin"));
const objId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const PERIOD = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use YYYY-MM");
const LIST = { lines: 0, billTo: 0, seller: 0 };
const r2 = (n: number) => Math.round(n * 100) / 100;

async function companyTz(companyId: Types.ObjectId) {
  const c = await Company.findById(companyId, { timezone: 1, createdAt: 1 }).lean();
  return { tz: c?.timezone || "Asia/Kolkata", createdAt: c?.createdAt as Date | undefined };
}

/** Paid amount per invoice id. */
async function paidMap(ids: Types.ObjectId[]) {
  const rows = await Payment.aggregate([{ $match: { invoiceId: { $in: ids }, status: "succeeded" } }, { $group: { _id: "$invoiceId", n: { $sum: "$amount" } } }]);
  return new Map(rows.map((x) => [String(x._id), r2(x.n)]));
}

r.get(
  "/summary",
  ah(async (req, res) => {
    const companyId = cid(req);
    const { tz, createdAt } = await companyTz(companyId);
    const today = dateIn(tz);
    const period = DateTime.fromISO(today).toFormat("yyyy-MM");
    const [month, invoices, sub] = await Promise.all([
      computeMonth(companyId, period),
      Invoice.find({ companyId, status: { $ne: "void" } }, LIST).sort({ period: -1 }).limit(36).lean(),
      Subscription.findOne({ companyId }, { trialEndsAt: 1 }).lean(),
    ]);
    const paid = await paidMap(invoices.map((i) => i._id));
    const withPaid = invoices.map((i) => ({ ...i, paidAmount: paid.get(String(i._id)) ?? (i.status === "paid" ? i.total : 0) }));
    const unpaid = withPaid.filter((i) => i.status === "unpaid");
    const all = await Invoice.find({ companyId, status: { $ne: "void" } }, { total: 1 }).lean();
    res.json({
      pricing: pricing(),
      seller: seller(),
      gateway: gatewayStatus(),
      trialEndsOn: sub?.trialEndsAt ? dateIn(tz, sub.trialEndsAt) : null,
      customerSince: createdAt ? dateIn(tz, createdAt) : null,
      today,
      month,
      daily: await dailyUsage(companyId, period),
      invoices: withPaid,
      due: { count: unpaid.length, amount: r2(unpaid.reduce((s, i) => s + i.total - i.paidAmount, 0)) },
      lifetime: { invoices: all.length, billed: r2(all.reduce((s, i) => s + i.total, 0)), paid: r2([...paid.values()].reduce((s, n) => s + n, 0)) },
      nextInvoiceOn: DateTime.fromISO(monthOf(period).end).plus({ days: 1 }).toISODate(),
    });
  }),
);

/** Usage of any month: per-employee lines and active employees per day. */
r.get(
  "/usage",
  validate(z.object({ period: PERIOD }), "query"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const { tz } = await companyTz(companyId);
    const period = req.query.period as string;
    if (period > DateTime.fromISO(dateIn(tz)).toFormat("yyyy-MM")) throw badRequest("That month has not started yet.");
    const month = await computeMonth(companyId, period);
    res.json({ month, daily: await dailyUsage(companyId, period) });
  }),
);

r.get(
  "/invoices/:id",
  validate(z.object({ id: objId }), "params"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const inv = await Invoice.findOne({ _id: new Types.ObjectId(req.params.id as string), companyId, status: { $ne: "void" } }).lean();
    if (!inv) throw notFound("Invoice");
    const payments = await Payment.find({ invoiceId: inv._id, status: "succeeded" }).sort({ paidAt: 1 }).lean();
    const paidAmount = r2(payments.reduce((s, p) => s + p.amount, 0));
    res.json({ invoice: inv, payments, paidAmount, balance: r2(Math.max(0, inv.total - paidAmount)), gateway: gatewayStatus() });
  }),
);

/** Start an online payment. The gateway is not switched on yet: answers 503 PAYMENT_GATEWAY_INACTIVE. */
r.post(
  "/invoices/:id/pay",
  requireRole("company_owner"),
  validate(z.object({ method: z.enum(["upi", "card", "netbanking"]) })),
  ah(async (req, res) => {
    res.json(await createOrder(cid(req), req.params.id as string, req.body.method));
  }),
);

r.get(
  "/payments",
  ah(async (req, res) => {
    const companyId = cid(req);
    const items = await Payment.find({ companyId, status: "succeeded" }).sort({ paidAt: -1 }).limit(100).lean();
    const invs = await Invoice.find({ _id: { $in: items.map((p) => p.invoiceId) } }, { number: 1, period: 1 }).lean();
    const byId = new Map(invs.map((i) => [String(i._id), i]));
    res.json({ items: items.map((p) => ({ ...p, invoice: byId.get(String(p.invoiceId)) ?? null })) });
  }),
);

/* ---------- billing details printed on invoices ---------- */
const profileBody = z.object({
  legalName: z.string().trim().max(160).default(""),
  address: z.string().trim().max(400).default(""),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    // Same check as the business GSTINs, check digit included, so a mistyped GSTIN never reaches a bill.
    .refine((v) => !v || isValidGstin(v), "Enter a valid 15-character GSTIN (like 21AAACB1234C1Z5), or leave it empty")
    .default(""),
  email: z.union([z.literal(""), z.string().trim().toLowerCase().email()]).default(""),
  phone: z.string().trim().max(20).default(""),
});

r.get(
  "/profile",
  ah(async (req, res) => {
    const companyId = cid(req);
    const c = await Company.findById(companyId).lean();
    if (!c) throw notFound("Company");
    const sub = await Subscription.findOne({ companyId }, { billing: 1 }).lean();
    res.json({ profile: { legalName: "", address: "", gstin: "", email: "", phone: "", ...(sub?.billing ?? {}) }, effective: await billTo(c) });
  }),
);

r.put(
  "/profile",
  requireRole("company_owner"),
  validate(profileBody),
  ah(async (req, res) => {
    const companyId = cid(req);
    const before = await Subscription.findOne({ companyId }, { billing: 1 }).lean();
    await Subscription.updateOne(
      { companyId },
      { $set: { billing: req.body }, $setOnInsert: { planKey: "per_employee", status: "active" } },
      { upsert: true },
    );
    // Unpaid bills pick up the new details too; paid ones stay exactly as issued.
    const c = await Company.findById(companyId).lean();
    if (c) await Invoice.updateMany({ companyId, status: "unpaid" }, { $set: { billTo: await billTo(c) } });
    await audit(req, { action: "billing.profile", entity: "Subscription", entityId: String(companyId), before: before?.billing ?? null, after: req.body });
    res.json({ ok: true });
  }),
);

export default r;
