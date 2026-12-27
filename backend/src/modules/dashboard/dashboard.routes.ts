import { Router } from "express";
import { Types } from "mongoose";
import { z } from "zod";
import { assertEmployeeInScope, authenticate, cid, employeeFilter, requirePermission, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import {
  Attendance,
  AttendanceCorrection,
  AuditLog,
  BreakRecord,
  Employee,
  GeofenceEvent,
  LeaveRequest,
  Shift,
  Subscription,
  TrackingSession,
  Zone,
  type SettingsDoc,
} from "../../models";
import { ah } from "../../utils/errors";
import { pageQuery, paged } from "../../utils/pagination";
import { addDays, dateIn, instantAt } from "../../utils/time";
import { loadSettings } from "../settings/settings.service";
import { expectedStatus, leaveDateSet } from "../attendance/attendance.service";
import { liveRows, scopedEmployees } from "../tracking/tracking.service";
import { BILLABLE, pricing } from "../billing/billing.service";

/* =================== /dashboard =================== */
export const dashboard = Router();
dashboard.use(authenticate, requireRole("company_owner", "company_admin", "supervisor"));

dashboard.get(
  "/",
  ah(async (req, res) => {
    const companyId = cid(req);
    const { settings, tz } = await loadSettings(companyId);
    const today = dateIn(tz);
    const scope = req.auth!.employeeScope;
    const emps = await scopedEmployees(companyId, scope, { status: "active" });
    const ids = emps.map((e) => e._id);
    const empFilter = { employeeId: { $in: ids } };

    const [live, todays, shifts, leaveDates, pendingLeaves, pendingCorrections, zonesCount, week] = await Promise.all([
      liveRows(emps as never, settings),
      Attendance.find({ companyId, date: today, ...empFilter }).lean(),
      Shift.find({ companyId }),
      leaveDateSet(companyId, today, today, ids),
      LeaveRequest.countDocuments({ companyId, status: "pending", ...empFilter }),
      AttendanceCorrection.countDocuments({ companyId, status: "pending", ...empFilter }),
      Zone.countDocuments({ companyId, deletedAt: null, active: true }),
      Attendance.aggregate([
        { $match: { companyId, date: { $gte: addDays(today, -13), $lte: today }, ...empFilter } },
        { $group: { _id: { date: "$date", status: "$status" }, n: { $sum: 1 }, worked: { $sum: "$workedMinutes" } } },
      ]),
    ]);

    const fullEmps = await Employee.find({ _id: { $in: ids } }, { shiftId: 1 }).lean();
    const ctx = {
      tz, settings: settings as SettingsDoc, shifts: new Map(shifts.map((s) => [String(s._id), s])),
      defaultShift: shifts.find((s) => s.isDefault) ?? shifts[0] ?? null, leaveDates,
    };
    const byEmp = new Map(todays.map((a) => [String(a.employeeId), a]));
    const c = { total: emps.length, checkedIn: 0, onBreak: 0, checkedOut: 0, notCheckedIn: 0, late: 0, onLeave: 0, absent: 0, weeklyOff: 0, holiday: 0 };
    for (const e of fullEmps) {
      const a = byEmp.get(String(e._id));
      if (a?.checkIn?.at) {
        if (a.state === "on_break") c.onBreak++;
        else if (a.state === "open") c.checkedIn++;
        else c.checkedOut++;
        if (a.late) c.late++;
        continue;
      }
      const s = a?.status ?? (await expectedStatus(companyId, e as never, today, ctx));
      if (s === "on_leave") c.onLeave++;
      else if (s === "weekly_off") c.weeklyOff++;
      else if (s === "holiday") c.holiday++;
      else if (s === "absent") c.absent++;
      else c.notCheckedIn++;
    }
    // Live sessions that cross midnight belong to yesterday's date but are still working.
    for (const row of live) {
      if (!byEmp.has(row.employeeId) && (row.attendanceState === "checked_in" || row.attendanceState === "on_break")) {
        c.notCheckedIn = Math.max(0, c.notCheckedIn - 1);
        if (row.attendanceState === "on_break") c.onBreak++;
        else c.checkedIn++;
      }
    }
    const tracking = {
      live: live.filter((l) => l.freshness === "live").length,
      delayed: live.filter((l) => l.freshness === "delayed").length,
      interrupted: live.filter((l) => l.trackingState && !["active", "stopped"].includes(l.trackingState)).length,
      insideZone: live.filter((l) => l.zone?.inside && (l.attendanceState === "checked_in" || l.attendanceState === "on_break")).length,
      outsideZone: live.filter((l) => l.outsideAssignedZones).length,
    };

    const trend: { date: string; present: number; late: number; halfDay: number; absent: number; onLeave: number; workedHours: number }[] = [];
    for (let d = addDays(today, -13); d <= today; d = addDays(d, 1)) {
      const rows = week.filter((w) => w._id.date === d);
      const n = (s: string) => rows.find((r) => r._id.status === s)?.n ?? 0;
      trend.push({
        date: d, present: n("present"), late: n("late"), halfDay: n("half_day"), absent: n("absent"), onLeave: n("on_leave"),
        workedHours: Math.round(rows.reduce((s, r) => s + r.worked, 0) / 6) / 10,
      });
    }

    const since = instantAt(tz, today, "00:00");
    const [recentGeo, recentAtt] = await Promise.all([
      GeofenceEvent.find({ companyId, at: { $gte: since }, ...empFilter }).sort({ at: -1 }).limit(15).populate("employeeId", "name").populate("zoneId", "name").lean(),
      Attendance.find({ companyId, date: today, ...empFilter, "checkIn.at": { $ne: null } }).sort({ updatedAt: -1 }).limit(15).populate("employeeId", "name").lean(),
    ]);
    const activity = [
      ...recentAtt.flatMap((a) => {
        const name = (a.employeeId as unknown as { name: string })?.name;
        const out = [{ type: "check_in", at: a.checkIn!.at, text: `${name} checked in${a.checkIn?.zoneName ? ` at ${a.checkIn.zoneName}` : ""}`, late: a.late }];
        if (a.checkOut?.at) out.push({ type: "check_out", at: a.checkOut.at, text: `${name} checked out`, late: false });
        return out;
      }),
      ...recentGeo.map((g) => ({
        type: `zone_${g.type}`,
        at: g.at,
        text: `${(g.employeeId as unknown as { name: string })?.name} ${g.type === "enter" ? "entered" : "left"} ${(g.zoneId as unknown as { name: string })?.name}`,
        late: false,
      })),
    ]
      .sort((a, b) => +new Date(b.at as Date) - +new Date(a.at as Date))
      .slice(0, 20);

    res.json({
      date: today, timezone: tz, counts: c, tracking, pending: { leaves: pendingLeaves, corrections: pendingCorrections },
      zones: zonesCount, trend, activity, billing: await billingLine(companyId),
    });
  }),
);

/* =================== /activity (timeline) =================== */
export const activity = Router();
activity.use(authenticate);

activity.get(
  "/",
  requirePermission("attendance.view"),
  validate(z.object({ employeeId: z.string().regex(/^[a-f\d]{24}$/i), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() }), "query"),
  ah(async (req, res) => {
    const companyId = cid(req);
    assertEmployeeInScope(req, req.query.employeeId as string);
    const employeeId = new Types.ObjectId(req.query.employeeId as string);
    const { tz } = await loadSettings(companyId);
    const date = (req.query.date as string) ?? dateIn(tz);
    const from = instantAt(tz, date, "00:00");
    const to = instantAt(tz, addDays(date, 1), "06:00");
    const [atts, brks, geos, sessions, leaves] = await Promise.all([
      Attendance.find({ companyId, employeeId, date }).lean(),
      BreakRecord.find({ companyId, employeeId, startAt: { $gte: from, $lt: to } }).lean(),
      GeofenceEvent.find({ companyId, employeeId, at: { $gte: from, $lt: to } }).populate("zoneId", "name").lean(),
      TrackingSession.find({ companyId, employeeId, startedAt: { $lt: to }, $or: [{ stoppedAt: null }, { stoppedAt: { $gte: from } }] }).lean(),
      LeaveRequest.find({ companyId, employeeId, from: { $lte: date }, to: { $gte: date }, status: { $in: ["approved", "pending"] } }).lean(),
    ]);
    type Ev = { at: Date; type: string; title: string; detail?: string; lat?: number | null; lng?: number | null };
    const ev: Ev[] = [];
    for (const a of atts) {
      if (a.checkIn?.at) ev.push({ at: a.checkIn.at, type: "check_in", title: "Checked in", detail: [a.checkIn.zoneName, a.late ? `late by ${a.lateMinutes} min` : null, a.checkIn.source !== "app" ? `(${a.checkIn.source})` : null].filter(Boolean).join(" · "), lat: a.checkIn.lat, lng: a.checkIn.lng });
      if (a.checkOut?.at) ev.push({ at: a.checkOut.at, type: "check_out", title: "Checked out", detail: [a.checkOut.zoneName, `${Math.floor(a.workedMinutes / 60)}h ${a.workedMinutes % 60}m worked`, a.checkOut.source !== "app" ? `(${a.checkOut.source})` : null].filter(Boolean).join(" · "), lat: a.checkOut.lat, lng: a.checkOut.lng });
    }
    for (const b of brks) {
      ev.push({ at: b.startAt, type: "break_start", title: `Break started (${b.type})`, lat: b.startLat, lng: b.startLng });
      if (b.endAt) ev.push({ at: b.endAt, type: "break_end", title: "Break ended", detail: `${b.minutes} min`, lat: b.endLat, lng: b.endLng });
    }
    for (const g of geos) {
      ev.push({ at: g.at, type: `zone_${g.type}`, title: `${g.type === "enter" ? "Entered" : "Left"} ${(g.zoneId as unknown as { name: string })?.name ?? "zone"}`, detail: g.durationMinutes != null ? `${g.durationMinutes} min inside` : undefined, lat: g.lat, lng: g.lng });
    }
    for (const s of sessions) {
      ev.push({ at: s.startedAt, type: "tracking_start", title: "Tracking started" });
      for (const i of s.interruptions ?? []) {
        ev.push({ at: i.at!, type: "tracking_interrupted", title: "Tracking interrupted", detail: i.reason ?? undefined });
        if (i.resolvedAt) ev.push({ at: i.resolvedAt, type: "tracking_resumed", title: "Tracking resumed" });
      }
      if (s.stoppedAt) ev.push({ at: s.stoppedAt, type: "tracking_stop", title: "Tracking stopped" });
    }
    ev.sort((a, b) => +a.at - +b.at);
    res.json({ date, timezone: tz, events: ev, leaves });
  }),
);

/** Company-wide recent activity feed (paged). */
activity.get(
  "/feed",
  requirePermission("attendance.view"),
  validate(pageQuery, "query"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const q = req.query as unknown as { page: number; limit: number };
    const filter = { companyId, ...employeeFilter(req) };
    const items = await GeofenceEvent.find(filter).sort({ at: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).populate("employeeId", "name code").populate("zoneId", "name").lean();
    res.json(paged(items, q.page, q.limit, await GeofenceEvent.countDocuments(filter)));
  }),
);

/* =================== /audit =================== */
export const auditRoutes = Router();
auditRoutes.use(authenticate, requireRole("company_owner", "company_admin"));
auditRoutes.get(
  "/",
  validate(pageQuery.extend({ action: z.string().max(60).optional(), entity: z.string().max(40).optional() }), "query"),
  ah(async (req, res) => {
    const q = req.query as unknown as { page: number; limit: number; action?: string; entity?: string };
    const filter: Record<string, unknown> = { companyId: cid(req) };
    if (q.action) filter.action = new RegExp(`^${q.action.replace(/[^a-z_.]/gi, "")}`);
    // "Settings" is a group: company rules are recorded as CompanySettings, billing ones as BizSettings.
    const GROUPS: Record<string, string[]> = { Settings: ["CompanySettings", "BizSettings", "Company"] };
    if (q.entity) filter.entity = GROUPS[q.entity] ? { $in: GROUPS[q.entity] } : q.entity;
    const [items, total] = await Promise.all([
      AuditLog.find(filter).sort({ createdAt: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).lean(),
      AuditLog.countDocuments(filter),
    ]);
    res.json(paged(items, q.page, q.limit, total));
  }),
);

/** One line for the dashboard: what the team costs this month at today's size. */
async function billingLine(companyId: Types.ObjectId) {
  const { pricePerEmployee, gstPercent, addons } = pricing();
  const activeEmployees = await Employee.countDocuments({ companyId, ...BILLABLE });
  const sub = await Subscription.findOne({ companyId }, { trialEndsAt: 1, addons: 1 }).lean();
  // Paid modules switched on now, at the price each was agreed at.
  const addonMonthly = (sub?.addons ?? []).filter((a) => !a.endedAt).reduce((n, a) => n + a.price, 0);
  return {
    pricePerEmployee,
    gstPercent,
    activeEmployees,
    addonMonthly,
    billingModulePrice: addons.billing.price,
    monthlyEstimate: Math.round((activeEmployees * pricePerEmployee + addonMonthly) * (1 + gstPercent / 100) * 100) / 100,
    trialEndsAt: sub?.trialEndsAt && sub.trialEndsAt > new Date() ? sub.trialEndsAt : null,
  };
}
