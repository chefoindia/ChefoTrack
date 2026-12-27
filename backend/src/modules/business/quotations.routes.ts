import crypto from "node:crypto";
import { Router, type Response } from "express";
import rateLimit from "express-rate-limit";
import { Types } from "mongoose";
import { z } from "zod";
import { cid, requirePermission } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { describeRecipients, recipientsBody, rememberRecipients, resolveRecipients } from "./recipients";
import { BizPayment, Company, Employee, Quotation, WorkOrder } from "../../models";
import { ah, badRequest, conflict, notFound } from "../../utils/errors";
import { audit } from "../../utils/audit";
import { escapeRegex, pageQuery, paged } from "../../utils/pagination";
import { addDays } from "../../utils/time";
import { env, isTest } from "../../config/env";
import { button, esc, factTable, sendMail } from "../../services/mailer";
import {
  quotationFamily,
  bizSettings,
  buildCommercial,
  commercialInput,
  customerSnapshot,
  expireQuotations,
  historyEntry,
  isoDay,
  nextNumber,
  notifyHolders,
  objectId,
  requireBusiness,
  requireBizSection,
  serviceLocationInput,
  today,
  tx,
  unallocated,
} from "./service";
import { money, mulDiv } from "./money";
import { documentPdf, quotationView, safeFilename } from "./pdf/view";

export const quotations = Router();
quotations.use(requireBusiness("billing"), requireBizSection("quotations"));

const advanceInput = z.object({ type: z.enum(["none", "fixed", "percent"]), value: z.number().int().min(0) }).refine((a) => a.type !== "percent" || a.value <= 10000, { message: "Advance cannot be more than 100%." });

const body = z.object({
  customerId: objectId,
  date: isoDay.optional(),
  validUntil: isoDay.optional(),
  serviceLocation: serviceLocationInput,
  reference: z.string().trim().max(120).default(""),
  title: z.string().trim().max(200).default(""),
  assignedEmployeeId: objectId.nullish(),
  advance: advanceInput.optional(),
  ...commercialInput,
});
type Body = z.infer<typeof body>;

function advanceAmount(a: { type: string; value: number } | undefined, grand: number) {
  if (!a || a.type === "none") return 0;
  return a.type === "percent" ? mulDiv(grand, a.value, 10000) : Math.min(a.value, grand);
}

/** Everything about a quotation that is worked out from what was typed. */
async function compose(companyId: Types.ObjectId, b: Body) {
  const st = await bizSettings(companyId);
  const day = b.date ?? (await today(companyId));
  const validUntil = b.validUntil ?? addDays(day, st.defaults?.quotationValidityDays ?? 15);
  if (validUntil < day) throw badRequest("\"Valid until\" cannot be before the quotation date.", [{ path: "validUntil", message: "Before the quotation date" }], "VALIDATION");
  const { snapshot, place } = await customerSnapshot(companyId, b.customerId);
  if (b.assignedEmployeeId && !(await Employee.exists({ _id: b.assignedEmployeeId, companyId, deletedAt: null }))) throw badRequest("That employee is not in your company.");
  const c = buildCommercial(b, st, place);
  const adv = b.advance ?? { type: st.defaults?.advanceType ?? "none", value: st.defaults?.advanceValue ?? 0 };
  return {
    st,
    doc: {
      customerId: new Types.ObjectId(b.customerId),
      customer: snapshot,
      serviceLocation: b.serviceLocation && (b.serviceLocation.line || b.serviceLocation.city || b.serviceLocation.label) ? b.serviceLocation : null,
      date: day,
      validUntil,
      reference: b.reference,
      title: b.title,
      assignedEmployeeId: b.assignedEmployeeId ? new Types.ObjectId(b.assignedEmployeeId) : null,
      ...c,
      advance: { ...adv, amount: advanceAmount(adv, c.totals.grandTotal) },
      notes: b.notes ?? st.defaults?.notes ?? "",
      terms: b.terms ?? st.defaults?.quotationTerms ?? "",
      paymentTerms: b.paymentTerms ?? st.defaults?.paymentTerms ?? "",
    },
  };
}

const getOwned = async (companyId: Types.ObjectId, id: string) => {
  const q = await Quotation.findOne({ _id: id, companyId });
  if (!q) throw notFound("Quotation");
  return q;
};

