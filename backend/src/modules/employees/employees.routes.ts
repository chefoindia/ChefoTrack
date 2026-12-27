import { Router } from "express";
import { Types } from "mongoose";
import { z } from "zod";
import { EMPLOYMENT_STATUSES } from "@chefotrack/shared-types";
import { assertEmployeeInScope, authenticate, cid, employeeFilter, requirePermission } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { Company, Department, Designation, Employee, EmployeeDevice, LastLocation, Shift, TrackingSession, User, Zone } from "../../models";
import { ah, badRequest, conflict, notFound } from "../../utils/errors";
import { escapeRegex, pageQuery, paged } from "../../utils/pagination";
import { audit } from "../../utils/audit";
import { imageUpload, storeImage } from "../../services/uploads";
import { noteChange } from "../billing/billing.service";
import { consumeOneTime, hashPassword, peekOneTime } from "../auth/auth.service";
import { password } from "../auth/auth.schemas";
import { assertLoginFree, employeeView, revokeUserSessions, sendInvitation } from "./employees.service";

const r = Router();
const objId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const phone = z
  .string()
  .trim()
  .transform((s) => s.replace(/[\s-]/g, ""))
  .refine((s) => /^\+?\d{10,15}$/.test(s), "Enter a valid phone number");

/* ---------- public: activation from an invitation ---------- */

/** How the person signs in once the password is set (shown on the page; the app signs in with it). */
async function loginDetails(user: { companyId?: unknown; employeeId?: unknown; email?: string | null; phone?: string | null }) {
  const [company, emp] = await Promise.all([
    user.companyId ? Company.findById(user.companyId, { name: 1, code: 1 }).lean() : null,
    user.employeeId ? Employee.findById(user.employeeId, { code: 1 }).lean() : null,
  ]);
  return {
    companyName: company?.name ?? null,
    companyCode: company?.code ?? null,
    employeeCode: emp?.code ?? null,
    email: user.email ?? null,
    phone: user.phone ?? null,
  };
}

/** The invitation page and the app greet the person ("Ravi, join Acme") without using the link up. */
r.get(
  "/activate/info",
  validate(z.object({ token: z.string().min(10) }), "query"),
  ah(async (req, res) => {
    const t = await peekOneTime("invite", String(req.query.token));
    const user = await User.findById(t.userId, { name: 1, role: 1, companyId: 1, employeeId: 1, email: 1, phone: 1, status: 1 }).lean();
    if (!user) throw notFound("Account");
    const d = await loginDetails(user);
    res.json({ name: user.name, role: user.role, ...d, expiresAt: t.expiresAt });
  }),
);

r.post(
  "/activate",
  validate(z.object({ token: z.string().min(10), password, confirmPassword: z.string() }).refine((d) => d.password === d.confirmPassword, { message: "Passwords do not match", path: ["confirmPassword"] })),
  ah(async (req, res) => {
    const t = await consumeOneTime("invite", req.body.token);
    const user = await User.findByIdAndUpdate(
      t.userId,
      { $set: { passwordHash: await hashPassword(req.body.password), status: "active", passwordChangedAt: new Date(), emailVerifiedAt: new Date() } },
      { new: true },
    ).lean();
    if (!user) throw notFound("Account");
    if (user.employeeId) {
      await Employee.updateOne({ _id: user.employeeId, status: "invited" }, { $set: { status: "active" } });
      if (user.companyId) noteChange(user.companyId as Types.ObjectId);
    }
    await audit(null, { companyId: user.companyId as Types.ObjectId, action: "account.activated", entity: "User", entityId: user._id });
    res.json({ ok: true, role: user.role, login: await loginDetails(user) });
  }),
);

r.use(authenticate);

/* ---------- create ---------- */
const employeeBody = z.object({
  name: z.string().trim().min(2).max(80),
  code: z.string().trim().min(1).max(30).regex(/^[A-Za-z0-9_-]+$/, "Letters, numbers, - and _ only"),
  email: z.string().trim().toLowerCase().email().optional().nullable(),
  phone: phone.optional().nullable(),
  departmentId: objId.optional().nullable(),
  designationId: objId.optional().nullable(),
  supervisorUserId: objId.optional().nullable(),
  joiningDate: z.coerce.date().optional().nullable(),
  zoneIds: z.array(objId).max(50).default([]),
  shiftId: objId.optional().nullable(),
});

async function assertRefs(companyId: Types.ObjectId, b: Partial<z.infer<typeof employeeBody>>) {
  if (b.departmentId && !(await Department.exists({ _id: b.departmentId, companyId }))) throw badRequest("Unknown department.");
  if (b.designationId && !(await Designation.exists({ _id: b.designationId, companyId }))) throw badRequest("Unknown designation.");
  if (b.shiftId && !(await Shift.exists({ _id: b.shiftId, companyId }))) throw badRequest("Unknown shift.");
  if (b.supervisorUserId && !(await User.exists({ _id: b.supervisorUserId, companyId, role: { $in: ["supervisor", "company_admin", "company_owner"] } }))) {
    throw badRequest("The supervisor must be a supervisor, admin or owner of this company.");
  }
  if (b.zoneIds?.length) {
    const n = await Zone.countDocuments({ _id: { $in: b.zoneIds }, companyId, deletedAt: null });
    if (n !== new Set(b.zoneIds).size) throw badRequest("One or more zones do not exist.");
  }
}

