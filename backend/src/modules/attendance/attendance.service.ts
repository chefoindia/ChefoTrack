import { reverseGeocode } from "../../services/geocode";
import { Types } from "mongoose";
import { SOCKET_EVENTS } from "@chefotrack/shared-types";
import {
  Attendance,
  BreakRecord,
  Employee,
  GeofenceEvent,
  LastLocation,
  LeaveRequest,
  TrackingSession,
  Zone,
  type AttendanceDoc,
  type EmployeeDoc,
  type SettingsDoc,
  type ShiftDoc,
} from "../../models";
import { AppError, badRequest, conflict } from "../../utils/errors";
import { addDays, dateIn, hm, instantAt, minutesBetween, weekdayOf, fmtTime } from "../../utils/time";
import { circleVerdict } from "../../utils/geo";
import { emitEmployeeEvent } from "../../sockets";
import { notifyStaff } from "../../services/notify";
import { fillLiveAddress } from "../tracking/live-address";
import { loadSettings, shiftForEmployee, isOvernight } from "../settings/settings.service";

export interface Fix {
  lat?: number | null;
  lng?: number | null;
  accuracy?: number | null;
  isMock?: boolean | null;
  deviceTime?: Date | null;
  address?: string | null;
}

/** Which shift date an instant belongs to. Overnight shifts: before the end time = yesterday's shift. */
export function shiftDateFor(tz: string, at: Date, shift: { start: string; end: string } | null): string {
  const today = dateIn(tz, at);
  if (!shift || !isOvernight(shift)) return today;
  const local = instantAt(tz, today, "00:00");
  const minutesNow = Math.round((at.getTime() - local.getTime()) / 60000);
  return minutesNow < hm(shift.end) ? addDays(today, -1) : today;
}

export function shiftWindow(tz: string, date: string, shift: { start: string; end: string }) {
  const startAt = instantAt(tz, date, shift.start);
  const endAt = instantAt(tz, isOvernight(shift) ? addDays(date, 1) : date, shift.end);
  return { startAt, endAt };
}

/** Final status of a closed day from worked minutes and rules. */
export function finalStatus(a: { workedMinutes: number; late: boolean }, rules: SettingsDoc["attendance"]) {
  const r = rules as { fullDayMinutes: number; halfDayMinutes: number; minWorkingMinutes: number };
  if (a.workedMinutes >= r.fullDayMinutes) return a.late ? "late" : "present";
  if (a.workedMinutes >= Math.min(r.halfDayMinutes, r.fullDayMinutes)) return "half_day";
  if (a.workedMinutes >= r.minWorkingMinutes) return "half_day";
  return "absent";
}

/** Recompute the derived figures of a day from its check-in/out and breaks. Pure: caller saves. */
export async function recompute(att: AttendanceDoc, settings: SettingsDoc) {
  const rules = settings.attendance as unknown as Record<string, number | boolean>;
  const breaks = await BreakRecord.find({ attendanceId: att._id }).lean();
  const end = att.checkOut?.at ?? null;
  // Off duty between a check-out and checking in again the same day.
  let offDuty = 0;
  for (const r of (att.resumes ?? []) as { checkedOutAt?: Date | null; at?: Date | null }[]) {
    if (r.checkedOutAt && r.at) offDuty += minutesBetween(r.checkedOutAt, r.at);
  }
  att.offDutyMinutes = offDuty;
  let breakMinutes = 0;
  for (const b of breaks) breakMinutes += minutesBetween(b.startAt, b.endAt ?? end ?? new Date());
  att.breakMinutes = breakMinutes;
  if (att.checkIn?.at) {
    const startAt = att.shift?.startAt ?? null;
    const grace = att.shift?.graceMinutes ?? (rules.lateAfterMinutes as number);
    const lateBy = startAt ? minutesBetween(startAt, att.checkIn.at) : 0;
    att.late = !!startAt && att.checkIn.at.getTime() > startAt.getTime() + grace * 60000;
    att.lateMinutes = att.late ? lateBy : 0;
  }
  if (att.checkIn?.at && end) {
    att.workedMinutes = Math.max(0, minutesBetween(att.checkIn.at, end) - breakMinutes - offDuty);
    const endAt = att.shift?.endAt ?? null;
    att.earlyDeparture = !!endAt && end.getTime() < endAt.getTime() - (rules.earlyDepartureMinutes as number) * 60000;
    att.earlyMinutes = att.earlyDeparture && endAt ? minutesBetween(end, endAt) : 0;
    att.overtimeMinutes = rules.overtimeEnabled ? Math.max(0, att.workedMinutes - (rules.overtimeAfterMinutes as number)) : 0;
    att.status = finalStatus({ workedMinutes: att.workedMinutes, late: att.late }, settings.attendance) as never;
    att.state = "closed";
  } else if (att.checkIn?.at) {
    att.workedMinutes = Math.max(0, minutesBetween(att.checkIn.at, new Date()) - breakMinutes - offDuty);
    att.earlyDeparture = false;
    att.earlyMinutes = 0;
    att.status = (att.late ? "late" : "present") as never;
  }
}

