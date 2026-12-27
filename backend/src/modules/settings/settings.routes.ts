import { Router, type Request } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { PERMISSIONS } from "@chefotrack/shared-types";
import { authenticate, cid, invalidateAuthCache, requirePermission, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import {
  Attendance,
  BreakRecord,
  Company,
  CompanySettings,
  TASK_FIELD_TYPES,
  Department,
  Designation,
  Employee,
  GeofenceEvent,
  LeaveRequest,
  RefreshSession,
  Shift,
  User,
  Zone,
} from "../../models";
import { ah, badRequest, conflict, forbidden, notFound } from "../../utils/errors";
import { audit } from "../../utils/audit";
import { imageUpload, storeImage } from "../../services/uploads";
import { invalidateSettings, loadSettings } from "./settings.service";
import { pricing, recordToday, setAddon, setWorkforce } from "../billing/billing.service";

const r = Router();
r.use(authenticate);

const HHMM = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm");
const weekdays = z.array(z.number().int().min(1).max(7)).max(7);

r.get(
  "/",
  requireRole("company_owner", "company_admin", "supervisor", "accountant", "manager"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const [company, { settings }, shifts, departments, designations] = await Promise.all([
      Company.findById(companyId).lean(),
      loadSettings(companyId),
      Shift.find({ companyId }).sort({ isDefault: -1, name: 1 }).lean(),
      Department.find({ companyId }).sort({ name: 1 }).lean(),
      Designation.find({ companyId }).sort({ name: 1 }).lean(),
    ]);
    res.json({ company, settings, shifts, departments, designations, billing: pricing(), permissionCatalog: PERMISSIONS });
  }),
);

/* ---------- company profile ---------- */
const companyPatch = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(20).optional(),
  address: z.object({ line: z.string().max(240), city: z.string().max(80), state: z.string().max(80), pin: z.string().max(12) }).partial().optional(),
  industry: z.string().max(80).optional(),
  timezone: z
    .string()
    .refine((t) => { try { Intl.DateTimeFormat("en", { timeZone: t }); return true; } catch { return false; } }, "Unknown time zone")
    .optional(),
});
r.patch(
  "/company",
  requirePermission("settings.manage"),
  validate(companyPatch),
  ah(async (req, res) => {
    const companyId = cid(req);
    const before = await Company.findById(companyId).lean();
    const set: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(req.body)) {
      if (k === "address") for (const [ak, av] of Object.entries(v as object)) set[`address.${ak}`] = av;
      else set[k] = v;
    }
    const after = await Company.findByIdAndUpdate(companyId, { $set: set }, { new: true }).lean();
    invalidateSettings(companyId);
    await audit(req, { action: "settings.company", entity: "Company", entityId: companyId, before, after: req.body });
    res.json({ company: after });
  }),
);

r.post(
  "/company/logo",
  requirePermission("settings.manage"),
  imageUpload.single("logo"),
  ah(async (req, res) => {
    if (!req.file) throw badRequest("Attach an image as `logo`.");
    const url = await storeImage(req.file.buffer, "logos");
    const company = await Company.findByIdAndUpdate(cid(req), { $set: { logoUrl: url } }, { new: true }).lean();
    await audit(req, { action: "settings.logo", entity: "Company", entityId: cid(req), after: { logoUrl: url } });
    res.json({ company });
  }),
);

/* ---------- settings sections ---------- */
/** Owner-defined task inputs. Keys are made from labels when missing and must be unique. */
const taskFields = z
  .array(
    z.object({
      key: z.string().trim().max(40).optional(),
      label: z.string().trim().min(1, "Every field needs a label").max(60),
      type: z.enum(TASK_FIELD_TYPES),
      required: z.boolean().default(false),
      options: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
      hint: z.string().trim().max(120).default(""),
    }),
  )
  .max(20)
  .transform((list) => {
    const used = new Set<string>();
    return list.map((f) => {
      let base = (f.key || f.label).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 32) || "field";
      let k = base;
      for (let n = 2; used.has(k); n++) k = `${base}_${n}`;
      used.add(k);
      return { ...f, key: k, options: f.type === "select" ? f.options : [] };
    });
  })
  .refine((list) => list.every((f) => f.type !== "select" || f.options.length >= 2), { message: "A choice field needs at least two options." });

