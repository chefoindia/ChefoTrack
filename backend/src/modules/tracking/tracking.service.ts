import { Types } from "mongoose";
import { SOCKET_EVENTS, type Freshness, type LiveEmployee, type LocationPointInput } from "@chefotrack/shared-types";
import {
  Attendance,
  Department,
  Employee,
  GeofenceEvent,
  LastLocation,
  LocationRecord,
  TrackingSession,
  Zone,
  type EmployeeDoc,
  type SettingsDoc,
} from "../../models";
import { circleVerdict } from "../../utils/geo";
import { minutesBetween, dateIn, fmtTime } from "../../utils/time";
import { emitEmployeeEvent } from "../../sockets";
import { notifyStaff } from "../../services/notify";
import { loadSettings } from "../settings/settings.service";
import { zonesForEmployee } from "../attendance/attendance.service";
import { fillLiveAddress, keepLiveAddress } from "./live-address";

const SLACK_MS = 5 * 60_000; // device clocks drift: a point may be stamped a little before check-in
const AFTER_STOP_MS = 60_000; // …but nothing is kept from after check-out beyond a minute of clock skew
const FUTURE_MS = 5 * 60_000;

export interface BatchResult {
  accepted: number;
  duplicates: number;
  rejected: { clientId: string; reason: string }[];
  /** Every clientId the app may delete from its queue: stored, already stored, or permanently refused. */
  acked: string[];
}

