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
  LocationRecord,
  Plan,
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
import { ensurePlans } from "../subscriptions/subscriptions.service";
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
      Subscription.aggregate([{ $group: { _id: { plan: "$planKey", status: "$status" }, n: { $sum: 1 } } }]),
    ]);
    const growth = await Company.aggregate([
      { $match: { createdAt: { $gte: new Date(Date.now() - 180 * 86400_000) } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } }, n: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);
    res.json({ companies, active, suspended, employees, users, checkedInToday, points24h, subscriptions: subs, growth });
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
      User.countDocuments({ companyId: c._id, role: { $in: ["company_admin", "supervisor"] } }),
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

r.put(
  "/companies/:id/subscription",
  validate(z.object({ planKey: z.string().min(1), status: z.enum(["trial", "active", "past_due", "suspended", "cancelled"]), trialEndsAt: z.coerce.date().nullable().optional(), currentPeriodEnd: z.coerce.date().nullable().optional() })),
  ah(async (req, res) => {
    const c = await Company.findById(req.params.id, { _id: 1 }).lean();
    if (!c) throw notFound("Company");
    if (!(await Plan.exists({ key: req.body.planKey }))) throw badRequest("Unknown plan.");
    const sub = await Subscription.findOneAndUpdate(
      { companyId: c._id },
      { $set: { ...req.body }, $push: { history: { at: new Date(), planKey: req.body.planKey, status: req.body.status, by: req.auth!.name } } },
      { new: true, upsert: true },
    ).lean();
    await audit(req, { companyId: c._id, action: "admin.subscription", entity: "Subscription", entityId: sub._id, after: req.body });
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

/* ---------- plans (prices are data, set here) ---------- */
const planBody = z.object({
  key: z.string().trim().toLowerCase().regex(/^[a-z0-9_-]{2,30}$/),
  name: z.string().trim().min(2).max(60),
  description: z.string().max(300).default(""),
  priceMonthly: z.number().min(0).nullable().default(null),
  currency: z.string().length(3).default("INR"),
  limits: z.object({
    maxEmployees: z.number().int().min(1),
    maxSupervisors: z.number().int().min(0),
    maxZones: z.number().int().min(0),
    historyRetentionDays: z.number().int().min(7).max(3650),
    reports: z.boolean(),
    advancedAnalytics: z.boolean(),
    exports: z.boolean(),
  }),
  active: z.boolean().default(true),
  sort: z.number().int().default(0),
});
r.get("/plans", ah(async (_req, res) => { await ensurePlans(); res.json({ items: await Plan.find().sort({ sort: 1 }).lean() }); }));
r.post(
  "/plans",
  validate(planBody),
  ah(async (req, res) => {
    const p = await Plan.create(req.body);
    await audit(req, { action: "admin.plan_create", entity: "Plan", entityId: p._id, after: req.body });
    res.status(201).json({ plan: p });
  }),
);
r.patch(
  "/plans/:key",
  validate(planBody.omit({ key: true }).partial()),
  ah(async (req, res) => {
    const before = await Plan.findOne({ key: req.params.key }).lean();
    if (!before) throw notFound("Plan");
    const set: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(req.body)) {
      if (k === "limits") for (const [lk, lv] of Object.entries(v as object)) set[`limits.${lk}`] = lv;
      else set[k] = v;
    }
    const p = await Plan.findOneAndUpdate({ key: req.params.key }, { $set: set }, { new: true }).lean();
    await audit(req, { action: "admin.plan_update", entity: "Plan", entityId: before._id, before, after: req.body });
    res.json({ plan: p });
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

export default r;
