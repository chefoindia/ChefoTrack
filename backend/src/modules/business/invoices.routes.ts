import { Router } from "express";
import { Types, type ClientSession } from "mongoose";
import { z } from "zod";
import { cid, requirePermission } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { describeRecipients, recipientsBody, rememberRecipients, resolveRecipients } from "./recipients";
import { BizInvoice, BizPayment, Company, CreditNote, Quotation, Refund, WorkOrder, type BizInvoiceDoc } from "../../models";
import { ah, badRequest, conflict, notFound } from "../../utils/errors";
import { audit } from "../../utils/audit";
import { escapeRegex, pageQuery, paged } from "../../utils/pagination";
import { addDays } from "../../utils/time";
import { esc, factTable, sendMail } from "../../services/mailer";
import {
  quotationFamily,
  bizSettings,
  buildCommercial,
  commercialInput,
  customerSnapshot,
  displayStatus,
  historyEntry,
  isoDay,
  nextNumber,
  objectId,
  recomputeInvoice,
  requireBusiness,
  requireBizSection,
  serviceLocationInput,
  today,
  tx,
  unallocated,
} from "./service";
import { money, taxOn } from "./money";
import { sendPdf } from "./quotations.routes";
import { documentPdf, fmtDay } from "./pdf/view";

/* Invoices. A draft has no number; issuing gives it the next number, and from
   then on its lines and amounts never change: a mistake is corrected with a
   credit note (or by cancelling it while nothing has been paid). */
export const invoices = Router();
invoices.use(requireBusiness("billing"), requireBizSection("invoices"));

const owned = async (companyId: Types.ObjectId, id: string, session?: ClientSession) => {
  const inv = await BizInvoice.findOne({ _id: id, companyId }).session(session ?? null);
  if (!inv) throw notFound("Invoice");
  return inv;
};

type LineLike = Record<string, unknown> & { catalogItemId?: unknown; actualQuantity?: number | null; quantity: number; approvalStatus?: string; removed?: boolean };
/** Lines of a quotation or work order as invoice input: approved work only, at the quantity actually done. */
const toInvoiceLines = (items: LineLike[], workOrderId?: Types.ObjectId) =>
  items
    .filter((l) => (l.approvalStatus ?? "approved") === "approved" && !l.removed)
    .map((l) => ({
      name: l.name as string,
      description: (l.description as string) ?? "",
      category: (l.category as string) ?? "",
      hsnSac: (l.hsnSac as string) ?? "",
      quantity: l.actualQuantity ?? l.quantity,
      unit: (l.unit as string) ?? "nos",
      rate: l.rate as number,
      discountType: (l.discountType as "percent" | "amount" | null) ?? null,
      discountValue: (l.discountValue as number) ?? 0,
      taxRateBp: (l.taxRateBp as number) ?? 0,
      catalogItemId: l.catalogItemId ? String(l.catalogItemId) : null,
      actualQuantity: null,
      workOrderId: workOrderId ?? null,
    }))
    .filter((l) => l.quantity > 0);

const editable = z.object({
  date: isoDay.optional(),
  dueDate: isoDay.optional(),
  reference: z.string().trim().max(120).optional(),
  title: z.string().trim().max(200).optional(),
  serviceLocation: serviceLocationInput,
});

const createBody = editable.extend({
  requestId: z.string().trim().min(8).max(80).optional(),
  customerId: objectId.optional(),
  workOrderIds: z.array(objectId).max(20).default([]),
  quotationId: objectId.optional(),
  allowIncomplete: z.boolean().default(false),
  items: commercialInput.items.optional(),
  charges: commercialInput.charges,
  discount: commercialInput.discount,
  taxMode: commercialInput.taxMode,
  placeOfSupply: commercialInput.placeOfSupply,
  reverseCharge: z.boolean().optional(),
  roundOff: commercialInput.roundOff,
  notes: commercialInput.notes,
  terms: commercialInput.terms,
  paymentTerms: commercialInput.paymentTerms,
});

/* ---------------- list / read ---------------- */

