import mongoose, { Types } from "mongoose";
import { Agenda } from "agenda";
import { logger } from "../config/logger";
import { Attendance, BreakRecord, Company, Counter, Employee, LocationRecord, Notification, Shift, TrackingSession, CompanySettings, type SettingsDoc } from "../models";
import { loadSettings, trackingOn, workforceOn } from "../modules/settings/settings.service";
import { expectedStatus, leaveDateSet, recompute, shiftWindow } from "../modules/attendance/attendance.service";
import { interrupt } from "../modules/tracking/tracking.service";
import { notifyStaff } from "../services/notify";
import { pushToEmployees } from "../services/push";
import { addDays, dateIn, fmtTime } from "../utils/time";
import { billingSweep } from "../modules/billing/billing.service";
import { taskDeadlineSweep } from "../modules/tasks/tasks.service";

/* Background work, persisted in MongoDB (collection agendaJobs) so a restart
   neither loses nor doubles a run. Every job is idempotent. */

/** Sessions with neither a location nor a heartbeat for staleAfterMinutes become "interrupted: no_updates". */
export async function staleSessionSweep() {
  const open = await TrackingSession.find({ stoppedAt: null, state: "active" }, { companyId: 1, employeeId: 1, startedAt: 1, lastLocationAt: 1, lastHeartbeatAt: 1 }).lean();
  let n = 0;
  for (const s of open) {
    const { settings } = await loadSettings(s.companyId as Types.ObjectId);
    // A company without location tracking expects no updates: silence is not an interruption.
    if (!trackingOn(settings)) continue;
    const staleMs = (settings.tracking as { staleAfterMinutes: number }).staleAfterMinutes * 60_000;
    const last = Math.max(s.startedAt.getTime(), s.lastLocationAt?.getTime() ?? 0, s.lastHeartbeatAt?.getTime() ?? 0);
    if (Date.now() - last > staleMs) {
      const e = await Employee.findById(s.employeeId);
      if (e && (await interrupt(e, s._id, "interrupted", "no_updates"))) n++;
    }
  }
  return n;
}

/** Open days that ran far past their shift are closed as "incomplete" at the last known moment, never as a full day. */
export async function autoCheckoutSweep() {
  const open = await Attendance.find({ state: { $in: ["open", "on_break"] } });
  let n = 0;
  for (const a of open) {
    const { settings, tz } = await loadSettings(a.companyId as Types.ObjectId);
    const limit = (settings.attendance as { autoCheckoutAfterMinutes: number }).autoCheckoutAfterMinutes * 60_000;
    if (!a.checkIn?.at || Date.now() - a.checkIn.at.getTime() < limit) continue;
    const session = a.trackingSessionId ? await TrackingSession.findById(a.trackingSessionId).lean() : null;
    const lastSeen = new Date(Math.max(a.checkIn.at.getTime(), session?.lastLocationAt?.getTime() ?? 0, session?.lastHeartbeatAt?.getTime() ?? 0));
    const closeAt = a.shift?.endAt && a.shift.endAt < lastSeen ? a.shift.endAt : lastSeen;
    a.checkOut = { at: closeAt, source: "system" } as never;
    await (await import("../models")).BreakRecord.updateMany({ attendanceId: a._id, endAt: null }, { $set: { endAt: closeAt } });
    await recompute(a, settings);
    a.status = "incomplete";
    a.state = "closed";
    a.flags = [...new Set([...(a.flags ?? []), "auto_closed_missing_checkout"])];
    await a.save();
    await TrackingSession.updateMany({ attendanceId: a._id, stoppedAt: null }, { $set: { stoppedAt: new Date(), state: "stopped" } });
    const e = await Employee.findById(a.employeeId).lean();
    if (e) {
      await notifyStaff({
        companyId: a.companyId as Types.ObjectId, rule: "checkOut", type: "auto_checkout", employee: e as never,
        title: `${e.name} did not check out`,
        body: `${e.name}'s attendance for ${a.date} was closed as incomplete at ${fmtTime(closeAt, tz)}. Review it or ask them to request a correction.`,
        data: { attendanceId: String(a._id) },
      });
    }
    n++;
  }
  return n;
}

