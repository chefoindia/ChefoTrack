import { Router } from "express";
import { z } from "zod";
import { ZONE_TYPES } from "@chefotrack/shared-types";
import { authenticate, cid, requirePermission } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { Employee, LastLocation, User, Zone } from "../../models";
import { ah, badRequest, notFound } from "../../utils/errors";
import { audit } from "../../utils/audit";
import { invalidateAuthCache } from "../../middleware/auth";
import { invalidateZoneSupervisors } from "../../sockets";
import { assertZoneCapacity } from "../subscriptions/subscriptions.service";

const r = Router();
r.use(authenticate);
const objId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const HHMM = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm");

const zoneBody = z.object({
  name: z.string().trim().min(2).max(80),
  type: z.enum(ZONE_TYPES).default("office"),
  shape: z.literal("circle").default("circle"), // polygon is reserved in the model, not accepted yet
  center: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }),
  radius: z.number().int().min(20, "Radius must be at least 20 m").max(50000),
  address: z.string().trim().max(300).default(""),
  active: z.boolean().default(true),
  workingHours: z.object({ start: HHMM.nullable(), end: HHMM.nullable() }).partial().optional(),
  supervisorUserIds: z.array(objId).max(50).default([]),
});

async function assertSupervisors(companyId: unknown, ids?: string[]) {
  if (!ids?.length) return;
  const n = await User.countDocuments({ _id: { $in: ids }, companyId, role: { $in: ["supervisor", "company_admin"] }, status: { $ne: "inactive" } });
  if (n !== new Set(ids).size) throw badRequest("Zone supervisors must be supervisors or admins of this company.");
}

r.get(
  "/",
  requirePermission("zones.view"),
  validate(z.object({ includeInactive: z.enum(["true", "false"]).optional() }), "query"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const filter: Record<string, unknown> = { companyId, deletedAt: null };
    if (req.query.includeInactive !== "true") filter.active = true;
    const zones = await Zone.find(filter).populate("supervisorUserIds", "name").sort({ name: 1 }).lean();
    const counts = await Employee.aggregate([
      { $match: { companyId, deletedAt: null } },
      { $unwind: "$zoneIds" },
      { $group: { _id: "$zoneIds", n: { $sum: 1 } } },
    ]);
    const byZone = new Map(counts.map((c) => [String(c._id), c.n]));
    // How many people the server currently has inside each zone.
    const inside = await LastLocation.find({ companyId }, { zoneStates: 1 }).lean();
    const insideBy = new Map<string, number>();
    for (const l of inside) for (const [k, v] of Object.entries((l.zoneStates ?? {}) as Record<string, { inside: boolean }>)) if (v.inside) insideBy.set(k, (insideBy.get(k) ?? 0) + 1);
    res.json({ items: zones.map((z) => ({ ...z, assignedEmployees: byZone.get(String(z._id)) ?? 0, insideNow: insideBy.get(String(z._id)) ?? 0 })) });
  }),
);

r.post(
  "/",
  requirePermission("zones.manage"),
  validate(zoneBody),
  ah(async (req, res) => {
    const companyId = cid(req);
    await assertZoneCapacity(companyId);
    await assertSupervisors(companyId, req.body.supervisorUserIds);
    const z = await Zone.create({ ...req.body, companyId });
    invalidateZoneSupervisors(companyId);
    invalidateAuthCache();
    await audit(req, { action: "zone.create", entity: "Zone", entityId: z._id, after: req.body });
    res.status(201).json({ zone: z });
  }),
);

r.get(
  "/:id",
  requirePermission("zones.view"),
  validate(z.object({ id: objId }), "params"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const zone = await Zone.findOne({ _id: req.params.id, companyId, deletedAt: null }).populate("supervisorUserIds", "name email").lean();
    if (!zone) throw notFound("Zone");
    const employees = await Employee.find({ companyId, deletedAt: null, zoneIds: zone._id }, { name: 1, code: 1, photoUrl: 1, status: 1 }).lean();
    const insideNow = await LastLocation.find({ companyId, [`zoneStates.${zone._id}.inside`]: true }, { employeeId: 1, deviceTime: 1 }).populate("employeeId", "name code").lean();
    res.json({ zone, employees, insideNow });
  }),
);

r.patch(
  "/:id",
  requirePermission("zones.manage"),
  validate(zoneBody.partial()),
  ah(async (req, res) => {
    const companyId = cid(req);
    const before = await Zone.findOne({ _id: req.params.id, companyId, deletedAt: null }).lean();
    if (!before) throw notFound("Zone");
    await assertSupervisors(companyId, req.body.supervisorUserIds);
    const zone = await Zone.findByIdAndUpdate(before._id, { $set: req.body }, { new: true }).lean();
    // A moved or resized boundary invalidates every stored in/out state for it.
    if (req.body.center || req.body.radius || req.body.active === false) {
      await LastLocation.updateMany({ companyId }, { $unset: { [`zoneStates.${before._id}`]: 1 } });
    }
    invalidateZoneSupervisors(companyId);
    invalidateAuthCache();
    await audit(req, { action: "zone.update", entity: "Zone", entityId: before._id, before, after: req.body });
    res.json({ zone });
  }),
);

r.delete(
  "/:id",
  requirePermission("zones.manage"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const zone = await Zone.findOneAndUpdate({ _id: req.params.id, companyId, deletedAt: null }, { $set: { deletedAt: new Date(), active: false } }, { new: true });
    if (!zone) throw notFound("Zone");
    await Employee.updateMany({ companyId, zoneIds: zone._id }, { $pull: { zoneIds: zone._id } });
    await LastLocation.updateMany({ companyId }, { $unset: { [`zoneStates.${zone._id}`]: 1 } });
    invalidateZoneSupervisors(companyId);
    invalidateAuthCache();
    await audit(req, { action: "zone.delete", entity: "Zone", entityId: zone._id, before: { name: zone.name } });
    res.json({ ok: true });
  }),
);

/** Assign or remove employees in bulk. */
r.post(
  "/:id/employees",
  requirePermission("zones.manage"),
  validate(z.object({ add: z.array(objId).max(1000).default([]), remove: z.array(objId).max(1000).default([]) })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const zone = await Zone.findOne({ _id: req.params.id, companyId, deletedAt: null });
    if (!zone) throw notFound("Zone");
    if (req.body.add.length) await Employee.updateMany({ _id: { $in: req.body.add }, companyId }, { $addToSet: { zoneIds: zone._id } });
    if (req.body.remove.length) await Employee.updateMany({ _id: { $in: req.body.remove }, companyId }, { $pull: { zoneIds: zone._id } });
    invalidateAuthCache();
    await audit(req, { action: "zone.assign", entity: "Zone", entityId: zone._id, after: req.body });
    res.json({ ok: true });
  }),
);

export default r;
