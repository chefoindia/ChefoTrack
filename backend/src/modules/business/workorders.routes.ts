import { Router } from "express";
import { Types } from "mongoose";
import { z } from "zod";
import { cid, requireAnyPermission, requirePermission } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { BizInvoice, BizPayment, Employee, Task, WorkOrder, WORK_ORDER_STATUSES, type BizSettingsDoc, type WorkOrderDoc } from "../../models";
import { ah, badRequest, conflict, notFound } from "../../utils/errors";
import { audit } from "../../utils/audit";
import { escapeRegex, pageQuery, paged } from "../../utils/pagination";
import { docUpload, storeDocument } from "../../services/uploads";
import { loadSettings } from "../settings/settings.service";
import { tellEmployee } from "../tasks/tasks.service";
import { bizSettings, buildCommercial, commercialInput, customerSnapshot, historyEntry, isoDay, lineInput, nextNumber, objectId, requireBusiness, requireBizSection, serviceLocationInput, today, tx, unallocated } from "./service";
import { computeDocument, money } from "./money";
import { approvalInput, sendPdf } from "./quotations.routes";
import { documentPdf } from "./pdf/view";

/* Work orders: the job itself. Made from an approved quotation (or on its own),
   carried out by your employees. Until it is invoiced, its lines can be changed
   to match the work actually done: quantities, rates and GST edited, quoted
   lines removed (kept struck through, never billed), extra work added. Extra
   work is billed straight away unless the business turns on "additional work
   needs the customer's approval" in Billing settings. Every change is in the
   history. */
export const workOrders = Router();
workOrders.use(requireBusiness("billing"), requireBizSection("workOrders"));

type Line = WorkOrderDoc["items"][number];

/** Totals from approved lines only; lines still waiting (or declined) get their own figures but are not billed. */
export function recomputeWorkOrder(w: WorkOrderDoc, st: BizSettingsDoc) {
  const all = w.items.map((l) => (typeof (l as unknown as { toObject?: () => unknown }).toObject === "function" ? (l as unknown as { toObject: () => Line }).toObject() : l)) as Line[];
  const billable = (l: Line) => l.approvalStatus === "approved" && !l.removed;
  const approved = all.filter(billable);
  const others = all.filter((l) => !billable(l));
  const asInput = (l: Line) => ({ ...l, catalogItemId: l.catalogItemId ? String(l.catalogItemId) : null, discountType: (l.discountType ?? null) as "percent" | "amount" | null, description: l.description ?? "", category: l.category ?? "", hsnSac: l.hsnSac ?? "", unit: l.unit ?? "nos", discountValue: l.discountValue ?? 0, taxRateBp: l.taxRateBp ?? 0 });
  const c = buildCommercial(
    {
      items: approved.length ? approved.map(asInput) : [],
      charges: w.charges.map((x) => ({ label: x.label, amount: x.amount, taxRateBp: x.taxRateBp ?? 0 })),
      discount: w.discount?.type ? { type: w.discount.type as "percent" | "amount", value: w.discount.value ?? 0 } : null,
      taxMode: w.taxMode as "intra",
      placeOfSupply: w.placeOfSupply ?? "",
      reverseCharge: !!w.reverseCharge,
      roundOff: w.roundOff ?? undefined,
    },
    st,
    w.placeOfSupply ?? "",
  );
  const pend = computeDocument(others.map((l) => ({ ...l, quantity: l.actualQuantity ?? l.quantity })) as never, [], null, c.taxMode, false);
  let ai = 0;
  let pi = 0;
  let pendingValue = 0;
  w.items = all.map((l) => {
    if (billable(l)) return { ...l, ...pick(c.items[ai++]) };
    const p = pend.items[pi++];
    if (l.approvalStatus === "pending" && !l.removed) pendingValue += p.total;
    return { ...l, ...p, docDiscount: 0 };
  }) as never;
  w.totals = c.totals as never;
  return { pendingValue };
}
const pick = (l: { gross: number; discount: number; docDiscount: number; taxable: number; cgst: number; sgst: number; igst: number; total: number }) => ({ gross: l.gross, discount: l.discount, docDiscount: l.docDiscount, taxable: l.taxable, cgst: l.cgst, sgst: l.sgst, igst: l.igst, total: l.total });

