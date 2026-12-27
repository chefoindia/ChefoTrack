import { featureOn, requireFeature, workforceOn } from "../settings/settings.service";
import { Router } from "express";
import { Types } from "mongoose";
import { z } from "zod";
import { ATTENDANCE_STATUSES, SOCKET_EVENTS } from "@chefotrack/shared-types";
import { assertEmployeeInScope, authenticate, cid, employeeFilter, requireEmployee, requirePermission } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { Attendance, AttendanceCorrection, BreakRecord, Employee, LeaveRequest, Shift, TrackingSession, type SettingsDoc, type ShiftDoc } from "../../models";
import { ah, badRequest, conflict, forbidden, notFound } from "../../utils/errors";
import { pageQuery, paged } from "../../utils/pagination";
import { audit } from "../../utils/audit";
import { addDays, dateIn, dateRange, weekdayOf } from "../../utils/time";
import { emitEmployeeEvent } from "../../sockets";
import { notifyStaff, notifyUser } from "../../services/notify";
import { loadSettings, shiftForEmployee } from "../settings/settings.service";
import * as svc from "./attendance.service";

const r = Router();
r.use(authenticate);

const objId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const DATE = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");
export const fixSchema = z.object({
  lat: z.number().min(-90).max(90).nullable().optional(),
  lng: z.number().min(-180).max(180).nullable().optional(),
  accuracy: z.number().min(0).max(100000).nullable().optional(),
  isMock: z.boolean().nullable().optional(),
  deviceTime: z.coerce.date().nullable().optional(),
  address: z.string().max(300).nullable().optional(),
  deviceId: z.string().max(128).optional(),
});

/* =============== employee (ChefoTrack Field) =============== */
r.post(
  "/check-in",
  requireEmployee,
  validate(
    fixSchema.extend({
      // Only when checking in again after checking out the same day.
      resume: z.object({ reason: z.enum(svc.RECHECKIN_REASONS), note: z.string().trim().min(3, "Write a few words").max(300) }).optional(),
    }),
  ),
  ah(async (req, res) => {
    const e = await svc.selfEmployee(req.auth!.employeeId!);
    if (!workforceOn((await loadSettings(e.companyId as Types.ObjectId)).settings)) throw forbidden("Your company does not use ChefoTrack for attendance, so there is nothing to check in to.", "FEATURE_DISABLED");
    if (!e.trackingConsentAt) throw conflict("Accept the location tracking notice in the app before checking in.", "CONSENT_REQUIRED");
    const out = await svc.checkIn(e, req.body, req.body.deviceId ?? null, req.body.resume);
    await audit(req, { action: req.body.resume ? "attendance.check_in_again" : "attendance.check_in", entity: "Attendance", entityId: out.attendance._id as Types.ObjectId, meta: { lat: req.body.lat, lng: req.body.lng, accuracy: req.body.accuracy } });
    res.status(201).json(out);
  }),
);

r.post(
  "/check-out",
  requireEmployee,
  validate(fixSchema),
  ah(async (req, res) => {
    const e = await svc.selfEmployee(req.auth!.employeeId!);
    const out = await svc.checkOut(e, req.body);
    await audit(req, { action: "attendance.check_out", entity: "Attendance", entityId: out.attendance._id as Types.ObjectId });
    res.json(out);
  }),
);

/** Everything the app's dashboard needs, with the SERVER clock. */
r.get(
  "/today",
  requireEmployee,
  ah(async (req, res) => {
    const e = await svc.selfEmployee(req.auth!.employeeId!);
    const companyId = e.companyId as Types.ObjectId;
    const { settings, tz } = await loadSettings(companyId);
    const shift = await shiftForEmployee(companyId, e.shiftId as Types.ObjectId);
    const now = new Date();
    const date = svc.shiftDateFor(tz, now, shift);
    const open = await svc.openAttendance(e._id);
    const att = open ?? (await Attendance.findOne({ companyId, employeeId: e._id, date }));
    if (open) {
      await svc.recompute(open, settings);
    }
    const [breaks, session] = await Promise.all([
      att ? BreakRecord.find({ attendanceId: att._id }).sort({ startAt: 1 }).lean() : [],
      TrackingSession.findOne({ employeeId: e._id, stoppedAt: null }, { diagnostics: 0 }).lean(),
    ]);
    res.json({
      serverTime: now,
      timezone: tz,
      date,
      shift: shift ? { name: shift.name, start: shift.start, end: shift.end, graceMinutes: shift.graceMinutes, ...svc.shiftWindow(tz, date, shift) } : null,
      attendance: att?.toObject() ?? null,
      breaks,
      trackingSession: session,
      tracking: settings.tracking,
      breakTypes: (settings.breaks as { types: string[] }).types,
      breakAllowanceMinutes: (settings.breaks as { allowedMinutes: number }).allowedMinutes,
      requireLocation: (settings.attendance as { requireLocation: boolean }).requireLocation,
      requireGeofence: (settings.attendance as { requireGeofence: boolean }).requireGeofence,
      consentAccepted: !!e.trackingConsentAt,
      features: featuresFor(settings),
      // Why no check-in is expected today, so the phone's missed-check-in alarm stays quiet.
      dayOff: att?.checkIn?.at ? null : await dayOffReason(companyId, e._id, date, settings, shift),
      workingDays: shift?.workingDays ?? null,
      weeklyOffDays: (settings.attendance as { weeklyOffDays: number[] }).weeklyOffDays ?? [],
    });
  }),
);

