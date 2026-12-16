import { requireFeature } from "../settings/settings.service";
import { Router, type Request } from "express";
import { Types } from "mongoose";
import { z } from "zod";
import { authenticate, cid, requireEmployee, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { Department, Employee, Sop, SopAck } from "../../models";
import { ah, badRequest, conflict, notFound } from "../../utils/errors";
import { audit } from "../../utils/audit";
import { escapeRegex, pageQuery, paged } from "../../utils/pagination";
import { docUpload, storeDocument } from "../../services/uploads";
import { notifyUser } from "../../services/notify";
import { pushToEmployees } from "../../services/push";

/*
 * SOPs: company procedures and policies. Owner and admins write and publish them; supervisors
 * read them and see who acknowledged; employees read the published ones addressed to them.
 * Editing the title or body of a published SOP raises its version, so everyone acknowledges again.
 */

const objId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const audience = z.object({ all: z.boolean().default(true), departmentIds: z.array(objId).max(100).default([]) });
const sopBody = z.object({
  title: z.string().trim().min(3, "Title needs at least 3 characters").max(160),
  category: z.string().trim().max(60).default("General").transform((s) => s || "General"),
  body: z.string().max(20000).default(""),
  audience: audience.default({ all: true, departmentIds: [] }),
  requireAck: z.boolean().default(true),
});

const writers = requireRole("company_owner", "company_admin");
const readers = requireRole("company_owner", "company_admin", "supervisor");

/** Filter selecting the employees a SOP is addressed to. */
function audienceFilter(companyId: Types.ObjectId, a: { all?: boolean; departmentIds?: unknown[] }) {
  return {
    companyId,
    deletedAt: null,
    status: { $in: ["active", "invited"] },
    ...(a.all ? {} : { departmentId: { $in: (a.departmentIds ?? []).map((x) => new Types.ObjectId(String(x))) } }),
  };
}

async function assertDepartments(companyId: Types.ObjectId, a?: { all?: boolean; departmentIds?: string[] }) {
  if (!a || a.all) return;
  if (!a.departmentIds?.length) throw badRequest("Pick at least one department, or address the SOP to all employees.");
  const n = await Department.countDocuments({ _id: { $in: a.departmentIds }, companyId });
  if (n !== new Set(a.departmentIds).size) throw badRequest("One or more departments do not exist.");
}

async function loadSop(req: Request) {
  if (!/^[a-f\d]{24}$/i.test(req.params.id)) throw notFound("SOP");
  const sop = await Sop.findOne({ _id: req.params.id, companyId: cid(req) });
  if (!sop) throw notFound("SOP");
  return sop;
}

/** Tell the audience about a newly published (or re-published) SOP. Never throws. */
async function announce(sop: InstanceType<typeof Sop>, updated: boolean) {
  try {
    const emps = await Employee.find(audienceFilter(sop.companyId as Types.ObjectId, sop.audience ?? {}), { _id: 1, userId: 1 }).lean();
    const title = updated ? `SOP updated: ${sop.title}` : `New SOP: ${sop.title}`;
    const body = sop.requireAck ? "Please read it and confirm in ChefoTrack Field." : "Open ChefoTrack Field to read it.";
    const data = { sopId: String(sop._id) };
    await Promise.all(emps.filter((e) => e.userId).map((e) => notifyUser(sop.companyId as Types.ObjectId, e.userId as Types.ObjectId, "sop.published", title, body, data)));
    await pushToEmployees(emps.map((e) => e._id), title, body, { type: "sop.published", ...data });
  } catch {
    /* notifications are best-effort */
  }
}

/* ======================= staff ======================= */
export const sopRoutes = Router();
const r = sopRoutes;
r.use(authenticate);

r.get(
  "/categories",
  readers,
  ah(async (req, res) => {
    const items = (await Sop.distinct("category", { companyId: cid(req) })).filter(Boolean).sort();
    res.json({ items });
  }),
);

r.get(
  "/",
  readers,
  validate(pageQuery.extend({ status: z.enum(["draft", "published", "archived"]).optional(), q: z.string().trim().max(80).optional(), category: z.string().trim().max(60).optional() }), "query"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const q = req.query as unknown as { page: number; limit: number; status?: string; q?: string; category?: string };
    const filter: Record<string, unknown> = { companyId };
    if (q.status) filter.status = q.status;
    if (req.auth!.role === "supervisor") filter.status = q.status && q.status !== "draft" ? q.status : { $ne: "draft" };
    if (q.category) filter.category = q.category;
    if (q.q) {
      const rx = new RegExp(escapeRegex(q.q), "i");
      filter.$or = [{ title: rx }, { body: rx }, { category: rx }];
    }
    const [rows, total] = await Promise.all([
      Sop.find(filter, { body: 0 }).sort({ updatedAt: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).lean(),
      Sop.countDocuments(filter),
    ]);
    const items = await Promise.all(
      rows.map(async (s) => {
        const ids = await Employee.find(audienceFilter(companyId, s.audience ?? {}), { _id: 1 }).lean();
        const ackCount = ids.length ? await SopAck.countDocuments({ sopId: s._id, version: s.version, employeeId: { $in: ids.map((x) => x._id) } }) : 0;
        return { ...s, ackCount, audienceCount: ids.length };
      }),
    );
    res.json(paged(items, q.page, q.limit, total));
  }),
);

r.post(
  "/",
  writers,
  validate(sopBody.extend({ publish: z.boolean().default(false) })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const { publish, ...b } = req.body;
    await assertDepartments(companyId, b.audience);
    const sop = await Sop.create({
      ...b,
      companyId,
      status: publish ? "published" : "draft",
      publishedAt: publish ? new Date() : null,
      createdBy: req.auth!.userId,
      updatedBy: req.auth!.userId,
    });
    await audit(req, { action: publish ? "sop.published" : "sop.create", entity: "Sop", entityId: sop._id, after: { title: sop.title } });
    if (publish) await announce(sop, false);
    res.status(201).json({ sop });
  }),
);