const owned = async (companyId: Types.ObjectId, id: string) => {
  const w = await WorkOrder.findOne({ _id: id, companyId });
  if (!w) throw notFound("Work order");
  return w;
};
const invoiced = async (w: WorkOrderDoc) => !!(await BizInvoice.exists({ workOrderIds: w._id, status: { $nin: ["cancelled", "draft"] } }));
const assertEditable = async (w: WorkOrderDoc) => {
  if (w.status === "cancelled") throw conflict("This work order is cancelled.", "CANCELLED");
  if (await invoiced(w)) throw conflict("This work has been invoiced. Changes now need a credit note on the invoice, or a new work order for the extra work.", "INVOICED");
};
async function checkEmployees(companyId: Types.ObjectId, ids: string[]) {
  if (!ids.length) return;
  const n = await Employee.countDocuments({ _id: { $in: ids }, companyId, deletedAt: null });
  if (n !== new Set(ids).size) throw badRequest("One of the employees is not in your company.");
}

workOrders.get(
  "/",
  requirePermission("workorders.view"),
  validate(pageQuery.extend({ q: z.string().trim().max(80).optional(), status: z.string().optional(), customerId: objectId.optional(), employeeId: objectId.optional(), from: isoDay.optional(), to: isoDay.optional() }), "query"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const q = req.query as unknown as { page: number; limit: number; q?: string; status?: string; customerId?: string; employeeId?: string; from?: string; to?: string };
    const filter: Record<string, unknown> = { companyId };
    if (q.status) filter.status = { $in: q.status.split(",") };
    if (q.customerId) filter.customerId = new Types.ObjectId(q.customerId);
    if (q.employeeId) filter.assignedEmployeeIds = new Types.ObjectId(q.employeeId);
    if (q.from || q.to) filter.scheduledDate = { ...(q.from ? { $gte: q.from } : {}), ...(q.to ? { $lte: q.to } : {}) };
    if (q.q) {
      const rx = new RegExp(escapeRegex(q.q), "i");
      filter.$or = [{ number: rx }, { "customer.name": rx }, { title: rx }, { quotationNumber: rx }];
    }
    const [items, total, counts] = await Promise.all([
      WorkOrder.find(filter, { history: 0, terms: 0 }).populate("assignedEmployeeIds", "name code photoUrl").sort({ createdAt: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).lean(),
      WorkOrder.countDocuments(filter),
      WorkOrder.aggregate([{ $match: { companyId } }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
    ]);
    res.json({
      ...paged(
        items.map((w) => ({ ...w, pendingApprovals: w.items.filter((l) => l.approvalStatus === "pending" && !l.removed).length, items: undefined })),
        q.page,
        q.limit,
        total,
      ),
      counts: Object.fromEntries(counts.map((c) => [c._id, c.n])),
    });
  }),
);

workOrders.get(
  "/:id",
  requirePermission("workorders.view"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const w = await WorkOrder.findOne({ _id: req.params.id, companyId }).populate("assignedEmployeeIds", "name code photoUrl phone").lean();
    if (!w) throw notFound("Work order");
    const [invoices, advances, tasks] = await Promise.all([
      BizInvoice.find({ companyId, workOrderIds: w._id }, { number: 1, status: 1, "totals.grandTotal": 1, balance: 1, date: 1 }).lean(),
      BizPayment.find({ companyId, $or: [{ workOrderId: w._id }, ...(w.quotationId ? [{ quotationId: w.quotationId }] : [])] }).sort({ date: 1 }).lean(),
      Task.find({ _id: { $in: w.taskIds ?? [] } }, { number: 1, title: 1, status: 1, assigneeId: 1 }).populate("assigneeId", "name").lean(),
    ]);
    const pendingValue = w.items.filter((l) => l.approvalStatus === "pending" && !l.removed).reduce((a, l) => a + (l.total ?? 0), 0);
    res.json({ workOrder: w, invoices, advances: advances.map((p) => ({ ...p, unallocated: unallocated(p) })), tasks, pendingValue });
  }),
);

workOrders.get(
  "/:id/pdf",
  requirePermission("workorders.view"),
  ah(async (req, res) => {
    const { pdf, view } = await documentPdf(cid(req), "work_order", req.params.id, (req.query.templateId as string) || null);
    sendPdf(res, pdf, `Work order ${view.number}`, req.query.inline === "1");
  }),
);

/** A work order without a quotation (small jobs, repeat customers). */
workOrders.post(
  "/",
  requirePermission("workorders.manage"),
  validate(
    z.object({
      customerId: objectId,
      title: z.string().trim().max(200).default(""),
      description: z.string().trim().max(4000).default(""),
      scheduledDate: isoDay.nullish(),
      assignedEmployeeIds: z.array(objectId).max(50).default([]),
      serviceLocation: serviceLocationInput,
      ...commercialInput,
    }),
  ),
  ah(async (req, res) => {
    const companyId = cid(req);
    await checkEmployees(companyId, req.body.assignedEmployeeIds);
    const st = await bizSettings(companyId);
    const { snapshot, place } = await customerSnapshot(companyId, req.body.customerId);
    const c = buildCommercial(req.body, st, place);
    const day = await today(companyId);
    const w = await tx(async (session) => {
      const number = await nextNumber(companyId, "work_order", day, session, st);
      const [created] = await WorkOrder.create(
        [
          {
            companyId,
            customerId: req.body.customerId,
            customer: snapshot,
            serviceLocation: req.body.serviceLocation ?? null,
            number,
            title: req.body.title,
            description: req.body.description,
            status: req.body.scheduledDate ? "scheduled" : "pending",
            scheduledDate: req.body.scheduledDate ?? null,
            assignedEmployeeIds: req.body.assignedEmployeeIds,
            ...c,
            items: c.items.map((l) => ({ ...l, source: "manual", approvalStatus: "approved" })),
            notes: req.body.notes ?? "",
            terms: req.body.terms ?? st.defaults?.invoiceTerms ?? "",
            paymentTerms: req.body.paymentTerms ?? st.defaults?.paymentTerms ?? "",
            createdBy: req.auth!.userId,
            history: [historyEntry(req, "created")],
          },
        ],
        { session },
      );
      return created;
    });
    await audit(req, { action: "biz.workorder.create", entity: "WorkOrder", entityId: w._id, after: { number: w.number } });
    res.status(201).json({ workOrder: w });
  }),
);

/** Details, schedule, team, and the quantities actually used. */
workOrders.patch(
  "/:id",
  requirePermission("workorders.manage"),
  validate(
    z.object({
      title: z.string().trim().max(200).optional(),
      description: z.string().trim().max(4000).optional(),
      scheduledDate: isoDay.nullish(),
      actualDate: isoDay.nullish(),
      assignedEmployeeIds: z.array(objectId).max(50).optional(),
      serviceLocation: serviceLocationInput,
      completionNotes: z.string().trim().max(4000).optional(),
      actuals: z.array(z.object({ itemId: objectId, actualQuantity: z.number().min(0).max(1e6).nullable() })).max(300).optional(),
      /** Lines added by the business itself (not extra work for the customer to approve), e.g. while still pending. */
      items: z.array(lineInput.and(z.object({ _id: objectId.optional() }))).max(300).optional(),
    }),
  ),
  ah(async (req, res) => {
    const companyId = cid(req);
    const w = await owned(companyId, req.params.id);
    await assertEditable(w);
    const st = await bizSettings(companyId);
    if (req.body.assignedEmployeeIds) await checkEmployees(companyId, req.body.assignedEmployeeIds);
    const changes: string[] = [];
    for (const k of ["title", "description", "scheduledDate", "actualDate", "completionNotes", "assignedEmployeeIds", "serviceLocation"] as const) {
      if (req.body[k] !== undefined) {
        w.set(k, req.body[k]);
        changes.push(k);
      }
    }
    if (req.body.scheduledDate && w.status === "pending") w.status = "scheduled";
    if (req.body.items) {
      if (!["pending", "scheduled"].includes(w.status)) throw conflict("Lines can be rewritten only before work starts. Once it is under way, record actual quantities or add additional work for the customer to approve.", "STARTED");
      if (w.quotationId) throw conflict("This work order follows an approved quotation. Record actual quantities, or add additional work for the customer to approve.", "FROM_QUOTATION");
      w.items = req.body.items.map((l: Record<string, unknown>) => ({ ...l, source: "manual", approvalStatus: "approved" })) as never;
      changes.push("items");
    }
    if (req.body.actuals) {
      for (const a of req.body.actuals) {
        const line = w.items.find((l) => String(l._id) === a.itemId);
        if (!line) throw badRequest("A line in this work order was not found. Reload and try again.");
        line.actualQuantity = a.actualQuantity;
      }
      changes.push("actual quantities");
    }
    recomputeWorkOrder(w, st);
    w.history.push(historyEntry(req, "updated", changes.join(", ")));
    await w.save();
    await audit(req, { action: "biz.workorder.update", entity: "WorkOrder", entityId: w._id, meta: { changes } });
    res.json({ workOrder: w });
  }),
);

/** Extra work found on site. Billed straight away, or held for the customer's approval when the business asks for that in settings. */
workOrders.post(
  "/:id/additional",
  requirePermission("workorders.manage"),
  validate(z.object({ items: z.array(lineInput).min(1).max(50), note: z.string().trim().max(1000).default("") })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const w = await owned(companyId, req.params.id);
    await assertEditable(w);
    const st = await bizSettings(companyId);
    const ask = !!st.defaults?.additionalWorkNeedsApproval;
    for (const l of req.body.items) w.items.push({ ...l, catalogItemId: l.catalogItemId ? new Types.ObjectId(l.catalogItemId) : null, source: "additional", approvalStatus: ask ? "pending" : "approved" } as never);
    const { pendingValue } = recomputeWorkOrder(w, st);
    const names = req.body.items.map((l: { name: string }) => l.name).join(", ");
    w.history.push(historyEntry(req, "additional_work", `${ask ? "Waiting for the customer's approval" : "Added to the bill"}: ${names}${req.body.note ? `. ${req.body.note}` : ""}`));
    await w.save();
    await audit(req, { action: "biz.workorder.additional", entity: "WorkOrder", entityId: w._id, meta: { lines: req.body.items.length, pendingValue } });
    res.status(201).json({ workOrder: w, pendingValue });
  }),
);

