import { Router } from "express";
import { Types } from "mongoose";
import { z } from "zod";
import { authenticate, cid, invalidateAuthCache, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { Employee, User, Zone } from "../../models";
import { ah, badRequest, forbidden, notFound } from "../../utils/errors";
import { audit } from "../../utils/audit";
import { invalidateZoneSupervisors } from "../../sockets";
import { assertSupervisorCapacity } from "../subscriptions/subscriptions.service";
import { assertLoginFree, revokeUserSessions, sendInvitation } from "../employees/employees.service";

/* Owner-side staff accounts: company admins and supervisors.
   The owner manages both; an admin manages supervisors only. */
const r = Router();
r.use(authenticate, requireRole("company_owner", "company_admin"));

const phone = z
  .string()
  .trim()
  .transform((s) => s.replace(/[\s-]/g, ""))
  .refine((s) => /^\+?\d{10,15}$/.test(s), "Enter a valid phone number");

function canManage(actorRole: string, targetRole: string) {
  if (actorRole === "company_owner") return targetRole === "company_admin" || targetRole === "supervisor";
  return targetRole === "supervisor";
}

r.get(
  "/",
  ah(async (req, res) => {
    const companyId = cid(req);
    const users = await User.find({ companyId, role: { $in: ["company_owner", "company_admin", "supervisor"] } }, { passwordHash: 0 }).sort({ role: 1, name: 1 }).lean();
    const counts = await Employee.aggregate([
      { $match: { companyId, deletedAt: null, supervisorUserId: { $ne: null } } },
      { $group: { _id: "$supervisorUserId", n: { $sum: 1 } } },
    ]);
    const zones = await Zone.find({ companyId, deletedAt: null }, { name: 1, supervisorUserIds: 1 }).lean();
    const by = new Map(counts.map((c) => [String(c._id), c.n]));
    res.json({
      items: users.map((u) => ({
        ...u,
        directReports: by.get(String(u._id)) ?? 0,
        zones: zones.filter((z) => (z.supervisorUserIds ?? []).some((s) => String(s) === String(u._id))).map((z) => ({ _id: z._id, name: z.name })),
      })),
    });
  }),
);

r.post(
  "/",
  validate(
    z.object({
      name: z.string().trim().min(2).max(80),
      email: z.string().trim().toLowerCase().email(),
      phone: phone.optional(),
      role: z.enum(["company_admin", "supervisor"]),
    }),
  ),
  ah(async (req, res) => {
    const companyId = cid(req);
    if (!canManage(req.auth!.role, req.body.role)) throw forbidden("Only the owner can add administrators.");
    if (req.body.role === "supervisor") await assertSupervisorCapacity(companyId);
    await assertLoginFree(req.body.email, req.body.phone);
    const u = await User.create({ ...req.body, companyId, status: "invited" });
    const invitation = await sendInvitation({ _id: u._id, name: u.name, email: u.email, companyId });
    await audit(req, { action: "user.create", entity: "User", entityId: u._id, after: req.body });
    res.status(201).json({ user: { ...u.toObject(), passwordHash: undefined }, invitation });
  }),
);

r.patch(
  "/:id",
  validate(z.object({ name: z.string().trim().min(2).max(80).optional(), phone: phone.optional(), role: z.enum(["company_admin", "supervisor"]).optional() })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const u = await User.findOne({ _id: req.params.id, companyId });
    if (!u) throw notFound("User");
    if (!canManage(req.auth!.role, u.role) || (req.body.role && !canManage(req.auth!.role, req.body.role))) throw forbidden();
    if (req.body.phone) await assertLoginFree(null, req.body.phone, u._id);
    if (req.body.role === "supervisor" && u.role !== "supervisor") await assertSupervisorCapacity(companyId);
    const before = { name: u.name, phone: u.phone, role: u.role };
    Object.assign(u, req.body);
    await u.save();
    invalidateAuthCache(String(u._id));
    await audit(req, { action: "user.update", entity: "User", entityId: u._id, before, after: req.body });
    res.json({ user: { ...u.toObject(), passwordHash: undefined } });
  }),
);

r.patch(
  "/:id/status",
  validate(z.object({ status: z.enum(["active", "suspended", "inactive"]) })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const u = await User.findOne({ _id: req.params.id, companyId }).select("+passwordHash");
    if (!u) throw notFound("User");
    if (!canManage(req.auth!.role, u.role)) throw forbidden();
    if (req.body.status === "active" && !u.passwordHash) throw badRequest("This person has not activated their invitation yet.");
    const before = u.status;
    u.status = req.body.status;
    await u.save();
    if (req.body.status !== "active") await revokeUserSessions(u._id, `user_${req.body.status}`);
    if (req.body.status === "inactive") {
      await Employee.updateMany({ companyId, supervisorUserId: u._id }, { $set: { supervisorUserId: null } });
      await Zone.updateMany({ companyId }, { $pull: { supervisorUserIds: u._id } });
      invalidateZoneSupervisors(companyId);
    }
    invalidateAuthCache(String(u._id));
    await audit(req, { action: "user.status", entity: "User", entityId: u._id, before: { status: before }, after: req.body });
    res.json({ ok: true });
  }),
);

r.post(
  "/:id/invite",
  ah(async (req, res) => {
    const companyId = cid(req);
    const u = await User.findOne({ _id: req.params.id, companyId });
    if (!u) throw notFound("User");
    if (!canManage(req.auth!.role, u.role)) throw forbidden();
    if (u.status === "active") throw badRequest("This person has already activated their account.");
    res.json({ invitation: await sendInvitation({ _id: u._id, name: u.name, email: u.email, companyId }) });
  }),
);

/** Set which employees report to a supervisor. */
r.put(
  "/:id/team",
  validate(z.object({ employeeIds: z.array(z.string().regex(/^[a-f\d]{24}$/i)).max(5000) })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const u = await User.findOne({ _id: req.params.id, companyId, role: { $in: ["supervisor", "company_admin"] } });
    if (!u) throw notFound("Supervisor");
    if (!canManage(req.auth!.role, u.role)) throw forbidden();
    const ids = req.body.employeeIds.map((x: string) => new Types.ObjectId(x));
    await Employee.updateMany({ companyId, supervisorUserId: u._id, _id: { $nin: ids } }, { $set: { supervisorUserId: null } });
    await Employee.updateMany({ companyId, _id: { $in: ids }, deletedAt: null }, { $set: { supervisorUserId: u._id } });
    invalidateAuthCache(String(u._id));
    await audit(req, { action: "user.team", entity: "User", entityId: u._id, after: { count: ids.length } });
    res.json({ ok: true });
  }),
);

export default r;
