import { Router } from "express";
import { Types, type ClientSession } from "mongoose";
import { z } from "zod";
import { cid, requirePermission } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { BizInvoice, BizPayment, Quotation, Refund, WorkOrder, type BizPaymentDoc } from "../../models";
import { ah, badRequest, conflict, forbidden, notFound } from "../../utils/errors";
import { audit } from "../../utils/audit";
import { escapeRegex, pageQuery, paged } from "../../utils/pagination";
import { bizSettings, historyEntry, isoDay, nextNumber, notifyHolders, objectId, recomputeInvoice, requireBusiness, requireBizSection, today, tx, unallocated } from "./service";
import { money } from "./money";
import { sendPdf } from "./quotations.routes";
import { documentPdf } from "./pdf/view";
import { activeAllocated } from "./invoices.routes";

/* Money in. Recording a payment is not the same as receiving it: a payment
   recorded as "pending" (a cheque, a UPI screenshot to verify) is not counted
   anywhere until someone with payments.confirm confirms it. A confirmed payment
   gets a receipt number. Nothing is ever deleted: a payment that did not come
   through is marked failed; one that bounced afterwards is reversed; money
   given back is a refund. */
export const payments = Router();
payments.use(requireBusiness("billing"));

const allocationInput = z.object({ invoiceId: objectId, amount: z.number().int().positive() });

const recordBody = z.object({
  requestId: z.string().trim().min(8).max(80).optional(),
  customerId: objectId,
  amount: z.number().int().positive("Enter the amount received").max(1e13),
  date: isoDay.optional(),
  method: z.string().trim().min(1).max(40),
  reference: z.string().trim().max(120).default(""),
  notes: z.string().trim().max(2000).default(""),
  /** confirmed = the money is in the account; pending = to be checked. */
  status: z.enum(["pending", "confirmed"]).default("pending"),
  quotationId: objectId.nullish(),
  workOrderId: objectId.nullish(),
  allocations: z.array(allocationInput).max(50).default([]),
  allowDuplicate: z.boolean().default(false),
});

const owned = async (companyId: Types.ObjectId, id: string, session?: ClientSession) => {
  const p = await BizPayment.findOne({ _id: id, companyId }).session(session ?? null);
  if (!p) throw notFound("Payment");
  return p;
};

/** Puts amounts from a payment against invoices, checking each invoice can take it. */
async function allocate(p: BizPaymentDoc, list: { invoiceId: string; amount: number }[], session: ClientSession, userId: Types.ObjectId, currency: string) {
  if (!list.length) return [] as Types.ObjectId[];
  const total = list.reduce((a, x) => a + x.amount, 0);
  if (total > unallocated(p)) throw badRequest(`You are applying ${money(total, currency)} but only ${money(Math.max(0, unallocated(p)), currency)} of this payment is free.`, [{ path: "allocations", message: "More than the payment" }], "VALIDATION");
  const touched: Types.ObjectId[] = [];
  for (const a of list) {
    const inv = await BizInvoice.findOne({ _id: a.invoiceId, companyId: p.companyId }).session(session);
    if (!inv) throw notFound("Invoice");
    if (String(inv.customerId) !== String(p.customerId)) throw badRequest(`Invoice ${inv.number ?? ""} is for another customer.`);
    if (!["issued", "partially_paid"].includes(inv.status)) throw conflict(inv.status === "draft" ? "Issue the invoice before applying money to it." : `Invoice ${inv.number} is ${inv.status.replace(/_/g, " ")}; nothing more can be applied.`, "BAD_STATUS");
    const room = (inv.totals?.grandTotal ?? 0) - (inv.creditedAmount ?? 0) - (await activeAllocated(inv._id, session, p._id)) - p.allocations.filter((x) => String(x.invoiceId) === String(inv._id)).reduce((s, x) => s + x.amount - (x.releasedAmount ?? 0), 0);
    if (a.amount > room) throw conflict(`Invoice ${inv.number} can take at most ${money(Math.max(0, room), currency)} more (other payments already cover the rest).`, "OVER_ALLOCATED", { invoiceId: inv._id, room });
    p.allocations.push({ invoiceId: inv._id, invoiceNumber: inv.number ?? "", amount: a.amount, at: new Date(), by: userId } as never);
    touched.push(inv._id);
  }
  return touched;
}

/* ---------------- list / read ---------------- */