const portalUrl = () => env.OWNER_PORTAL_URL.replace(/\/$/, "");
const shareUrl = (token: string) => `${portalUrl()}/q/${token}`;
const newToken = () => crypto.randomBytes(24).toString("base64url");

export function sendPdf(res: Response, pdf: Buffer, filename: string, inline: boolean) {
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `${inline ? "inline" : "attachment"}; filename="${safeFilename(filename)}.pdf"`);
  res.setHeader("Cache-Control", "private, no-store");
  res.send(pdf);
}

/* ---------------- list / read ---------------- */

quotations.get(
  "/",
  requirePermission("quotations.view"),
  validate(
    pageQuery.extend({
      q: z.string().trim().max(80).optional(),
      status: z.string().optional(),
      customerId: objectId.optional(),
      from: isoDay.optional(),
      to: isoDay.optional(),
      all: z.coerce.boolean().optional(),
    }),
    "query",
  ),
  ah(async (req, res) => {
    const companyId = cid(req);
    await expireQuotations(companyId, await today(companyId));
    const q = req.query as unknown as { page: number; limit: number; q?: string; status?: string; customerId?: string; from?: string; to?: string; all?: boolean };
    const filter: Record<string, unknown> = { companyId };
    if (!q.all) filter.isLatest = true;
    if (q.status) filter.status = { $in: q.status.split(",") };
    if (q.customerId) filter.customerId = new Types.ObjectId(q.customerId);
    if (q.from || q.to) filter.date = { ...(q.from ? { $gte: q.from } : {}), ...(q.to ? { $lte: q.to } : {}) };
    if (q.q) {
      const rx = new RegExp(escapeRegex(q.q), "i");
      filter.$or = [{ number: rx }, { "customer.name": rx }, { title: rx }, { reference: rx }];
    }
    const [items, total, counts] = await Promise.all([
      Quotation.find(filter, { items: 0, charges: 0, history: 0, terms: 0 }).sort({ date: -1, createdAt: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).lean(),
      Quotation.countDocuments(filter),
      Quotation.aggregate([{ $match: { companyId, isLatest: true } }, { $group: { _id: "$status", n: { $sum: 1 }, value: { $sum: "$totals.grandTotal" } } }]),
    ]);
    res.json({ ...paged(items, q.page, q.limit, total), counts: Object.fromEntries(counts.map((c) => [c._id, { n: c.n, value: c.value }])) });
  }),
);

quotations.get(
  "/:id",
  requirePermission("quotations.view"),
  ah(async (req, res) => {
    const companyId = cid(req);
    await expireQuotations(companyId, await today(companyId));
    const q = await Quotation.findOne({ _id: req.params.id, companyId }).populate("assignedEmployeeId", "name code").lean();
    if (!q) throw notFound("Quotation");
    const root = q.rootId ?? q._id;
    const familyIds = (await quotationFamily(companyId, q)).map((x) => x._id);
    const [revisions, advances, workOrder] = await Promise.all([
      Quotation.find({ companyId, $or: [{ _id: root }, { rootId: root }] }, { number: 1, revision: 1, status: 1, date: 1, "totals.grandTotal": 1, changeNote: 1, createdAt: 1, isLatest: 1 }).sort({ revision: 1 }).lean(),
      BizPayment.find({ companyId, quotationId: { $in: familyIds } }).sort({ date: 1 }).lean(),
      WorkOrder.findOne({ companyId, quotationId: { $in: familyIds }, status: { $ne: "cancelled" } }, { number: 1, status: 1, quotationNumber: 1 }).lean(),
    ]);
    res.json({
      quotation: q,
      revisions,
      advances: advances.map((p) => ({ ...p, unallocated: unallocated(p) })),
      workOrder,
      shareUrl: q.shareToken ? shareUrl(q.shareToken) : null,
    });
  }),
);

quotations.get(
  "/:id/pdf",
  requirePermission("quotations.view"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const { pdf, view } = await documentPdf(companyId, "quotation", req.params.id, (req.query.templateId as string) || null);
    sendPdf(res, pdf, `Quotation ${view.number} - ${view.billTo?.name ?? ""}`, req.query.inline === "1");
  }),
);