const sections = {
  attendance: z
    .object({
      weeklyOffDays: weekdays,
      lateAfterMinutes: z.number().int().min(0).max(240),
      earlyDepartureMinutes: z.number().int().min(0).max(240),
      minWorkingMinutes: z.number().int().min(0).max(1440),
      halfDayMinutes: z.number().int().min(0).max(1440),
      fullDayMinutes: z.number().int().min(0).max(1440),
      overtimeEnabled: z.boolean(),
      overtimeAfterMinutes: z.number().int().min(0).max(1440),
      lockAfterDays: z.number().int().min(0).max(365),
      requireLocation: z.boolean(),
      requireGeofence: z.boolean(),
      checkInRadiusMeters: z.number().int().min(20).max(50000),
      maxAccuracyMeters: z.number().int().min(10).max(5000),
      earliestCheckInMinutes: z.number().int().min(0).max(720),
      autoCheckoutAfterMinutes: z.number().int().min(60).max(2880),
    })
    .partial()
    .refine((d) => d.halfDayMinutes === undefined || d.fullDayMinutes === undefined || d.halfDayMinutes <= d.fullDayMinutes, {
      message: "Half-day threshold cannot exceed the full-day threshold",
      path: ["halfDayMinutes"],
    }),
  tracking: z
    .object({
      movingIntervalSec: z.number().int().min(10).max(600),
      lowMovementIntervalSec: z.number().int().min(30).max(1200),
      stationaryIntervalSec: z.number().int().min(60).max(1800),
      distanceFilterMeters: z.number().int().min(0).max(500),
      staleAfterMinutes: z.number().int().min(2).max(120),
      trackDuringBreaks: z.boolean(),
      heartbeatIntervalSec: z.number().int().min(30).max(900),
    })
    .partial(),
  breaks: z
    .object({
      allowedMinutes: z.number().int().min(0).max(480),
      types: z.array(z.string().trim().min(1).max(30)).min(1).max(12),
      longBreakAlertMinutes: z.number().int().min(1).max(480),
    })
    .partial(),
  notifications: z.record(
    z.enum(["checkIn", "checkOut", "zoneEnter", "zoneExit", "notCheckedIn", "late", "leaveRequest", "correctionRequest", "locationUnavailable", "locationStale", "taskSubmitted", "taskOverdue", "longBreak"]),
    z.object({ inApp: z.boolean(), email: z.boolean() }),
  ),
  leave: z.object({
    types: z.array(z.object({ type: z.enum(["casual", "sick", "paid", "unpaid"]), annualQuota: z.number().min(0).max(365) })).min(1),
  }),
  holidays: z.object({ holidays: z.array(z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), name: z.string().trim().min(1).max(80) })).max(100) }),
  permissions: z
    .object({
      company_admin: z.array(z.enum(PERMISSIONS)),
      supervisor: z.array(z.enum(PERMISSIONS)),
      accountant: z.array(z.enum(PERMISSIONS)),
      manager: z.array(z.enum(PERMISSIONS)),
    })
    .partial(),
  retention: z.object({ locationDays: z.number().int().min(7).max(3650) }),
  features: z
    .object({
      leaves: z.boolean(),
      breaks: z.boolean(),
      sops: z.boolean(),
      corrections: z.boolean(),
      recheckIn: z.boolean(),
      voiceAnnouncements: z.boolean(),
      missedCheckInAlarm: z.boolean(),
      missedCheckInAlarmMinutes: z.number().int().min(0).max(240),
      zones: z.boolean(),
      tracking: z.boolean(),
      workforce: z.boolean(),
      tasks: z.boolean(),
      attendance: z.boolean(),
      customers: z.boolean(),
      billing: z.boolean(),
      quotations: z.boolean(),
      workOrders: z.boolean(),
      invoices: z.boolean(),
      payments: z.boolean(),
      creditNotes: z.boolean(),
      financeReports: z.boolean(),
      /** Sent with billing: true, after the owner has read and accepted the module's monthly price. */
      acceptCharges: z.boolean(),
    })
    .partial(),
  tasks: z
    .object({
      requireDeadline: z.boolean(),
      usePriority: z.boolean(),
      allowKeyPoints: z.boolean(),
      allowAttachments: z.boolean(),
      createFields: taskFields,
      proofPhotosMin: z.number().int().min(0).max(10),
      proofPhotosMax: z.number().int().min(1).max(10),
      cameraOnly: z.boolean(),
      proofNote: z.enum(["off", "optional", "required"]),
      submitFields: taskFields,
      requireApproval: z.boolean(),
      allowLateSubmission: z.boolean(),
      reminderMinutes: z.number().int().min(0).max(1440),
    })
    .partial()
    .refine((t) => t.proofPhotosMin === undefined || t.proofPhotosMax === undefined || t.proofPhotosMin <= t.proofPhotosMax, {
      message: "The minimum number of photos cannot be more than the maximum.",
    }),
} as const;