/** Owners are told who has not checked in (once a day, after grace + 30 min); employees get a reminder push. */
export async function notCheckedInSweep() {
  const companies = await Company.find({ status: "active" }, { _id: 1 }).lean();
  let sent = 0;
  for (const c of companies) {
    const companyId = c._id;
    const { settings, tz } = await loadSettings(companyId);
    if (!workforceOn(settings)) continue; // the company does not use attendance at all
    const today = dateIn(tz);
    if (await Notification.exists({ companyId, type: "not_checked_in", "data.date": today })) continue;
    const shifts = await Shift.find({ companyId });
    const emps = await Employee.find({ companyId, deletedAt: null, status: "active" }, { name: 1, shiftId: 1, supervisorUserId: 1, zoneIds: 1, companyId: 1 }).lean();
    if (!emps.length) continue;
    const ctx = {
      tz, settings: settings as SettingsDoc, shifts: new Map(shifts.map((s) => [String(s._id), s])),
      defaultShift: shifts.find((s) => s.isDefault) ?? shifts[0] ?? null,
      leaveDates: await leaveDateSet(companyId, today, today),
    };
    const atts = await Attendance.find({ companyId, date: today }, { employeeId: 1 }).lean();
    const have = new Set(atts.map((a) => String(a.employeeId)));
    const missing: typeof emps = [];
    let anyDue = false;
    for (const e of emps) {
      if (have.has(String(e._id))) continue;
      const shift = (e.shiftId && ctx.shifts.get(String(e.shiftId))) || ctx.defaultShift;
      if (!shift) continue;
      const { startAt } = shiftWindow(tz, today, shift);
      if (Date.now() < startAt.getTime() + ((shift.graceMinutes ?? 10) + 30) * 60_000) continue;
      anyDue = true;
      const st = await expectedStatus(companyId, e as never, today, ctx);
      if (st === "pending" || st === "absent") missing.push(e);
    }
    if (!anyDue) continue;
    // Once a day per company, whatever the notification settings. The in-app row above is not enough on
    // its own: with in-app off for this rule none is written, and the e-mail went out every 10 minutes.
    const mark = await Counter.findOneAndUpdate({ _id: `sweep:not_checked_in:${companyId}:${today}` }, { $inc: { seq: 1 } }, { upsert: true, new: true }).lean();
    if ((mark?.seq ?? 1) > 1) continue;
    await notifyStaff({
      companyId, rule: "notCheckedIn", type: "not_checked_in",
      title: missing.length ? `${missing.length} employee(s) have not checked in` : "Everyone has checked in",
      body: missing.length ? missing.slice(0, 15).map((e) => e.name).join(", ") + (missing.length > 15 ? ` and ${missing.length - 15} more` : "") : `All expected employees checked in today.`,
      data: { date: today, employeeIds: missing.map((e) => String(e._id)) },
    });
    if (missing.length) await pushToEmployees(missing.map((e) => e._id), "You have not checked in", "Open ChefoTrack Field to mark your attendance.", { type: "check_in_reminder" });
    sent++;
  }
  return sent;
}

/** Yesterday's register is completed: absent / leave / off rows for employees with no record. */
export async function finalizeDaySweep() {
  const companies = await Company.find({ status: "active" }, { _id: 1 }).lean();
  let rows = 0;
  for (const c of companies) {
    const { settings, tz } = await loadSettings(c._id);
    if (!workforceOn(settings)) continue; // no attendance days to close: nobody is marked absent
    const date = addDays(dateIn(tz), -1);
    const shifts = await Shift.find({ companyId: c._id });
    const emps = await Employee.find({ companyId: c._id, deletedAt: null, status: "active", createdAt: { $lt: new Date(Date.now() - 86400_000) } }, { shiftId: 1 }).lean();
    const ctx = {
      tz, settings: settings as SettingsDoc, shifts: new Map(shifts.map((s) => [String(s._id), s])),
      defaultShift: shifts.find((s) => s.isDefault) ?? shifts[0] ?? null,
      leaveDates: await leaveDateSet(c._id, date, date),
    };
    const have = new Set((await Attendance.find({ companyId: c._id, date }, { employeeId: 1 }).lean()).map((a) => String(a.employeeId)));
    for (const e of emps) {
      if (have.has(String(e._id))) continue;
      const status = await expectedStatus(c._id, e as never, date, ctx);
      if (status === "pending") continue;
      await Attendance.updateOne(
        { companyId: c._id, employeeId: e._id, date },
        { $setOnInsert: { companyId: c._id, employeeId: e._id, date, status, state: "closed" } },
        { upsert: true },
      ).catch(() => undefined);
      rows++;
    }
  }
  return rows;
}

