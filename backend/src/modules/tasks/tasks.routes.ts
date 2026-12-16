import { Router, type Request } from "express";
import { Types } from "mongoose";
import { z } from "zod";
import { assertEmployeeInScope, authenticate, cid, employeeFilter, requireEmployee, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { Employee, Task, TASK_PRIORITIES, TASK_STATUSES, type TaskDoc } from "../../models";
import { ah, badRequest, conflict, forbidden, notFound } from "../../utils/errors";
import { audit } from "../../utils/audit";
import { escapeRegex, pageQuery, paged } from "../../utils/pagination";
import { isStoredFileUrl, proofUpload, storeDocument, storeProofPhoto, taskFileUpload } from "../../services/uploads";
import { reverseGeocode } from "../../services/geocode";
import { loadSettings, requireFeature } from "../settings/settings.service";
import { checkAnswers, isOverdue, nextNumber, taskNo, tellEmployee, tellStaff, whenLabel, type FieldDef } from "./tasks.service";

/*
 * Tasks. The owner, an admin, or a supervisor (for their own team) assigns work to an employee,
 * with a deadline, key points and files. The employee sees it in ChefoTrack Field, and submits
 * proof: photos taken with the phone's camera (never the gallery) plus whatever the company's
 * task settings ask for. The owner approves it or sends it back with a note.
 */

const objId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const writers = requireRole("company_owner", "company_admin", "supervisor");

type TaskSettings = {
  requireDeadline: boolean; usePriority: boolean; allowKeyPoints: boolean; allowAttachments: boolean;
  createFields: FieldDef[]; proofPhotosMin: number; proofPhotosMax: number; cameraOnly: boolean;
  proofNote: "off" | "optional" | "required"; submitFields: FieldDef[]; requireApproval: boolean;
  allowLateSubmission: boolean; reminderMinutes: number;
};
export async function taskSettings(companyId: Types.ObjectId): Promise<{ t: TaskSettings; tz: string }> {
  const { settings, tz } = await loadSettings(companyId);
  const raw = ((settings as unknown as { tasks?: Partial<TaskSettings> & { toObject?: () => Partial<TaskSettings> } }).tasks ?? {}) as Partial<TaskSettings> & { toObject?: () => Partial<TaskSettings> };
  const t = (typeof raw.toObject === "function" ? raw.toObject() : raw) as Partial<TaskSettings>;
  return {
    tz,
    t: {
      requireDeadline: t.requireDeadline ?? true,
      usePriority: t.usePriority ?? true,
      allowKeyPoints: t.allowKeyPoints ?? true,
      allowAttachments: t.allowAttachments ?? true,
      createFields: (t.createFields ?? []) as FieldDef[],
      proofPhotosMin: t.proofPhotosMin ?? 1,
      proofPhotosMax: t.proofPhotosMax ?? 5,
      cameraOnly: t.cameraOnly ?? true,
      proofNote: t.proofNote ?? "optional",
      submitFields: (t.submitFields ?? []) as FieldDef[],
      requireApproval: t.requireApproval ?? true,
      allowLateSubmission: t.allowLateSubmission ?? true,
      reminderMinutes: t.reminderMinutes ?? 60,
    },
  };
}

const attachment = z.object({ url: z.string().url().max(500), name: z.string().trim().min(1).max(160), mime: z.string().max(120).default(""), size: z.number().int().min(0).default(0) });
const taskBody = z.object({
  title: z.string().trim().min(3, "Give the task a name (at least 3 characters).").max(140),
  description: z.string().trim().max(8000).default(""),
  assigneeIds: z.array(objId).min(1, "Choose who should do it.").max(50),
  deadline: z.string().datetime({ offset: true }).nullable().default(null),
  priority: z.enum(TASK_PRIORITIES).default("normal"),
  keyPoints: z.array(z.string().trim().min(1).max(300)).max(30).default([]),
  attachments: z.array(attachment).max(10).default([]),
  details: z.record(z.unknown()).default({}),
});

async function loadTask(req: Request) {
  if (!/^[a-f\d]{24}$/i.test(req.params.id)) throw notFound("Task");
  const t = await Task.findOne({ _id: req.params.id, companyId: cid(req) });
  if (!t) throw notFound("Task");
  assertEmployeeInScope(req, t.assigneeId as Types.ObjectId);
  return t;
}

function checkAttachments(list: { url: string }[]) {
  for (const a of list) if (!isStoredFileUrl(a.url)) throw badRequest("Attach files by uploading them here.", undefined, "BAD_ATTACHMENT");
}

function checkDeadline(deadline: string | null, required: boolean, existing?: Date | null) {
  if (!deadline) {
    if (required) throw badRequest("Set a deadline for the task.", undefined, "DEADLINE_REQUIRED");
    return null;
  }
  const d = new Date(deadline);
  // An unchanged deadline that has since passed may be kept when editing.
  if (!(existing && existing.getTime() === d.getTime()) && d.getTime() < Date.now() - 5 * 60_000) throw badRequest("The deadline is in the past.", undefined, "DEADLINE_PAST");
  return d;
}

const assigneeFields = { name: 1, code: 1, photoUrl: 1, departmentId: 1, designationId: 1 };

function listShape(t: Record<string, unknown> & { submissions?: { photos?: { url?: string }[]; at?: Date; reviewNote?: string; decision?: string | null }[] }) {
  const last = t.submissions?.[t.submissions.length - 1];
  const { submissions: _s, description: _d, ...rest } = t as Record<string, unknown>;
  return {
    ...rest,
    ref: taskNo(t.number as number),
    overdue: isOverdue(t as never),
    submissionCount: t.submissions?.length ?? 0,
    lastPhotos: (last?.photos ?? []).slice(0, 4).map((p) => p.url),
    lastReviewNote: last?.reviewNote || null,
  };
}

/* ======================= staff (/tasks) ======================= */
export const taskRoutes = Router();
const r = taskRoutes;
r.use(authenticate, writers);

r.get(
  "/",
  validate(
    pageQuery.extend({
      status: z.enum([...TASK_STATUSES, "active", "overdue", "due_today"]).optional(),
      assigneeId: objId.optional(),
      q: z.string().trim().max(80).optional(),
    }),
    "query",
  ),
  ah(async (req, res) => {
    const companyId = cid(req);
    const q = req.query as unknown as { page: number; limit: number; status?: string; assigneeId?: string; q?: string };
    const filter: Record<string, unknown> = { companyId, ...employeeFilter(req, "assigneeId") };
    const now = new Date();
    if (q.status === "active") filter.status = { $in: ["open", "rework", "submitted"] };
    else if (q.status === "overdue") Object.assign(filter, { status: { $in: ["open", "rework"] }, deadline: { $lt: now } });
    else if (q.status === "due_today") {
      const { tz } = await loadSettings(companyId);
      const end = endOfDay(tz);
      Object.assign(filter, { status: { $in: ["open", "rework"] }, deadline: { $gte: now, $lte: end } });
    } else if (q.status) filter.status = q.status;
    if (q.assigneeId) {
      assertEmployeeInScope(req, q.assigneeId);
      filter.assigneeId = new Types.ObjectId(q.assigneeId);
    }
    if (q.q) {
      const rx = new RegExp(escapeRegex(q.q.replace(/^T-0*/i, "")), "i");
      const num = Number(q.q.replace(/^T-/i, ""));
      filter.$or = [{ title: rx }, { description: rx }, ...(Number.isInteger(num) && num > 0 ? [{ number: num }] : [])];
    }
    // Open work first, soonest deadline first; finished work newest first.
    const sort: Record<string, 1 | -1> = q.status === "approved" || q.status === "cancelled" ? { updatedAt: -1 } : { deadline: 1, createdAt: -1 };
    const [rows, total] = await Promise.all([
      Task.find(filter).sort(sort).skip((q.page - 1) * q.limit).limit(q.limit).populate("assigneeId", assigneeFields).lean(),
      Task.countDocuments(filter),
    ]);
    // Tasks without a deadline sort first under {deadline: 1}; put them after the dated ones.
    const items = rows.map((t) => listShape(t as never));
    if (sort.deadline) items.sort((a, b) => Number(!(a as { deadline?: unknown }).deadline) - Number(!(b as { deadline?: unknown }).deadline));
    res.json(paged(items, q.page, q.limit, total));
  }),
);

function endOfDay(tz: string) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  // The end of today in the company's zone: tomorrow's midnight there, minus a millisecond.
  const offsetMin = tzOffsetMinutes(tz);
  return new Date(Date.parse(`${parts}T23:59:59.999Z`) - offsetMin * 60_000);
}
function tzOffsetMinutes(tz: string) {
  const now = new Date();
  const local = new Date(now.toLocaleString("en-US", { timeZone: tz }));
  const utc = new Date(now.toLocaleString("en-US", { timeZone: "UTC" }));
  return Math.round((local.getTime() - utc.getTime()) / 60_000);
}

