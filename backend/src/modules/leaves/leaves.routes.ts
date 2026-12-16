import { requireFeature } from "../settings/settings.service";
import { Router } from "express";
import { Types } from "mongoose";
import { z } from "zod";
import { LEAVE_TYPES } from "@chefotrack/shared-types";
import { assertEmployeeInScope, authenticate, cid, employeeFilter, requireEmployee, requirePermission } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { Attendance, Employee, LeaveRequest, Shift } from "../../models";
import { ah, badRequest, conflict, forbidden, notFound } from "../../utils/errors";
import { pageQuery, paged } from "../../utils/pagination";
import { audit } from "../../utils/audit";
import { dateIn, dateRange, weekdayOf } from "../../utils/time";
import { notifyStaff, notifyUser } from "../../services/notify";
import { pushToEmployees } from "../../services/push";
import { loadSettings } from "../settings/settings.service";

const r = Router();
r.use(authenticate);
const objId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const DATE = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

/** Working days in a range (skips weekly offs and holidays) — what a leave actually costs. */
async function leaveDays(companyId: Types.ObjectId, employeeId: Types.ObjectId, from: string, to: string, halfDay: boolean) {
  const { settings } = await loadSettings(companyId);
  const e = await Employee.findById(employeeId, { shiftId: 1 }).lean();
  const shift = (e?.shiftId && (await Shift.findById(e.shiftId).lean())) || (await Shift.findOne({ companyId, isDefault: true }).lean());
  const off = new Set<number>(shift ? [1, 2, 3, 4, 5, 6, 7].filter((d) => !(shift.workingDays ?? []).includes(d)) : (settings.attendance as { weeklyOffDays: number[] }).weeklyOffDays);
  const holidays = new Set(((settings.holidays ?? []) as { date: string }[]).map((h) => h.date));
  const days = dateRange(from, to).filter((d) => !off.has(weekdayOf(d)) && !holidays.has(d)).length;
  return halfDay ? Math.min(days, 1) * 0.5 : days;
}

export async function balances(companyId: Types.ObjectId, employeeId: Types.ObjectId, year: number) {
  const { settings } = await loadSettings(companyId);
  const quotas = ((settings.leave as { types: { type: string; annualQuota: number }[] }).types ?? []);
  const used = await LeaveRequest.aggregate([
    { $match: { companyId, employeeId, status: { $in: ["approved", "pending"] }, from: { $gte: `${year}-01-01`, $lte: `${year}-12-31` } } },
    { $group: { _id: { type: "$type", status: "$status" }, days: { $sum: "$days" } } },
  ]);
  return quotas.map((q) => {
    const approved = used.find((u) => u._id.type === q.type && u._id.status === "approved")?.days ?? 0;
    const pending = used.find((u) => u._id.type === q.type && u._id.status === "pending")?.days ?? 0;
    return { type: q.type, quota: q.annualQuota, used: approved, pending, available: q.type === "unpaid" ? null : Math.max(0, q.annualQuota - approved - pending) };
  });
}

/* ---------- employee ---------- */
r.post(
  "/",
  requireEmployee,
  requireFeature("leaves"),
  validate(
    z
      .object({ type: z.enum(LEAVE_TYPES), from: DATE, to: DATE, halfDay: z.boolean().default(false), reason: z.string().trim().min(3).max(500) })
      .refine((d) => d.to >= d.from, { message: "End date must be on or after the start date", path: ["to"] })
      .refine((d) => !d.halfDay || d.from === d.to, { message: "A half day is a single date", path: ["halfDay"] }),
  ),
  ah(async (req, res) => {
    const companyId = cid(req);
    const employeeId = req.auth!.employeeId!;
    const { tz } = await loadSettings(companyId);
    if (req.body.from < dateIn(tz)) throw badRequest("Leave cannot start in the past. Ask your administrator for a correction.");
    if (dateRange(req.body.from, req.body.to).length > 60) throw badRequest("A single leave request can cover at most 60 days.");
    const overlap = await LeaveRequest.exists({ companyId, employeeId, status: { $in: ["pending", "approved"] }, from: { $lte: req.body.to }, to: { $gte: req.body.from } });
    if (overlap) throw conflict("You already have leave requested for some of these dates.", "LEAVE_OVERLAP");
    const days = await leaveDays(companyId, employeeId, req.body.from, req.body.to, req.body.halfDay);
    if (days === 0) throw badRequest("These dates are all weekly offs or holidays.");
    if (req.body.type !== "unpaid") {
      const bal = (await balances(companyId, employeeId, Number(req.body.from.slice(0, 4)))).find((b) => b.type === req.body.type);
      if (!bal) throw badRequest("This leave type is not offered by your company.");
      if (bal.available !== null && days > bal.available) throw badRequest(`Only ${bal.available} day(s) of ${req.body.type} leave are available.`, undefined, "INSUFFICIENT_BALANCE");
    }
    const l = await LeaveRequest.create({ ...req.body, companyId, employeeId, days });
    const e = await Employee.findById(employeeId).lean();
    await notifyStaff({
      companyId, rule: "leaveRequest", type: "leave_request", employee: e as never,
      title: `Leave request: ${e?.name}`,
      body: `${e?.name} requested ${days} day(s) of ${req.body.type} leave from ${req.body.from} to ${req.body.to}.`,
      data: { leaveId: String(l._id) },
    });
    await audit(req, { action: "leave.request", entity: "LeaveRequest", entityId: l._id, after: req.body });
    res.status(201).json({ leave: l });
  }),
);