r.post(
  "/",
  requirePermission("employees.manage"),
  validate(employeeBody.extend({ sendInvite: z.boolean().default(true) })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const b = req.body;
    if (!b.email && !b.phone) throw badRequest("Give the employee an e-mail or a mobile number so they can sign in.");
    await assertRefs(companyId, b);
    if (await Employee.exists({ companyId, code: b.code.toUpperCase() })) throw conflict("This employee ID is already used in your company.", "CODE_IN_USE");
    await assertLoginFree(b.email, b.phone);
    const emp = await Employee.create({ ...b, companyId, status: "invited" });
    const user = await User.create({
      companyId,
      role: "employee",
      name: b.name,
      email: b.email ?? undefined,
      phone: b.phone ?? undefined,
      status: "invited",
      employeeId: emp._id,
    });
    emp.userId = user._id;
    await emp.save();
    const invitation = b.sendInvite ? await sendInvitation({ _id: user._id, name: user.name, email: user.email, companyId }, emp.code) : null;
    await audit(req, { action: "employee.create", entity: "Employee", entityId: emp._id, after: { ...b } });
    res.status(201).json({ employee: await employeeView(companyId, emp._id), invitation });
  }),
);

/* ---------- list ---------- */
const listQuery = pageQuery.extend({
  q: z.string().trim().max(80).optional(),
  status: z.enum(EMPLOYMENT_STATUSES).optional(),
  departmentId: objId.optional(),
  designationId: objId.optional(),
  supervisorUserId: objId.optional(),
  zoneId: objId.optional(),
});
r.get(
  "/",
  requirePermission("employees.view"),
  validate(listQuery, "query"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const q = req.query as unknown as z.infer<typeof listQuery>;
    const filter: Record<string, unknown> = { companyId, deletedAt: null, ...employeeFilter(req, "_id") };
    if (q.status) filter.status = q.status;
    if (q.departmentId) filter.departmentId = q.departmentId;
    if (q.designationId) filter.designationId = q.designationId;
    if (q.supervisorUserId) filter.supervisorUserId = q.supervisorUserId;
    if (q.zoneId) filter.zoneIds = q.zoneId;
    if (q.q) {
      const rx = new RegExp(escapeRegex(q.q), "i");
      filter.$or = [{ name: rx }, { code: rx }, { email: rx }, { phone: rx }];
    }
    const [items, total] = await Promise.all([
      Employee.find(filter)
        .populate("departmentId", "name")
        .populate("designationId", "name")
        .populate("supervisorUserId", "name")
        .sort({ name: 1 })
        .skip((q.page - 1) * q.limit)
        .limit(q.limit)
        .lean(),
      Employee.countDocuments(filter),
    ]);
    res.json(paged(items, q.page, q.limit, total));
  }),
);

/* ---------- profile ---------- */
r.get(
  "/:id",
  requirePermission("employees.view"),
  validate(z.object({ id: objId }), "params"),
  ah(async (req, res) => {
    const companyId = cid(req);
    assertEmployeeInScope(req, req.params.id);
    const employee = await employeeView(companyId, req.params.id);
    const [devices, user, session, last] = await Promise.all([
      EmployeeDevice.find({ employeeId: employee._id, revokedAt: null }, { fcmToken: 0 }).sort({ lastSeenAt: -1 }).lean(),
      employee.userId ? User.findById(employee.userId, { status: 1, lastLoginAt: 1, email: 1, phone: 1 }).lean() : null,
      TrackingSession.findOne({ employeeId: employee._id, stoppedAt: null }).sort({ startedAt: -1 }).lean(),
      LastLocation.findOne({ employeeId: employee._id }, { zoneStates: 0 }).lean(),
    ]);
    res.json({ employee, account: user, devices, trackingSession: session, lastLocation: last });
  }),
);

/* ---------- edit ---------- */
r.patch(
  "/:id",
  requirePermission("employees.manage"),
  validate(employeeBody.partial()),
  ah(async (req, res) => {
    const companyId = cid(req);
    const before = await Employee.findOne({ _id: req.params.id, companyId, deletedAt: null }).lean();
    if (!before) throw notFound("Employee");
    await assertRefs(companyId, req.body);
    if (req.body.code && req.body.code.toUpperCase() !== before.code && (await Employee.exists({ companyId, code: req.body.code.toUpperCase() }))) {
      throw conflict("This employee ID is already used in your company.", "CODE_IN_USE");
    }
    if (req.body.email !== undefined || req.body.phone !== undefined) {
      await assertLoginFree(req.body.email ?? null, req.body.phone ?? null, before.userId as Types.ObjectId);
    }
    await Employee.updateOne({ _id: before._id }, { $set: req.body });
    if (before.userId) {
      const u: Record<string, unknown> = {};
      const unset: Record<string, 1> = {};
      if (req.body.name) u.name = req.body.name;
      if (req.body.email !== undefined) (req.body.email ? (u.email = req.body.email) : (unset.email = 1));
      if (req.body.phone !== undefined) (req.body.phone ? (u.phone = req.body.phone) : (unset.phone = 1));
      if (Object.keys(u).length || Object.keys(unset).length) await User.updateOne({ _id: before.userId }, { $set: u, ...(Object.keys(unset).length ? { $unset: unset } : {}) });
    }
    await audit(req, { action: "employee.update", entity: "Employee", entityId: before._id, before, after: req.body });
    res.json({ employee: await employeeView(companyId, before._id) });
  }),
);