/* ---------------- batch upload ---------------- */
export async function ingestBatch(employee: EmployeeDoc, points: LocationPointInput[]): Promise<BatchResult> {
  const companyId = employee.companyId as Types.ObjectId;
  const { settings, tz } = await loadSettings(companyId);
  const now = new Date();
  const res: BatchResult = { accepted: 0, duplicates: 0, rejected: [], acked: [] };
  if (!points.length) return res;
  // Tracking switched off by the company: nothing is stored. Acknowledge every point so an
  // older app version empties its queue instead of resending.
  if ((settings as unknown as { features?: { tracking?: boolean } }).features?.tracking === false) {
    for (const p of points) {
      res.rejected.push({ clientId: p.clientId, reason: "tracking_off" });
      res.acked.push(p.clientId);
    }
    return res;
  }

  const times = points.map((p) => new Date(p.deviceTime).getTime()).filter((t) => !Number.isNaN(t));
  const minT = Math.min(...times);
  const sessions = await TrackingSession.find({
    employeeId: employee._id,
    startedAt: { $lte: new Date(now.getTime() + FUTURE_MS) },
    $or: [{ stoppedAt: null }, { stoppedAt: { $gte: new Date(minT - AFTER_STOP_MS) } }],
  })
    .sort({ startedAt: 1 })
    .lean();
  const retentionDays = (settings.retention as { locationDays: number }).locationDays;
  const oldest = now.getTime() - retentionDays * 86400_000;

  const docs: Record<string, unknown>[] = [];
  const seen = new Set<string>();
  for (const p of points) {
    const t = new Date(p.deviceTime).getTime();
    const reject = (reason: string) => {
      res.rejected.push({ clientId: p.clientId, reason });
      res.acked.push(p.clientId);
    };
    if (seen.has(p.clientId)) {
      res.acked.push(p.clientId);
      continue;
    }
    seen.add(p.clientId);
    if (Number.isNaN(t)) { reject("bad_time"); continue; }
    if (t > now.getTime() + FUTURE_MS) { reject("future_time"); continue; }
    if (t < oldest) { reject("too_old"); continue; }
    const s = sessions.find((x) => t >= x.startedAt.getTime() - SLACK_MS && t <= (x.stoppedAt ? x.stoppedAt.getTime() + AFTER_STOP_MS : now.getTime() + FUTURE_MS));
    // Location is only recorded during working time. Points outside a session are dropped, not stored.
    if (!s) { reject("outside_work_session"); continue; }
    docs.push({
      companyId,
      employeeId: employee._id,
      sessionId: s._id,
      attendanceId: s.attendanceId,
      clientId: p.clientId,
      loc: { type: "Point", coordinates: [p.lng, p.lat] },
      accuracy: p.accuracy ?? null,
      speed: p.speed ?? null,
      bearing: p.bearing ?? null,
      altitude: p.altitude ?? null,
      battery: p.battery ?? null,
      network: p.network ?? null,
      provider: p.provider ?? null,
      isMock: p.isMock ?? null,
      trackingState: p.trackingState ?? null,
      deviceTime: new Date(t),
      receivedAt: now,
      delayed: now.getTime() - t > 2 * 60_000,
    });
  }

  let inserted: typeof docs = [];
  if (docs.length) {
    try {
      await LocationRecord.insertMany(docs, { ordered: false });
      inserted = docs;
    } catch (e) {
      const err = e as { code?: number; writeErrors?: { index?: number; err?: { index?: number; code?: number } ; code?: number }[]; insertedDocs?: unknown[] };
      const dupIdx = new Set<number>();
      for (const we of err.writeErrors ?? []) {
        const code = we.code ?? we.err?.code;
        const idx = we.index ?? we.err?.index;
        if (code !== 11000) throw e;
        if (idx != null) dupIdx.add(idx);
      }
      if (!err.writeErrors && err.code !== 11000) throw e;
      inserted = docs.filter((_, i) => !dupIdx.has(i));
      res.duplicates = dupIdx.size;
    }
  }
  res.accepted = inserted.length;
  for (const d of docs) res.acked.push(d.clientId as string);
  if (!inserted.length) return res;

  inserted.sort((a, b) => (a.deviceTime as Date).getTime() - (b.deviceTime as Date).getTime());
  const latest = inserted[inserted.length - 1];

  // Session bookkeeping: a fresh point means tracking works again.
  const bySession = new Map<string, number>();
  for (const d of inserted) bySession.set(String(d.sessionId), (bySession.get(String(d.sessionId)) ?? 0) + 1);
  for (const [sid, n] of bySession) {
    await TrackingSession.updateOne({ _id: sid }, { $inc: { pointCount: n }, $max: { lastLocationAt: latest.deviceTime } });
  }
  const live = sessions.find((s) => !s.stoppedAt);
  if (live && live.state === "interrupted" && String(latest.sessionId) === String(live._id)) {
    await resolveInterruption(employee, live._id, "location_resumed");
  }

  // Latest position (only ever moves forward in device time).
  const [lng, lat] = (latest.loc as { coordinates: number[] }).coordinates;
  // Street address for the live map: kept while within 50 m of where it was looked up, else looked up again.
  const prevAddr = await LastLocation.findOne({ employeeId: employee._id }, { address: 1, addressLat: 1, addressLng: 1 }).lean();
  const keep = keepLiveAddress(prevAddr, lat, lng);
  const addrSet = keep
    ? { address: prevAddr!.address, addressLat: prevAddr!.addressLat, addressLng: prevAddr!.addressLng }
    : { address: null, addressLat: null, addressLng: null };
  const ll = await LastLocation.findOneAndUpdate(
    { employeeId: employee._id, $or: [{ deviceTime: { $lt: latest.deviceTime } }, { deviceTime: null }, { deviceTime: { $exists: false } }] },
    {
      $set: {
        companyId, sessionId: latest.sessionId, lat, lng,
        accuracy: latest.accuracy, speed: latest.speed, battery: latest.battery, network: latest.network,
        isMock: latest.isMock, deviceTime: latest.deviceTime, receivedAt: now, ...addrSet,
      },
    },
    { new: true },
  ).catch(async (e) => {
    if ((e as { code?: number }).code !== 11000) throw e;
    return null; // a newer point is already stored
  });
  let moved = !!ll;
  if (!ll && !(await LastLocation.exists({ employeeId: employee._id }))) {
    moved = !!(await LastLocation.create({
      companyId, employeeId: employee._id, sessionId: latest.sessionId, lat, lng, accuracy: latest.accuracy, speed: latest.speed,
      battery: latest.battery, network: latest.network, isMock: latest.isMock, deviceTime: latest.deviceTime, receivedAt: now,
    }).catch(() => null));
  }
  // In the background: the upload never waits for the lookup (and GEOCODER=off makes none).
  if (moved && !keep) fillLiveAddress(employee._id, latest.deviceTime as Date, lat, lng);

  // Server-side geofencing over the points in time order (only points from an open session).
  if (live) {
    const inLive = inserted.filter((d) => String(d.sessionId) === String(live._id));
    if (inLive.length) await evaluateGeofences(employee, inLive, settings, tz);
  }

  if (live) {
    const view = await liveRow(employee, settings);
    await emitEmployeeEvent(employee, SOCKET_EVENTS.location, view);
  }
  return res;
}