workOrders.post(
  "/:id/additional/decide",
  requireAnyPermission("quotations.approve", "workorders.manage"),
  validate(z.object({ itemIds: z.array(objectId).min(1), decision: z.enum(["approve", "reject"]), approval: approvalInput.optional(), reason: z.string().trim().max(1000).default("") })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const w = await owned(companyId, req.params.id);
    await assertEditable(w);
    if (req.body.decision === "approve") {
      if (req.body.approval && !req.auth!.permissions.has("quotations.approve")) throw badRequest("Recording a customer's approval needs the \"Approve quotations\" permission.", undefined, "MISSING_PERMISSION");
    }
    const st = await bizSettings(companyId);
    const ask = !!st.defaults?.additionalWorkNeedsApproval;
    // With approvals turned on, record who approved and how. With them off, approving just adds the lines to the bill.
    if (req.body.decision === "approve" && ask && !req.body.approval) throw badRequest("Say who approved the extra work and how.", [{ path: "approval", message: "Required" }], "VALIDATION");
    for (const id of req.body.itemIds) {
      const l = w.items.find((x) => String(x._id) === id);
      if (!l || l.source !== "additional") throw badRequest("Only additional work lines can be approved or declined.");
      if (l.approvalStatus !== "pending") throw conflict(`"${l.name}" is already ${l.approvalStatus}.`, "DECIDED");
      l.approvalStatus = req.body.decision === "approve" ? "approved" : "rejected";
      if (req.body.decision === "approve" && req.body.approval) l.approval = { ...req.body.approval!, at: req.body.approval!.at ?? new Date(), attachmentUrl: req.body.approval!.attachmentUrl ?? null, recordedBy: req.auth!.userId, recordedByName: req.auth!.name } as never;
    }
    recomputeWorkOrder(w, st);
    w.history.push(historyEntry(req, req.body.decision === "approve" ? "additional_approved" : "additional_declined", req.body.decision === "approve" ? (req.body.approval ? `${req.body.approval.approverName} (${req.body.approval.method.replace(/_/g, " ")})` : "Added to the bill") : req.body.reason));
    await w.save();
    await audit(req, { action: `biz.workorder.additional_${req.body.decision}`, entity: "WorkOrder", entityId: w._id, meta: { itemIds: req.body.itemIds, approval: req.body.approval ?? null } });
    res.json({ workOrder: w });
  }),
);