r.get(
  "/me",
  requireEmployee,
  validate(z.object({ from: DATE.optional(), to: DATE.optional() }), "query"),
  ah(async (req, res) => {
    const { tz } = await loadSettings(req.auth!.companyId!);
    const to = (req.query.to as string) ?? dateIn(tz);
    const from = (req.query.from as string) ?? addDays(to, -30);
    const items = await svc.withLiveFigures(await Attendance.find({ employeeId: req.auth!.employeeId, date: { $gte: from, $lte: to } }).sort({ date: -1 }).lean());
    const summary = items.reduce<Record<string, number>>((m, a) => ((m[a.status] = (m[a.status] ?? 0) + 1), m), {});
    res.json({ from, to, items, summary, workedMinutes: items.reduce((s, a) => s + (a.workedMinutes ?? 0), 0) });
  }),
);

/* =============== owner side =============== */
const listQuery = pageQuery.extend({
  date: DATE.optional(),
  from: DATE.optional(),
  to: DATE.optional(),
  employeeId: objId.optional(),
  status: z.enum(ATTENDANCE_STATUSES).optional(),
  departmentId: objId.optional(),
  flag: z.string().max(40).optional(),
});
r.get(
  "/",
  requirePermission("attendance.view"),
  validate(listQuery, "query"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const q = req.query as unknown as z.infer<typeof listQuery>;
    const filter: Record<string, unknown> = { companyId, ...employeeFilter(req) };
    if (q.date) filter.date = q.date;
    else if (q.from || q.to) filter.date = { ...(q.from ? { $gte: q.from } : {}), ...(q.to ? { $lte: q.to } : {}) };
    if (q.employeeId) {
      assertEmployeeInScope(req, q.employeeId);
      filter.employeeId = new Types.ObjectId(q.employeeId);
    }
    if (q.status) filter.status = q.status;
    if (q.flag) filter.flags = q.flag;
    if (q.departmentId) {
      const scope = req.auth!.employeeScope;
      const ids = await Employee.find(
        { companyId, departmentId: q.departmentId, ...(scope ? { _id: { $in: scope } } : {}), ...(q.employeeId ? { _id: new Types.ObjectId(q.employeeId) } : {}) },
        { _id: 1 },
      ).lean();
      filter.employeeId = { $in: ids.map((x) => x._id) };
    }
    const [items, total] = await Promise.all([
      Attendance.find(filter).sort({ date: -1, "checkIn.at": -1 }).skip((q.page - 1) * q.limit).limit(q.limit).populate("employeeId", "name code photoUrl departmentId").lean(),
      Attendance.countDocuments(filter),
    ]);
    res.json(paged(await svc.withLiveFigures(items), q.page, q.limit, total));
  }),
);