for (const [name, schema] of Object.entries(sections)) {
  r.patch(
    `/${name}`,
    requirePermission("settings.manage"),
    validate(schema as z.ZodTypeAny),
    ah(async (req, res) => {
      const companyId = cid(req);
      if (name === "permissions" && req.auth!.role !== "company_owner") throw badRequest("Only the company owner can change permissions.");
      const before = await CompanySettings.findOne({ companyId }).lean();
      const set: Record<string, unknown> = {};
      const body = name === "holidays" ? { holidays: req.body.holidays } : name === "features" ? withModuleDependencies(paidModuleGate(req, before?.features), before?.features) : req.body;
      if (name === "holidays") set.holidays = req.body.holidays;
      else if (name === "leave") set["leave.types"] = body.types;
      else for (const [k, v] of Object.entries(body)) set[`${name}.${k}`] = v;
      const after = await CompanySettings.findOneAndUpdate({ companyId }, { $set: set }, { new: true, upsert: true }).lean();
      invalidateSettings(companyId);
      if (name === "permissions") invalidateAuthCache();
      if (name === "features") await recordPaidModules(req, before?.features, body);
      await audit(req, {
        action: `settings.${name}`,
        entity: "CompanySettings",
        entityId: companyId,
        before: (before as Record<string, unknown> | null)?.[name === "holidays" ? "holidays" : name] ?? null,
        after: body,
      });
      res.json({ settings: after });
    }),
  );
}

/**
 * Quotation & Billing needs the customer list: turning billing on turns customers on, and turning
 * customers off turns billing off too. Data is never deleted either way, only hidden.
 */
function withModuleDependencies(body: Record<string, unknown>, current: unknown): Record<string, unknown> {
  const out = { ...body };
  const cur = (current ?? {}) as Record<string, unknown>;
  if (out.billing === true) out.customers = true;
  const customersOn = out.customers ?? cur.customers;
  if (customersOn === false && (out.billing ?? cur.billing) === true) out.billing = false;
  return out;
}

/**
 * Quotation & Billing is a paid module. Switching it on is the owner's decision and needs
 * `acceptCharges: true`, which the portal sends only after showing the price and the owner
 * ticking that they agree. Without it the answer is 409 PAID_MODULE_CONSENT with the price,
 * so nothing is ever charged that was not agreed to. Switching it off needs no consent.
 */
function paidModuleGate(req: Request, current: unknown): Record<string, unknown> {
  const { acceptCharges, ...body } = req.body as Record<string, unknown>;
  const cur = (current ?? {}) as Record<string, unknown>;
  // Employee tracking is charged per active employee: switching it back on is the owner's decision too.
  if (body.workforce === true && cur.workforce === false) {
    if (req.auth!.role !== "company_owner") throw forbidden("Only the company owner can switch on Employee tracking, because it is charged monthly.", "OWNER_ONLY");
    if (acceptCharges !== true) {
      const p = pricing();
      throw conflict(
        `Employee tracking costs Rs. ${p.pricePerEmployee} per active employee a month${p.gstPercent ? ` plus ${p.gstPercent}% GST` : ""}, added to your monthly ChefoTrack invoice. Confirm the charge to switch it on.`,
        "PAID_MODULE_CONSENT",
        { module: "workforce", name: "Employee tracking", price: p.pricePerEmployee, perEmployee: true, gstPercent: p.gstPercent, currency: p.currency },
      );
    }
  }
  const wasOn = cur.billing === true;
  if (body.billing === true && !wasOn) {
    if (req.auth!.role !== "company_owner") throw forbidden("Only the company owner can switch on Quotation & Billing, because it is charged monthly.", "OWNER_ONLY");
    if (acceptCharges !== true) {
      const p = pricing();
      throw conflict(
        `Quotation & Billing costs Rs. ${p.addons.billing.price} a month${p.gstPercent ? ` plus ${p.gstPercent}% GST` : ""}, added to your monthly ChefoTrack invoice. Confirm the charge to switch it on.`,
        "PAID_MODULE_CONSENT",
        { module: "billing", name: p.addons.billing.name, price: p.addons.billing.price, gstPercent: p.gstPercent, currency: p.currency },
      );
    }
  }
  return body;
}