/* ---------------- edit, remove and restore one line ---------------- */

const fmtQty = (n: number) => String(Number(n.toFixed(3)));
const lineEdit = z
  .object({
    name: z.string().trim().min(1, "Every line needs a service name").max(200),
    description: z.string().trim().max(2000),
    hsnSac: z.string().trim().max(12),
    unit: z.string().trim().max(20),
    quantity: z.number().positive("Quantity must be more than 0").max(1e6),
    rate: z.number().int().min(0).max(1e12),
    taxRateBp: z.number().int().min(0).max(10000),
    note: z.string().trim().max(500),
  })
  .partial();

/** Change a line to match the work actually done. A quoted line keeps its quoted quantity for comparison; the new one is what is billed. */
workOrders.patch(
  "/:id/items/:itemId",
  requirePermission("workorders.manage"),
  validate(lineEdit),
  ah(async (req, res) => {
    const companyId = cid(req);
    const w = await owned(companyId, req.params.id);
    await assertEditable(w);
    const l = w.items.find((x) => String(x._id) === req.params.itemId);
    if (!l) throw notFound("Line");
    if (l.removed) throw conflict("This line was removed. Put it back first to change it.", "REMOVED");
    const st = await bizSettings(companyId);
    const cur = st.currency ?? "INR";
    const b = req.body as z.infer<typeof lineEdit>;
    if (b.taxRateBp !== undefined && st.tax?.regime !== "none" && !(st.tax?.rates ?? []).includes(b.taxRateBp)) throw badRequest("Choose a GST rate from your list in Billing settings.", [{ path: "taxRateBp", message: "Not in your GST rates" }], "VALIDATION");
    const changes: string[] = [];
    const billedQty = l.actualQuantity ?? l.quantity;
    if (b.quantity !== undefined && b.quantity !== billedQty) {
      changes.push(`quantity ${fmtQty(billedQty)} → ${fmtQty(b.quantity)}`);
      if (l.source === "quotation") l.actualQuantity = b.quantity === l.quantity ? null : b.quantity;
      else {
        l.quantity = b.quantity;
        l.actualQuantity = null;
      }
    }
    if (b.rate !== undefined && b.rate !== l.rate) {
      changes.push(`rate ${money(l.rate, cur)} → ${money(b.rate, cur)}`);
      l.rate = b.rate;
    }
    if (b.taxRateBp !== undefined && b.taxRateBp !== (l.taxRateBp ?? 0)) {
      changes.push(`GST ${(l.taxRateBp ?? 0) / 100}% → ${b.taxRateBp / 100}%`);
      l.taxRateBp = b.taxRateBp;
    }
    for (const k of ["name", "description", "hsnSac", "unit"] as const) {
      if (b[k] !== undefined && b[k] !== (l[k] ?? "")) {
        changes.push(k === "hsnSac" ? "HSN/SAC" : k);
        l[k] = b[k];
      }
    }
    if (!changes.length) return res.json({ workOrder: w, changed: false });
    const { pendingValue } = recomputeWorkOrder(w, st);
    w.history.push(historyEntry(req, "line_changed", `${l.name}: ${changes.join(", ")}${b.note ? `. ${b.note}` : ""}`));
    await w.save();
    await audit(req, { action: "biz.workorder.line_change", entity: "WorkOrder", entityId: w._id, meta: { itemId: l._id, changes } });
    res.json({ workOrder: w, changed: true, pendingValue });
  }),
);