/**
 * workedMinutes / breakMinutes are stored when a record is saved (check-in, break, check-out), so a day
 * that is still open would show the figure from its last save — "0m" right after checking in. This fills
 * in the live figures for open days at read time. Closed days are returned unchanged. Mutates and returns.
 */
export async function withLiveFigures<T extends { _id: unknown; checkIn?: { at?: Date | null } | null; checkOut?: { at?: Date | null } | null; resumes?: unknown; workedMinutes?: number; breakMinutes?: number; offDutyMinutes?: number }>(
  rows: T[],
): Promise<T[]> {
  const open = rows.filter((a) => a?.checkIn?.at && !a.checkOut?.at);
  if (!open.length) return rows;
  const now = new Date();
  const breaks = await BreakRecord.find({ attendanceId: { $in: open.map((a) => a._id) } }, { attendanceId: 1, startAt: 1, endAt: 1 }).lean();
  for (const a of open) {
    const mine = breaks.filter((b) => String(b.attendanceId) === String(a._id));
    const breakMinutes = mine.reduce((m, b) => m + minutesBetween(b.startAt, b.endAt ?? now), 0);
    a.breakMinutes = breakMinutes;
    a.workedMinutes = Math.max(0, minutesBetween(a.checkIn!.at!, now) - breakMinutes - (a.offDutyMinutes ?? 0));
  }
  return rows;
}

/** Zones an employee is checked against: assigned zones, or every active company zone when none are assigned. */
export async function zonesForEmployee(e: Pick<EmployeeDoc, "companyId" | "zoneIds">) {
  const base = { companyId: e.companyId, deletedAt: null, active: true };
  if (e.zoneIds?.length) return Zone.find({ ...base, _id: { $in: e.zoneIds } }).lean();
  return Zone.find(base).lean();
}

/** Looks up the street address in the background; the check-in/out itself never waits for it. */
export function fillAddress(attendanceId: unknown, which: "checkIn" | "checkOut", fix: Pick<Fix, "lat" | "lng">) {
  if (fix.lat == null || fix.lng == null) return;
  void reverseGeocode(fix.lat, fix.lng).then((address) => {
    if (address) return Attendance.updateOne({ _id: attendanceId, [`${which}.address`]: null }, { $set: { [`${which}.address`]: address } });
  });
}

/** Nearest zone verdict for a fix (for check-in/out stamping). */
export async function zoneStamp(e: Pick<EmployeeDoc, "companyId" | "zoneIds">, fix: Fix) {
  if (fix.lat == null || fix.lng == null) return { zoneId: null, zoneName: null, insideZone: null, distance: null as number | null, uncertain: false };
  const zones = await zonesForEmployee(e);
  let best: { z: (typeof zones)[number]; v: ReturnType<typeof circleVerdict> } | null = null;
  for (const z of zones) {
    const v = circleVerdict({ lat: fix.lat, lng: fix.lng, accuracy: fix.accuracy }, { lat: z.center!.lat, lng: z.center!.lng, radius: z.radius });
    if (!best || v.distance - z.radius < best.v.distance - best.z.radius) best = { z, v };
  }
  if (!best) return { zoneId: null, zoneName: null, insideZone: null, distance: null, uncertain: false };
  const inside = best.v.verdict === "inside" || (best.v.verdict === "uncertain" && best.v.distance <= best.z.radius);
  return { zoneId: best.z._id, zoneName: best.z.name, insideZone: inside, distance: Math.round(best.v.distance), uncertain: best.v.verdict === "uncertain" };
}