/* ---------------- create / edit ---------------- */

quotations.post(
  "/",
  requirePermission("quotations.manage"),
  validate(body),
  ah(async (req, res) => {
    const companyId = cid(req);
    const { st, doc } = await compose(companyId, req.body);
    const q = await tx(async (session) => {
      const number = await nextNumber(companyId, "quotation", doc.date, session, st);
      const [created] = await Quotation.create([{ ...doc, companyId, number, baseNumber: number, revision: 1, status: "draft", createdBy: req.auth!.userId, history: [historyEntry(req, "created")] }], { session });
      return created;
    });
    await bumpCatalog(companyId, req.body.items);
    await audit(req, { action: "biz.quotation.create", entity: "Quotation", entityId: q._id, after: { number: q.number, total: q.totals?.grandTotal } });
    res.status(201).json({ quotation: q });
  }),
);

quotations.patch(
  "/:id",
  requirePermission("quotations.manage"),
  validate(body),
  ah(async (req, res) => {
    const companyId = cid(req);
    const q = await getOwned(companyId, req.params.id);
    if (q.status !== "draft") throw conflict("Only a draft can be edited. To change a quotation you have sent, create a revised quotation: the version you sent is kept as it was.", "NOT_DRAFT");
    const { doc } = await compose(companyId, req.body);
    const before = { total: q.totals?.grandTotal };
    q.set(doc);
    q.history.push(historyEntry(req, "edited"));
    await q.save();
    await bumpCatalog(companyId, req.body.items);
    await audit(req, { action: "biz.quotation.update", entity: "Quotation", entityId: q._id, before, after: { total: q.totals?.grandTotal } });
    res.json({ quotation: q });
  }),
);

async function bumpCatalog(companyId: Types.ObjectId, items: { catalogItemId?: string | null }[]) {
  const ids = items.map((i) => i.catalogItemId).filter(Boolean) as string[];
  if (!ids.length) return;
  const { ServiceItem } = await import("../../models");
  await ServiceItem.updateMany({ companyId, _id: { $in: ids } }, { $inc: { usedCount: 1 } }).catch(() => undefined);
}

/** A new quotation (new number) with the same content, for the same or another customer. */
quotations.post(
  "/:id/duplicate",
  requirePermission("quotations.manage"),
  validate(z.object({ customerId: objectId.optional() })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const src = await getOwned(companyId, req.params.id);
    const o = src.toObject();
    const st = await bizSettings(companyId);
    const day = await today(companyId);
    const b: Body = {
      customerId: req.body.customerId ?? String(o.customerId),
      date: day,
      validUntil: addDays(day, st.defaults?.quotationValidityDays ?? 15),
      serviceLocation: req.body.customerId ? null : (o.serviceLocation as Body["serviceLocation"]),
      reference: "",
      title: o.title ?? "",
      assignedEmployeeId: o.assignedEmployeeId ? String(o.assignedEmployeeId) : null,
      advance: { type: (o.advance?.type ?? "none") as "none", value: o.advance?.value ?? 0 },
      items: o.items.map((l) => ({ ...l, catalogItemId: l.catalogItemId ? String(l.catalogItemId) : null, discountType: (l.discountType ?? null) as "percent" | null, actualQuantity: null })) as Body["items"],
      charges: o.charges.map((c) => ({ label: c.label, amount: c.amount, taxRateBp: c.taxRateBp ?? 0 })),
      discount: o.discount?.type ? { type: o.discount.type as "percent" | "amount", value: o.discount.value ?? 0 } : null,
      taxMode: req.body.customerId ? undefined : (o.taxMode as Body["taxMode"]),
      reverseCharge: !!o.reverseCharge,
      roundOff: o.roundOff ?? undefined,
      notes: o.notes,
      terms: o.terms,
      paymentTerms: o.paymentTerms,
    };
    const { doc } = await compose(companyId, b);
    const q = await tx(async (session) => {
      const number = await nextNumber(companyId, "quotation", doc.date, session, st);
      const [created] = await Quotation.create([{ ...doc, companyId, number, baseNumber: number, revision: 1, status: "draft", createdBy: req.auth!.userId, history: [historyEntry(req, "created", `Copied from ${src.number}`)] }], { session });
      return created;
    });
    await audit(req, { action: "biz.quotation.duplicate", entity: "Quotation", entityId: q._id, meta: { from: src.number } });
    res.status(201).json({ quotation: q });
  }),
);