/** Take a line off the job: it stays on the work order, struck through, and is never billed. */
workOrders.post(
  "/:id/items/:itemId/remove",
  requirePermission("workorders.manage"),
  validate(z.object({ note: z.string().trim().max(500).default("") })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const w = await owned(companyId, req.params.id);
    await assertEditable(w);
    const l = w.items.find((x) => String(x._id) === req.params.itemId);
    if (!l) throw notFound("Line");
    if (l.removed) return res.json({ workOrder: w });
    const left = w.items.filter((x) => !x.removed && x.approvalStatus !== "rejected" && String(x._id) !== String(l._id));
    if (!left.length) throw conflict("This is the last line on the work order. Cancel the work order instead if no work will be done.", "LAST_LINE");
    l.removed = true;
    l.removedNote = req.body.note;
    const st = await bizSettings(companyId);
    recomputeWorkOrder(w, st);
    w.history.push(historyEntry(req, "line_removed", `${l.name} removed${req.body.note ? `: ${req.body.note}` : ""}`));
    await w.save();
    await audit(req, { action: "biz.workorder.line_remove", entity: "WorkOrder", entityId: w._id, meta: { itemId: l._id, name: l.name } });
    res.json({ workOrder: w });
  }),
);

workOrders.post(
  "/:id/items/:itemId/restore",
  requirePermission("workorders.manage"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const w = await owned(companyId, req.params.id);
    await assertEditable(w);
    const l = w.items.find((x) => String(x._id) === req.params.itemId);
    if (!l) throw notFound("Line");
    if (!l.removed) return res.json({ workOrder: w });
    l.removed = false;
    l.removedNote = "";
    const st = await bizSettings(companyId);
    recomputeWorkOrder(w, st);
    w.history.push(historyEntry(req, "line_restored", `${l.name} put back`));
    await w.save();
    await audit(req, { action: "biz.workorder.line_restore", entity: "WorkOrder", entityId: w._id, meta: { itemId: l._id, name: l.name } });
    res.json({ workOrder: w });
  }),
);