r.get(
  "/:id",
  readers,
  ah(async (req, res) => {
    const sop = await loadSop(req);
    if (req.auth!.role === "supervisor" && sop.status === "draft") throw notFound("SOP");
    const emps = await Employee.find(audienceFilter(sop.companyId as Types.ObjectId, sop.audience ?? {}), { name: 1, code: 1 }).sort({ name: 1 }).lean();
    const acks = await SopAck.find({ sopId: sop._id, version: sop.version }).lean();
    const at = new Map(acks.map((a) => [String(a.employeeId), a.at]));
    res.json({
      sop,
      acknowledged: emps.filter((e) => at.has(String(e._id))).map((e) => ({ employee: e, at: at.get(String(e._id)) })),
      pending: emps.filter((e) => !at.has(String(e._id))),
    });
  }),
);

r.patch(
  "/:id",
  writers,
  validate(sopBody.partial()),
  ah(async (req, res) => {
    const sop = await loadSop(req);
    if (sop.status === "archived") throw conflict("Archived SOPs cannot be edited.", "SOP_ARCHIVED");
    const b = req.body as Partial<z.infer<typeof sopBody>>;
    if (b.audience) await assertDepartments(cid(req), b.audience);
    const before = { title: sop.title, body: sop.body, version: sop.version };
    const contentChanged = (b.title !== undefined && b.title !== sop.title) || (b.body !== undefined && b.body !== sop.body);
    Object.assign(sop, b, { updatedBy: req.auth!.userId });
    if (sop.status === "published" && contentChanged) {
      sop.version += 1;
      sop.publishedAt = new Date();
    }
    await sop.save();
    await audit(req, { action: "sop.update", entity: "Sop", entityId: sop._id, before, after: { title: sop.title, version: sop.version } });
    if (sop.status === "published" && contentChanged) await announce(sop, true);
    res.json({ sop });
  }),
);

r.post(
  "/:id/publish",
  writers,
  ah(async (req, res) => {
    const sop = await loadSop(req);
    if (sop.status === "published") return res.json({ sop });
    if (!sop.body.trim() && !sop.attachments.length) throw badRequest("Write the SOP or attach a file before publishing.");
    const wasArchived = sop.status === "archived";
    sop.status = "published";
    sop.publishedAt = new Date();
    sop.updatedBy = req.auth!.userId as never;
    await sop.save();
    await audit(req, { action: "sop.published", entity: "Sop", entityId: sop._id, after: { version: sop.version } });
    await announce(sop, wasArchived);
    res.json({ sop });
  }),
);

r.post(
  "/:id/archive",
  writers,
  ah(async (req, res) => {
    const sop = await loadSop(req);
    sop.status = "archived";
    sop.updatedBy = req.auth!.userId as never;
    await sop.save();
    await audit(req, { action: "sop.archived", entity: "Sop", entityId: sop._id });
    res.json({ sop });
  }),
);