/**
 * A revised quotation: a new version with its own number (QUO-2026-0001-R2). The earlier version is
 * kept exactly as it was, and marked as revised (an approved one stays approved, with its approval).
 */
quotations.post(
  "/:id/revise",
  requirePermission("quotations.manage"),
  validate(z.object({ changeNote: z.string().trim().min(3, "Say briefly what changes, e.g. \"Added 2 extra switch points after inspection\"").max(500) }).merge(body.partial())),
  ah(async (req, res) => {
    const companyId = cid(req);
    const src = await getOwned(companyId, req.params.id);
    if (!src.isLatest) throw conflict("A newer revision of this quotation exists. Revise the latest one.", "NOT_LATEST");
    if (src.status === "draft") throw conflict("This is still a draft: just edit it.", "IS_DRAFT");
    if (src.status === "cancelled") throw conflict("A cancelled quotation cannot be revised. Duplicate it instead.", "CANCELLED");
    const o = src.toObject();
    const merged: Body = {
      customerId: String(o.customerId),
      date: req.body.date ?? (await today(companyId)),
      validUntil: req.body.validUntil,
      serviceLocation: req.body.serviceLocation !== undefined ? req.body.serviceLocation : (o.serviceLocation as Body["serviceLocation"]),
      reference: req.body.reference ?? o.reference ?? "",
      title: req.body.title ?? o.title ?? "",
      assignedEmployeeId: req.body.assignedEmployeeId !== undefined ? req.body.assignedEmployeeId : o.assignedEmployeeId ? String(o.assignedEmployeeId) : null,
      advance: req.body.advance ?? { type: (o.advance?.type ?? "none") as "none", value: o.advance?.value ?? 0 },
      items: req.body.items ?? (o.items.map((l) => ({ ...l, catalogItemId: l.catalogItemId ? String(l.catalogItemId) : null, discountType: l.discountType ?? null, actualQuantity: null })) as Body["items"]),
      charges: req.body.charges ?? o.charges.map((c) => ({ label: c.label, amount: c.amount, taxRateBp: c.taxRateBp ?? 0 })),
      discount: req.body.discount !== undefined ? req.body.discount : o.discount?.type ? { type: o.discount.type as "percent", value: o.discount.value ?? 0 } : null,
      taxMode: req.body.taxMode ?? (o.taxMode as Body["taxMode"]),
      placeOfSupply: req.body.placeOfSupply ?? o.placeOfSupply ?? undefined,
      reverseCharge: req.body.reverseCharge ?? !!o.reverseCharge,
      roundOff: req.body.roundOff ?? o.roundOff ?? undefined,
      notes: req.body.notes ?? o.notes,
      terms: req.body.terms ?? o.terms,
      paymentTerms: req.body.paymentTerms ?? o.paymentTerms,
    };
    const { doc } = await compose(companyId, merged);
    const root = src.rootId ?? src._id;
    const revision = src.revision + 1;
    const q = await tx(async (session) => {
      const [created] = await Quotation.create(
        [
          {
            ...doc,
            companyId,
            number: `${src.baseNumber}-R${revision}`,
            baseNumber: src.baseNumber,
            revision,
            rootId: root,
            previousId: src._id,
            changeNote: req.body.changeNote,
            status: "draft",
            createdBy: req.auth!.userId,
            history: [historyEntry(req, "created", `Revision ${revision} of ${src.number}: ${req.body.changeNote}`)],
          },
        ],
        { session },
      );
      const keep = ["approved", "rejected"].includes(src.status);
      await Quotation.updateOne(
        { _id: src._id },
        {
          $set: { isLatest: false, supersededById: created._id, ...(keep ? {} : { status: "revised" }) },
          $push: { history: historyEntry(req, "revised", `Replaced by ${created.number}`) },
        },
        { session },
      );
      return created;
    });
    await audit(req, { action: "biz.quotation.revise", entity: "Quotation", entityId: q._id, meta: { from: src.number, to: q.number, note: req.body.changeNote } });
    res.status(201).json({ quotation: q });
  }),
);