/** The daily register: every in-scope employee, with a record or the status they would have without one. */
r.get(
  "/daily",
  requirePermission("attendance.view"),
  validate(z.object({ date: DATE.optional(), departmentId: objId.optional() }), "query"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const { settings, tz } = await loadSettings(companyId);
    const date = (req.query.date as string) ?? dateIn(tz);
    const scope = req.auth!.employeeScope;
    const emps = await Employee.find(
      { companyId, deletedAt: null, status: { $in: ["active", "suspended"] }, ...(scope ? { _id: { $in: scope } } : {}), ...(req.query.departmentId ? { departmentId: req.query.departmentId } : {}) },
      { name: 1, code: 1, photoUrl: 1, departmentId: 1, shiftId: 1 },
    )
      .populate("departmentId", "name")
      .sort({ name: 1 })
      .lean();
    const atts = await svc.withLiveFigures(await Attendance.find({ companyId, date, employeeId: { $in: emps.map((e) => e._id) } }).lean());
    const byEmp = new Map(atts.map((a) => [String(a.employeeId), a]));
    const shifts = await Shift.find({ companyId });
    const ctx = {
      tz, settings: settings as SettingsDoc, shifts: new Map(shifts.map((s) => [String(s._id), s])),
      defaultShift: shifts.find((s) => s.isDefault) ?? shifts[0] ?? null,
      leaveDates: await svc.leaveDateSet(companyId, date, date, emps.map((e) => e._id)),
    };
    const rows = [];
    const counts: Record<string, number> = {};
    for (const e of emps) {
      const a = byEmp.get(String(e._id)) ?? null;
      const status = a ? a.status : await svc.expectedStatus(companyId, e as never, date, ctx);
      counts[status] = (counts[status] ?? 0) + 1;
      rows.push({ employee: e, attendance: a, status });
    }
    res.json({ date, timezone: tz, counts, rows });
  }),
);

r.get(
  "/:id",
  requirePermission("attendance.view"),
  validate(z.object({ id: objId }), "params"),
  ah(async (req, res) => {
    const a = await Attendance.findOne({ _id: req.params.id, companyId: cid(req) }).populate("employeeId", "name code photoUrl").lean();
    if (!a) throw notFound("Attendance");
    assertEmployeeInScope(req, (a.employeeId as unknown as { _id: Types.ObjectId })._id);
    await svc.withLiveFigures([a]);
    const [breaks, session, corrections] = await Promise.all([
      BreakRecord.find({ attendanceId: a._id }).sort({ startAt: 1 }).lean(),
      a.trackingSessionId ? TrackingSession.findById(a.trackingSessionId).lean() : null,
      AttendanceCorrection.find({ attendanceId: a._id }).sort({ createdAt: -1 }).lean(),
    ]);
    res.json({ attendance: a, breaks, trackingSession: session, corrections });
  }),
);

/* ---------- manual entry (audited, refused once the day is locked) ---------- */
const manualSchema = z
  .object({
    employeeId: objId,
    date: DATE,
    checkIn: z.coerce.date().nullable().optional(),
    checkOut: z.coerce.date().nullable().optional(),
    status: z.enum(ATTENDANCE_STATUSES).optional(),
    reason: z.string().trim().min(3, "Give a reason for the manual entry").max(300),
  })
  .refine((d) => !d.checkIn || !d.checkOut || d.checkOut > d.checkIn, { message: "Check-out must be after check-in", path: ["checkOut"] });

async function assertNotLocked(companyId: Types.ObjectId, date: string) {
  const { settings, tz } = await loadSettings(companyId);
  const lock = (settings.attendance as { lockAfterDays: number }).lockAfterDays;
  if (lock > 0 && date < addDays(dateIn(tz), -lock)) throw forbidden(`Attendance older than ${lock} days is locked.`, "ATTENDANCE_LOCKED");
  if (date > dateIn(tz)) throw badRequest("Cannot enter attendance for a future date.");
}

export async function applyTimes(
  companyId: Types.ObjectId,
  employeeId: Types.ObjectId,
  date: string,
  checkIn: Date | null | undefined,
  checkOut: Date | null | undefined,
  source: "manual" | "correction",
  status?: string,
) {
  const { settings, tz } = await loadSettings(companyId);
  const e = await Employee.findOne({ _id: employeeId, companyId, deletedAt: null });
  if (!e) throw notFound("Employee");
  let a = await Attendance.findOne({ companyId, employeeId, date });
  if (!a) {
    const shift = await shiftForEmployee(companyId, e.shiftId as Types.ObjectId);
    a = new Attendance({ companyId, employeeId, date, state: "closed", manual: true });
    if (shift) {
      a.shift = { shiftId: shift._id, name: shift.name, start: shift.start, end: shift.end, graceMinutes: shift.graceMinutes, ...svc.shiftWindow(tz, date, shift) } as never;
    }
  }
  const stamp = (at: Date) => ({ at, deviceAt: null, lat: null, lng: null, accuracy: null, source });
  if (checkIn !== undefined) a.checkIn = (checkIn ? { ...(a.checkIn ?? {}), ...stamp(checkIn) } : undefined) as never;
  if (checkOut !== undefined) a.checkOut = (checkOut ? { ...(a.checkOut ?? {}), ...stamp(checkOut) } : undefined) as never;
  if (a.checkIn?.at && a.checkOut?.at && a.checkOut.at <= a.checkIn.at) throw badRequest("Check-out must be after check-in.");
  a.manual = true;
  await svc.recompute(a, settings);
  if (a.checkOut?.at) {
    a.state = "closed";
    await TrackingSession.updateMany({ attendanceId: a._id, stoppedAt: null }, { $set: { stoppedAt: a.checkOut.at, state: "stopped" } });
  }
  if (status) a.status = status as never;
  await a.save();
  await emitEmployeeEvent(e, SOCKET_EVENTS.attendanceUpdated, { employeeId: String(e._id), date, attendance: a.toObject() });
  return a;
}