invoices.get(
  "/",
  requirePermission("invoices.view"),
  validate(pageQuery.extend({ q: z.string().trim().max(80).optional(), status: z.string().optional(), customerId: objectId.optional(), from: isoDay.optional(), to: isoDay.optional() }), "query"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const day = await today(companyId);
    const q = req.query as unknown as { page: number; limit: number; q?: string; status?: string; customerId?: string; from?: string; to?: string };
    const filter: Record<string, unknown> = { companyId };
    if (q.status) {
      const wanted = q.status.split(",");
      const ors: Record<string, unknown>[] = [];
      const plain = wanted.filter((s) => s !== "overdue" && s !== "unpaid");
      if (plain.length) ors.push({ status: { $in: plain } });
      if (wanted.includes("overdue")) ors.push({ status: { $in: ["issued", "partially_paid"] }, balance: { $gt: 0 }, dueDate: { $lt: day } });
      if (wanted.includes("unpaid")) ors.push({ status: { $in: ["issued", "partially_paid"] }, balance: { $gt: 0 } });
      filter.$and = [{ $or: ors }];
    }
    if (q.customerId) filter.customerId = new Types.ObjectId(q.customerId);
    if (q.from || q.to) filter.date = { ...(q.from ? { $gte: q.from } : {}), ...(q.to ? { $lte: q.to } : {}) };
    if (q.q) {
      const rx = new RegExp(escapeRegex(q.q), "i");
      filter.$or = [{ number: rx }, { "customer.name": rx }, { title: rx }, { reference: rx }];
    }
    const [items, total, sums] = await Promise.all([
      BizInvoice.find(filter, { items: 0, charges: 0, history: 0, terms: 0 }).sort({ date: -1, createdAt: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).lean(),
      BizInvoice.countDocuments(filter),
      BizInvoice.aggregate([
        { $match: { companyId, status: { $nin: ["draft", "cancelled"] } } },
        {
          $group: {
            _id: null,
            invoiced: { $sum: "$totals.grandTotal" },
            outstanding: { $sum: { $cond: [{ $gt: ["$balance", 0] }, "$balance", 0] } },
            overdue: { $sum: { $cond: [{ $and: [{ $gt: ["$balance", 0] }, { $lt: ["$dueDate", day] }, { $in: ["$status", ["issued", "partially_paid"]] }] }, "$balance", 0] } },
            overdueCount: { $sum: { $cond: [{ $and: [{ $gt: ["$balance", 0] }, { $lt: ["$dueDate", day] }, { $in: ["$status", ["issued", "partially_paid"]] }] }, 1, 0] } },
          },
        },
      ]),
    ]);
    res.json({ ...paged(items.map((i) => ({ ...i, displayStatus: displayStatus(i, day) })), q.page, q.limit, total), summary: sums[0] ?? { invoiced: 0, outstanding: 0, overdue: 0, overdueCount: 0 } });
  }),
);

invoices.get(
  "/:id",
  requirePermission("invoices.view"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const inv = await BizInvoice.findOne({ _id: req.params.id, companyId }).lean();
    if (!inv) throw notFound("Invoice");
    const day = await today(companyId);
    const [payments, creditNotes, refunds, quotations, workOrders, available] = await Promise.all([
      BizPayment.find({ "allocations.invoiceId": inv._id }).sort({ date: 1 }).lean(),
      CreditNote.find({ invoiceId: inv._id }).sort({ date: 1 }).lean(),
      Refund.find({ invoiceId: inv._id }).sort({ date: 1 }).lean(),
      Quotation.find({ _id: { $in: inv.quotationIds } }, { number: 1, status: 1 }).lean(),
      WorkOrder.find({ _id: { $in: inv.workOrderIds } }, { number: 1, status: 1 }).lean(),
      BizPayment.find({ companyId, customerId: inv.customerId, status: { $in: ["pending", "confirmed"] } }).lean(),
    ]);
    res.json({
      invoice: { ...inv, displayStatus: displayStatus(inv, day) },
      payments: payments.map((p) => ({
        _id: p._id,
        number: p.number,
        receiptNumber: p.receiptNumber,
        date: p.date,
        method: p.method,
        reference: p.reference,
        status: p.status,
        kind: p.kind,
        amount: p.amount,
        applied: p.allocations.filter((a) => String(a.invoiceId) === String(inv._id)).reduce((s, a) => s + a.amount - (a.releasedAmount ?? 0), 0),
      })),
      creditNotes,
      refunds,
      quotations,
      workOrders,
      /** A draft only: the advances that issuing it will apply, and how much of each. */
      advancesOnIssue: inv.status === "draft" ? await advancesOnIssue(inv) : [],
      /** Money from this customer not yet applied to any invoice: can be applied here. */
      unappliedPayments: available.map((p) => ({ _id: p._id, number: p.number, date: p.date, status: p.status, kind: p.kind, method: p.method, amount: p.amount, unallocated: unallocated(p) })).filter((p) => p.unallocated > 0),
    });
  }),
);

invoices.get(
  "/:id/pdf",
  requirePermission("invoices.view"),
  ah(async (req, res) => {
    const { pdf, view } = await documentPdf(cid(req), "invoice", req.params.id, (req.query.templateId as string) || null);
    sendPdf(res, pdf, `Invoice ${view.number} - ${view.billTo?.name ?? ""}`, req.query.inline === "1");
  }),
);

/* ---------------- create / edit drafts ---------------- */