/* ---------------- sending ---------------- */

quotations.post(
  "/:id/share-link",
  requirePermission("quotations.manage"),
  validate(z.object({ rotate: z.boolean().default(false) })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const q = await getOwned(companyId, req.params.id);
    if (q.status === "draft") throw conflict("Send the quotation (or mark it as sent) before sharing its link, so the customer sees the final version.", "IS_DRAFT");
    if (!q.shareToken || req.body.rotate) {
      q.shareToken = newToken();
      q.history.push(historyEntry(req, req.body.rotate ? "link_replaced" : "link_created"));
      await q.save();
    }
    res.json({ url: shareUrl(q.shareToken!) });
  }),
);

quotations.post(
  "/:id/send",
  requirePermission("quotations.manage"),
  validate(z.object({ ...recipientsBody, message: z.string().trim().max(2000).default("") })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const q = await getOwned(companyId, req.params.id);
    if (!["draft", "sent", "viewed"].includes(q.status)) throw conflict(`This quotation is ${q.status}; it cannot be sent. Create a revision to send new terms.`, "BAD_STATUS");
    if (!q.isLatest) throw conflict("A newer revision exists. Send that one.", "NOT_LATEST");
    const rcpt = resolveRecipients(req.body, q.customer?.email, "This customer has no e-mail address. Add one, or share the link on WhatsApp and use \"Mark as sent\".");
    if (!q.shareToken) q.shareToken = newToken();
    if (q.status === "draft") q.status = "sent";
    q.sentAt = new Date();
    q.sentTo = rcpt.to.join(", ");
    q.history.push(historyEntry(req, "sent", `E-mailed to ${describeRecipients(rcpt)}`));
    await q.save();
    const company = await Company.findById(companyId, { name: 1 }).lean();
    const { pdf, view } = await documentPdf(companyId, "quotation", q._id);
    const st = await bizSettings(companyId);
    const mail = await sendMail(
      rcpt.to,
      `Quotation ${q.number} from ${company?.name ?? ""}`,
      `Quotation ${q.number}`,
      `<p>Dear ${esc(q.customer?.name ?? "Customer")},</p>
       ${req.body.message ? `<p>${esc(req.body.message).replace(/\n/g, "<br>")}</p>` : `<p>Please find our quotation attached. You can also view it and accept it online.</p>`}
       ${factTable([
         ["Quotation", esc(q.number)],
         ["Amount", esc(money(q.totals?.grandTotal ?? 0, st.currency ?? "INR"))],
         ["Valid until", esc(view.meta.find((m) => m.key === "validUntil")?.value ?? q.validUntil)],
       ])}
       ${button(shareUrl(q.shareToken), "View and accept the quotation")}
       <p>Regards,<br>${esc(company?.name ?? "")}</p>`,
      undefined,
      { cc: rcpt.cc, bcc: rcpt.bcc, attachments: [{ name: `${safeFilename(`Quotation ${q.number}`)}.pdf`, content: pdf }] },
    );
    await rememberRecipients(companyId, rcpt, q.customer?.name ?? "");
    await audit(req, { action: "biz.quotation.send", entity: "Quotation", entityId: q._id, meta: { to: rcpt.to, cc: rcpt.cc, bcc: rcpt.bcc, delivered: mail.sent } });
    res.json({ quotation: q, delivered: mail.sent, shareUrl: shareUrl(q.shareToken) });
  }),
);

/** Shared some other way (WhatsApp, printed, handed over). */
quotations.post(
  "/:id/mark-sent",
  requirePermission("quotations.manage"),
  validate(z.object({ via: z.string().trim().max(60).default("") })),
  ah(async (req, res) => {
    const q = await getOwned(cid(req), req.params.id);
    if (q.status !== "draft") throw conflict("Only a draft can be marked as sent.", "BAD_STATUS");
    q.status = "sent";
    q.sentAt = new Date();
    q.history.push(historyEntry(req, "sent", req.body.via ? `Shared via ${req.body.via}` : "Marked as sent"));
    await q.save();
    await audit(req, { action: "biz.quotation.mark_sent", entity: "Quotation", entityId: q._id });
    res.json({ quotation: q });
  }),
);

/* ---------------- the customer's answer ---------------- */