/** Location points older than the company's retention setting (at most 2 years) are deleted. */
export async function retentionSweep() {
  const settings = await CompanySettings.find({}, { companyId: 1, retention: 1 }).lean();
  let deleted = 0;
  for (const s of settings) {
    const days = Math.min((s.retention as { locationDays: number })?.locationDays ?? 90, 3650);
    const r = await LocationRecord.deleteMany({ companyId: s.companyId, deviceTime: { $lt: new Date(Date.now() - days * 86400_000) } });
    deleted += r.deletedCount;
  }
  return deleted;
}

/** A break still running after Settings → Breaks → "Long break after": owners, admins and the
 *  employee's supervisors are told once per break, through the "Long break" notification rule. */
export async function longBreakSweep() {
  const open = await BreakRecord.find({ endAt: null, longAlertAt: null, startAt: { $lt: new Date(Date.now() - 60_000) } }, { companyId: 1, employeeId: 1, startAt: 1, type: 1 }).lean();
  let sent = 0;
  for (const b of open) {
    const { settings, tz } = await loadSettings(b.companyId as Types.ObjectId);
    const limit = (settings.breaks as { longBreakAlertMinutes?: number }).longBreakAlertMinutes ?? 45;
    const mins = Math.floor((Date.now() - b.startAt.getTime()) / 60_000);
    if (mins < limit) continue;
    // Claim it first, so two job runners never both send.
    const claimed = await BreakRecord.updateOne({ _id: b._id, longAlertAt: null, endAt: null }, { $set: { longAlertAt: new Date() } });
    if (!claimed.modifiedCount) continue;
    const employee = await Employee.findById(b.employeeId, { name: 1, code: 1, supervisorUserId: 1, zoneIds: 1, companyId: 1 }).lean();
    if (!employee) continue;
    await notifyStaff({
      companyId: b.companyId as Types.ObjectId, rule: "longBreak", type: "long_break", employee: employee as never,
      title: `${employee.name} has been on a break for ${mins} minutes`,
      body: `${employee.name} started a ${b.type || "break"} at ${fmtTime(b.startAt, tz)} and has not ended it. Your limit is ${limit} minutes.`,
      data: { breakId: String(b._id) },
    });
    sent++;
  }
  return sent;
}

let agenda: Agenda | null = null;

export async function startJobs() {
  agenda = new Agenda({ mongo: mongoose.connection.db as never, db: { collection: "agendaJobs" }, processEvery: "30 seconds", defaultLockLifetime: 5 * 60_000 } as never);
  const def = (name: string, fn: () => Promise<number>) =>
    agenda!.define(name, async () => {
      try {
        const n = await fn();
        if (n) logger.info(`[job] ${name}: ${n}`);
      } catch (e) {
        logger.error(`[job] ${name} failed: ${(e as Error).stack}`);
      }
    });
  def("tracking:stale", staleSessionSweep);
  def("attendance:auto-checkout", autoCheckoutSweep);
  def("attendance:not-checked-in", notCheckedInSweep);
  def("attendance:finalize-day", finalizeDaySweep);
  def("locations:retention", retentionSweep);
  def("billing:sweep", billingSweep);
  def("tasks:deadlines", taskDeadlineSweep);
  def("breaks:long", longBreakSweep);
  await agenda.start();
  await agenda.every("1 minute", "tracking:stale");
  await agenda.every("5 minutes", "attendance:auto-checkout");
  await agenda.every("10 minutes", "attendance:not-checked-in");
  await agenda.every("1 hour", "attendance:finalize-day");
  await agenda.every("6 hours", "locations:retention");
  await agenda.every("1 hour", "billing:sweep");
  await agenda.every("2 minutes", "tasks:deadlines");
  await agenda.every("2 minutes", "breaks:long");
  logger.info("Background jobs scheduled (Agenda)");
}

export async function stopJobs() {
  if (agenda) await agenda.stop();
}