function assertFix(fix: Fix, rules: Record<string, unknown>) {
  if (rules.requireLocation && (fix.lat == null || fix.lng == null)) {
    throw badRequest("Your location is needed to mark attendance. Turn on location and try again.", undefined, "LOCATION_REQUIRED");
  }
  if (fix.lat != null && (fix.lat < -90 || fix.lat > 90 || fix.lng! < -180 || fix.lng! > 180)) throw badRequest("Invalid coordinates.");
}

const flagsFor = (fix: Fix, rules: Record<string, unknown>) => {
  const f: string[] = [];
  if (fix.isMock) f.push("mock_location");
  if (fix.accuracy != null && fix.accuracy > (rules.maxAccuracyMeters as number)) f.push("poor_accuracy");
  return f;
};

async function onLeaveOn(companyId: Types.ObjectId, employeeId: Types.ObjectId, date: string) {
  return LeaveRequest.exists({ companyId, employeeId, status: "approved", from: { $lte: date }, to: { $gte: date }, halfDay: false });
}

export async function openAttendance(employeeId: Types.ObjectId) {
  return Attendance.findOne({ employeeId, state: { $in: ["open", "on_break"] } }).sort({ date: -1 });
}

/* ---------------- check in ---------------- */
export const RECHECKIN_REASONS = ["more_work", "called_back", "checked_out_by_mistake", "travel_for_work", "other"] as const;
export type Resume = { reason: (typeof RECHECKIN_REASONS)[number]; note: string };
const RECHECKIN_LABEL: Record<Resume["reason"], string> = {
  more_work: "more work to finish",
  called_back: "called back to work",
  checked_out_by_mistake: "checked out by mistake",
  travel_for_work: "travel for work",
  other: "other",
};