/** Start or stop charging for paid modules after the switch has been saved. */
async function recordPaidModules(req: Request, current: unknown, body: Record<string, unknown>) {
  const wasOn = ((current ?? {}) as Record<string, unknown>).billing === true;
  const by = { name: req.auth!.name, id: req.auth!.userId };
  if (body.billing === true && !wasOn) await setAddon(cid(req), "billing", true, by);
  else if (body.billing === false) await setAddon(cid(req), "billing", false, by);
  if (typeof body.workforce === "boolean") await setWorkforce(cid(req), body.workforce, by.name);
}

/* "Choose your modules" right after sign-up (and again from Settings at any time). */
r.post(
  "/onboarding/modules",
  requireRole("company_owner"),
  validate(sections.features),
  ah(async (req, res) => {
    const companyId = cid(req);
    const before = await CompanySettings.findOne({ companyId }).lean();
    const body = withModuleDependencies(paidModuleGate(req, before?.features), before?.features);
    const set: Record<string, unknown> = { "onboarding.modulesChosenAt": new Date() };
    for (const [k, v] of Object.entries(body)) set[`features.${k}`] = v;
    const after = await CompanySettings.findOneAndUpdate({ companyId }, { $set: set }, { new: true, upsert: true }).lean();
    invalidateSettings(companyId);
    await recordPaidModules(req, before?.features, body);
    await audit(req, { action: "settings.modules", entity: "CompanySettings", entityId: companyId, before: before?.features ?? null, after: body });
    res.json({ settings: after });
  }),
);

/* ---------- shifts ---------- */
const shiftBody = z.object({
  name: z.string().trim().min(1).max(60),
  start: HHMM,
  end: HHMM,
  graceMinutes: z.number().int().min(0).max(120).default(10),
  breakMinutes: z.number().int().min(0).max(480).default(60),
  workingDays: weekdays.min(1).default([1, 2, 3, 4, 5, 6]),
  isDefault: z.boolean().default(false),
});
r.get("/shifts", requireRole("company_owner", "company_admin", "supervisor", "accountant", "manager"), ah(async (req, res) => res.json({ items: await Shift.find({ companyId: cid(req) }).sort({ isDefault: -1, name: 1 }).lean() })));
r.post(
  "/shifts",
  requirePermission("settings.manage"),
  validate(shiftBody),
  ah(async (req, res) => {
    const companyId = cid(req);
    if (req.body.start === req.body.end) throw badRequest("A shift cannot start and end at the same time.");
    if (req.body.isDefault) await Shift.updateMany({ companyId }, { $set: { isDefault: false } });
    const s = await Shift.create({ ...req.body, companyId, isDefault: req.body.isDefault || !(await Shift.exists({ companyId })) });
    await audit(req, { action: "shift.create", entity: "Shift", entityId: s._id, after: req.body });
    res.status(201).json({ shift: s });
  }),
);
r.patch(
  "/shifts/:id",
  requirePermission("settings.manage"),
  validate(shiftBody.partial()),
  ah(async (req, res) => {
    const companyId = cid(req);
    const before = await Shift.findOne({ _id: req.params.id, companyId }).lean();
    if (!before) throw notFound("Shift");
    const start = req.body.start ?? before.start;
    const end = req.body.end ?? before.end;
    if (start === end) throw badRequest("A shift cannot start and end at the same time.");
    if (req.body.isDefault) await Shift.updateMany({ companyId }, { $set: { isDefault: false } });
    const s = await Shift.findOneAndUpdate({ _id: req.params.id, companyId }, { $set: req.body }, { new: true }).lean();
    await audit(req, { action: "shift.update", entity: "Shift", entityId: req.params.id, before, after: req.body });
    res.json({ shift: s });
  }),
);
r.delete(
  "/shifts/:id",
  requirePermission("settings.manage"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const s = await Shift.findOne({ _id: req.params.id, companyId }).lean();
    if (!s) throw notFound("Shift");
    if (s.isDefault) throw conflict("Make another shift the default before deleting this one.", "DEFAULT_SHIFT");
    const users = await Employee.countDocuments({ companyId, shiftId: s._id, deletedAt: null });
    if (users) throw conflict(`${users} employee(s) still use this shift. Move them first.`, "SHIFT_IN_USE");
    await Shift.deleteOne({ _id: s._id });
    await audit(req, { action: "shift.delete", entity: "Shift", entityId: s._id, before: s });
    res.json({ ok: true });
  }),
);