const NEXT: Record<string, string[]> = {
  pending: ["scheduled", "in_progress", "on_hold", "cancelled"],
  scheduled: ["pending", "in_progress", "on_hold", "cancelled"],
  in_progress: ["on_hold", "completed", "cancelled"],
  on_hold: ["scheduled", "in_progress", "cancelled"],
  completed: ["in_progress"],
  cancelled: [],
};

workOrders.post(
  "/:id/status",
  requirePermission("workorders.manage"),
  validate(z.object({ status: z.enum(WORK_ORDER_STATUSES), note: z.string().trim().max(2000).default(""), actualDate: isoDay.nullish() })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const w = await owned(companyId, req.params.id);
    const to = req.body.status;
    if (!NEXT[w.status]?.includes(to)) throw conflict(`A ${w.status.replace(/_/g, " ")} work order cannot move to ${to.replace(/_/g, " ")}.`, "BAD_STATUS");
    if (await invoiced(w)) throw conflict("This work has been invoiced; its status cannot change.", "INVOICED");
    if (to === "completed") {
      const pending = w.items.filter((l) => l.approvalStatus === "pending" && !l.removed);
      if (pending.length && !req.body.note) throw conflict(`${pending.length} additional line(s) still wait for the customer's approval. Approve or decline them first, or add a note to complete anyway (they will not be invoiced).`, "PENDING_APPROVAL");
      w.completedAt = new Date();
      w.actualDate = req.body.actualDate ?? w.actualDate ?? (await today(companyId));
      if (req.body.note) w.completionNotes = [w.completionNotes, req.body.note].filter(Boolean).join("\n");
    }
    if (to === "scheduled" && !w.scheduledDate) throw badRequest("Pick a date to schedule it.", [{ path: "scheduledDate", message: "Required" }], "VALIDATION");
    const from = w.status;
    w.status = to;
    w.history.push(historyEntry(req, `status:${to}`, req.body.note, { from }));
    await w.save();
    await audit(req, { action: "biz.workorder.status", entity: "WorkOrder", entityId: w._id, before: { status: from }, after: { status: to } });
    res.json({ workOrder: w });
  }),
);

