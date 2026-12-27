import { requireFeature } from "../settings/settings.service";
import { Router } from "express";
import { Types } from "mongoose";
import { z } from "zod";
import { assertEmployeeInScope, authenticate, cid, employeeFilter, requireEmployee, requirePermission } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { BreakRecord, Employee, GeofenceEvent, LocationRecord, TrackingSession } from "../../models";
import { ah, badRequest, forbidden, notFound } from "../../utils/errors";
import { pageQuery, paged } from "../../utils/pagination";
import { audit } from "../../utils/audit";
import { dateIn } from "../../utils/time";
import { loadSettings } from "../settings/settings.service";
import { endBreak, selfEmployee, startBreak } from "../attendance/attendance.service";
import { fixSchema } from "../attendance/attendance.routes";
import { addressAt } from "../../services/geocode";
import * as svc from "./tracking.service";
import { dayHistory } from "./history.service";

const objId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const DATE = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

const diagnosticsSchema = z.object({
  locationPermission: z.enum(["precise", "approximate", "denied"]).optional(),
  backgroundPermission: z.boolean().optional(),
  gpsEnabled: z.boolean().optional(),
  batteryOptimized: z.boolean().optional(),
  serviceRunning: z.boolean().optional(),
  notificationPermission: z.boolean().optional(),
  battery: z.number().min(0).max(100).optional(),
  network: z.string().max(20).optional(),
  appVersion: z.string().max(30).optional(),
  pendingUploads: z.number().int().min(0).optional(),
});

/* =================== /tracking =================== */
export const tracking = Router();
tracking.use(authenticate);

/** The app confirms its foreground service actually started. */
tracking.post(
  "/start",
  requireEmployee,
  validate(diagnosticsSchema),
  ah(async (req, res) => {
    const e = await selfEmployee(req.auth!.employeeId!);
    const { settings: cs } = await loadSettings(e.companyId as Types.ObjectId);
    // The company turned tracking off. Answer calmly (older app versions treat an error here as a
    // failed start and retry); a current app does not call this when tracking is off, and any
    // points an older one sends are acknowledged and thrown away.
    if ((cs as unknown as { features?: { tracking?: boolean } }).features?.tracking === false) return void res.json({ ok: true, trackingOff: true, config: cs.tracking });
    const out = await svc.heartbeat(e, { ...req.body, serviceRunning: true });
    if (!out.session) throw badRequest("Check in first. Tracking only runs during working time.", undefined, "NOT_CHECKED_IN");
    const { settings } = await loadSettings(e.companyId as Types.ObjectId);
    res.json({ ...out, config: settings.tracking });
  }),
);

/** The app reports tracking stopped on the phone (not a check-out). Shown to the owner as an interruption. */
tracking.post(
  "/stop",
  requireEmployee,
  validate(z.object({ reason: z.enum(["stopped_by_user", "service_stopped", "location_permission_revoked", "gps_disabled"]).default("stopped_by_user") })),
  ah(async (req, res) => {
    const e = await selfEmployee(req.auth!.employeeId!);
    const s = await TrackingSession.findOne({ employeeId: e._id, stoppedAt: null }).sort({ startedAt: -1 });
    if (!s) return res.json({ ok: true, tracking: false });
    const state = req.body.reason === "location_permission_revoked" ? "permission_lost" : req.body.reason === "gps_disabled" ? "gps_off" : "interrupted";
    await svc.interrupt(e, s._id, state, req.body.reason);
    res.json({ ok: true, tracking: false });
  }),
);

tracking.post(
  "/heartbeat",
  requireEmployee,
  validate(diagnosticsSchema),
  ah(async (req, res) => {
    const e = await selfEmployee(req.auth!.employeeId!);
    const out = await svc.heartbeat(e, req.body);
    const { settings } = await loadSettings(e.companyId as Types.ObjectId);
    res.json({ ...out, config: settings.tracking });
  }),
);

tracking.get(
  "/status",
  requireEmployee,
  ah(async (req, res) => {
    const s = await TrackingSession.findOne({ employeeId: req.auth!.employeeId, stoppedAt: null }).sort({ startedAt: -1 }).lean();
    const { settings } = await loadSettings(req.auth!.companyId!);
    res.json({ serverTime: new Date(), session: s, tracking: !!s, config: settings.tracking });
  }),
);

/** The live map. */
tracking.get(
  "/live",
  requirePermission("tracking.view"),
  validate(z.object({ departmentId: objId.optional(), zoneId: objId.optional(), supervisorUserId: objId.optional() }), "query"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const { settings } = await loadSettings(companyId);
    const extra: Record<string, unknown> = {};
    if (req.query.departmentId) extra.departmentId = req.query.departmentId;
    if (req.query.supervisorUserId) extra.supervisorUserId = req.query.supervisorUserId;
    if (req.query.zoneId) extra.zoneIds = req.query.zoneId;
    const emps = await svc.scopedEmployees(companyId, req.auth!.employeeScope, extra);
    const rows = await svc.liveRows(emps as never, settings);
    res.json({ serverTime: new Date(), staleAfterMinutes: (settings.tracking as { staleAfterMinutes: number }).staleAfterMinutes, items: rows });
  }),
);