export async function checkIn(employee: EmployeeDoc, fix: Fix, deviceId: string | null, resume?: Resume) {
  const companyId = employee.companyId as Types.ObjectId;
  const { settings, tz } = await loadSettings(companyId);
  const rules = settings.attendance as unknown as Record<string, unknown>;
  assertFix(fix, rules);
  const now = new Date();
  const shift = await shiftForEmployee(companyId, employee.shiftId as Types.ObjectId);
  const date = shiftDateFor(tz, now, shift);

  if (await openAttendance(employee._id)) throw conflict("You are already checked in.", "ALREADY_CHECKED_IN");
  const existing = await Attendance.findOne({ companyId, employeeId: employee._id, date });
  const again = !!existing?.checkIn?.at;
  if (again) {
    const features = ((settings as unknown as { features?: Record<string, unknown> }).features ?? {}) as Record<string, unknown>;
    if (features.recheckIn === false) throw conflict("You have already completed attendance for today.", "ALREADY_CHECKED_OUT");
    if (!resume) {
      throw conflict("You checked out earlier today. To check in again, tell us why.", "RECHECKIN_REASON_REQUIRED", {
        checkedOutAt: existing!.checkOut?.at ?? null,
        reasons: RECHECKIN_REASONS,
      });
    }
  }
  if (!again && (await onLeaveOn(companyId, employee._id, date))) throw conflict("You are on approved leave today.", "ON_LEAVE");

  let win: { startAt: Date; endAt: Date } | null = null;
  if (shift && !again) {
    win = shiftWindow(tz, date, shift);
    const earliest = win.startAt.getTime() - (rules.earliestCheckInMinutes as number) * 60000;
    if (now.getTime() < earliest) {
      throw badRequest(`Check-in opens at ${fmtTime(new Date(earliest), tz)}.`, undefined, "TOO_EARLY");
    }
  }
  const stamp = await zoneStamp(employee, fix);
  const zonesOn = ((settings as unknown as { features?: { zones?: boolean } }).features?.zones ?? false) === true;
  if (zonesOn && rules.requireGeofence) {
    if (!stamp.zoneId) throw badRequest("No work zone is set up for you. Ask your administrator.", undefined, "NO_ZONE");
    if (!stamp.insideZone) {
      throw badRequest(
        `You are about ${stamp.distance} m from ${stamp.zoneName}. Check in from inside the work zone.`,
        { distance: stamp.distance, zone: stamp.zoneName },
        "OUTSIDE_ZONE",
      );
    }
  }
  const flags = flagsFor(fix, rules);
  if (zonesOn && stamp.zoneId && stamp.insideZone === false) flags.push("outside_zone");

  const isWorkingDay = !shift || (shift.workingDays ?? []).includes(weekdayOf(date));
  if (!isWorkingDay) flags.push("non_working_day");

  const att =
    existing ??
    new Attendance({ companyId, employeeId: employee._id, date });
  if (again) {
    // Keep the first check-in (lateness is judged on it); the gap since check-out is off duty.
    att.resumes.push({
      checkedOutAt: att.checkOut?.at ?? now, at: now, reason: resume!.reason, note: resume!.note,
      lat: fix.lat ?? undefined, lng: fix.lng ?? undefined, accuracy: fix.accuracy ?? undefined,
    } as never);
    att.checkOut = undefined as never;
  } else {
  att.shift = shift
    ? { shiftId: shift._id, name: shift.name, start: shift.start, end: shift.end, graceMinutes: shift.graceMinutes, startAt: win!.startAt, endAt: win!.endAt }
    : (undefined as never);
  att.checkIn = {
    at: now,
    deviceAt: fix.deviceTime ?? null,
    lat: fix.lat ?? null,
    lng: fix.lng ?? null,
    accuracy: fix.accuracy ?? null,
    address: fix.address ?? null,
    zoneId: stamp.zoneId,
    zoneName: stamp.zoneName,
    insideZone: stamp.insideZone,
    zoneDistance: stamp.distance,
    source: "app",
  } as never;
  }
  att.state = "open";
  att.flags = [...new Set([...(att.flags ?? []), ...flags])];
  await recompute(att, settings);
  try {
    await att.save();
  } catch (e) {
    if ((e as { code?: number }).code === 11000) throw conflict("You are already checked in.", "ALREADY_CHECKED_IN");
    throw e;
  }

  if (!fix.address) fillAddress(att._id, "checkIn", fix);
  const session = await TrackingSession.create({ companyId, employeeId: employee._id, attendanceId: att._id, deviceId, state: "active", startedAt: now });
  att.trackingSessionId = session._id;
  await att.save();

  if (fix.lat != null && fix.lng != null) {
    await LastLocation.updateOne(
      { employeeId: employee._id },
      {
        $set: {
          companyId, sessionId: session._id, lat: fix.lat, lng: fix.lng, accuracy: fix.accuracy ?? null,
          isMock: fix.isMock ?? null, deviceTime: fix.deviceTime ?? now, receivedAt: now, address: fix.address ?? null,
          addressLat: fix.address ? fix.lat : null, addressLng: fix.address ? fix.lng : null,
        },
      },
      { upsert: true },
    );
    // The live map shows the check-in spot's street address too; looked up in the background when the app sent none.
    if (!fix.address) fillLiveAddress(employee._id, fix.deviceTime ?? now, fix.lat, fix.lng);
  }
  // Zones switched off for the company: no enter/leave events, the same as for tracked points.
  if (zonesOn && stamp.zoneId && stamp.insideZone) {
    await GeofenceEvent.create({
      companyId, employeeId: employee._id, zoneId: stamp.zoneId, type: "enter", at: now, source: "check_in",
      lat: fix.lat, lng: fix.lng, accuracy: fix.accuracy, distance: stamp.distance,
    });
    await LastLocation.updateOne({ employeeId: employee._id }, { $set: { [`zoneStates.${stamp.zoneId}`]: { inside: true, since: now } } });
  }

  const payload = { employeeId: String(employee._id), name: employee.name, code: employee.code, at: now, attendance: att.toObject() };
  await emitEmployeeEvent(employee, SOCKET_EVENTS.checkedIn, payload);
  await notifyStaff({
    companyId, rule: "checkIn", type: "check_in", employee,
    title: again ? `${employee.name} checked in again` : `${employee.name} checked in`,
    body: again
      ? `${employee.name} checked in again at ${fmtTime(now, tz)} — ${RECHECKIN_LABEL[resume!.reason]}: "${resume!.note}".`
      : `${employee.name} checked in at ${fmtTime(now, tz)}${zonesOn && stamp.zoneName ? (stamp.insideZone ? ` at ${stamp.zoneName}` : `, outside ${stamp.zoneName}`) : ""}.`,
    data: { attendanceId: String(att._id) },
  });
  if (att.late && !again) {
    await notifyStaff({
      companyId, rule: "late", type: "late", employee,
      title: `${employee.name} is late`,
      body: `${employee.name} checked in ${att.lateMinutes} min after the shift start.`,
      data: { attendanceId: String(att._id) },
    });
  }
  return { attendance: att.toObject(), trackingSession: session.toObject(), serverTime: now };
}