workOrders.post(
  "/:id/attachments",
  requirePermission("workorders.manage"),
  docUpload.single("file"),
  ah(async (req, res) => {
    const w = await owned(cid(req), req.params.id);
    if (!req.file) throw badRequest("Attach a file as `file`.");
    const url = await storeDocument(req.file.buffer, "business", req.file.originalname);
    const kind = (req.body?.kind as string) === "approval" ? "approval" : req.file.mimetype.startsWith("image/") ? "photo" : "file";
    w.attachments.push({ url, name: req.file.originalname.slice(0, 120), kind, at: new Date() } as never);
    w.history.push(historyEntry(req, "attachment", req.file.originalname));
    await w.save();
    await audit(req, { action: "biz.workorder.attachment", entity: "WorkOrder", entityId: w._id, meta: { name: req.file.originalname } });
    res.status(201).json({ workOrder: w, url });
  }),
);

/** One ChefoTrack task per assigned employee, so the job shows in their app with photo proof. */
workOrders.post(
  "/:id/tasks",
  requirePermission("workorders.manage"),
  validate(z.object({ deadline: z.coerce.date().nullish(), note: z.string().trim().max(2000).default("") })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const w = await owned(companyId, req.params.id);
    if (!w.assignedEmployeeIds.length) throw badRequest("Assign at least one employee to the work order first.");
    const { settings } = await loadSettings(companyId);
    const sx = settings as unknown as { features?: { tasks?: boolean }; tasks?: Record<string, unknown> };
    if (sx.features?.tasks !== true) throw conflict("Tasks are turned off. Turn them on under Settings → Modules & features to send jobs to your team's phones.", "FEATURE_DISABLED");
    const t = sx.tasks ?? {};
    const already = new Set((await Task.find({ _id: { $in: w.taskIds }, status: { $nin: ["cancelled"] } }, { assigneeId: 1 }).lean()).map((x) => String(x.assigneeId)));
    const created = [];
    const addr = w.serviceLocation ? [w.serviceLocation.label, w.serviceLocation.line, w.serviceLocation.city].filter(Boolean).join(", ") : "";
    for (const eid of w.assignedEmployeeIds) {
      if (already.has(String(eid))) continue;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const last = await Task.findOne({ companyId }, { number: 1 }).sort({ number: -1 }).lean();
          const task = await Task.create({
            companyId,
            number: (last?.number ?? 0) + 1,
            title: `${w.number}: ${w.title || w.customer?.name || "Service job"}`.slice(0, 200),
            description: [w.description, addr && `Location: ${addr}`, w.customer?.phone && `Customer phone: ${w.customer.phone}`, req.body.note].filter(Boolean).join("\n"),
            keyPoints: w.items.filter((l) => l.approvalStatus === "approved" && !l.removed).map((l) => `${l.name} × ${l.actualQuantity ?? l.quantity} ${l.unit ?? ""}`.trim()).slice(0, 20),
            assigneeId: eid,
            deadline: req.body.deadline ?? null,
            proof: {
              photosMin: (t.proofPhotosMin as number) ?? 1,
              photosMax: (t.proofPhotosMax as number) ?? 5,
              cameraOnly: (t.cameraOnly as boolean) ?? true,
              note: (t.proofNote as string) ?? "optional",
              fields: [],
              requireApproval: (t.requireApproval as boolean) ?? true,
              allowLate: (t.allowLateSubmission as boolean) ?? true,
            },
            createdBy: req.auth!.userId,
          });
          created.push(task);
          await tellEmployee(task, "task.assigned", "New job assigned", task.title);
          break;
        } catch (e) {
          if ((e as { code?: number }).code !== 11000 || attempt === 2) throw e;
        }
      }
    }
    w.taskIds.push(...created.map((x) => x._id));
    if (created.length) w.history.push(historyEntry(req, "tasks", `${created.length} task(s) sent to the team`));
    await w.save();
    await audit(req, { action: "biz.workorder.tasks", entity: "WorkOrder", entityId: w._id, meta: { tasks: created.map((x) => x.number) } });
    res.status(201).json({ created: created.length, workOrder: w });
  }),
);
