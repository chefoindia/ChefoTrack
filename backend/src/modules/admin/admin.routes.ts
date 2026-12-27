import { Router } from "express";
import { Types } from "mongoose";
import { z } from "zod";
import { authenticate, invalidateAuthCache, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import {
  Attendance,
  AuditLog,
  Company,
  Employee,
  Invoice,
  Payment,
  Lead,
  LocationRecord,
  RefreshSession,
  Subscription,
  SupportRequest,
  User,
  Zone,
} from "../../models";
import { ah, badRequest, notFound } from "../../utils/errors";
import { escapeRegex, pageQuery, paged } from "../../utils/pagination";
import { audit } from "../../utils/audit";
import { dateIn } from "../../utils/time";
import { DateTime } from "luxon";
import { billableCompanies, deactivationDay, generateInvoice, markDaysOff, monthOf, pricing } from "../billing/billing.service";
import { gatewayStatus, recordPayment } from "../billing/payments.service";
import { dayHistory } from "../tracking/history.service";

/* ChefoTech platform administration. Company data is visible here as
   aggregates; an employee's location history needs a stated reason and is
   written to the audit log every time. */
const r = Router();
r.use(authenticate, requireRole("super_admin"));
const objId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

r.get(
  "/stats",
  ah(async (_req, res) => {
    const today = dateIn("Asia/Kolkata");
    const [companies, active, suspended, employees, users, checkedInToday, points24h, subs] = await Promise.all([
      Company.countDocuments(),
      Company.countDocuments({ status: "active" }),
      Company.countDocuments({ status: "suspended" }),
      Employee.countDocuments({ deletedAt: null }),
      User.countDocuments(),
      Attendance.countDocuments({ date: today, "checkIn.at": { $ne: null } }),
      LocationRecord.countDocuments({ receivedAt: { $gte: new Date(Date.now() - 86400_000) } }),
      Invoice.aggregate([{ $match: { status: { $ne: "void" } } }, { $group: { _id: "$status", n: { $sum: 1 }, total: { $sum: "$total" } } }]),
    ]);
    const growth = await Company.aggregate([
      { $match: { createdAt: { $gte: new Date(Date.now() - 180 * 86400_000) } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } }, n: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);
    const billable = await Employee.countDocuments({ deletedAt: null, status: "active" });
    res.json({ companies, active, suspended, employees, users, checkedInToday, points24h, invoices: subs, billableEmployees: billable, pricing: pricing(), growth });
  }),
);

r.get(
  "/companies",
  validate(pageQuery.extend({ q: z.string().max(80).optional(), status: z.enum(["active", "suspended", "deactivated"]).optional() }), "query"),
  ah(async (req, res) => {
    const q = req.query as unknown as { page: number; limit: number; q?: string; status?: string };
    const filter: Record<string, unknown> = {};
    if (q.status) filter.status = q.status;
    if (q.q) {
      const rx = new RegExp(escapeRegex(q.q), "i");
      filter.$or = [{ name: rx }, { email: rx }, { code: rx }];
    }
    const [items, total] = await Promise.all([
      Company.find(filter).sort({ createdAt: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).lean(),
      Company.countDocuments(filter),
    ]);
    const ids = items.map((c) => c._id);
    const [emp, subs, owners] = await Promise.all([
      Employee.aggregate([{ $match: { companyId: { $in: ids }, deletedAt: null } }, { $group: { _id: "$companyId", n: { $sum: 1 } } }]),
      Subscription.find({ companyId: { $in: ids } }).lean(),
      User.find({ _id: { $in: items.map((c) => c.ownerUserId).filter(Boolean) } }, { name: 1, email: 1, phone: 1 }).lean(),
    ]);
    const e = new Map(emp.map((x) => [String(x._id), x.n]));
    const s = new Map(subs.map((x) => [String(x.companyId), x]));
    const o = new Map(owners.map((x) => [String(x._id), x]));
    res.json(paged(items.map((c) => ({ ...c, employees: e.get(String(c._id)) ?? 0, subscription: s.get(String(c._id)) ?? null, owner: o.get(String(c.ownerUserId)) ?? null })), q.page, q.limit, total));
  }),
);

r.get(
  "/companies/:id",
  validate(z.object({ id: objId }), "params"),
  ah(async (req, res) => {
    const c = await Company.findById(req.params.id).lean();
    if (!c) throw notFound("Company");
    const today = dateIn(c.timezone ?? "Asia/Kolkata");
    const [owner, subscription, employees, staff, zones, checkedInToday, lastActivity] = await Promise.all([
      User.findById(c.ownerUserId, { name: 1, email: 1, phone: 1, lastLoginAt: 1 }).lean(),
      Subscription.findOne({ companyId: c._id }).lean(),
      Employee.countDocuments({ companyId: c._id, deletedAt: null }),
      User.countDocuments({ companyId: c._id, role: { $in: ["company_admin", "supervisor", "accountant", "manager"] } }),
      Zone.countDocuments({ companyId: c._id, deletedAt: null }),
      Attendance.countDocuments({ companyId: c._id, date: today, "checkIn.at": { $ne: null } }),
      AuditLog.findOne({ companyId: c._id }).sort({ createdAt: -1 }).lean(),
    ]);
    res.json({ company: c, owner, subscription, usage: { employees, staff, zones, checkedInToday }, lastActivityAt: lastActivity?.createdAt ?? null });
  }),
);

r.patch(
  "/companies/:id/status",
  validate(z.object({ status: z.enum(["active", "suspended"]), reason: z.string().trim().min(3).max(300) })),
  ah(async (req, res) => {
    const c = await Company.findById(req.params.id);
    if (!c) throw notFound("Company");
    if (c.status === "deactivated") {
      // The days it was off cost nothing: record them as empty so billing never estimates them.
      const endDay = deactivationDay(c);
      if (endDay) await markDaysOff(c._id, endDay, dateIn(c.timezone || "Asia/Kolkata"));
    }
    if (c.status === "deactivated" && req.body.status === "active") {
      c.deactivatedAt = null;
    }
    const before = c.status;
    c.status = req.body.status;
    await c.save();
    if (req.body.status === "suspended") {
      const users = await User.find({ companyId: c._id }, { _id: 1 }).lean();
      await RefreshSession.updateMany({ userId: { $in: users.map((u) => u._id) }, revokedAt: null }, { $set: { revokedAt: new Date(), revokedReason: "company_suspended" } });
    }
    invalidateAuthCache();
    await audit(req, { companyId: c._id, action: `admin.company_${req.body.status}`, entity: "Company", entityId: c._id, before: { status: before }, after: req.body });
    res.json({ company: c });
  }),
);

/** Free-trial end date. Days up to and including it are not charged. */
r.put(
  "/companies/:id/trial",
  validate(z.object({ trialEndsAt: z.coerce.date().nullable() })),
  ah(async (req, res) => {
    const c = await Company.findById(req.params.id, { _id: 1 }).lean();
    if (!c) throw notFound("Company");
    const sub = await Subscription.findOneAndUpdate(
      { companyId: c._id },
      {
        $set: { trialEndsAt: req.body.trialEndsAt, status: req.body.trialEndsAt && req.body.trialEndsAt > new Date() ? "trial" : "active", planKey: "per_employee" },
        $push: { history: { at: new Date(), planKey: "per_employee", status: req.body.trialEndsAt ? `trial until ${req.body.trialEndsAt.toISOString().slice(0, 10)}` : "trial removed", by: req.auth!.name } },
      },
      { new: true, upsert: true },
    ).lean();
    await audit(req, { companyId: c._id, action: "admin.trial", entity: "Subscription", entityId: sub._id, after: req.body });
    res.json({ subscription: sub });
  }),
);

/** Employee picker for history access: names and IDs only, no locations. */
r.get(
  "/companies/:id/employees",
  validate(z.object({ q: z.string().max(80).optional() }), "query"),
  ah(async (req, res) => {
    const filter: Record<string, unknown> = { companyId: new Types.ObjectId(req.params.id), deletedAt: null };
    if (req.query.q) {
      const rx = new RegExp(escapeRegex(req.query.q as string), "i");
      filter.$or = [{ name: rx }, { code: rx }];
    }
    res.json({ items: await Employee.find(filter, { name: 1, code: 1, status: 1 }).sort({ name: 1 }).limit(50).lean() });
  }),
);

/** Location history of one employee — only with a stated reason, always audited. */
r.post(
  "/companies/:id/history-access",
  validate(z.object({ employeeId: objId, date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), reason: z.string().trim().min(10, "Explain why (at least 10 characters)").max(500) })),
  ah(async (req, res) => {
    const companyId = new Types.ObjectId(req.params.id);
    const e = await Employee.findOne({ _id: req.body.employeeId, companyId }, { name: 1, code: 1 }).lean();
    if (!e) throw notFound("Employee");
    await audit(req, { companyId, action: "admin.history_access", entity: "Employee", entityId: e._id, meta: { date: req.body.date, reason: req.body.reason } });
    res.json({ employee: e, ...(await dayHistory(companyId, e._id, req.body.date)) });
  }),
);

/* ---------- billing (₹ per active employee per month; nothing is ever blocked) ---------- */
const PERIOD = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use YYYY-MM");

r.get(
  "/billing/invoices",
  validate(pageQuery.extend({ status: z.enum(["unpaid", "paid", "void"]).optional(), period: PERIOD.optional(), companyId: objId.optional(), q: z.string().max(80).optional() }), "query"),
  ah(async (req, res) => {
    const q = req.query as unknown as { page: number; limit: number; status?: string; period?: string; companyId?: string; q?: string };
    const filter: Record<string, unknown> = {};
    if (q.status) filter.status = q.status;
    if (q.period) filter.period = q.period;
    if (q.companyId) filter.companyId = new Types.ObjectId(q.companyId);
    if (q.q) {
      const rx = new RegExp(escapeRegex(q.q), "i");
      filter.$or = [{ number: rx }, { "billTo.name": rx }, { "billTo.code": rx }];
    }
    const [items, total, sums] = await Promise.all([
      Invoice.find(filter, { lines: 0, seller: 0 }).sort({ period: -1, number: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).lean(),
      Invoice.countDocuments(filter),
      Invoice.aggregate([{ $match: filter }, { $group: { _id: "$status", n: { $sum: 1 }, total: { $sum: "$total" } } }]),
    ]);
    const paid = await Payment.aggregate([{ $match: { invoiceId: { $in: items.map((i) => i._id) }, status: "succeeded" } }, { $group: { _id: "$invoiceId", n: { $sum: "$amount" } } }]);
    const pm = new Map(paid.map((p) => [String(p._id), Math.round(p.n * 100) / 100]));
    res.json({ ...paged(items.map((i) => ({ ...i, paidAmount: pm.get(String(i._id)) ?? 0 })), q.page, q.limit, total), sums, gateway: gatewayStatus() });
  }),
);

r.get(
  "/billing/invoices/:id",
  validate(z.object({ id: objId }), "params"),
  ah(async (req, res) => {
    const inv = await Invoice.findById(req.params.id).lean();
    if (!inv) throw notFound("Invoice");
    const payments = await Payment.find({ invoiceId: inv._id }).sort({ paidAt: 1 }).lean();
    const paidAmount = Math.round(payments.filter((p) => p.status === "succeeded").reduce((s, p) => s + p.amount, 0) * 100) / 100;
    res.json({ invoice: inv, payments, paidAmount, balance: Math.max(0, Math.round((inv.total - paidAmount) * 100) / 100) });
  }),
);

/** Money received offline (UPI, bank transfer, cash, cheque). Settles the bill when the full amount is in. */
r.post(
  "/billing/invoices/:id/payments",
  validate(
    z.object({
      amount: z.number().positive().optional(),
      method: z.enum(["upi", "bank_transfer", "cash", "cheque", "other"]),
      reference: z.string().trim().max(120).default(""),
      note: z.string().trim().max(300).default(""),
      paidAt: z.coerce.date().optional(),
    }),
  ),
  ah(async (req, res) => {
    const r1 = await recordPayment({ invoiceId: req.params.id as string, ...req.body, recordedBy: req.auth!.name });
    await audit(req, { companyId: r1.invoice!.companyId as Types.ObjectId, action: "admin.payment_record", entity: "Invoice", entityId: r1.invoice!._id, after: req.body });
    res.status(201).json(r1);
  }),
);

/** Undo a wrongly recorded payment: the payment is marked refunded and the bill goes back to unpaid. */
r.post(
  "/billing/payments/:id/reverse",
  validate(z.object({ reason: z.string().trim().min(3).max(300) })),
  ah(async (req, res) => {
    const p = await Payment.findOneAndUpdate({ _id: req.params.id, status: "succeeded" }, { $set: { status: "refunded", note: `Reversed: ${req.body.reason}` } }, { new: true }).lean();
    if (!p) throw notFound("Payment");
    await Invoice.updateOne({ _id: p.invoiceId, status: "paid" }, { $set: { status: "unpaid", paidAt: null, paymentNote: "" } });
    await audit(req, { companyId: p.companyId as Types.ObjectId, action: "admin.payment_reverse", entity: "Payment", entityId: p._id, meta: req.body });
    res.json({ ok: true });
  }),
);

/** Cancel a bill (issued by mistake). Paid bills cannot be cancelled. */
r.post(
  "/billing/invoices/:id/void",
  validate(z.object({ reason: z.string().trim().min(3).max(300) })),
  ah(async (req, res) => {
    const inv = await Invoice.findOneAndUpdate({ _id: req.params.id, status: "unpaid" }, { $set: { status: "void", paymentNote: `Cancelled: ${req.body.reason}` } }, { new: true }).lean();
    if (!inv) throw badRequest("Only an unpaid bill can be cancelled.");
    await audit(req, { companyId: inv.companyId as Types.ObjectId, action: "admin.invoice_void", entity: "Invoice", entityId: inv._id, meta: req.body });
    res.json({ invoice: inv });
  }),
);

/** Make (or refresh, while unpaid) the bills of a finished month — for one company or all of them. */
r.post(
  "/billing/generate",
  validate(z.object({ period: PERIOD, companyId: objId.optional(), refresh: z.boolean().default(false) })),
  ah(async (req, res) => {
    const { period, companyId, refresh } = req.body as { period: string; companyId?: string; refresh: boolean };
    if (DateTime.now().setZone("Asia/Kolkata").toISODate()! <= monthOf(period).end) throw badRequest("Bills are made after the month ends.");
    const companies = companyId ? [{ _id: new Types.ObjectId(companyId) }] : await Company.find(billableCompanies(period), { _id: 1 }).lean();
    let created = 0;
    let refreshed = 0;
    let skipped = 0;
    for (const c of companies) {
      const before = await Invoice.findOne({ companyId: c._id, period }, { status: 1 }).lean();
      const r1 = await generateInvoice(c._id, period, { refresh });
      if (r1.created) created++;
      else if (before && refresh && before.status === "unpaid") refreshed++;
      else skipped++;
    }
    await audit(req, { action: "admin.billing_generate", entity: "Invoice", entityId: period, meta: { companyId, refresh, created, refreshed } });
    res.json({ created, refreshed, skipped });
  }),
);
r.get(
  "/audit",
  validate(pageQuery.extend({ companyId: objId.optional(), action: z.string().max(60).optional() }), "query"),
  ah(async (req, res) => {
    const q = req.query as unknown as { page: number; limit: number; companyId?: string; action?: string };
    const filter: Record<string, unknown> = {};
    if (q.companyId) filter.companyId = new Types.ObjectId(q.companyId);
    if (q.action) filter.action = new RegExp(`^${escapeRegex(q.action)}`);
    const [items, total] = await Promise.all([
      AuditLog.find(filter).sort({ createdAt: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).lean(),
      AuditLog.countDocuments(filter),
    ]);
    res.json(paged(items, q.page, q.limit, total));
  }),
);

r.get(
  "/support",
  validate(pageQuery.extend({ status: z.enum(["open", "in_progress", "resolved"]).optional() }), "query"),
  ah(async (req, res) => {
    const q = req.query as unknown as { page: number; limit: number; status?: string };
    const filter = q.status ? { status: q.status } : {};
    const [items, total] = await Promise.all([
      SupportRequest.find(filter).sort({ createdAt: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).populate("companyId", "name code").populate("userId", "name email").lean(),
      SupportRequest.countDocuments(filter),
    ]);
    res.json(paged(items, q.page, q.limit, total));
  }),
);
r.patch(
  "/support/:id",
  validate(z.object({ status: z.enum(["open", "in_progress", "resolved"]), reply: z.string().max(4000).optional() })),
  ah(async (req, res) => {
    const s = await SupportRequest.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true }).lean();
    if (!s) throw notFound("Support request");
    res.json({ request: s });
  }),
);

/* Website leads ("Get a quotation" / "Call me back"). */
const LEAD_STATUS = ["new", "contacted", "demo", "won", "lost"] as const;
r.get(
  "/leads",
  validate(pageQuery.extend({ status: z.enum(LEAD_STATUS).optional(), q: z.string().trim().max(80).optional() }), "query"),
  ah(async (req, res) => {
    const q = req.query as unknown as { page: number; limit: number; status?: string; q?: string };
    const filter: Record<string, unknown> = {};
    if (q.status) filter.status = q.status;
    if (q.q) {
      const rx = new RegExp(escapeRegex(q.q), "i");
      filter.$or = [{ name: rx }, { phone: rx }, { company: rx }, { city: rx }];
    }
    const [items, total, counts] = await Promise.all([
      Lead.find(filter).sort({ createdAt: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).lean(),
      Lead.countDocuments(filter),
      Lead.aggregate<{ _id: string; n: number }>([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
    ]);
    res.json({ ...paged(items, q.page, q.limit, total), counts: Object.fromEntries(counts.map((c) => [c._id, c.n])) });
  }),
);
r.patch(
  "/leads/:id",
  validate(z.object({ status: z.enum(LEAD_STATUS).optional(), notes: z.string().max(4000).optional() })),
  ah(async (req, res) => {
    const lead = await Lead.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true }).lean();
    if (!lead) throw notFound("Lead");
    res.json({ lead });
  }),
);

export default r;