tracking.get(
  "/sessions",
  requirePermission("tracking.view"),
  validate(pageQuery.extend({ employeeId: objId.optional(), state: z.string().optional(), open: z.enum(["true", "false"]).optional() }), "query"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const q = req.query as unknown as { page: number; limit: number; employeeId?: string; state?: string; open?: string };
    const filter: Record<string, unknown> = { companyId, ...employeeFilter(req) };
    if (q.employeeId) {
      assertEmployeeInScope(req, q.employeeId);
      filter.employeeId = new Types.ObjectId(q.employeeId);
    }
    if (q.state) filter.state = q.state;
    if (q.open === "true") filter.stoppedAt = null;
    const [items, total] = await Promise.all([
      TrackingSession.find(filter).sort({ startedAt: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).populate("employeeId", "name code").lean(),
      TrackingSession.countDocuments(filter),
    ]);
    res.json(paged(items, q.page, q.limit, total));
  }),
);

/* =================== /locations =================== */
export const locations = Router();
locations.use(authenticate);

const pointSchema = z.object({
  clientId: z.string().min(8).max(64),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  accuracy: z.number().min(0).max(100000).nullable().optional(),
  speed: z.number().min(0).max(1000).nullable().optional(),
  bearing: z.number().min(0).max(360).nullable().optional(),
  altitude: z.number().min(-1000).max(20000).nullable().optional(),
  battery: z.number().min(0).max(100).nullable().optional(),
  network: z.string().max(20).nullable().optional(),
  provider: z.string().max(20).nullable().optional(),
  isMock: z.boolean().nullable().optional(),
  trackingState: z.string().max(30).nullable().optional(),
  deviceTime: z.string().datetime({ offset: true }),
});

locations.post(
  "/batch",
  requireEmployee,
  validate(z.object({ points: z.array(pointSchema).min(1).max(500) })),
  ah(async (req, res) => {
    const e = await selfEmployee(req.auth!.employeeId!);
    const out = await svc.ingestBatch(e, req.body.points);
    res.json({ ...out, serverTime: new Date() });
  }),
);

locations.get(
  "/latest",
  requirePermission("tracking.view"),
  validate(z.object({ employeeId: objId }), "query"),
  ah(async (req, res) => {
    const companyId = cid(req);
    assertEmployeeInScope(req, req.query.employeeId as string);
    const e = await Employee.findOne({ _id: req.query.employeeId, companyId, deletedAt: null });
    if (!e) throw notFound("Employee");
    const { settings } = await loadSettings(companyId);
    res.json({ item: await svc.liveRow(e, settings) });
  }),
);

locations.get(
  "/history",
  requirePermission("history.view"),
  validate(z.object({ employeeId: objId, date: DATE.optional() }), "query"),
  ah(async (req, res) => {
    const companyId = cid(req);
    assertEmployeeInScope(req, req.query.employeeId as string);
    const e = await Employee.findOne({ _id: req.query.employeeId, companyId }, { name: 1, code: 1, photoUrl: 1 }).lean();
    if (!e) throw notFound("Employee");
    const { tz } = await loadSettings(companyId);
    const date = (req.query.date as string) ?? dateIn(tz);
    const h = await dayHistory(companyId, e._id, date);
    await audit(req, { action: "history.view", entity: "Employee", entityId: e._id, meta: { date } });
    res.json({ employee: e, ...h });
  }),
);

/** The street address at a spot on a route (playback "where were they at 4:12 PM"). Cached. */
locations.get(
  "/address",
  requirePermission("history.view"),
  validate(z.object({ lat: z.coerce.number().min(-90).max(90), lng: z.coerce.number().min(-180).max(180) }), "query"),
  ah(async (req, res) => {
    res.json({ address: await addressAt(Number(req.query.lat), Number(req.query.lng)) });
  }),
);