/* ---------------- check out ---------------- */
export async function checkOut(employee: EmployeeDoc, fix: Fix) {
  const companyId = employee.companyId as Types.ObjectId;
  const { settings, tz } = await loadSettings(companyId);
  const rules = settings.attendance as unknown as Record<string, unknown>;
  assertFix(fix, rules);
  const att = await openAttendance(employee._id);
  if (!att) throw conflict("You are not checked in.", "NOT_CHECKED_IN");
  const now = new Date();
  await BreakRecord.updateMany({ attendanceId: att._id, endAt: null }, [
    { $set: { endAt: now, minutes: { $round: [{ $divide: [{ $subtract: [now, "$startAt"] }, 60000] }, 0] } } },
  ]);
  const stamp = await zoneStamp(employee, fix);
  att.checkOut = {
    at: now,
    deviceAt: fix.deviceTime ?? null,
    lat: fix.lat ?? null,
    lng: fix.lng ?? null,
    accuracy: fix.accuracy ?? null,
    address: fix.address ?? null,
    zoneId: stamp.zoneId,
    zoneName: stamp.zoneName,
    insideZone: stamp.insideZone,
    zoneDistance: stamp.distance,
    source: "app",
  } as never;
  att.flags = [...new Set([...(att.flags ?? []), ...flagsFor(fix, rules)])];
  await recompute(att, settings);
  await att.save();
  if (!fix.address) fillAddress(att._id, "checkOut", fix);
  await TrackingSession.updateMany({ attendanceId: att._id, stoppedAt: null }, { $set: { stoppedAt: now, state: "stopped" } });

  const payload = { employeeId: String(employee._id), name: employee.name, code: employee.code, at: now, attendance: att.toObject() };
  await emitEmployeeEvent(employee, SOCKET_EVENTS.checkedOut, payload);
  await notifyStaff({
    companyId, rule: "checkOut", type: "check_out", employee,
    title: `${employee.name} checked out`,
    body: `${employee.name} checked out at ${fmtTime(now, tz)} after ${Math.floor(att.workedMinutes / 60)}h ${att.workedMinutes % 60}m.`,
    data: { attendanceId: String(att._id) },
  });
  return { attendance: att.toObject(), serverTime: now };
}

/* ---------------- breaks ---------------- */
export async function startBreak(employee: EmployeeDoc, type: string, fix: Fix) {
  const { settings } = await loadSettings(employee.companyId as Types.ObjectId);
  const types = (settings.breaks as { types: string[] }).types;
  if (!types.includes(type)) throw badRequest(`Break type must be one of: ${types.join(", ")}.`);
  const att = await openAttendance(employee._id);
  if (!att) throw conflict("Check in before starting a break.", "NOT_CHECKED_IN");
  if (att.state === "on_break") throw conflict("You are already on a break.", "ALREADY_ON_BREAK");
  const now = new Date();
  const b = await BreakRecord.create({
    companyId: employee.companyId, employeeId: employee._id, attendanceId: att._id, type, startAt: now,
    startLat: fix.lat ?? undefined, startLng: fix.lng ?? undefined,
  });
  att.state = "on_break";
  await att.save();
  await emitEmployeeEvent(employee, SOCKET_EVENTS.breakStart, { employeeId: String(employee._id), name: employee.name, type, at: now });
  return { break: b.toObject(), attendance: att.toObject() };
}