/* ---------- departments / designations ---------- */
for (const [path, M, field] of [
  ["departments", Department, "departmentId"],
  ["designations", Designation, "designationId"],
] as const) {
  const body = z.object({ name: z.string().trim().min(1).max(80) });
  r.get(`/${path}`, requireRole("company_owner", "company_admin", "supervisor", "accountant", "manager"), ah(async (req, res) => res.json({ items: await (M as typeof Department).find({ companyId: cid(req) }).sort({ name: 1 }).lean() })));
  r.post(
    `/${path}`,
    requirePermission("settings.manage"),
    validate(body),
    ah(async (req, res) => {
      const d = await (M as typeof Department).create({ companyId: cid(req), name: req.body.name });
      await audit(req, { action: `${path}.create`, entity: path, entityId: d._id, after: req.body });
      res.status(201).json({ item: d });
    }),
  );
  r.patch(
    `/${path}/:id`,
    requirePermission("settings.manage"),
    validate(body),
    ah(async (req, res) => {
      const d = await (M as typeof Department).findOneAndUpdate({ _id: req.params.id, companyId: cid(req) }, { $set: { name: req.body.name } }, { new: true }).lean();
      if (!d) throw notFound("Record");
      res.json({ item: d });
    }),
  );
  r.delete(
    `/${path}/:id`,
    requirePermission("settings.manage"),
    ah(async (req, res) => {
      const companyId = cid(req);
      const n = await Employee.countDocuments({ companyId, [field]: req.params.id, deletedAt: null });
      if (n) throw conflict(`${n} employee(s) still use this. Reassign them first.`, "IN_USE");
      const d = await (M as typeof Department).findOneAndDelete({ _id: req.params.id, companyId });
      if (!d) throw notFound("Record");
      await audit(req, { action: `${path}.delete`, entity: path, entityId: d._id, before: d.toObject() });
      res.json({ ok: true });
    }),
  );
}

/* ---------- export company data (owner) ---------- */
r.get(
  "/export",
  requireRole("company_owner"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const [company, settings, shifts, departments, designations, employees, zones, attendance, breaks, leaves, geofence] = await Promise.all([
      Company.findById(companyId).lean(),
      CompanySettings.findOne({ companyId }).lean(),
      Shift.find({ companyId }).lean(),
      Department.find({ companyId }).lean(),
      Designation.find({ companyId }).lean(),
      Employee.find({ companyId }).lean(),
      Zone.find({ companyId }).lean(),
      Attendance.find({ companyId }).lean(),
      BreakRecord.find({ companyId }).lean(),
      LeaveRequest.find({ companyId }).lean(),
      GeofenceEvent.find({ companyId }).lean(),
    ]);
    await audit(req, { action: "company.export", entity: "Company", entityId: companyId });
    res.setHeader("Content-Disposition", `attachment; filename="chefotrack-export-${company?.code}.json"`);
    res.json({
      exportedAt: new Date(),
      note: "Raw location points are not included; export them per employee from Location history.",
      company, settings, shifts, departments, designations, employees, zones, attendance, breaks, leaves, geofenceEvents: geofence,
    });
  }),
);

/* ---------- deactivate company (owner, password confirmed) ---------- */
r.post(
  "/deactivate",
  requireRole("company_owner"),
  validate(z.object({ password: z.string().min(1), confirm: z.literal("DEACTIVATE") })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const owner = await User.findById(req.auth!.userId).select("+passwordHash");
    if (!owner?.passwordHash || !(await bcrypt.compare(req.body.password, owner.passwordHash))) throw badRequest("Password is incorrect.", undefined, "BAD_PASSWORD");
    // Note today's active employees first: the deactivation day is the last day on the final ChefoTrack bill.
    await recordToday(companyId);
    await Company.updateOne({ _id: companyId }, { $set: { status: "deactivated", deactivatedAt: new Date() } });
    const users = await User.find({ companyId }, { _id: 1 }).lean();
    await RefreshSession.updateMany({ userId: { $in: users.map((u) => u._id) }, revokedAt: null }, { $set: { revokedAt: new Date(), revokedReason: "company_deactivated" } });
    invalidateAuthCache();
    await audit(req, { action: "company.deactivate", entity: "Company", entityId: companyId });
    res.json({ ok: true });
  }),
);

export default r;