/* ---------------- geofencing ---------------- */
async function evaluateGeofences(employee: EmployeeDoc, pts: Record<string, unknown>[], settings: SettingsDoc, tz: string) {
  // Zones switched off for the company: no enter/leave events or alerts.
  if ((settings as unknown as { features?: { zones?: boolean } }).features?.zones !== true) return;
  const zones = await zonesForEmployee(employee);
  if (!zones.length) return;
  const last = await LastLocation.findOne({ employeeId: employee._id }, { zoneStates: 1 });
  const states = new Map<string, { inside: boolean; since: Date }>();
  for (const [k, v] of (last?.zoneStates as Map<string, { inside: boolean; since: Date }> | undefined) ?? []) states.set(k, v);
  const maxAcc = (settings.attendance as { maxAccuracyMeters: number }).maxAccuracyMeters;
  const events: { zone: (typeof zones)[number]; type: "enter" | "exit"; p: Record<string, unknown>; distance: number; duration: number | null }[] = [];

  for (const p of pts) {
    const acc = p.accuracy as number | null;
    if (acc != null && acc > maxAcc * 2) continue; // too vague to decide anything
    const [lng, lat] = (p.loc as { coordinates: number[] }).coordinates;
    const at = p.deviceTime as Date;
    for (const z of zones) {
      const v = circleVerdict({ lat, lng, accuracy: acc }, { lat: z.center!.lat, lng: z.center!.lng, radius: z.radius });
      if (v.verdict === "uncertain") continue; // never flips state
      const key = String(z._id);
      const prev = states.get(key);
      const inside = v.verdict === "inside";
      if (prev && prev.since && at < prev.since) continue; // older than the last decision
      if (!prev) {
        // First observation: remember it; an "enter" is only reported if they are inside.
        states.set(key, { inside, since: at });
        if (inside) events.push({ zone: z, type: "enter", p, distance: v.distance, duration: null });
        continue;
      }
      if (prev.inside === inside) continue;
      states.set(key, { inside, since: at });
      events.push({ zone: z, type: inside ? "enter" : "exit", p, distance: v.distance, duration: inside ? null : minutesBetween(prev.since, at) });
    }
  }
  if (!last) return;
  const set: Record<string, unknown> = {};
  for (const [k, v] of states) set[`zoneStates.${k}`] = v;
  if (Object.keys(set).length) await LastLocation.updateOne({ _id: last._id }, { $set: set });

  for (const ev of events) {
    const [lng, lat] = (ev.p.loc as { coordinates: number[] }).coordinates;
    const doc = await GeofenceEvent.create({
      companyId: employee.companyId, employeeId: employee._id, zoneId: ev.zone._id, type: ev.type, at: ev.p.deviceTime,
      source: "server", lat, lng, accuracy: ev.p.accuracy, distance: Math.round(ev.distance), durationMinutes: ev.duration,
    });
    const payload = { employeeId: String(employee._id), name: employee.name, zoneId: String(ev.zone._id), zoneName: ev.zone.name, at: ev.p.deviceTime, event: doc.toObject() };
    await emitEmployeeEvent(employee, ev.type === "enter" ? SOCKET_EVENTS.zoneEnter : SOCKET_EVENTS.zoneExit, payload);
    await notifyStaff({
      companyId: employee.companyId as Types.ObjectId,
      rule: ev.type === "enter" ? "zoneEnter" : "zoneExit",
      type: ev.type === "enter" ? "zone_enter" : "zone_exit",
      employee,
      title: `${employee.name} ${ev.type === "enter" ? "entered" : "left"} ${ev.zone.name}`,
      body: `${employee.name} ${ev.type === "enter" ? "entered" : "left"} ${ev.zone.name} at ${fmtTime(ev.p.deviceTime as Date, tz)}${ev.duration != null ? ` after ${ev.duration} min inside` : ""}.`,
      data: { zoneId: String(ev.zone._id), geofenceEventId: String(doc._id) },
    });
  }
}