locations.get(
  "/history/export",
  requirePermission("history.view", "reports.export"),
  validate(z.object({ employeeId: objId, date: DATE }), "query"),
  ah(async (req, res) => {
    const companyId = cid(req);
    assertEmployeeInScope(req, req.query.employeeId as string);
    const e = await Employee.findOne({ _id: req.query.employeeId, companyId }, { name: 1, code: 1 }).lean();
    if (!e) throw notFound("Employee");
    const h = await dayHistory(companyId, e._id, req.query.date as string);
    const rows = ["time,latitude,longitude,accuracy_m,speed_mps,battery,delayed_upload,mock"];
    for (const p of h.points) rows.push([p.t, p.lat, p.lng, p.accuracy ?? "", p.speed ?? "", p.battery ?? "", p.delayed, p.isMock ?? ""].join(","));
    await audit(req, { action: "history.export", entity: "Employee", entityId: e._id, meta: { date: req.query.date } });
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="route-${e.code}-${req.query.date}.csv"`);
    res.send(rows.join("\n"));
  }),
);

/** Raw points, for debugging a route (paged). */
locations.get(
  "/points",
  requirePermission("history.view"),
  validate(pageQuery.extend({ employeeId: objId, from: z.coerce.date(), to: z.coerce.date() }), "query"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const q = req.query as unknown as { page: number; limit: number; employeeId: string; from: Date; to: Date };
    assertEmployeeInScope(req, q.employeeId);
    const filter = { companyId, employeeId: new Types.ObjectId(q.employeeId), deviceTime: { $gte: q.from, $lte: q.to } };
    const [items, total] = await Promise.all([
      LocationRecord.find(filter).sort({ deviceTime: 1 }).skip((q.page - 1) * q.limit).limit(q.limit).lean(),
      LocationRecord.countDocuments(filter),
    ]);
    res.json(paged(items, q.page, q.limit, total));
  }),
);

/* =================== /geofence =================== */
export const geofence = Router();
geofence.use(authenticate);

geofence.get(
  "/events",
  requirePermission("zones.view"),
  validate(pageQuery.extend({ employeeId: objId.optional(), zoneId: objId.optional(), type: z.enum(["enter", "exit"]).optional(), from: z.coerce.date().optional(), to: z.coerce.date().optional() }), "query"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const q = req.query as unknown as { page: number; limit: number; employeeId?: string; zoneId?: string; type?: string; from?: Date; to?: Date };
    const filter: Record<string, unknown> = { companyId, ...employeeFilter(req) };
    if (q.employeeId) {
      assertEmployeeInScope(req, q.employeeId);
      filter.employeeId = new Types.ObjectId(q.employeeId);
    }
    if (q.zoneId) filter.zoneId = new Types.ObjectId(q.zoneId);
    if (q.type) filter.type = q.type;
    if (q.from || q.to) filter.at = { ...(q.from ? { $gte: q.from } : {}), ...(q.to ? { $lte: q.to } : {}) };
    const [items, total] = await Promise.all([
      GeofenceEvent.find(filter).sort({ at: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).populate("employeeId", "name code").populate("zoneId", "name type").lean(),
      GeofenceEvent.countDocuments(filter),
    ]);
    res.json(paged(items, q.page, q.limit, total));
  }),
);

geofence.post(
  "/device-event",
  requireEmployee,
  validate(z.object({ zoneId: objId, type: z.enum(["enter", "exit"]), at: z.coerce.date() })),
  ah(async (req, res) => {
    const e = await selfEmployee(req.auth!.employeeId!);
    res.json(await svc.deviceGeofenceReport(e, req.body.zoneId, req.body.type, req.body.at));
  }),
);

/* =================== /breaks =================== */
export const breaks = Router();
breaks.use(authenticate);

breaks.post(
  "/start",
  requireEmployee,
  requireFeature("breaks"),
  validate(fixSchema.extend({ type: z.string().trim().min(1).max(30) })),
  ah(async (req, res) => {
    const e = await selfEmployee(req.auth!.employeeId!);
    res.status(201).json(await startBreak(e, req.body.type, req.body));
  }),
);

breaks.post(
  "/end",
  requireEmployee,
  validate(fixSchema),
  ah(async (req, res) => {
    const e = await selfEmployee(req.auth!.employeeId!);
    res.json(await endBreak(e, req.body));
  }),
);

breaks.get(
  "/",
  validate(pageQuery.extend({ employeeId: objId.optional(), from: DATE.optional(), to: DATE.optional(), open: z.enum(["true", "false"]).optional() }), "query"),
  ah(async (req, res) => {
    const a = req.auth!;
    const companyId = cid(req);
    const q = req.query as unknown as { page: number; limit: number; employeeId?: string; from?: string; to?: string; open?: string };
    const filter: Record<string, unknown> = { companyId };
    if (a.role === "employee") filter.employeeId = a.employeeId;
    else {
      if (!a.permissions.has("breaks.view")) throw forbidden("Missing permission: breaks.view.", "MISSING_PERMISSION");
      Object.assign(filter, employeeFilter(req));
      if (q.employeeId) {
        assertEmployeeInScope(req, q.employeeId);
        filter.employeeId = new Types.ObjectId(q.employeeId);
      }
    }
    const { tz } = await loadSettings(companyId);
    if (q.from || q.to) {
      const { instantAt, addDays } = await import("../../utils/time");
      filter.startAt = { ...(q.from ? { $gte: instantAt(tz, q.from, "00:00") } : {}), ...(q.to ? { $lt: instantAt(tz, addDays(q.to, 1), "00:00") } : {}) };
    }
    if (q.open === "true") filter.endAt = null;
    const [items, total] = await Promise.all([
      BreakRecord.find(filter).sort({ startAt: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).populate("employeeId", "name code").lean(),
      BreakRecord.countDocuments(filter),
    ]);
    res.json(paged(items, q.page, q.limit, total));
  }),
);