r.put(
  "/manual",
  requirePermission("attendance.manage"),
  validate(manualSchema),
  ah(async (req, res) => {
    const companyId = cid(req);
    assertEmployeeInScope(req, req.body.employeeId);
    await assertNotLocked(companyId, req.body.date);
    const before = await Attendance.findOne({ companyId, employeeId: req.body.employeeId, date: req.body.date }).lean();
    const a = await applyTimes(companyId, new Types.ObjectId(req.body.employeeId), req.body.date, req.body.checkIn, req.body.checkOut, "manual", req.body.status);
    a.note = req.body.reason;
    await a.save();
    await audit(req, { action: "attendance.manual", entity: "Attendance", entityId: a._id, before, after: a.toObject(), meta: { reason: req.body.reason } });
    res.json({ attendance: a.toObject() });
  }),
);

/* ---------- corrections ---------- */
const correctionSchema = z
  .object({
    employeeId: objId.optional(),
    date: DATE,
    requestedCheckIn: z.coerce.date().nullable().optional(),
    requestedCheckOut: z.coerce.date().nullable().optional(),
    reason: z.string().trim().min(3).max(500),
  })
  .refine((d) => d.requestedCheckIn || d.requestedCheckOut, { message: "Give a corrected check-in or check-out time" });

r.post(
  "/corrections",
  requireFeature("corrections"),
  validate(correctionSchema),
  ah(async (req, res) => {
    const a = req.auth!;
    const companyId = cid(req);
    let employeeId: Types.ObjectId;
    if (a.role === "employee") employeeId = a.employeeId!;
    else {
      if (!a.permissions.has("attendance.view")) throw forbidden();
      if (!req.body.employeeId) throw badRequest("employeeId is required.");
      assertEmployeeInScope(req, req.body.employeeId);
      employeeId = new Types.ObjectId(req.body.employeeId);
    }
    await assertNotLocked(companyId, req.body.date);
    if (await AttendanceCorrection.exists({ companyId, employeeId, date: req.body.date, status: "pending" })) {
      throw conflict("A correction for this day is already waiting for approval.", "CORRECTION_PENDING");
    }
    const att = await Attendance.findOne({ companyId, employeeId, date: req.body.date }, { _id: 1 }).lean();
    const c = await AttendanceCorrection.create({ ...req.body, companyId, employeeId, attendanceId: att?._id ?? null, requestedBy: a.userId });
    const e = await Employee.findById(employeeId).lean();
    await notifyStaff({
      companyId, rule: "correctionRequest", type: "correction_request", employee: e as never,
      title: `Attendance correction: ${e?.name}`,
      body: `${e?.name} asked to correct attendance for ${req.body.date}: ${req.body.reason}`,
      data: { correctionId: String(c._id) },
    });
    await audit(req, { action: "correction.request", entity: "AttendanceCorrection", entityId: c._id, after: req.body });
    res.status(201).json({ correction: c });
  }),
);