/** The phone's own geofence fired. Recorded for comparison; the server's decision stays authoritative. */
export async function deviceGeofenceReport(employee: EmployeeDoc, zoneId: string, type: "enter" | "exit", at: Date) {
  const z = await Zone.findOne({ _id: zoneId, companyId: employee.companyId, deletedAt: null }, { _id: 1 }).lean();
  if (!z) return { matched: false };
  const match = await GeofenceEvent.findOneAndUpdate(
    { employeeId: employee._id, zoneId, type, at: { $gte: new Date(at.getTime() - 10 * 60_000), $lte: new Date(at.getTime() + 10 * 60_000) } },
    { $set: { deviceReported: true } },
  );
  return { matched: !!match };
}

/* ---------------- heartbeat / diagnostics ---------------- */
export interface Diagnostics {
  locationPermission?: "precise" | "approximate" | "denied";
  backgroundPermission?: boolean;
  gpsEnabled?: boolean;
  batteryOptimized?: boolean;
  serviceRunning?: boolean;
  notificationPermission?: boolean;
  battery?: number;
  network?: string;
  appVersion?: string;
  pendingUploads?: number;
}

export function stateFromDiagnostics(d: Diagnostics): { state: "active" | "interrupted" | "permission_lost" | "gps_off"; reason: string | null } {
  // "Allow all the time" declined is not lost: a location service started while the app is open keeps
  // receiving fixes with foreground permission. It is kept in the diagnostics as a warning only.
  if (d.locationPermission === "denied") return { state: "permission_lost", reason: "location_permission_revoked" };
  if (d.gpsEnabled === false) return { state: "gps_off", reason: "gps_disabled" };
  if (d.serviceRunning === false) return { state: "interrupted", reason: "service_stopped" };
  return { state: "active", reason: null };
}

export async function heartbeat(employee: EmployeeDoc, d: Diagnostics) {
  const s = await TrackingSession.findOne({ employeeId: employee._id, stoppedAt: null }).sort({ startedAt: -1 });
  const now = new Date();
  if (!s) return { session: null, serverTime: now, tracking: false };
  const prev = s.state;
  const { state, reason } = stateFromDiagnostics(d);
  s.lastHeartbeatAt = now;
  s.diagnostics = { ...d, at: now } as never;
  if (d.serviceRunning && !s.serviceConfirmedAt) s.serviceConfirmedAt = now;
  if (state !== prev) {
    s.state = state;
    if (state === "active") {
      const open = s.interruptions.find((i) => !i.resolvedAt);
      if (open) open.resolvedAt = now;
    } else if (!s.interruptions.some((i) => !i.resolvedAt)) {
      s.interruptions.push({ at: now, reason: reason! } as never);
    }
  }
  await s.save();
  if (state !== prev) await announceTrackingState(employee, s._id, state, reason, prev);
  return { session: s.toObject(), serverTime: now, tracking: state === "active" };
}