const approvalInput = z.object({
  method: z.enum(["signed_document", "email", "whatsapp", "verbal", "in_person", "other"]),
  approverName: z.string().trim().min(2, "Who approved it?").max(120),
  note: z.string().trim().max(1000).default(""),
  at: z.coerce.date().optional(),
  attachmentUrl: z.string().url().nullish(),
});
export type ApprovalInput = z.infer<typeof approvalInput>;
export { approvalInput };

quotations.post(
  "/:id/approve",
  requirePermission("quotations.approve"),
  validate(approvalInput.extend({ acceptExpired: z.boolean().default(false) })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const q = await getOwned(companyId, req.params.id);
    if (!q.isLatest) throw conflict("A newer revision of this quotation exists. Record the approval on that one.", "NOT_LATEST");
    if (!["draft", "sent", "viewed", "expired"].includes(q.status)) throw conflict(`This quotation is already ${q.status}.`, "BAD_STATUS");
    if (q.status === "expired" && !req.body.acceptExpired) throw conflict("This quotation has expired. Confirm that the customer accepted these prices anyway, or create a revision with new dates.", "EXPIRED");
    if (["verbal", "whatsapp", "other"].includes(req.body.method) && req.body.note.length < 3) throw badRequest("For a verbal, WhatsApp or other approval, add a short note: when and how the customer agreed.", [{ path: "note", message: "Add a note" }], "VALIDATION");
    q.status = "approved";
    q.approval = { at: req.body.at ?? new Date(), method: req.body.method, approverName: req.body.approverName, note: req.body.note, attachmentUrl: req.body.attachmentUrl ?? null, recordedBy: req.auth!.userId, recordedByName: req.auth!.name };
    q.history.push(historyEntry(req, "approved", `${req.body.approverName} (${req.body.method.replace(/_/g, " ")})${req.body.note ? `: ${req.body.note}` : ""}`));
    await q.save();
    await audit(req, { action: "biz.quotation.approve", entity: "Quotation", entityId: q._id, after: q.approval });
    res.json({ quotation: q });
  }),
);

quotations.post(
  "/:id/reject",
  // Recording the customer's "no" is the other half of recording their "yes": same permission as /approve.
  requirePermission("quotations.approve"),
  validate(z.object({ reason: z.string().trim().max(1000).default("") })),
  ah(async (req, res) => {
    const q = await getOwned(cid(req), req.params.id);
    if (!["draft", "sent", "viewed", "expired"].includes(q.status)) throw conflict(`This quotation is ${q.status}.`, "BAD_STATUS");
    q.status = "rejected";
    q.rejection = { at: new Date(), reason: req.body.reason, by: req.auth!.name };
    q.history.push(historyEntry(req, "rejected", req.body.reason));
    await q.save();
    await audit(req, { action: "biz.quotation.reject", entity: "Quotation", entityId: q._id, meta: { reason: req.body.reason } });
    res.json({ quotation: q });
  }),
);

for (const [path, status, from, what] of [
  ["expire", "expired", ["sent", "viewed"], "Only a sent quotation can expire."],
  ["cancel", "cancelled", ["draft", "sent", "viewed", "expired", "rejected"], "An approved quotation cannot be cancelled here: cancel its work order instead."],
] as const) {
  quotations.post(
    `/:id/${path}`,
    requirePermission("quotations.manage"),
    validate(z.object({ reason: z.string().trim().max(500).default("") })),
    ah(async (req, res) => {
      const q = await getOwned(cid(req), req.params.id);
      if (!(from as readonly string[]).includes(q.status)) throw conflict(what, "BAD_STATUS");
      q.status = status;
      q.history.push(historyEntry(req, status, req.body.reason));
      await q.save();
      await audit(req, { action: `biz.quotation.${path}`, entity: "Quotation", entityId: q._id, meta: { reason: req.body.reason } });
      res.json({ quotation: q });
    }),
  );
}

/* ---------------- approved → work order ---------------- */