r.delete(
  "/:id",
  writers,
  ah(async (req, res) => {
    const sop = await loadSop(req);
    if (sop.status !== "draft") throw conflict("Only drafts can be deleted. Archive a published SOP instead.", "SOP_NOT_DRAFT");
    await sop.deleteOne();
    await audit(req, { action: "sop.delete", entity: "Sop", entityId: sop._id, before: { title: sop.title } });
    res.json({ ok: true });
  }),
);

r.post(
  "/:id/attachments",
  writers,
  docUpload.single("file"),
  ah(async (req, res) => {
    const sop = await loadSop(req);
    if (!req.file) throw badRequest("Choose a file to attach.");
    if (sop.attachments.length >= 10) throw badRequest("A SOP can have at most 10 attachments.");
    const url = await storeDocument(req.file.buffer, "sops", req.file.originalname);
    sop.attachments.push({ url, name: req.file.originalname.slice(0, 120) });
    await sop.save();
    await audit(req, { action: "sop.attachment_added", entity: "Sop", entityId: sop._id, meta: { name: req.file.originalname } });
    res.json({ sop });
  }),
);

r.delete(
  "/:id/attachments/:index",
  writers,
  ah(async (req, res) => {
    const sop = await loadSop(req);
    const i = Number(req.params.index);
    if (!Number.isInteger(i) || i < 0 || i >= sop.attachments.length) throw notFound("Attachment");
    const [removed] = sop.attachments.splice(i, 1);
    await sop.save();
    await audit(req, { action: "sop.attachment_removed", entity: "Sop", entityId: sop._id, meta: { name: removed?.name } });
    res.json({ sop });
  }),
);

/* ======================= employee (mounted under /me/sops) ======================= */
export const mySopRoutes = Router();
const m = mySopRoutes;
m.use(authenticate, requireEmployee, requireFeature("sops"));

async function myVisibleFilter(req: Request) {
  const emp = await Employee.findById(req.auth!.employeeId, { departmentId: 1 }).lean();
  return {
    companyId: cid(req),
    status: "published",
    $or: [{ "audience.all": true }, ...(emp?.departmentId ? [{ "audience.departmentIds": emp.departmentId }] : [])],
  };
}

m.get(
  "/",
  ah(async (req, res) => {
    const rows = await Sop.find(await myVisibleFilter(req), { body: 0, audience: 0, createdBy: 0, updatedBy: 0 }).sort({ publishedAt: -1 }).limit(200).lean();
    const acks = await SopAck.find({ employeeId: req.auth!.employeeId, sopId: { $in: rows.map((s) => s._id) } }, { sopId: 1, version: 1 }).lean();
    const done = new Set(acks.map((a) => `${a.sopId}:${a.version}`));
    res.json({
      items: rows.map((s) => ({
        _id: s._id,
        title: s.title,
        category: s.category,
        version: s.version,
        publishedAt: s.publishedAt,
        requireAck: s.requireAck,
        acknowledged: done.has(`${s._id}:${s.version}`),
        updatedAt: s.updatedAt,
      })),
    });
  }),
);

async function mySop(req: Request) {
  if (!/^[a-f\d]{24}$/i.test(req.params.id)) throw notFound("SOP");
  const sop = await Sop.findOne({ _id: req.params.id, ...(await myVisibleFilter(req)) }).lean();
  if (!sop) throw notFound("SOP");
  return sop;
}

m.get(
  "/:id",
  ah(async (req, res) => {
    const sop = await mySop(req);
    const ack = await SopAck.findOne({ sopId: sop._id, employeeId: req.auth!.employeeId, version: sop.version }).lean();
    res.json({
      sop: { _id: sop._id, title: sop.title, category: sop.category, body: sop.body, attachments: sop.attachments, version: sop.version, publishedAt: sop.publishedAt, requireAck: sop.requireAck },
      acknowledged: !!ack,
      acknowledgedAt: ack?.at ?? null,
    });
  }),
);

m.post(
  "/:id/ack",
  ah(async (req, res) => {
    const sop = await mySop(req);
    const ack = await SopAck.findOneAndUpdate(
      { sopId: sop._id, employeeId: req.auth!.employeeId, version: sop.version },
      { $setOnInsert: { companyId: sop.companyId, at: new Date() } },
      { upsert: true, new: true },
    ).lean();
    await audit(req, { action: "sop.acknowledged", entity: "Sop", entityId: sop._id, meta: { version: sop.version } });
    res.json({ ok: true, acknowledgedAt: ack!.at });
  }),
);