r.get(
  "/me",
  requireEmployee,
  ah(async (req, res) => {
    const items = await LeaveRequest.find({ employeeId: req.auth!.employeeId }).sort({ from: -1 }).limit(100).lean();
    const { tz } = await loadSettings(req.auth!.companyId!);
    const year = Number(dateIn(tz).slice(0, 4));
    res.json({ items, balances: await balances(req.auth!.companyId!, req.auth!.employeeId!, year) });
  }),
);

r.post(
  "/:id/cancel",
  requireEmployee,
  ah(async (req, res) => {
    const l = await LeaveRequest.findOne({ _id: req.params.id, employeeId: req.auth!.employeeId });
    if (!l) throw notFound("Leave");
    const { tz } = await loadSettings(req.auth!.companyId!);
    if (l.status === "approved" && l.from <= dateIn(tz)) throw conflict("Leave that has started cannot be cancelled here. Ask your administrator.", "LEAVE_STARTED");
    if (!["pending", "approved"].includes(l.status)) throw conflict("This leave cannot be cancelled.", "NOT_CANCELLABLE");
    const wasApproved = l.status === "approved";
    l.status = "cancelled";
    await l.save();
    if (wasApproved) await Attendance.deleteMany({ employeeId: l.employeeId, date: { $gte: l.from, $lte: l.to }, status: "on_leave", "checkIn.at": null });
    await audit(req, { action: "leave.cancel", entity: "LeaveRequest", entityId: l._id });
    res.json({ leave: l });
  }),
);

/* ---------- owner side ---------- */
r.get(
  "/",
  requirePermission("leaves.view"),
  validate(pageQuery.extend({ status: z.enum(["pending", "approved", "rejected", "cancelled"]).optional(), employeeId: objId.optional(), from: DATE.optional(), to: DATE.optional() }), "query"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const q = req.query as unknown as { page: number; limit: number; status?: string; employeeId?: string; from?: string; to?: string };
    const filter: Record<string, unknown> = { companyId, ...employeeFilter(req) };
    if (q.status) filter.status = q.status;
    if (q.employeeId) {
      assertEmployeeInScope(req, q.employeeId);
      filter.employeeId = new Types.ObjectId(q.employeeId);
    }
    if (q.from) filter.to = { $gte: q.from };
    if (q.to) filter.from = { $lte: q.to };
    const [items, total] = await Promise.all([
      LeaveRequest.find(filter).sort({ status: 1, from: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).populate("employeeId", "name code photoUrl").populate("reviewedBy", "name").lean(),
      LeaveRequest.countDocuments(filter),
    ]);
    res.json(paged(items, q.page, q.limit, total));
  }),
);

r.get(
  "/balance/:employeeId",
  requirePermission("leaves.view"),
  ah(async (req, res) => {
    const companyId = cid(req);
    assertEmployeeInScope(req, req.params.employeeId);
    const { tz } = await loadSettings(companyId);
    res.json({ balances: await balances(companyId, new Types.ObjectId(req.params.employeeId), Number(dateIn(tz).slice(0, 4))) });
  }),
);

r.post(
  "/:id/:decision",
  requirePermission("leaves.approve"),
  validate(z.object({ note: z.string().max(300).default("") })),
  ah(async (req, res) => {
    const decision = req.params.decision;
    if (decision !== "approve" && decision !== "reject") throw notFound("Route");
    const companyId = cid(req);
    const l = await LeaveRequest.findOne({ _id: req.params.id, companyId });
    if (!l) throw notFound("Leave");
    assertEmployeeInScope(req, l.employeeId as Types.ObjectId);
    if (l.status !== "pending") throw conflict("This leave was already decided.", "ALREADY_DECIDED");
    const e = await Employee.findById(l.employeeId).lean();
    if (String(e?.userId) === String(req.auth!.userId)) throw forbidden("You cannot approve your own leave.");
    l.status = decision === "approve" ? "approved" : "rejected";
    l.reviewedBy = req.auth!.userId;
    l.reviewedAt = new Date();
    l.reviewNote = req.body.note;
    await l.save();
    if (l.status === "approved" && !l.halfDay) {
      // Mark the days as leave unless the person actually worked them.
      for (const date of dateRange(l.from, l.to)) {
        await Attendance.updateOne(
          { companyId, employeeId: l.employeeId, date, "checkIn.at": { $in: [null] } },
          { $set: { status: "on_leave", state: "closed", note: `${l.type} leave` }, $setOnInsert: { companyId, employeeId: l.employeeId, date } },
          { upsert: true },
        ).catch((err) => {
          if ((err as { code?: number }).code !== 11000) throw err; // a worked day exists — keep it
        });
      }
    }
    if (e?.userId) {
      await notifyUser(companyId, e.userId as Types.ObjectId, "leave_decided", `Leave ${l.status}`, `Your ${l.type} leave from ${l.from} to ${l.to} was ${l.status}.${l.reviewNote ? ` Note: ${l.reviewNote}` : ""}`, { leaveId: String(l._id) });
      await pushToEmployees([l.employeeId as Types.ObjectId], `Leave ${l.status}`, `${l.type} leave ${l.from} – ${l.to}`, { type: "leave_decided", leaveId: String(l._id) });
    }
    await audit(req, { action: `leave.${l.status}`, entity: "LeaveRequest", entityId: l._id, meta: { note: req.body.note } });
    res.json({ leave: l });
  }),
);

export default r;