quotations.post(
  "/:id/convert",
  requireBizSection("workOrders"),
  requirePermission("workorders.manage"),
  validate(z.object({ scheduledDate: isoDay.nullish(), assignedEmployeeIds: z.array(objectId).max(50).default([]), description: z.string().trim().max(4000).default("") })),
  ah(async (req, res) => {
    const companyId = cid(req);
    const st = await bizSettings(companyId);
    const day = await today(companyId);
    if (req.body.assignedEmployeeIds.length) {
      const n = await Employee.countDocuments({ _id: { $in: req.body.assignedEmployeeIds }, companyId, deletedAt: null });
      if (n !== req.body.assignedEmployeeIds.length) throw badRequest("One of the employees is not in your company.");
    }
    const wo = await tx(async (session) => {
      const q = await Quotation.findOne({ _id: req.params.id, companyId }).session(session);
      if (!q) throw notFound("Quotation");
      if (q.status !== "approved") throw conflict("Only an approved quotation becomes a work order. Record the customer's approval first.", "NOT_APPROVED");
      if (q.workOrderId) throw conflict("A work order already exists for this quotation.", "ALREADY_CONVERTED", { workOrderId: q.workOrderId });
      // A revised approved quotation keeps its approval, so check every version: one job, one work order.
      const family = await quotationFamily(companyId, q, session);
      const existing = await WorkOrder.findOne({ companyId, quotationId: { $in: family.map((x) => x._id) }, status: { $ne: "cancelled" } }, { number: 1 }).session(session).lean();
      if (existing) throw conflict(`Work order ${existing.number} already exists for another version of this quotation. One job has one work order.`, "ALREADY_CONVERTED", { workOrderId: existing._id });
      const number = await nextNumber(companyId, "work_order", day, session, st);
      const o = q.toObject();
      const [w] = await WorkOrder.create(
        [
          {
            companyId,
            customerId: o.customerId,
            customer: o.customer,
            serviceLocation: o.serviceLocation,
            number,
            quotationId: q._id,
            quotationNumber: q.number,
            title: o.title,
            description: req.body.description || o.title || "",
            status: req.body.scheduledDate ? "scheduled" : "pending",
            scheduledDate: req.body.scheduledDate ?? null,
            assignedEmployeeIds: req.body.assignedEmployeeIds.length ? req.body.assignedEmployeeIds : o.assignedEmployeeId ? [o.assignedEmployeeId] : [],
            items: o.items.map((l) => ({ ...l, _id: new Types.ObjectId(), source: "quotation", approvalStatus: "approved", actualQuantity: null })),
            charges: o.charges.map((c) => ({ ...c, _id: new Types.ObjectId() })),
            discount: o.discount,
            taxMode: o.taxMode,
            placeOfSupply: o.placeOfSupply,
            reverseCharge: o.reverseCharge,
            roundOff: o.roundOff,
            totals: o.totals,
            quotedTotal: o.totals?.grandTotal ?? 0,
            notes: o.notes,
            terms: o.terms,
            paymentTerms: o.paymentTerms,
            createdBy: req.auth!.userId,
            history: [historyEntry(req, "created", `From quotation ${q.number}`)],
          },
        ],
        { session },
      );
      q.workOrderId = w._id;
      q.history.push(historyEntry(req, "converted", `Work order ${number}`));
      await q.save({ session });
      // Advances taken against any version of the quotation follow the job.
      await BizPayment.updateMany({ companyId, quotationId: { $in: family.map((x) => x._id) }, workOrderId: null }, { $set: { workOrderId: w._id } }, { session });
      return w;
    });
    await audit(req, { action: "biz.workorder.create", entity: "WorkOrder", entityId: wo._id, meta: { quotationId: req.params.id } });
    res.status(201).json({ workOrder: wo });
  }),
);

/* ---------------- public link (no sign-in) ---------------- */

export const publicQuotations = Router();
const publicLimit = rateLimit({ windowMs: 15 * 60_000, limit: isTest ? 10_000 : 120, standardHeaders: true, legacyHeaders: false });
publicQuotations.use(publicLimit);

const byToken = async (token: string) => {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) throw notFound("Quotation");
  const q = await Quotation.findOne({ shareToken: token });
  if (!q) throw notFound("Quotation");
  return q;
};