invoices.post(
  "/",
  requirePermission("invoices.manage"),
  validate(createBody),
  ah(async (req, res) => {
    const companyId = cid(req);
    const b = req.body as z.infer<typeof createBody>;
    if (b.requestId) {
      const again = await BizInvoice.findOne({ companyId, requestId: b.requestId }).lean();
      if (again) return res.status(200).json({ invoice: again, repeated: true });
    }
    const st = await bizSettings(companyId);
    const day = b.date ?? (await today(companyId));
    let customerId = b.customerId;
    let items: z.infer<typeof commercialInput.items> | undefined = b.items;
    let charges = b.charges;
    let discount = b.discount ?? null;
    let taxMode: "intra" | "inter" | "none" | undefined = b.taxMode;
    let placeOfSupply = b.placeOfSupply;
    let reverseCharge = b.reverseCharge;
    let serviceLocation = b.serviceLocation;
    let title = b.title;
    let notes = b.notes;
    let paymentTerms = b.paymentTerms;
    const quotationIds: Types.ObjectId[] = [];
    const workOrderIds: Types.ObjectId[] = [];

    if (b.workOrderIds.length) {
      const wos = await WorkOrder.find({ _id: { $in: b.workOrderIds }, companyId }).lean();
      if (wos.length !== new Set(b.workOrderIds).size) throw notFound("Work order");
      if (new Set(wos.map((w) => String(w.customerId))).size > 1) throw badRequest("All work orders on one invoice must be for the same customer.");
      for (const w of wos) {
        if (w.status === "cancelled") throw conflict(`${w.number} is cancelled.`, "CANCELLED");
        if (w.status !== "completed" && !b.allowIncomplete) throw conflict(`${w.number} is not completed yet. Complete it first, or confirm that you want to bill it now.`, "NOT_COMPLETED", { workOrderId: w._id });
        const pending = w.items.filter((l) => l.approvalStatus === "pending" && !l.removed).length;
        if (pending && !b.allowIncomplete) throw conflict(`${w.number} has ${pending} additional line(s) waiting for the customer's approval. They will not be billed. Confirm to continue.`, "PENDING_APPROVAL", { workOrderId: w._id });
      }
      const dup = await BizInvoice.findOne({ companyId, workOrderIds: { $in: wos.map((w) => w._id) }, status: { $ne: "cancelled" } }, { number: 1, status: 1 }).lean();
      if (dup) throw conflict(`This work is already on ${dup.number ? `invoice ${dup.number}` : "a draft invoice"}. Open that invoice instead of creating a second one.`, "ALREADY_INVOICED", { invoiceId: dup._id });
      customerId = String(wos[0].customerId);
      if (!items) items = wos.flatMap((w) => toInvoiceLines(w.items as unknown as LineLike[], w._id)) as unknown as typeof items;
      if (!items?.length) throw badRequest("None of the work on these work orders is approved for billing.");
      if (!b.charges.length) charges = wos.flatMap((w) => w.charges.map((c) => ({ label: c.label, amount: c.amount, taxRateBp: c.taxRateBp ?? 0 })));
      if (b.discount === undefined) {
        if (wos.length === 1 && wos[0].discount?.type) discount = { type: wos[0].discount.type as "percent" | "amount", value: wos[0].discount.value ?? 0 };
        else {
          const d = wos.reduce((a, w) => a + (w.totals?.docDiscount ?? 0), 0);
          discount = d ? { type: "amount", value: d } : null;
        }
      }
      taxMode ??= wos[0].taxMode as "intra";
      placeOfSupply ??= wos[0].placeOfSupply ?? undefined;
      reverseCharge ??= !!wos[0].reverseCharge;
      serviceLocation ??= wos[0].serviceLocation as typeof serviceLocation;
      title ??= wos.length === 1 ? wos[0].title ?? "" : `${wos.length} jobs`;
      notes ??= wos[0].notes ?? undefined;
      paymentTerms ??= wos[0].paymentTerms ?? undefined;
      workOrderIds.push(...wos.map((w) => w._id));
      for (const w of wos) if (w.quotationId) quotationIds.push(w.quotationId);
      // ...and every other version of those quotations, so no advance is left behind.
      for (const w of wos) {
        if (!w.quotationId) continue;
        const q = await Quotation.findOne({ _id: w.quotationId, companyId }, { rootId: 1 }).lean();
        if (q) for (const x of await quotationFamily(companyId, q)) if (!quotationIds.some((id) => String(id) === String(x._id))) quotationIds.push(x._id);
      }
    } else if (b.quotationId) {
      const q = await Quotation.findOne({ _id: b.quotationId, companyId }).lean();
      if (!q) throw notFound("Quotation");
      if (q.status !== "approved") throw conflict("Only an approved quotation can be invoiced.", "NOT_APPROVED");
      if (q.workOrderId) throw conflict("This quotation has a work order. Invoice the work order, so the actual work is billed.", "HAS_WORK_ORDER", { workOrderId: q.workOrderId });
      const family = (await quotationFamily(companyId, q)).map((x) => x._id);
      const wo = await WorkOrder.findOne({ companyId, quotationId: { $in: family }, status: { $ne: "cancelled" } }, { number: 1 }).lean();
      if (wo) throw conflict(`Work order ${wo.number} exists for another version of this quotation. Invoice the work order, so the actual work is billed.`, "HAS_WORK_ORDER", { workOrderId: wo._id });
      const dup = await BizInvoice.findOne({ companyId, quotationIds: { $in: family }, status: { $ne: "cancelled" } }, { number: 1 }).lean();
      if (dup) throw conflict(`This quotation is already on ${dup.number ? `invoice ${dup.number}` : "a draft invoice"}.`, "ALREADY_INVOICED", { invoiceId: dup._id });
      customerId = String(q.customerId);
      if (!items) items = toInvoiceLines(q.items as unknown as LineLike[]) as unknown as typeof items;
      if (!b.charges.length) charges = q.charges.map((c) => ({ label: c.label, amount: c.amount, taxRateBp: c.taxRateBp ?? 0 }));
      if (b.discount === undefined && q.discount?.type) discount = { type: q.discount.type as "percent" | "amount", value: q.discount.value ?? 0 };
      taxMode ??= q.taxMode as "intra";
      placeOfSupply ??= q.placeOfSupply ?? undefined;
      reverseCharge ??= !!q.reverseCharge;
      serviceLocation ??= q.serviceLocation as typeof serviceLocation;
      title ??= q.title ?? "";
      notes ??= q.notes ?? undefined;
      paymentTerms ??= q.paymentTerms ?? undefined;
      // Every version, so an advance recorded on an earlier version is applied when this invoice is issued.
      quotationIds.push(q._id, ...family.filter((id) => String(id) !== String(q._id)));
    }
    if (!customerId) throw badRequest("Choose the customer.", [{ path: "customerId", message: "Required" }], "VALIDATION");
    if (!items?.length) throw badRequest("Add at least one line.", [{ path: "items", message: "Required" }], "VALIDATION");

    const { snapshot, place } = await customerSnapshot(companyId, customerId);
    const c = buildCommercial({ items, charges, discount, taxMode, placeOfSupply, reverseCharge, roundOff: b.roundOff }, st, place);
    const dueDate = b.dueDate ?? addDays(day, st.defaults?.invoiceDueDays ?? 7);
    if (dueDate < day) throw badRequest("The due date cannot be before the invoice date.", [{ path: "dueDate", message: "Before the invoice date" }], "VALIDATION");
    let inv: BizInvoiceDoc;
    try {
      inv = await BizInvoice.create({
        companyId,
        customerId,
        customer: snapshot,
        serviceLocation: serviceLocation ?? null,
        status: "draft",
        date: day,
        dueDate,
        quotationIds,
        workOrderIds,
        reference: b.reference ?? "",
        title: title ?? "",
        ...c,
        balance: c.totals.grandTotal,
        notes: notes ?? st.defaults?.notes ?? "",
        terms: b.terms ?? st.defaults?.invoiceTerms ?? "",
        paymentTerms: paymentTerms ?? st.defaults?.paymentTerms ?? "",
        requestId: b.requestId ?? null,
        createdBy: req.auth!.userId,
        history: [historyEntry(req, "created", workOrderIds.length ? "From work order" : quotationIds.length ? "From quotation" : "")],
      });
    } catch (e) {
      if ((e as { code?: number }).code === 11000 && b.requestId) {
        const again = await BizInvoice.findOne({ companyId, requestId: b.requestId }).lean();
        if (again) return res.status(200).json({ invoice: again, repeated: true });
      }
      throw e;
    }
    if (workOrderIds.length) await WorkOrder.updateMany({ _id: { $in: workOrderIds } }, { $set: { invoiceId: inv._id } });
    await audit(req, { action: "biz.invoice.create", entity: "BizInvoice", entityId: inv._id, after: { total: inv.totals?.grandTotal, workOrderIds, quotationIds } });
    res.status(201).json({ invoice: inv });
  }),
);