export async function resolveInterruption(employee: EmployeeDoc, sessionId: Types.ObjectId, why: string) {
  const s = await TrackingSession.findById(sessionId);
  if (!s || s.state === "active" || s.stoppedAt) return;
  const prev = s.state;
  s.state = "active";
  const open = s.interruptions.find((i) => !i.resolvedAt);
  if (open) open.resolvedAt = new Date();
  await s.save();
  await announceTrackingState(employee, s._id, "active", why, prev);
}

/** Mark a session interrupted (stale job, app report). Says exactly why, and tells the staff. */
export async function interrupt(employee: EmployeeDoc, sessionId: Types.ObjectId, state: "interrupted" | "permission_lost" | "gps_off", reason: string) {
  const s = await TrackingSession.findById(sessionId);
  if (!s || s.stoppedAt || s.state === state) return false;
  const prev = s.state;
  s.state = state;
  if (!s.interruptions.some((i) => !i.resolvedAt)) s.interruptions.push({ at: new Date(), reason } as never);
  await s.save();
  await announceTrackingState(employee, s._id, state, reason, prev);
  return true;
}

const REASON_TEXT: Record<string, string> = {
  location_permission_revoked: "location permission was turned off",
  gps_disabled: "GPS/location services were turned off",
  service_stopped: "the tracking service stopped on the phone",
  no_updates: "no location or heartbeat has arrived",
  stopped_by_user: "tracking was stopped on the phone",
};

async function announceTrackingState(employee: EmployeeDoc, sessionId: Types.ObjectId, state: string, reason: string | null, prev: string) {
  const { settings } = await loadSettings(employee.companyId as Types.ObjectId);
  await emitEmployeeEvent(employee, SOCKET_EVENTS.trackingStatus, {
    employeeId: String(employee._id), name: employee.name, sessionId: String(sessionId), state, previous: prev, reason, at: new Date(),
    view: await liveRow(employee, settings),
  });
  if (state !== "active") {
    await notifyStaff({
      companyId: employee.companyId as Types.ObjectId,
      rule: reason === "no_updates" ? "locationStale" : "locationUnavailable",
      type: "tracking_interrupted",
      employee,
      title: `Tracking interrupted: ${employee.name}`,
      body: `${employee.name}'s location is not being received because ${REASON_TEXT[reason ?? ""] ?? reason}.`,
      data: { sessionId: String(sessionId), reason },
    });
  }
}

/* ---------------- live view ---------------- */
export function freshness(
  last: { deviceTime?: Date | null; receivedAt?: Date | null } | null,
  sessionOpen: boolean,
  sessionState: string | null,
  tracking: SettingsDoc["tracking"],
): Freshness {
  if (!last?.deviceTime) return "none";
  const t = tracking as { stationaryIntervalSec: number; staleAfterMinutes: number };
  const age = Date.now() - new Date(last.deviceTime).getTime();
  if (!sessionOpen) return "last_known";
  if (sessionState === "active" && age <= t.stationaryIntervalSec * 1000 * 1.5 + 60_000) return "live";
  if (age <= t.staleAfterMinutes * 60_000) return "delayed";
  return "last_known";
}

type EmpLean = Pick<EmployeeDoc, "_id" | "companyId" | "name" | "code" | "photoUrl" | "departmentId" | "supervisorUserId" | "zoneIds">;