payments.get(
  "/",
  requirePermission("payments.view"),
  validate(pageQuery.extend({ q: z.string().trim().max(80).optional(), status: z.string().optional(), method: z.string().optional(), kind: z.string().optional(), customerId: objectId.optional(), from: isoDay.optional(), to: isoDay.optional() }), "query"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const q = req.query as unknown as { page: number; limit: number; q?: string; status?: string; method?: string; kind?: string; customerId?: string; from?: string; to?: string };
    const filter: Record<string, unknown> = { companyId };
    if (q.status) filter.status = { $in: q.status.split(",") };
    if (q.method) filter.method = { $in: q.method.split(",") };
    if (q.kind) filter.kind = { $in: q.kind.split(",") };
    if (q.customerId) filter.customerId = new Types.ObjectId(q.customerId);
    if (q.from || q.to) filter.date = { ...(q.from ? { $gte: q.from } : {}), ...(q.to ? { $lte: q.to } : {}) };
    if (q.q) {
      const rx = new RegExp(escapeRegex(q.q), "i");
      filter.$or = [{ number: rx }, { receiptNumber: rx }, { customerName: rx }, { reference: rx }, { "allocations.invoiceNumber": rx }];
    }
    const [items, total, sums] = await Promise.all([
      BizPayment.find(filter, { history: 0 }).sort({ date: -1, createdAt: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).lean(),
      BizPayment.countDocuments(filter),
      BizPayment.aggregate([{ $match: filter }, { $group: { _id: "$status", n: { $sum: 1 }, amount: { $sum: "$amount" }, refunded: { $sum: "$refundedAmount" } } }]),
    ]);
    res.json({
      ...paged(items.map((p) => ({ ...p, unallocated: unallocated(p) })), q.page, q.limit, total),
      summary: Object.fromEntries(sums.map((s) => [s._id, { n: s.n, amount: s.amount, refunded: s.refunded }])),
    });
  }),
);

payments.get(
  "/:id",
  requirePermission("payments.view"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const p = await BizPayment.findOne({ _id: req.params.id, companyId }).lean();
    if (!p) throw notFound("Payment");
    const [refunds, invoices, quotation, workOrder] = await Promise.all([
      Refund.find({ paymentId: p._id }).sort({ date: 1 }).lean(),
      BizInvoice.find({ _id: { $in: p.allocations.map((a) => a.invoiceId) } }, { number: 1, status: 1, balance: 1, "totals.grandTotal": 1, date: 1 }).lean(),
      p.quotationId ? Quotation.findById(p.quotationId, { number: 1 }).lean() : null,
      p.workOrderId ? WorkOrder.findById(p.workOrderId, { number: 1 }).lean() : null,
    ]);
    const openInvoices = await BizInvoice.find({ companyId, customerId: p.customerId, status: { $in: ["issued", "partially_paid"] }, balance: { $gt: 0 } }, { number: 1, date: 1, dueDate: 1, balance: 1, "totals.grandTotal": 1 }).sort({ dueDate: 1 }).lean();
    res.json({ payment: { ...p, unallocated: unallocated(p) }, refunds, invoices, quotation, workOrder, openInvoices });
  }),
);

payments.get(
  "/:id/receipt",
  requirePermission("payments.view"),
  ah(async (req, res) => {
    const { pdf, view } = await documentPdf(cid(req), "receipt", req.params.id, (req.query.templateId as string) || null);
    sendPdf(res, pdf, `Receipt ${view.number}`, req.query.inline === "1");
  }),
);

/* ---------------- record ---------------- */

