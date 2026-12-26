import { Router } from "express";
import { z } from "zod";
import { authenticate, requireEmployee } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { Employee, EmployeeDevice, SupportRequest, User } from "../../models";
import { ah, badRequest } from "../../utils/errors";
import { audit } from "../../utils/audit";
import { notifyUser } from "../../services/notify";
import { employeeView } from "../employees/employees.service";
import { requireRole, cid } from "../../middleware/auth";
import { loadSettings } from "../settings/settings.service";
import { dayHistory } from "../tracking/history.service";
import { dateIn } from "../../utils/time";

/* The signed-in person's own things. */
const r = Router();
r.use(authenticate);

r.get(
  "/profile",
  requireEmployee,
  ah(async (req, res) => {
    const employee = await employeeView(req.auth!.companyId!, req.auth!.employeeId!);
    res.json({ employee });
  }),
);

/** Today's own route for the app's home map: the line from check-in to now, following the roads. */
r.get(
  "/route",
  requireEmployee,
  ah(async (req, res) => {
    const companyId = req.auth!.companyId!;
    const { tz } = await loadSettings(companyId);
    const h = await dayHistory(companyId, req.auth!.employeeId!, dateIn(tz));
    res.json({
      date: h.date,
      snapped: h.snapped,
      distanceMeters: h.distanceMeters,
      // [[lat, lng], …] per continuous stretch; tracking gaps split the stretches.
      segments: h.segments.map((sg) => sg.map(([lat, lng]) => [Number(lat.toFixed(6)), Number(lng.toFixed(6))])),
      start: h.start ? { lat: h.start.lat, lng: h.start.lng, t: h.start.t } : null,
      stops: h.stops.map((x) => ({ lat: x.lat, lng: x.lng, from: x.from, to: x.to, minutes: x.minutes, address: x.address })),
    });
  }),
);

/** The employee accepted the in-app notice explaining when and why location is collected. */
r.post(
  "/consent",
  requireEmployee,
  validate(z.object({ accepted: z.literal(true), noticeVersion: z.string().max(20).default("1") })),
  ah(async (req, res) => {
    await Employee.updateOne({ _id: req.auth!.employeeId }, { $set: { trackingConsentAt: new Date() } });
    await audit(req, { action: "tracking.consent", entity: "Employee", entityId: req.auth!.employeeId, meta: { noticeVersion: req.body.noticeVersion } });
    res.json({ ok: true, acceptedAt: new Date() });
  }),
);

/** Register the phone and its FCM token. */
r.put(
  "/device",
  requireEmployee,
  validate(
    z.object({
      deviceId: z.string().min(4).max(128),
      fcmToken: z.string().max(4096).nullable().optional(),
      manufacturer: z.string().max(60).optional(),
      model: z.string().max(60).optional(),
      osVersion: z.string().max(30).optional(),
      appVersion: z.string().max(30).optional(),
    }),
  ),
  ah(async (req, res) => {
    const { deviceId, ...rest } = req.body;
    if (rest.fcmToken) await EmployeeDevice.updateMany({ fcmToken: rest.fcmToken, deviceId: { $ne: deviceId } }, { $set: { fcmToken: null } });
    const d = await EmployeeDevice.findOneAndUpdate(
      { employeeId: req.auth!.employeeId, deviceId },
      { $set: { ...rest, companyId: req.auth!.companyId, userId: req.auth!.userId, lastSeenAt: new Date(), revokedAt: null } },
      { upsert: true, new: true, projection: { fcmToken: 0 } },
    ).lean();
    res.json({ device: d });
  }),
);

r.patch(
  "/preferences",
  validate(z.object({ email: z.boolean().optional(), browser: z.boolean().optional() })),
  ah(async (req, res) => {
    const set: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(req.body)) set[`notificationPrefs.${k}`] = v as boolean;
    if (!Object.keys(set).length) throw badRequest("Nothing to change.");
    const u = await User.findByIdAndUpdate(req.auth!.userId, { $set: set }, { new: true, projection: { passwordHash: 0 } }).lean();
    res.json({ user: u });
  }),
);

r.patch(
  "/name",
  requireRole("company_owner", "company_admin", "supervisor", "accountant", "manager"),
  validate(z.object({ name: z.string().trim().min(2).max(80) })),
  ah(async (req, res) => {
    await User.updateOne({ _id: req.auth!.userId }, { $set: { name: req.body.name } });
    res.json({ ok: true });
  }),
);

/** Contact ChefoTech support from the portal. */
r.post(
  "/support",
  requireRole("company_owner", "company_admin", "supervisor", "accountant", "manager", "employee"),
  validate(z.object({ subject: z.string().trim().min(3).max(120), message: z.string().trim().min(5).max(4000), kind: z.enum(["general", "account_deletion"]).default("general") })),
  ah(async (req, res) => {
    const s = await SupportRequest.create({ ...req.body, companyId: cid(req), userId: req.auth!.userId });
    // An employee's request also reaches the company's owner and admins, who manage that account.
    if (req.auth!.role === "employee") {
      const me = await User.findById(req.auth!.userId, { name: 1 }).lean();
      const staff = await User.find({ companyId: cid(req), role: { $in: ["company_owner", "company_admin"] }, status: "active" }, { _id: 1 }).lean();
      const title = req.body.kind === "account_deletion" ? `${me?.name ?? "An employee"} asked to delete their account` : `Support request from ${me?.name ?? "an employee"}`;
      await Promise.all(staff.map((u) => notifyUser(cid(req), u._id, "support.request", title, req.body.subject, { supportRequestId: String(s._id), employeeId: String(req.auth!.employeeId), kind: req.body.kind })));
    }
    await audit(req, { action: "support.request", entity: "SupportRequest", entityId: s._id, meta: { kind: req.body.kind } });
    res.status(201).json({ request: s });
  }),
);

r.get(
  "/support",
  requireRole("company_owner", "company_admin", "supervisor", "accountant", "manager"),
  ah(async (req, res) => res.json({ items: await SupportRequest.find({ companyId: cid(req) }).sort({ createdAt: -1 }).limit(50).lean() })),
);

export default r;