invoices.patch(
  "/:id",
  requirePermission("invoices.manage"),
  validate(editable.extend({ ...commercialInput, reverseCharge: z.boolean().optional() })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const inv = await owned(companyId, req.params.id);
    if (inv.status !== "draft") throw conflict("An issued invoice cannot be edited. Issue a credit note to correct it, or cancel it if nothing has been paid.", "NOT_DRAFT");
    const st = await bizSettings(companyId);
    const { snapshot, place } = await customerSnapshot(companyId, inv.customerId);
    const c = buildCommercial({ ...req.body, reverseCharge: req.body.reverseCharge ?? inv.reverseCharge }, st, place);
    const date = req.body.date ?? inv.date;
    const dueDate = req.body.dueDate ?? inv.dueDate;
    if (dueDate < date) throw badRequest("The due date cannot be before the invoice date.", [{ path: "dueDate", message: "Before the invoice date" }], "VALIDATION");
    const before = { total: inv.totals?.grandTotal };
    // Lines from a work order keep the link to it.
    const woLinks = new Map(inv.items.map((l) => [l.name, l.workOrderId]));
    inv.set({
      ...c,
      items: c.items.map((l) => ({ ...l, workOrderId: woLinks.get(l.name) ?? null })),
      customer: snapshot,
      date,
      dueDate,
      reference: req.body.reference ?? inv.reference,
      title: req.body.title ?? inv.title,
      serviceLocation: req.body.serviceLocation !== undefined ? req.body.serviceLocation : inv.serviceLocation,
      notes: req.body.notes ?? inv.notes,
      terms: req.body.terms ?? inv.terms,
      paymentTerms: req.body.paymentTerms ?? inv.paymentTerms,
      balance: c.totals.grandTotal,
    });
    inv.history.push(historyEntry(req, "edited"));
    await inv.save();
    await audit(req, { action: "biz.invoice.update", entity: "BizInvoice", entityId: inv._id, before, after: { total: inv.totals?.grandTotal } });
    res.json({ invoice: inv });
  }),
);