r.get(
  "/corrections/list",
  validate(pageQuery.extend({ status: z.enum(["pending", "approved", "rejected"]).optional() }), "query"),
  ah(async (req, res) => {
    const a = req.auth!;
    const companyId = cid(req);
    const q = req.query as unknown as { page: number; limit: number; status?: string };
    const filter: Record<string, unknown> = { companyId };
    if (a.role === "employee") filter.employeeId = a.employeeId;
    else {
      if (!a.permissions.has("attendance.view") && !a.permissions.has("corrections.approve")) throw forbidden();
      Object.assign(filter, employeeFilter(req));
    }
    if (q.status) filter.status = q.status;
    const [items, total] = await Promise.all([
      AttendanceCorrection.find(filter).sort({ createdAt: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).populate("employeeId", "name code").lean(),
      AttendanceCorrection.countDocuments(filter),
    ]);
    res.json(paged(items, q.page, q.limit, total));
  }),
);

r.post(
  "/corrections/:id/:decision",
  requirePermission("corrections.approve"),
  validate(z.object({ note: z.string().max(300).default("") })),
  ah(async (req, res) => {
    const decision = req.params.decision;
    if (decision !== "approve" && decision !== "reject") throw notFound("Route");
    const companyId = cid(req);
    const c = await AttendanceCorrection.findOne({ _id: req.params.id, companyId });
    if (!c) throw notFound("Correction");
    assertEmployeeInScope(req, c.employeeId as Types.ObjectId);
    if (c.status !== "pending") throw conflict("This correction was already decided.", "ALREADY_DECIDED");
    if (decision === "approve") {
      await assertNotLocked(companyId, c.date);
      const before = await Attendance.findOne({ companyId, employeeId: c.employeeId, date: c.date }).lean();
      const a = await applyTimes(companyId, c.employeeId as Types.ObjectId, c.date, c.requestedCheckIn ?? undefined, c.requestedCheckOut ?? undefined, "correction");
      c.attendanceId = a._id;
      await audit(req, { action: "attendance.correction_applied", entity: "Attendance", entityId: a._id, before, after: a.toObject(), meta: { correctionId: String(c._id) } });
    }
    c.status = decision === "approve" ? "approved" : "rejected";
    c.reviewedBy = req.auth!.userId;
    c.reviewedAt = new Date();
    c.reviewNote = req.body.note;
    await c.save();
    const e = await Employee.findById(c.employeeId, { userId: 1 }).lean();
    if (e?.userId) {
      await notifyUser(companyId, e.userId as Types.ObjectId, "correction_decided", `Correction ${c.status}`, `Your attendance correction for ${c.date} was ${c.status}.${c.reviewNote ? ` Note: ${c.reviewNote}` : ""}`, { correctionId: String(c._id) });
    }
    await audit(req, { action: `correction.${c.status}`, entity: "AttendanceCorrection", entityId: c._id, meta: { note: req.body.note } });
    res.json({ correction: c });
  }),
);

export { dateRange };
export default r;


function featuresFor(settings: SettingsDoc) {
  const f = ((settings as unknown as { features?: Record<string, unknown> }).features ?? {}) as Record<string, unknown>;
  // The Employee tracking module off: every employee feature is off with it.
  if (!workforceOn(settings)) {
    return { workforce: false, leaves: false, breaks: false, sops: false, corrections: false, recheckIn: false, voiceAnnouncements: false, missedCheckInAlarm: false, missedCheckInAlarmMinutes: 15, zones: false, tasks: false, tracking: false };
  }
  return {
    workforce: true,
    leaves: featureOn(settings, "leaves"),
    breaks: featureOn(settings, "breaks"),
    sops: featureOn(settings, "sops"),
    corrections: featureOn(settings, "corrections"),
    recheckIn: f.recheckIn !== false,
    voiceAnnouncements: f.voiceAnnouncements !== false,
    missedCheckInAlarm: f.missedCheckInAlarm !== false,
    missedCheckInAlarmMinutes: typeof f.missedCheckInAlarmMinutes === "number" ? f.missedCheckInAlarmMinutes : 15,
    zones: f.zones === true,
    tasks: f.tasks === true, // opt-in
    /** Off: the app must not share location after check-in. */
    tracking: f.tracking !== false,
  };
}

async function dayOffReason(companyId: Types.ObjectId, employeeId: Types.ObjectId, date: string, settings: SettingsDoc, shift: ShiftDoc | null) {
  if (await LeaveRequest.exists({ companyId, employeeId, status: "approved", from: { $lte: date }, to: { $gte: date }, halfDay: false })) return "on_leave";
  if (((settings.holidays ?? []) as { date: string }[]).some((h) => h.date === date)) return "holiday";
  const wd = weekdayOf(date); // 1 = Monday … 7 = Sunday
  const off = shift?.workingDays?.length
    ? !shift.workingDays.includes(wd)
    : ((settings.attendance as { weeklyOffDays: number[] }).weeklyOffDays ?? []).includes(wd);
  return off ? "weekly_off" : null;
}