export async function endBreak(employee: EmployeeDoc, fix: Fix) {
  const { settings } = await loadSettings(employee.companyId as Types.ObjectId);
  const att = await openAttendance(employee._id);
  if (!att || att.state !== "on_break") throw conflict("You are not on a break.", "NOT_ON_BREAK");
  const b = await BreakRecord.findOne({ attendanceId: att._id, endAt: null }).sort({ startAt: -1 });
  const now = new Date();
  if (b) {
    b.endAt = now;
    b.minutes = minutesBetween(b.startAt, now);
    b.endLat = fix.lat ?? undefined;
    b.endLng = fix.lng ?? undefined;
    await b.save();
  }
  att.state = "open";
  await recompute(att, settings);
  await att.save();
  await emitEmployeeEvent(employee, SOCKET_EVENTS.breakEnd, { employeeId: String(employee._id), name: employee.name, at: now, minutes: b?.minutes ?? 0 });
  const allowed = (settings.breaks as { allowedMinutes: number }).allowedMinutes;
  return { break: b?.toObject() ?? null, attendance: att.toObject(), overAllowance: att.breakMinutes > allowed };
}

/* ---------------- day status for employees with no record ---------------- */
export async function expectedStatus(
  companyId: Types.ObjectId,
  e: { _id: Types.ObjectId; shiftId?: Types.ObjectId | null },
  date: string,
  ctx: { tz: string; settings: SettingsDoc; shifts: Map<string, ShiftDoc>; defaultShift: ShiftDoc | null; leaveDates: Set<string> },
): Promise<string> {
  const holidays = (ctx.settings.holidays ?? []) as { date: string }[];
  if (ctx.leaveDates.has(`${e._id}:${date}`)) return "on_leave";
  if (holidays.some((h) => h.date === date)) return "holiday";
  const shift = (e.shiftId && ctx.shifts.get(String(e.shiftId))) || ctx.defaultShift;
  const wd = weekdayOf(date);
  const off = shift ? !(shift.workingDays ?? []).includes(wd) : ((ctx.settings.attendance as { weeklyOffDays: number[] }).weeklyOffDays ?? []).includes(wd);
  if (off) return "weekly_off";
  if (!shift) return dateIn(ctx.tz) > date ? "absent" : "pending";
  const { startAt, endAt } = shiftWindow(ctx.tz, date, shift);
  void startAt;
  return Date.now() > endAt.getTime() ? "absent" : "pending";
}

export async function leaveDateSet(companyId: Types.ObjectId, from: string, to: string, employeeIds?: Types.ObjectId[]) {
  const leaves = await LeaveRequest.find({
    companyId, status: "approved", from: { $lte: to }, to: { $gte: from },
    ...(employeeIds ? { employeeId: { $in: employeeIds } } : {}),
  }).lean();
  const s = new Set<string>();
  for (const l of leaves) {
    if (l.halfDay) continue;
    let d = l.from < from ? from : l.from;
    const end = l.to > to ? to : l.to;
    while (d <= end) {
      s.add(`${l.employeeId}:${d}`);
      d = addDays(d, 1);
    }
  }
  return s;
}

/** Load an employee for the signed-in employee user, refusing inactive ones. */
export async function selfEmployee(employeeId: Types.ObjectId): Promise<EmployeeDoc> {
  const e = await Employee.findOne({ _id: employeeId, deletedAt: null });
  if (!e || e.status !== "active") throw new AppError(403, "EMPLOYEE_INACTIVE", "Your employee account is not active.");
  return e;
}