/** The payments that issuing will apply: advances recorded against this invoice's quotations or work orders. */
function linkedAdvanceFilter(inv: { companyId: unknown; customerId: unknown; quotationIds: unknown[]; workOrderIds: unknown[] }) {
  const links: Record<string, unknown>[] = [];
  if (inv.quotationIds.length) links.push({ quotationId: { $in: inv.quotationIds } });
  if (inv.workOrderIds.length) links.push({ workOrderId: { $in: inv.workOrderIds } });
  return links.length ? { companyId: inv.companyId, customerId: inv.customerId, status: { $in: ["pending", "confirmed"] }, $or: links } : null;
}

/** For a draft: what issuing it would apply, in the same order and amounts, without changing anything. */
async function advancesOnIssue(inv: { _id: Types.ObjectId; companyId: unknown; customerId: unknown; quotationIds: unknown[]; workOrderIds: unknown[]; totals?: { grandTotal?: number | null } | null }) {
  const f = linkedAdvanceFilter(inv);
  if (!f) return [];
  const pays = await BizPayment.find(f).sort({ status: 1, date: 1 });
  let room = (inv.totals?.grandTotal ?? 0) - (await activeAllocated(inv._id));
  const out: { _id: Types.ObjectId; number: string; status: string; date: string; method: string; amount: number }[] = [];
  for (const p of pays) {
    if (room <= 0) break;
    const amt = Math.min(unallocated(p), room);
    if (amt <= 0) continue;
    out.push({ _id: p._id, number: p.number, status: p.status, date: p.date, method: p.method, amount: amt });
    room -= amt;
  }
  return out;
}

/** Advances and on-account money from this customer go against the invoice when it is issued. */
async function applyLinkedAdvances(inv: BizInvoiceDoc, session: ClientSession, userId: Types.ObjectId) {
  const f = linkedAdvanceFilter(inv);
  if (!f) return [] as string[];
  const pays = await BizPayment.find(f).sort({ status: 1, date: 1 }).session(session);
  const applied: string[] = [];
  let room = (inv.totals?.grandTotal ?? 0) - (await activeAllocated(inv._id, session));
  for (const p of pays) {
    if (room <= 0) break;
    const free = unallocated(p);
    if (free <= 0) continue;
    const amt = Math.min(free, room);
    p.allocations.push({ invoiceId: inv._id, invoiceNumber: inv.number ?? "", amount: amt, at: new Date(), by: userId } as never);
    p.history.push({ at: new Date(), action: "allocated", note: `${amt} to ${inv.number}`, byName: "ChefoTrack" } as never);
    await p.save({ session });
    applied.push(p.number);
    room -= amt;
  }
  return applied;
}

/** What pending and confirmed payments already put against an invoice. */
export async function activeAllocated(invoiceId: Types.ObjectId, session?: ClientSession, exceptPaymentId?: Types.ObjectId) {
  const pays = await BizPayment.find({ "allocations.invoiceId": invoiceId, status: { $in: ["pending", "confirmed", "refunded"] }, ...(exceptPaymentId ? { _id: { $ne: exceptPaymentId } } : {}) }, { allocations: 1 })
    .session(session ?? null)
    .lean();
  return pays.reduce((a, p) => a + p.allocations.filter((x) => String(x.invoiceId) === String(invoiceId)).reduce((s, x) => s + x.amount - (x.releasedAmount ?? 0), 0), 0);
}

invoices.post(
  "/:id/issue",
  requirePermission("invoices.issue"),
  validate(z.object({ date: isoDay.optional(), applyAdvances: z.boolean().default(true) })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const st = await bizSettings(companyId);
    const result = await tx(async (session) => {
      const inv = await owned(companyId, req.params.id, session);
      if (inv.status !== "draft") throw conflict(inv.number ? `This invoice is already issued as ${inv.number}.` : "Only a draft can be issued.", "NOT_DRAFT");
      if ((inv.totals?.grandTotal ?? 0) <= 0) throw badRequest("An invoice must be for more than zero.");
      if (st.tax?.regime === "gst" && inv.taxMode !== "none" && !st.gstin) throw conflict("Add your GSTIN under Business settings before issuing a tax invoice, or switch tax to \"Not registered\".", "NO_GSTIN");
      if (req.body.date) {
        inv.date = req.body.date;
        if (inv.dueDate < inv.date) inv.dueDate = addDays(inv.date, st.defaults?.invoiceDueDays ?? 7);
      }
      inv.number = await nextNumber(companyId, "invoice", inv.date, session, st);
      inv.status = "issued";
      inv.issuedAt = new Date();
      inv.issuedBy = req.auth!.userId;
      inv.history.push(historyEntry(req, "issued", inv.number));
      await inv.save({ session });
      await BizPayment.updateMany({ "allocations.invoiceId": inv._id }, { $set: { "allocations.$[a].invoiceNumber": inv.number } }, { arrayFilters: [{ "a.invoiceId": inv._id }], session });
      const applied = req.body.applyAdvances ? await applyLinkedAdvances(inv, session, req.auth!.userId) : [];
      const fresh = await recomputeInvoice(inv._id, session);
      return { invoice: fresh!, applied };
    });
    await audit(req, { action: "biz.invoice.issue", entity: "BizInvoice", entityId: result.invoice._id, after: { number: result.invoice.number, total: result.invoice.totals?.grandTotal, advancesApplied: result.applied } });
    res.json(result);
  }),
);