export async function liveRows(employees: EmpLean[], settings: SettingsDoc): Promise<LiveEmployee[]> {
  if (!employees.length) return [];
  const ids = employees.map((e) => e._id);
  const companyId = employees[0].companyId as Types.ObjectId;
  const [lasts, sessions, atts, zones, depts] = await Promise.all([
    LastLocation.find({ employeeId: { $in: ids } }).lean(),
    TrackingSession.find({ employeeId: { $in: ids }, stoppedAt: null }, { diagnostics: 0, interruptions: 0 }).lean(),
    Attendance.find({ employeeId: { $in: ids }, $or: [{ state: { $in: ["open", "on_break"] } }, { date: { $gte: dateIn("UTC", new Date(Date.now() - 36 * 3600_000)) } }] })
      .sort({ date: -1 })
      .lean(),
    Zone.find({ companyId, deletedAt: null }, { name: 1 }).lean(),
    Department.find({ companyId }, { name: 1 }).lean(),
  ]);
  const { tz } = await loadSettings(companyId);
  const today = dateIn(tz);
  const zoneName = new Map(zones.map((z) => [String(z._id), z.name]));
  const deptName = new Map(depts.map((d) => [String(d._id), d.name]));
  const lastBy = new Map(lasts.map((l) => [String(l.employeeId), l]));
  const sessBy = new Map(sessions.map((s) => [String(s.employeeId), s]));
  const attBy = new Map<string, (typeof atts)[number]>();
  for (const a of atts) {
    const k = String(a.employeeId);
    const cur = attBy.get(k);
    if (!cur || (a.state !== "closed" && cur.state === "closed") || (a.state === cur.state && a.date > cur.date)) attBy.set(k, a);
  }
  return employees.map((e) => {
    const k = String(e._id);
    const last = lastBy.get(k) ?? null;
    const s = sessBy.get(k) ?? null;
    const a = attBy.get(k);
    const attendanceState: LiveEmployee["attendanceState"] = !a
      ? "not_checked_in"
      : a.state === "on_break"
        ? "on_break"
        : a.state === "open"
          ? "checked_in"
          : a.date === today
            ? "checked_out"
            : "not_checked_in";
    let zone: LiveEmployee["zone"] = null;
    let anyInsideAssigned = false;
    const zs = (last?.zoneStates ?? {}) as Record<string, { inside: boolean; since: Date }>;
    const entries = zs instanceof Map ? [...(zs as Map<string, { inside: boolean; since: Date }>).entries()] : Object.entries(zs);
    for (const [zid, st] of entries) {
      if (st.inside && zoneName.has(zid)) {
        zone = { id: zid, name: zoneName.get(zid)!, inside: true };
        if (!e.zoneIds?.length || e.zoneIds.some((x) => String(x) === zid)) anyInsideAssigned = true;
      }
    }
    return {
      employeeId: k,
      code: e.code,
      name: e.name,
      photoUrl: e.photoUrl ?? null,
      department: e.departmentId ? (deptName.get(String(e.departmentId)) ?? null) : null,
      supervisorId: e.supervisorUserId ? String(e.supervisorUserId) : null,
      attendanceState,
      trackingState: (s?.state as LiveEmployee["trackingState"]) ?? (a?.state === "closed" ? "stopped" : null),
      freshness: freshness(last, !!s, s?.state ?? null, settings.tracking),
      location: last?.lat != null
        ? {
            lat: last.lat!, lng: last.lng!, accuracy: last.accuracy ?? null, speed: last.speed ?? null, battery: last.battery ?? null,
            network: last.network ?? null, deviceTime: last.deviceTime!.toISOString(), receivedAt: last.receivedAt!.toISOString(), address: last.address ?? null,
          }
        : null,
      zone,
      outsideAssignedZones: attendanceState !== "not_checked_in" && attendanceState !== "checked_out" && !!last && !anyInsideAssigned && entries.length > 0,
    };
  });
}

export async function liveRow(employee: EmployeeDoc | EmpLean, settings: SettingsDoc) {
  return (await liveRows([employee as EmpLean], settings))[0];
}

export async function scopedEmployees(companyId: Types.ObjectId, scope: Types.ObjectId[] | null, extra: Record<string, unknown> = {}) {
  return Employee.find(
    { companyId, deletedAt: null, status: { $in: ["active", "suspended"] }, ...(scope ? { _id: { $in: scope } } : {}), ...extra },
    { name: 1, code: 1, photoUrl: 1, departmentId: 1, supervisorUserId: 1, zoneIds: 1, companyId: 1 },
  ).lean();
}