publicQuotations.get(
  "/:token",
  ah(async (req, res) => {
    const q = await byToken(req.params.token);
    const day = await today(q.companyId);
    await expireQuotations(q.companyId, day);
    const fresh = (await Quotation.findById(q._id))!;
    if (fresh.status === "sent") {
      fresh.status = "viewed";
      fresh.viewedAt = new Date();
      fresh.history.push({ at: new Date(), action: "viewed", byName: fresh.customer?.name ?? "Customer", note: "Opened the quotation link." } as never);
      await fresh.save();
      notifyHolders(fresh.companyId, "quotations.view", "biz.quotation.viewed", `${fresh.customer?.name ?? "Customer"} opened quotation ${fresh.number}`, "", { quotationId: String(fresh._id) }).catch(() => undefined);
    }
    const view = await quotationView(fresh.companyId, fresh._id);
    const newer = fresh.supersededById ? await Quotation.findById(fresh.supersededById, { shareToken: 1, number: 1, status: 1 }).lean() : null;
    res.json({
      company: { name: view.company.name, phone: view.company.phone, email: view.company.email, logoUrl: view.company.logoUrl },
      quotation: {
        number: fresh.number,
        status: fresh.status,
        date: fresh.date,
        validUntil: fresh.validUntil,
        title: fresh.title,
        customerName: fresh.customer?.name,
        items: view.items.map((i) => ({ name: i.name, description: i.description, quantity: i.quantity, unit: i.unit, rate: i.rate, total: i.total })),
        totals: view.totals,
        advance: view.paymentSummary,
        terms: fresh.terms,
        paymentTerms: fresh.paymentTerms,
        approval: fresh.approval ? { at: fresh.approval.at, approverName: fresh.approval.approverName } : null,
        canRespond: ["sent", "viewed"].includes(fresh.status) && fresh.isLatest,
      },
      newer: newer && newer.shareToken && newer.status !== "draft" ? { number: newer.number, url: shareUrl(newer.shareToken) } : null,
    });
  }),
);

publicQuotations.get(
  "/:token/pdf",
  ah(async (req, res) => {
    const q = await byToken(req.params.token);
    const { pdf } = await documentPdf(q.companyId, "quotation", q._id);
    sendPdf(res, pdf, `Quotation ${q.number}`, req.query.download !== "1");
  }),
);

publicQuotations.post(
  "/:token/respond",
  validate(z.object({ decision: z.enum(["approve", "reject"]), name: z.string().trim().min(2, "Type your name").max(120), note: z.string().trim().max(1000).default("") })),
  ah(async (req, res) => {
    const q = await byToken(req.params.token);
    await expireQuotations(q.companyId, await today(q.companyId));
    const fresh = (await Quotation.findById(q._id))!;
    if (!fresh.isLatest) throw conflict("This quotation has been replaced by a newer version. Please open the latest one.", "NOT_LATEST");
    if (!["sent", "viewed"].includes(fresh.status)) throw conflict(fresh.status === "expired" ? "This quotation has expired. Please ask for a new one." : `This quotation is already ${fresh.status}.`, "BAD_STATUS");
    const who = `${req.body.name} (on the quotation link)`;
    if (req.body.decision === "approve") {
      fresh.status = "approved";
      fresh.approval = { at: new Date(), method: "approval_link", approverName: req.body.name, note: [req.body.note, `IP ${req.ip ?? ""}`].filter(Boolean).join(" · "), attachmentUrl: null, recordedBy: null, recordedByName: "Customer" };
    } else {
      fresh.status = "rejected";
      fresh.rejection = { at: new Date(), reason: req.body.note, by: req.body.name };
    }
    fresh.history.push({ at: new Date(), action: fresh.status, byName: who, note: req.body.note } as never);
    await fresh.save();
    await audit(null, { companyId: fresh.companyId, action: `biz.quotation.${fresh.status}_by_customer`, entity: "Quotation", entityId: fresh._id, meta: { name: req.body.name, ip: req.ip } });
    await notifyHolders(
      fresh.companyId,
      "quotations.view",
      `biz.quotation.${fresh.status}`,
      `${fresh.customer?.name ?? "Customer"} ${fresh.status === "approved" ? "approved" : "declined"} quotation ${fresh.number}`,
      req.body.note ? `${req.body.name}: ${req.body.note}` : `By ${req.body.name}`,
      { quotationId: String(fresh._id) },
    );
    res.json({ status: fresh.status });
  }),
);