invoices.post(
  "/:id/cancel",
  requirePermission("invoices.issue"),
  validate(z.object({ reason: z.string().trim().min(3, "Say why the invoice is cancelled").max(1000) })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const inv = await tx(async (session) => {
      const inv = await owned(companyId, req.params.id, session);
      if (inv.status === "cancelled") throw conflict("This invoice is already cancelled.", "BAD_STATUS");
      await recomputeInvoice(inv._id, session);
      const fresh = (await owned(companyId, req.params.id, session))!;
      if ((fresh.amountPaid ?? 0) > 0) throw conflict("Confirmed payments are applied to this invoice. Issue a credit note instead, and refund or re-apply the money.", "HAS_PAYMENTS");
      if ((fresh.creditedAmount ?? 0) > 0) throw conflict("This invoice has credit notes. Issue a further credit note for the rest instead.", "HAS_CREDITS");
      // Pending money put against it goes back to the payment, free to apply elsewhere.
      const pays = await BizPayment.find({ "allocations.invoiceId": fresh._id }).session(session);
      for (const p of pays) {
        for (const a of p.allocations) {
          if (String(a.invoiceId) !== String(fresh._id)) continue;
          const left = a.amount - (a.releasedAmount ?? 0);
          if (left > 0) {
            a.releasedAmount = a.amount;
            a.releasedNote = `Invoice ${fresh.number ?? "draft"} cancelled`;
          }
        }
        await p.save({ session });
      }
      fresh.status = "cancelled";
      fresh.cancelledAt = new Date();
      fresh.cancelReason = req.body.reason;
      fresh.history.push(historyEntry(req, "cancelled", req.body.reason));
      await fresh.save({ session });
      await WorkOrder.updateMany({ invoiceId: fresh._id }, { $set: { invoiceId: null } }, { session });
      return fresh;
    });
    await audit(req, { action: "biz.invoice.cancel", entity: "BizInvoice", entityId: inv._id, meta: { reason: req.body.reason, number: inv.number } });
    res.json({ invoice: inv });
  }),
);

invoices.post(
  "/:id/duplicate",
  requirePermission("invoices.manage"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const src = await owned(companyId, req.params.id);
    const st = await bizSettings(companyId);
    const day = await today(companyId);
    const o = src.toObject();
    const inv = await BizInvoice.create({
      ...o,
      _id: new Types.ObjectId(),
      number: null,
      status: "draft",
      date: day,
      dueDate: addDays(day, st.defaults?.invoiceDueDays ?? 7),
      quotationIds: [],
      workOrderIds: [],
      items: o.items.map((l) => ({ ...l, _id: new Types.ObjectId(), workOrderId: null })),
      amountPaid: 0,
      creditedAmount: 0,
      balance: o.totals?.grandTotal ?? 0,
      issuedAt: null,
      issuedBy: null,
      cancelledAt: null,
      cancelReason: "",
      lastReminderAt: null,
      requestId: null,
      createdBy: req.auth!.userId,
      history: [historyEntry(req, "created", `Copied from ${src.number ?? "a draft"}`)],
      createdAt: undefined,
      updatedAt: undefined,
    });
    await audit(req, { action: "biz.invoice.duplicate", entity: "BizInvoice", entityId: inv._id, meta: { from: src.number } });
    res.status(201).json({ invoice: inv });
  }),
);