r.get(
  "/summary",
  ah(async (req, res) => {
    const companyId = cid(req);
    const { tz } = await loadSettings(companyId);
    const base = { companyId, ...employeeFilter(req, "assigneeId") };
    const now = new Date();
    const [byStatus, overdue, dueToday] = await Promise.all([
      Task.aggregate([{ $match: base }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
      Task.countDocuments({ ...base, status: { $in: ["open", "rework"] }, deadline: { $lt: now } }),
      Task.countDocuments({ ...base, status: { $in: ["open", "rework"] }, deadline: { $gte: now, $lte: endOfDay(tz) } }),
    ]);
    const counts = Object.fromEntries(TASK_STATUSES.map((s) => [s, 0])) as Record<string, number>;
    for (const b of byStatus) counts[b._id as string] = b.n;
    res.json({ ...counts, overdue, dueToday, active: counts.open + counts.rework + counts.submitted });
  }),
);

/** The task settings the form needs (fields, which inputs are on). Readable by everyone who assigns. */
r.get(
  "/form",
  ah(async (req, res) => {
    const { t } = await taskSettings(cid(req));
    res.json({ settings: t });
  }),
);

/** Upload one file for a task; the returned {url, name, mime, size} goes into `attachments`. */
r.post(
  "/files",
  taskFileUpload.single("file"),
  ah(async (req, res) => {
    if (!req.file) throw badRequest("Choose a file to attach.");
    const url = await storeDocument(req.file.buffer, "tasks", req.file.originalname);
    res.status(201).json({ file: { url, name: req.file.originalname.slice(0, 160), mime: req.file.mimetype, size: req.file.size } });
  }),
);

r.post(
  "/",
  validate(taskBody),
  ah(async (req, res) => {
    const companyId = cid(req);
    const b = req.body as z.infer<typeof taskBody>;
    const { t, tz } = await taskSettings(companyId);
    const ids = [...new Set(b.assigneeIds)];
    for (const id of ids) assertEmployeeInScope(req, id);
    const emps = await Employee.find({ _id: { $in: ids }, companyId, deletedAt: null, status: { $in: ["active", "invited"] } }, { name: 1 }).lean();
    if (emps.length !== ids.length) throw badRequest("One of the chosen employees is not active in your company.", undefined, "BAD_ASSIGNEE");
    const deadline = checkDeadline(b.deadline, t.requireDeadline);
    if (t.allowAttachments) checkAttachments(b.attachments);
    const details = checkAnswers(t.createFields, b.details, "form");
    const common = {
      companyId,
      title: b.title,
      description: b.description,
      keyPoints: t.allowKeyPoints ? b.keyPoints : [],
      attachments: t.allowAttachments ? b.attachments : [],
      priority: t.usePriority ? b.priority : "normal",
      deadline,
      details,
      proof: {
        photosMin: Math.min(t.proofPhotosMin, t.proofPhotosMax),
        photosMax: t.proofPhotosMax,
        cameraOnly: t.cameraOnly,
        note: t.proofNote,
        fields: t.submitFields,
        requireApproval: t.requireApproval,
        allowLate: t.allowLateSubmission,
      },
      createdBy: req.auth!.userId,
      updatedBy: req.auth!.userId,
    };
    const created: TaskDoc[] = [];
    for (const e of emps) {
      let task: TaskDoc | null = null;
      for (let attempt = 0; attempt < 5 && !task; attempt++) {
        try {
          task = await Task.create({ ...common, assigneeId: e._id, number: await nextNumber(companyId) });
        } catch (err) {
          if ((err as { code?: number }).code !== 11000) throw err;
        }
      }
      if (!task) throw conflict("Could not number the task; try again.");
      created.push(task);
      await audit(req, { action: "task.create", entity: "Task", entityId: task._id, after: { title: task.title, assignee: e.name, number: task.number } });
      void tellEmployee(task, "task.assigned", `New task: ${task.title}`, deadline ? `Due ${whenLabel(deadline, tz)}. Open ChefoTrack to see the details.` : "Open ChefoTrack to see the details.");
    }
    res.status(201).json({ tasks: created, task: created[0] });
  }),
);

r.get(
  "/:id",
  ah(async (req, res) => {
    const t = await loadTask(req);
    await t.populate([
      { path: "assigneeId", select: { ...assigneeFields, phone: 1, email: 1 } },
      { path: "createdBy", select: { name: 1 } },
      { path: "submissions.decidedBy", select: { name: 1 } },
    ]);
    const o = t.toObject();
    res.json({ task: { ...o, ref: taskNo(o.number), overdue: isOverdue(o) } });
  }),
);

r.patch(
  "/:id",
  validate(taskBody.partial().extend({ assigneeIds: z.array(objId).length(1).optional() })),
  ah(async (req, res) => {
    const t = await loadTask(req);
    if (!["open", "rework"].includes(t.status)) throw conflict("Only tasks that are not yet submitted or finished can be edited.", "TASK_LOCKED");
    const b = req.body as Partial<z.infer<typeof taskBody>>;
    const { t: s, tz } = await taskSettings(cid(req));
    const before = { title: t.title, deadline: t.deadline, assigneeId: t.assigneeId };
    const oldAssignee = String(t.assigneeId);
    if (b.assigneeIds) {
      const id = b.assigneeIds[0];
      assertEmployeeInScope(req, id);
      const e = await Employee.findOne({ _id: id, companyId: cid(req), deletedAt: null, status: { $in: ["active", "invited"] } }, { _id: 1 }).lean();
      if (!e) throw badRequest("That employee is not active in your company.", undefined, "BAD_ASSIGNEE");
      t.assigneeId = e._id as never;
    }
    if (b.title !== undefined) t.title = b.title;
    if (b.description !== undefined) t.description = b.description;
    if (b.keyPoints !== undefined && s.allowKeyPoints) t.keyPoints = b.keyPoints as never;
    if (b.attachments !== undefined && s.allowAttachments) {
      checkAttachments(b.attachments);
      t.attachments = b.attachments as never;
    }
    if (b.priority !== undefined && s.usePriority) t.priority = b.priority;
    if (b.deadline !== undefined) {
      t.deadline = checkDeadline(b.deadline, s.requireDeadline, t.deadline) as never;
      t.reminderSentAt = null as never;
      t.overdueNotifiedAt = null as never;
    }
    if (b.details !== undefined) t.details = checkAnswers(s.createFields, b.details, "form") as never;
    t.updatedBy = req.auth!.userId as never;
    await t.save();
    await audit(req, { action: "task.update", entity: "Task", entityId: t._id, before, after: { title: t.title, deadline: t.deadline, assigneeId: t.assigneeId } });
    if (String(t.assigneeId) !== oldAssignee) {
      t.seenAt = null as never;
      await t.save();
      void tellEmployee(t, "task.assigned", `New task: ${t.title}`, t.deadline ? `Due ${whenLabel(t.deadline, tz)}.` : "Open ChefoTrack to see the details.");
      void tellEmployee({ companyId: t.companyId, assigneeId: new Types.ObjectId(oldAssignee), _id: t._id }, "task.unassigned", `Task moved: ${t.title}`, "This task was given to someone else. You do not need to do it.");
    } else {
      void tellEmployee(t, "task.updated", `Task updated: ${t.title}`, t.deadline ? `Due ${whenLabel(t.deadline, tz)}. Check the latest details.` : "Check the latest details.");
    }
    res.json({ task: t });
  }),
);

r.post(
  "/:id/review",
  validate(z.object({ decision: z.enum(["approved", "rework"]), note: z.string().trim().max(1000).default("") })),
  ah(async (req, res) => {
    const t = await loadTask(req);
    if (t.status !== "submitted") throw conflict("Only a submitted task can be reviewed.", "TASK_NOT_SUBMITTED");
    const { decision, note } = req.body as { decision: "approved" | "rework"; note: string };
    if (decision === "rework" && note.length < 3) throw badRequest("Tell the employee what to fix (at least 3 characters).");
    const sub = t.submissions[t.submissions.length - 1];
    sub.decision = decision;
    sub.decidedAt = new Date();
    sub.decidedBy = req.auth!.userId as never;
    sub.reviewNote = note;
    t.status = decision;
    if (decision === "approved") t.completedAt = new Date();
    t.updatedBy = req.auth!.userId as never;
    await t.save();
    await audit(req, { action: `task.${decision}`, entity: "Task", entityId: t._id, meta: { note } });
    if (decision === "approved") void tellEmployee(t, "task.approved", `Task approved: ${t.title}`, note ? `“${note}”` : "Well done. Your proof was accepted.");
    else void tellEmployee(t, "task.rework", `Task sent back: ${t.title}`, `Please redo and submit again: “${note}”`);
    res.json({ task: t });
  }),
);

r.post(
  "/:id/cancel",
  validate(z.object({ reason: z.string().trim().max(500).default("") })),
  ah(async (req, res) => {
    const t = await loadTask(req);
    if (t.status === "approved" || t.status === "cancelled") throw conflict("This task is already finished.", "TASK_FINISHED");
    t.status = "cancelled";
    t.cancelledAt = new Date();
    t.cancelReason = req.body.reason;
    t.updatedBy = req.auth!.userId as never;
    await t.save();
    await audit(req, { action: "task.cancel", entity: "Task", entityId: t._id, meta: { reason: req.body.reason } });
    void tellEmployee(t, "task.cancelled", `Task cancelled: ${t.title}`, req.body.reason ? `“${req.body.reason}”` : "You do not need to do this task any more.");
    res.json({ task: t });
  }),
);

/** Reopen a cancelled or approved task (e.g. approved by mistake). */
r.post(
  "/:id/reopen",
  ah(async (req, res) => {
    const t = await loadTask(req);
    if (t.status !== "cancelled" && t.status !== "approved") throw conflict("Only a cancelled or approved task can be reopened.");
    t.status = t.submissions.length ? "rework" : "open";
    t.cancelledAt = null as never;
    t.completedAt = null as never;
    t.updatedBy = req.auth!.userId as never;
    await t.save();
    await audit(req, { action: "task.reopen", entity: "Task", entityId: t._id });
    void tellEmployee(t, "task.reopened", `Task reopened: ${t.title}`, "This task is open again. Check the details.");
    res.json({ task: t });
  }),
);

r.delete(
  "/:id",
  requireRole("company_owner", "company_admin"),
  ah(async (req, res) => {
    const t = await loadTask(req);
    if (t.submissions.length && t.status !== "cancelled") throw conflict("A task with submitted proof cannot be deleted. Cancel it instead.", "TASK_HAS_PROOF");
    await t.deleteOne();
    await audit(req, { action: "task.delete", entity: "Task", entityId: t._id, before: { title: t.title, number: t.number } });
    res.json({ ok: true });
  }),
);

/* ======================= employee (/me/tasks) ======================= */
export const myTaskRoutes = Router();
const m = myTaskRoutes;
m.use(authenticate, requireEmployee, requireFeature("tasks"));

const mine = (req: Request) => ({ companyId: cid(req), assigneeId: req.auth!.employeeId });

m.get(
  "/summary",
  ah(async (req, res) => {
    const rows = await Task.aggregate([{ $match: { ...mine(req), status: { $ne: "cancelled" } } }, { $group: { _id: "$status", n: { $sum: 1 } } }]);
    const c = Object.fromEntries(rows.map((x) => [x._id, x.n])) as Record<string, number>;
    const [unseen, overdue] = await Promise.all([
      Task.countDocuments({ ...mine(req), status: { $in: ["open", "rework"] }, seenAt: null }),
      Task.countDocuments({ ...mine(req), status: { $in: ["open", "rework"] }, deadline: { $lt: new Date() } }),
    ]);
    res.json({
      open: c.open ?? 0,
      rework: c.rework ?? 0,
      submitted: c.submitted ?? 0,
      approved: c.approved ?? 0,
      total: Object.values(c).reduce((a, b) => a + b, 0),
      unseen,
      overdue,
    });
  }),
);

m.get(
  "/",
  ah(async (req, res) => {
    const rows = await Task.find({ ...mine(req), status: { $ne: "cancelled" } }, { submissions: { $slice: -1 }, details: 0, proof: 0 }).sort({ createdAt: -1 }).limit(300).lean();
    const items = rows.map((t) => {
      const last = t.submissions?.[0];
      return {
        _id: t._id,
        ref: taskNo(t.number),
        title: t.title,
        priority: t.priority,
        deadline: t.deadline,
        status: t.status,
        overdue: isOverdue(t),
        seen: !!t.seenAt,
        createdAt: t.createdAt,
        submittedAt: t.submittedAt,
        completedAt: t.completedAt,
        attachmentCount: t.attachments?.length ?? 0,
        reviewNote: last?.reviewNote || null,
      };
    });
    // To-do first (sent back, then soonest deadline), then waiting review, then done.
    const rank = (s: string) => ({ rework: 0, open: 1, submitted: 2, approved: 3 })[s] ?? 4;
    items.sort((a, b) => rank(a.status) - rank(b.status) || (a.deadline ? +new Date(a.deadline) : Infinity) - (b.deadline ? +new Date(b.deadline) : Infinity));
    res.json({ items });
  }),
);

async function myTask(req: Request) {
  if (!/^[a-f\d]{24}$/i.test(req.params.id)) throw notFound("Task");
  const t = await Task.findOne({ _id: req.params.id, ...mine(req) });
  if (!t || t.status === "cancelled") throw notFound("Task");
  return t;
}

m.get(
  "/:id",
  ah(async (req, res) => {
    const t = await myTask(req);
    if (!t.seenAt) {
      t.seenAt = new Date();
      await t.save();
    }
    await t.populate({ path: "createdBy", select: { name: 1 } });
    const o = t.toObject();
    res.json({
      task: {
        _id: o._id,
        ref: taskNo(o.number),
        title: o.title,
        description: o.description,
        keyPoints: o.keyPoints,
        attachments: o.attachments,
        priority: o.priority,
        deadline: o.deadline,
        details: o.details,
        status: o.status,
        overdue: isOverdue(o),
        proof: o.proof,
        assignedBy: (o.createdBy as unknown as { name?: string } | null)?.name ?? null,
        createdAt: o.createdAt,
        submittedAt: o.submittedAt,
        completedAt: o.completedAt,
        submissions: o.submissions.map((s) => ({ at: s.at, photos: s.photos, note: s.note, answers: s.answers, late: s.late, decision: s.decision, decidedAt: s.decidedAt, reviewNote: s.reviewNote })),
      },
    });
  }),
);

const photoMeta = z.object({
  capturedAt: z.string().datetime({ offset: true }),
  lat: z.number().min(-90).max(90).nullable().optional(),
  lng: z.number().min(-180).max(180).nullable().optional(),
  accuracy: z.number().min(0).nullable().optional(),
  source: z.string().max(20).default("camera"),
});
const submitFields = z.object({
  note: z.string().trim().max(4000).default(""),
  answers: z.record(z.unknown()).default({}),
  photos: z.array(photoMeta).max(10).default([]),
});

m.post(
  "/:id/submit",
  proofUpload.array("photos", 10),
  ah(async (req, res) => {
    const t = await myTask(req);
    if (t.status === "submitted") throw conflict("You already submitted this task. Wait for the review.", "TASK_ALREADY_SUBMITTED");
    if (t.status === "approved") throw conflict("This task is already approved.", "TASK_FINISHED");
    const late = isOverdue(t);
    if (late && t.proof?.allowLate === false) throw forbidden("The deadline has passed. Ask your manager to extend it.", "TASK_DEADLINE_PASSED");

    let meta: z.infer<typeof submitFields>;
    try {
      meta = submitFields.parse(JSON.parse(String(req.body.meta ?? "{}")));
    } catch {
      throw badRequest("The submission could not be read. Update the app and try again.");
    }
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    const min = t.proof?.photosMin ?? 1;
    const max = t.proof?.photosMax ?? 5;
    if (files.length < min) throw badRequest(min === 1 ? "Take at least one photo as proof." : `Take at least ${min} photos as proof.`, undefined, "PROOF_TOO_FEW");
    if (files.length > max) throw badRequest(`Send at most ${max} photos.`, undefined, "PROOF_TOO_MANY");
    if (meta.photos.length !== files.length) throw badRequest("The photos could not be matched. Try again.");
    if (t.proof?.cameraOnly !== false) {
      // Camera-only proof: each photo must come from the in-app camera and be taken after the task was given.
      const since = (t.createdAt as Date).getTime() - 5 * 60_000;
      for (const p of meta.photos) {
        const at = Date.parse(p.capturedAt);
        if (p.source !== "camera" || at < since || at > Date.now() + 5 * 60_000) {
          throw badRequest("Proof photos must be taken with the camera for this task.", undefined, "PROOF_NOT_CAMERA");
        }
      }
    }
    const noteRule = t.proof?.note ?? "optional";
    if (noteRule === "required" && meta.note.length < 3) throw badRequest("Write a short note about the work.", undefined, "NOTE_REQUIRED");
    const answers = checkAnswers((t.proof?.fields ?? []) as FieldDef[], meta.answers, "submission");

    const urls = await Promise.all(files.map((f) => storeProofPhoto(f.buffer)));
    const now = new Date();
    t.submissions.push({
      at: now,
      photos: urls.map((url, i) => ({
        url,
        capturedAt: new Date(meta.photos[i].capturedAt),
        lat: meta.photos[i].lat ?? null,
        lng: meta.photos[i].lng ?? null,
        accuracy: meta.photos[i].accuracy ?? null,
        source: meta.photos[i].source,
      })),
      note: noteRule === "off" ? "" : meta.note,
      answers,
      late,
      ...(t.proof?.requireApproval === false ? { decision: "approved", decidedAt: now } : {}),
    } as never);
    t.submittedAt = now;
    if (t.proof?.requireApproval === false) {
      t.status = "approved";
      t.completedAt = now;
    } else {
      t.status = "submitted";
    }
    await t.save();
    await audit(req, { action: "task.submitted", entity: "Task", entityId: t._id, meta: { photos: urls.length, late } });

    const e = await Employee.findById(t.assigneeId, { name: 1 }).lean();
    void tellStaff(
      t,
      "taskSubmitted",
      "task.submitted",
      `${e?.name ?? "An employee"} submitted ${taskNo(t.number)}`,
      `${t.title}: ${urls.length} photo${urls.length === 1 ? "" : "s"}${late ? ", after the deadline" : ""}.${t.status === "submitted" ? " Review it in Tasks." : ""}`,
    );
    // Where the proof was taken, for the owner's review; in the background.
    const fix = meta.photos.find((p) => p.lat != null && p.lng != null);
    if (fix) {
      const subId = t.submissions[t.submissions.length - 1]._id;
      void reverseGeocode(fix.lat!, fix.lng!).then((address) =>
        address ? Task.updateOne({ _id: t._id, "submissions._id": subId }, { $set: { "submissions.$.address": address } }) : null,
      );
    }
    res.json({ ok: true, status: t.status });
  }),
);