payments.post(
  "/",
  requirePermission("payments.record"),
  validate(recordBody),
  ah(async (req, res) => {
    const companyId = cid(req);
    const b = req.body as z.infer<typeof recordBody>;
    if (b.requestId) {
      const again = await BizPayment.findOne({ companyId, requestId: b.requestId }).lean();
      if (again) return res.status(200).json({ payment: again, repeated: true });
    }
    if (b.status === "confirmed" && !req.auth!.permissions.has("payments.confirm")) throw forbidden("You can record this payment as pending; someone with the \"Confirm payments\" permission confirms it.", "MISSING_PERMISSION");
    const st = await bizSettings(companyId);
    const cur = st.currency ?? "INR";
    if (!st.paymentMethods?.some((m) => m.key === b.method)) throw badRequest("Choose a payment method from the list.", [{ path: "method", message: "Unknown method" }], "VALIDATION");
    const day = b.date ?? (await today(companyId));
    if (day > (await today(companyId))) throw badRequest("A payment cannot be dated in the future.", [{ path: "date", message: "In the future" }], "VALIDATION");
    const { Customer } = await import("../../models");
    const customer = await Customer.findOne({ _id: b.customerId, companyId }, { name: 1 }).lean();
    if (!customer) throw notFound("Customer");
    if (b.quotationId) {
      const q = await Quotation.findOne({ _id: b.quotationId, companyId, customerId: b.customerId }, { _id: 1 }).lean();
      if (!q) throw badRequest("That quotation is not for this customer.");
    }
    let workOrderId = b.workOrderId ?? null;
    if (b.workOrderId) {
      const w = await WorkOrder.findOne({ _id: b.workOrderId, companyId, customerId: b.customerId }, { _id: 1 }).lean();
      if (!w) throw badRequest("That work order is not for this customer.");
    } else if (b.quotationId) {
      const w = await WorkOrder.findOne({ companyId, quotationId: b.quotationId }, { _id: 1 }).lean();
      workOrderId = w ? String(w._id) : null;
    }
    // The same money entered twice (same reference, same amount) is almost always a mistake.
    if (b.reference && !b.allowDuplicate) {
      const dup = await BizPayment.findOne({ companyId, customerId: b.customerId, amount: b.amount, reference: b.reference, status: { $nin: ["failed", "reversed"] } }, { number: 1 }).lean();
      if (dup) throw conflict(`A payment with this reference and amount is already recorded (${dup.number}). Record it anyway only if it really is a second payment.`, "DUPLICATE_PAYMENT", { paymentId: dup._id });
    }
    const kind = b.allocations.length ? "invoice" : b.quotationId || workOrderId ? "advance" : "on_account";
    const result = await tx(async (session) => {
      const number = await nextNumber(companyId, "payment", day, session, st);
      const p = new BizPayment({
        companyId,
        customerId: b.customerId,
        customerName: customer.name,
        number,
        date: day,
        amount: b.amount,
        method: b.method,
        reference: b.reference,
        notes: b.notes,
        status: b.status,
        kind,
        quotationId: b.quotationId ?? null,
        workOrderId,
        recordedBy: req.auth!.userId,
        recordedByName: req.auth!.name,
        requestId: b.requestId ?? null,
        history: [historyEntry(req, "recorded", b.status === "confirmed" ? "Recorded as received" : "Recorded, to be confirmed")],
      });
      const touched = await allocate(p, b.allocations, session, req.auth!.userId, cur);
      if (b.status === "confirmed") {
        p.receiptNumber = await nextNumber(companyId, "receipt", day, session, st);
        p.confirmedAt = new Date();
        p.confirmedBy = req.auth!.userId;
      }
      await p.save({ session });
      for (const id of touched) await recomputeInvoice(id, session);
      return p;
    }).catch(async (e) => {
      if ((e as { code?: number }).code === 11000 && b.requestId) {
        const again = await BizPayment.findOne({ companyId, requestId: b.requestId });
        if (again) return again;
      }
      throw e;
    });
    await audit(req, { action: "biz.payment.record", entity: "BizPayment", entityId: result._id, after: { number: result.number, amount: result.amount, status: result.status, method: result.method, allocations: b.allocations } });
    if (result.status === "pending") notifyHolders(companyId, "payments.confirm", "biz.payment.pending", `Payment to confirm: ${money(result.amount, cur)} from ${customer.name}`, `${result.number} · ${result.method}${result.reference ? ` · ${result.reference}` : ""}`, { paymentId: String(result._id) }).catch(() => undefined);
    res.status(201).json({ payment: result });
  }),
);

payments.post(
  "/:id/confirm",
  requirePermission("payments.confirm"),
  validate(z.object({ note: z.string().trim().max(500).default(""), reference: z.string().trim().max(120).optional() })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const st = await bizSettings(companyId);
    const p = await tx(async (session) => {
      const p = await owned(companyId, req.params.id, session);
      if (p.status !== "pending") throw conflict(`This payment is already ${p.status}.`, "BAD_STATUS");
      p.status = "confirmed";
      p.receiptNumber = await nextNumber(companyId, "receipt", p.date, session, st);
      p.confirmedAt = new Date();
      p.confirmedBy = req.auth!.userId;
      if (req.body.reference) p.reference = req.body.reference;
      p.history.push(historyEntry(req, "confirmed", req.body.note));
      await p.save({ session });
      for (const a of p.allocations) await recomputeInvoice(a.invoiceId, session);
      return p;
    });
    await audit(req, { action: "biz.payment.confirm", entity: "BizPayment", entityId: p._id, after: { status: "confirmed", receiptNumber: p.receiptNumber } });
    res.json({ payment: p });
  }),
);