r.post(
  "/:id/photo",
  requirePermission("employees.manage"),
  imageUpload.single("photo"),
  ah(async (req, res) => {
    if (!req.file) throw badRequest("Attach an image as `photo`.");
    const companyId = cid(req);
    const e = await Employee.findOne({ _id: req.params.id, companyId, deletedAt: null });
    if (!e) throw notFound("Employee");
    e.photoUrl = await storeImage(req.file.buffer, "employees");
    await e.save();
    res.json({ employee: await employeeView(companyId, e._id) });
  }),
);

/* ---------- status ---------- */
r.patch(
  "/:id/status",
  requirePermission("employees.manage"),
  validate(z.object({ status: z.enum(["active", "suspended", "inactive"]) })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const e = await Employee.findOne({ _id: req.params.id, companyId, deletedAt: null });
    if (!e) throw notFound("Employee");
    const before = e.status;
    const user = e.userId ? await User.findById(e.userId) : null;
    const hasPassword = !!user && !!(await User.exists({ _id: user._id, passwordHash: { $type: "string" } }));
    // Someone who has never set a password cannot sign in yet, so they go back to "invited", which is
    // not billed, and become active (and billable) when they set it. Only a sign-in-able person costs money.
    e.status = req.body.status === "active" && user && !hasPassword ? "invited" : req.body.status;
    await e.save();
    if (e.status === "active") noteChange(companyId);
    if (user) {
      user.status = req.body.status === "active" ? (hasPassword ? "active" : "invited") : req.body.status;
      await user.save();
      if (req.body.status !== "active") await revokeUserSessions(user._id, `employee_${req.body.status}`);
    }
    await audit(req, { action: "employee.status", entity: "Employee", entityId: e._id, before: { status: before }, after: req.body });
    res.json({ employee: await employeeView(companyId, e._id) });
  }),
);

/* ---------- delete (soft: history is kept) ---------- */
r.delete(
  "/:id",
  requirePermission("employees.manage"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const e = await Employee.findOne({ _id: req.params.id, companyId, deletedAt: null });
    if (!e) throw notFound("Employee");
    e.status = "inactive";
    e.deletedAt = new Date();
    await e.save();
    if (e.userId) {
      await User.updateOne({ _id: e.userId }, { $set: { status: "inactive" } });
      await revokeUserSessions(e.userId as Types.ObjectId, "employee_deleted");
    }
    await TrackingSession.updateMany({ employeeId: e._id, stoppedAt: null }, { $set: { stoppedAt: new Date(), state: "stopped" } });
    await audit(req, { action: "employee.delete", entity: "Employee", entityId: e._id, before: { name: e.name, code: e.code } });
    res.json({ ok: true });
  }),
);

/* ---------- invitation / password reset (no password is ever shown) ---------- */
r.post(
  "/invite",
  requirePermission("employees.manage"),
  validate(z.object({ employeeId: objId })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const e = await Employee.findOne({ _id: req.body.employeeId, companyId, deletedAt: null }).lean();
    if (!e?.userId) throw notFound("Employee");
    const u = await User.findById(e.userId).lean();
    if (!u) throw notFound("Account");
    if (u.status === "active") throw conflict("This employee has already activated their account. Use reset password instead.", "ALREADY_ACTIVE");
    const invitation = await sendInvitation({ _id: u._id, name: u.name, email: u.email, companyId }, e.code);
    await audit(req, { action: "employee.invite", entity: "Employee", entityId: e._id });
    res.json({ invitation });
  }),
);

r.post(
  "/:id/reset-password",
  requirePermission("employees.manage"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const e = await Employee.findOne({ _id: req.params.id, companyId, deletedAt: null }).lean();
    if (!e?.userId) throw notFound("Employee");
    const u = await User.findById(e.userId);
    if (!u) throw notFound("Account");
    // The old password stops working now; the employee chooses a new one from the link.
    u.passwordHash = null as unknown as string;
    u.status = e.status === "active" ? "invited" : u.status;
    await u.save();
    // Until the new password is set this person cannot sign in, so they are not billed either: the
    // employee goes back to "invited" and becomes active again the moment the password is chosen.
    if (e.status === "active") await Employee.updateOne({ _id: e._id }, { $set: { status: "invited" } });
    await revokeUserSessions(u._id, "password_reset_by_admin");
    const invitation = await sendInvitation({ _id: u._id, name: u.name, email: u.email, companyId }, e.code, "reset");
    await audit(req, { action: "employee.reset_password", entity: "Employee", entityId: e._id });
    res.json({ invitation });
  }),
);

export default r;