invoices.post(
  "/:id/send",
  requirePermission("invoices.manage"),
  validate(z.object({ ...recipientsBody, message: z.string().trim().max(2000).default(""), reminder: z.boolean().default(false) })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const inv = await owned(companyId, req.params.id);
    if (inv.status === "draft" || inv.status === "cancelled") throw conflict("Issue the invoice before sending it.", "NOT_ISSUED");
    const rcpt = resolveRecipients(req.body, inv.customer?.email, "This customer has no e-mail address. Add one, or download the PDF and share it.");
    const st = await bizSettings(companyId);
    const cur = st.currency ?? "INR";
    const company = await Company.findById(companyId, { name: 1 }).lean();
    const { pdf } = await documentPdf(companyId, "invoice", inv._id);
    const f = st.dateFormat ?? "dd/MM/yyyy";
    const day = await today(companyId);
    const overdue = displayStatus(inv, day) === "overdue";
    const subject = req.body.reminder ? `${overdue ? "Overdue" : "Payment reminder"}: invoice ${inv.number} from ${company?.name ?? ""}` : `Invoice ${inv.number} from ${company?.name ?? ""}`;
    const mail = await sendMail(
      rcpt.to,
      subject,
      req.body.reminder ? "Payment reminder" : `Invoice ${inv.number}`,
      `<p>Dear ${esc(inv.customer?.name ?? "Customer")},</p>
       <p>${req.body.message ? esc(req.body.message).replace(/\n/g, "<br>") : req.body.reminder ? `This is a reminder that invoice ${esc(inv.number ?? "")} ${overdue ? "is overdue" : "is due soon"}. The invoice is attached.` : "Please find your invoice attached."}</p>
       ${factTable([
         ["Invoice", esc(inv.number ?? "")],
         ["Invoice total", esc(money(inv.totals?.grandTotal ?? 0, cur))],
         ["Balance due", esc(money(Math.max(0, inv.balance ?? 0), cur))],
         ["Due date", esc(fmtDay(inv.dueDate, f))],
       ])}
       ${st.bank?.upiId ? `<p>Pay by UPI to <b>${esc(st.bank.upiId)}</b>${st.bank.accountNumber ? `, or by bank transfer to A/c ${esc(st.bank.accountNumber)} (IFSC ${esc(st.bank.ifsc ?? "")})` : ""}.</p>` : ""}
       <p>Regards,<br>${esc(company?.name ?? "")}</p>`,
      undefined,
      { cc: rcpt.cc, bcc: rcpt.bcc, attachments: [{ name: `Invoice ${inv.number}.pdf`.replace(/[\\/:*?"<>|]+/g, "-"), content: pdf }] },
    );
    await rememberRecipients(companyId, rcpt, inv.customer?.name ?? "");
    if (req.body.reminder) inv.lastReminderAt = new Date();
    inv.history.push(historyEntry(req, req.body.reminder ? "reminded" : "sent", `E-mailed to ${describeRecipients(rcpt)}`));
    await inv.save();
    await audit(req, { action: req.body.reminder ? "biz.invoice.remind" : "biz.invoice.send", entity: "BizInvoice", entityId: inv._id, meta: { to: rcpt.to, cc: rcpt.cc, bcc: rcpt.bcc, delivered: mail.sent } });
    res.json({ delivered: mail.sent, invoice: inv });
  }),
);


/* ---------------- credit notes ---------------- */

const creditBody = z.object({
  kind: z.enum(["full", "partial"]),
  reason: z.string().trim().min(3, "Say why the credit is given").max(1000),
  date: isoDay.optional(),
  /** Partial credit: amounts before tax, at a tax rate. */
  lines: z.array(z.object({ description: z.string().trim().min(1).max(200), taxable: z.number().int().positive(), taxRateBp: z.number().int().min(0).max(10000).default(0) })).max(50).default([]),
});

invoices.post(
  "/:id/credit-notes",
  requireBizSection("creditNotes"),
  requirePermission("invoices.issue"),
  validate(creditBody),
  ah(async (req, res) => {
    const companyId = cid(req);
    const st = await bizSettings(companyId);
    const b = req.body as z.infer<typeof creditBody>;
    const result = await tx(async (session) => {
      const inv = await owned(companyId, req.params.id, session);
      if (!["issued", "partially_paid", "paid"].includes(inv.status)) throw conflict(inv.status === "credited" ? "This invoice is already fully credited." : "Credit notes are issued against issued invoices only.", "BAD_STATUS");
      const grand = inv.totals?.grandTotal ?? 0;
      const already = (await CreditNote.find({ invoiceId: inv._id }, { amount: 1 }).session(session).lean()).reduce((a, c) => a + c.amount, 0);
      const room = grand - already;
      const mode = inv.taxMode as "intra" | "inter" | "none";
      let lines: { description: string; taxable: number; taxRateBp: number; cgst: number; sgst: number; igst: number; total: number }[];
      if (b.kind === "full") {
        if (already > 0) throw conflict("This invoice already has a credit note. Credit the rest as a partial credit note.", "HAS_CREDITS");
        lines = (inv.totals?.taxBreakup ?? []).map((x) => {
          const t = { rateBp: x.rateBp ?? 0, taxable: x.taxable ?? 0, cgst: x.cgst ?? 0, sgst: x.sgst ?? 0, igst: x.igst ?? 0 };
          return { description: `Full credit, ${t.rateBp / 100}% items`, taxable: t.taxable, taxRateBp: t.rateBp, cgst: t.cgst, sgst: t.sgst, igst: t.igst, total: t.taxable + t.cgst + t.sgst + t.igst };
        });
        if (!lines.length) {
          const net = (inv.totals?.taxable ?? 0) + (inv.totals?.chargesTaxable ?? 0);
          lines = [{ description: "Full credit", taxable: net, taxRateBp: 0, cgst: 0, sgst: 0, igst: 0, total: net }];
        }
        const sum = lines.reduce((a, l) => a + l.total, 0);
        if (sum !== grand) lines.push({ description: "Round off", taxable: grand - sum, taxRateBp: 0, cgst: 0, sgst: 0, igst: 0, total: grand - sum });
      } else {
        if (!b.lines.length) throw badRequest("Add what is being credited.", [{ path: "lines", message: "Required" }], "VALIDATION");
        lines = b.lines.map((l) => {
          const rate = mode === "none" ? 0 : l.taxRateBp;
          const t = taxOn(l.taxable, rate, mode);
          return { description: l.description, taxable: l.taxable, taxRateBp: rate, ...t, total: l.taxable + t.cgst + t.sgst + t.igst };
        });
      }
      const amount = lines.reduce((a, l) => a + l.total, 0);
      if (amount <= 0) throw badRequest("The credit must be more than zero.");
      if (amount > room) throw conflict(`The most that can still be credited on this invoice is ${money(room, st.currency ?? "INR")}.`, "TOO_MUCH");
      const day = b.date ?? (await today(companyId));
      const number = await nextNumber(companyId, "credit_note", day, session, st);
      const [cn] = await CreditNote.create(
        [
          {
            companyId,
            customerId: inv.customerId,
            customer: inv.customer,
            number,
            invoiceId: inv._id,
            invoiceNumber: inv.number,
            date: day,
            kind: amount === grand ? "full" : b.kind,
            reason: b.reason,
            taxMode: mode,
            lines,
            taxable: lines.reduce((a, l) => a + l.taxable, 0),
            tax: lines.reduce((a, l) => a + l.cgst + l.sgst + l.igst, 0),
            amount,
            createdBy: req.auth!.userId,
            createdByName: req.auth!.name,
            history: [historyEntry(req, "issued", b.reason)],
          },
        ],
        { session },
      );
      // If the invoice is now over-covered, the extra money goes back to its payments as customer credit.
      const credited = already + amount;
      let excess = (await activeAllocated(inv._id, session)) + credited - grand;
      const released: string[] = [];
      if (excess > 0) {
        const pays = await BizPayment.find({ "allocations.invoiceId": inv._id, status: { $in: ["pending", "confirmed", "refunded"] } }).sort({ status: -1, date: -1, createdAt: -1 }).session(session);
        for (const p of pays) {
          for (const a of p.allocations) {
            if (excess <= 0) break;
            if (String(a.invoiceId) !== String(inv._id)) continue;
            const left = a.amount - (a.releasedAmount ?? 0);
            if (left <= 0) continue;
            const take = Math.min(left, excess);
            a.releasedAmount = (a.releasedAmount ?? 0) + take;
            a.releasedNote = `Credit note ${number}`;
            excess -= take;
            released.push(`${p.number}: ${take}`);
          }
          p.history.push({ at: new Date(), action: "released", note: `Credit note ${number} on ${inv.number}`, byName: req.auth!.name } as never);
          await p.save({ session });
        }
      }
      inv.history.push(historyEntry(req, "credited", `${number}: ${b.reason}`));
      await inv.save({ session });
      const fresh = await recomputeInvoice(inv._id, session);
      return { creditNote: cn, invoice: fresh, released };
    });
    await audit(req, { action: "biz.creditnote.create", entity: "CreditNote", entityId: result.creditNote._id, after: { number: result.creditNote.number, amount: result.creditNote.amount, invoice: result.invoice?.number, released: result.released } });
    res.status(201).json(result);
  }),
);

/* Credit-note list + PDF (mounted at /business/credit-notes). */
export const creditNotes = Router();
creditNotes.use(requireBusiness("billing"), requireBizSection("creditNotes"));
creditNotes.get(
  "/",
  requirePermission("invoices.view"),
  validate(pageQuery.extend({ q: z.string().trim().max(80).optional(), customerId: objectId.optional(), from: isoDay.optional(), to: isoDay.optional() }), "query"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const q = req.query as unknown as { page: number; limit: number; q?: string; customerId?: string; from?: string; to?: string };
    const filter: Record<string, unknown> = { companyId };
    if (q.customerId) filter.customerId = new Types.ObjectId(q.customerId);
    if (q.from || q.to) filter.date = { ...(q.from ? { $gte: q.from } : {}), ...(q.to ? { $lte: q.to } : {}) };
    if (q.q) {
      const rx = new RegExp(escapeRegex(q.q), "i");
      filter.$or = [{ number: rx }, { invoiceNumber: rx }, { "customer.name": rx }, { reason: rx }];
    }
    const [items, total] = await Promise.all([CreditNote.find(filter, { history: 0 }).sort({ date: -1, createdAt: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).lean(), CreditNote.countDocuments(filter)]);
    res.json(paged(items, q.page, q.limit, total));
  }),
);
creditNotes.get(
  "/:id/pdf",
  requirePermission("invoices.view"),
  ah(async (req, res) => {
    const { pdf, view } = await documentPdf(cid(req), "credit_note", req.params.id, (req.query.templateId as string) || null);
    sendPdf(res, pdf, `Credit note ${view.number}`, req.query.inline === "1");
  }),
);