/** Releases every remaining allocation of a payment (it failed or bounced). */
function releaseAll(p: BizPaymentDoc, note: string) {
  for (const a of p.allocations) {
    if (a.amount - (a.releasedAmount ?? 0) > 0) {
      a.releasedAmount = a.amount;
      a.releasedNote = note;
    }
  }
}

payments.post(
  "/:id/fail",
  requirePermission("payments.confirm"),
  validate(z.object({ reason: z.string().trim().min(3, "Say what happened, e.g. \"UPI shows failed\"").max(500) })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const p = await tx(async (session) => {
      const p = await owned(companyId, req.params.id, session);
      if (p.status !== "pending") throw conflict(p.status === "confirmed" ? "A confirmed payment cannot be marked failed. Reverse it instead (for example, a bounced cheque)." : `This payment is already ${p.status}.`, "BAD_STATUS");
      p.status = "failed";
      releaseAll(p, "Payment failed");
      p.history.push(historyEntry(req, "failed", req.body.reason));
      await p.save({ session });
      for (const a of p.allocations) await recomputeInvoice(a.invoiceId, session);
      return p;
    });
    await audit(req, { action: "biz.payment.fail", entity: "BizPayment", entityId: p._id, meta: { reason: req.body.reason } });
    res.json({ payment: p });
  }),
);

payments.post(
  "/:id/reverse",
  requirePermission("payments.confirm"),
  validate(z.object({ reason: z.string().trim().min(3, "Say why, e.g. \"Cheque bounced\"").max(500) })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const p = await tx(async (session) => {
      const p = await owned(companyId, req.params.id, session);
      if (p.status !== "confirmed") throw conflict(p.status === "pending" ? "This payment is not confirmed yet: mark it failed instead." : `This payment is ${p.status}.`, "BAD_STATUS");
      if ((p.refundedAmount ?? 0) > 0) throw conflict("Part of this payment was refunded, so it cannot be reversed.", "HAS_REFUNDS");
      p.status = "reversed";
      p.reversal = { at: new Date(), reason: req.body.reason, byName: req.auth!.name };
      releaseAll(p, `Payment reversed: ${req.body.reason}`);
      p.history.push(historyEntry(req, "reversed", req.body.reason));
      await p.save({ session });
      for (const a of p.allocations) await recomputeInvoice(a.invoiceId, session);
      return p;
    });
    await audit(req, { action: "biz.payment.reverse", entity: "BizPayment", entityId: p._id, meta: { reason: req.body.reason } });
    res.json({ payment: p });
  }),
);

payments.post(
  "/:id/allocate",
  requirePermission("payments.record"),
  validate(z.object({ allocations: z.array(allocationInput).min(1).max(50) })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const st = await bizSettings(companyId);
    const p = await tx(async (session) => {
      const p = await owned(companyId, req.params.id, session);
      if (!["pending", "confirmed"].includes(p.status)) throw conflict(`This payment is ${p.status}; it cannot be applied.`, "BAD_STATUS");
      const touched = await allocate(p, req.body.allocations, session, req.auth!.userId, st.currency ?? "INR");
      if (p.kind === "on_account") p.kind = "invoice";
      p.history.push(historyEntry(req, "allocated", req.body.allocations.map((a: { amount: number }) => money(a.amount, st.currency ?? "INR")).join(", ")));
      await p.save({ session });
      for (const id of touched) await recomputeInvoice(id, session);
      return p;
    });
    await audit(req, { action: "biz.payment.allocate", entity: "BizPayment", entityId: p._id, meta: { allocations: req.body.allocations } });
    res.json({ payment: p });
  }),
);

/** Takes money off an invoice and back onto the payment (applied to the wrong invoice). */
payments.post(
  "/:id/unallocate",
  requirePermission("payments.confirm"),
  validate(z.object({ allocationId: objectId, reason: z.string().trim().min(3).max(500) })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const p = await tx(async (session) => {
      const p = await owned(companyId, req.params.id, session);
      const a = p.allocations.find((x) => String(x._id) === req.body.allocationId);
      if (!a) throw notFound("Allocation");
      if (a.amount - (a.releasedAmount ?? 0) <= 0) throw conflict("Nothing is left on this allocation.", "NOTHING_LEFT");
      a.releasedAmount = a.amount;
      a.releasedNote = req.body.reason;
      p.history.push(historyEntry(req, "unallocated", `${a.invoiceNumber}: ${req.body.reason}`));
      await p.save({ session });
      await recomputeInvoice(a.invoiceId, session);
      return p;
    });
    await audit(req, { action: "biz.payment.unallocate", entity: "BizPayment", entityId: p._id, meta: { ...req.body } });
    res.json({ payment: p });
  }),
);

/* ---------------- refunds ---------------- */

payments.post(
  "/:id/refund",
  requireBizSection("creditNotes"),
  requirePermission("refunds.manage"),
  validate(
    z.object({
      amount: z.number().int().positive(),
      date: isoDay.optional(),
      method: z.string().trim().min(1).max(40),
      reference: z.string().trim().max(120).default(""),
      reason: z.string().trim().min(3, "Say why the money is returned").max(1000),
      creditNoteId: objectId.nullish(),
    }),
  ),
  ah(async (req, res) => {
    const companyId = cid(req);
    const st = await bizSettings(companyId);
    const cur = st.currency ?? "INR";
    const r = await tx(async (session) => {
      const p = await owned(companyId, req.params.id, session);
      if (p.status !== "confirmed") throw conflict("Only money that was received and confirmed can be refunded.", "BAD_STATUS");
      const free = unallocated(p);
      if (req.body.amount > free)
        throw conflict(
          free > 0
            ? `Only ${money(free, cur)} of this payment is not applied to an invoice. To refund more, first issue a credit note on the invoice (that frees the money), or take the money off the invoice.`
            : "All of this payment is applied to invoices. Issue a credit note on the invoice first; that frees the money to refund.",
          "NOT_FREE",
          { free },
        );
      const day = req.body.date ?? (await today(companyId));
      const number = await nextNumber(companyId, "refund", day, session, st);
      const [refund] = await Refund.create(
        [
          {
            companyId,
            customerId: p.customerId,
            customerName: p.customerName,
            number,
            paymentId: p._id,
            paymentNumber: p.number,
            creditNoteId: req.body.creditNoteId ?? null,
            invoiceId: null,
            date: day,
            amount: req.body.amount,
            method: req.body.method,
            reference: req.body.reference,
            reason: req.body.reason,
            approvedBy: req.auth!.userId,
            approvedByName: req.auth!.name,
            history: [historyEntry(req, "refunded", req.body.reason)],
          },
        ],
        { session },
      );
      p.refundedAmount = (p.refundedAmount ?? 0) + req.body.amount;
      if (p.refundedAmount >= p.amount) p.status = "refunded";
      p.history.push(historyEntry(req, "refund", `${number}: ${money(req.body.amount, cur)} · ${req.body.reason}`));
      await p.save({ session });
      return refund;
    });
    await audit(req, { action: "biz.refund.create", entity: "Refund", entityId: r._id, after: { number: r.number, amount: r.amount, paymentId: req.params.id, reason: r.reason } });
    res.status(201).json({ refund: r });
  }),
);

export const refunds = Router();
refunds.use(requireBusiness("billing"), requireBizSection("creditNotes"));
refunds.get(
  "/",
  requirePermission("payments.view"),
  validate(pageQuery.extend({ customerId: objectId.optional(), from: isoDay.optional(), to: isoDay.optional(), q: z.string().trim().max(80).optional() }), "query"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const q = req.query as unknown as { page: number; limit: number; customerId?: string; from?: string; to?: string; q?: string };
    const filter: Record<string, unknown> = { companyId };
    if (q.customerId) filter.customerId = new Types.ObjectId(q.customerId);
    if (q.from || q.to) filter.date = { ...(q.from ? { $gte: q.from } : {}), ...(q.to ? { $lte: q.to } : {}) };
    if (q.q) {
      const rx = new RegExp(escapeRegex(q.q), "i");
      filter.$or = [{ number: rx }, { paymentNumber: rx }, { customerName: rx }, { reason: rx }];
    }
    const [items, total] = await Promise.all([Refund.find(filter, { history: 0 }).sort({ date: -1, createdAt: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).lean(), Refund.countDocuments(filter)]);
    res.json(paged(items, q.page, q.limit, total));
  }),
);
