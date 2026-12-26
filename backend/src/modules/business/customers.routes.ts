import { Router } from "express";
import { Types } from "mongoose";
import { z } from "zod";
import { cid, requireAnyPermission, requirePermission } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { BizInvoice, BizPayment, Customer, Quotation, ServiceItem, WorkOrder } from "../../models";
import { ah, conflict, notFound } from "../../utils/errors";
import { audit } from "../../utils/audit";
import { escapeRegex, pageQuery, paged } from "../../utils/pagination";
import { addressInput, assertGstin, bizSettings, displayStatus, objectId, requireBusiness, today, unallocated } from "./service";
import { isValidGstin, stateName } from "./money";

/* Customers (with their service locations) and the reusable service catalogue. */
export const customers = Router();
customers.use(requireBusiness("customers"));

const locationInput = z.object({
  _id: objectId.optional(),
  label: z.string().trim().min(1, "Give the location a name, like \"Head office\" or \"Site 2\"").max(120),
  ...addressInput.innerType().shape,
  contactPerson: z.string().trim().max(120).default(""),
  phone: z.string().trim().max(20).default(""),
  notes: z.string().trim().max(500).default(""),
});

const phone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, ""))
  .refine((v) => !v || /^\+?\d{10,15}$/.test(v), "Enter a 10-digit mobile number");

const customerBody = z.object({
  name: z.string().trim().min(2, "Enter the customer or business name").max(160),
  contactPerson: z.string().trim().max(120).default(""),
  phone: phone.default(""),
  email: z.union([z.literal(""), z.string().trim().toLowerCase().email("Enter a valid e-mail")]).default(""),
  billingAddress: addressInput.default({}),
  locations: z.array(locationInput).max(100).default([]),
  gstin: z.string().trim().toUpperCase().max(15).default(""),
  type: z.enum(["individual", "business", "government", "other"]).default("business"),
  notes: z.string().trim().max(2000).default(""),
  status: z.enum(["active", "inactive"]).default("active"),
});

/** A GSTIN tells the state: fill it in when the address has none. */
function withGstState<T extends { gstin?: string; billingAddress?: { state?: string; stateCode?: string } }>(b: T): T {
  if (b.gstin && isValidGstin(b.gstin) && b.billingAddress && !b.billingAddress.stateCode) {
    b.billingAddress.stateCode = b.gstin.slice(0, 2);
    if (!b.billingAddress.state) b.billingAddress.state = stateName(b.billingAddress.stateCode);
  }
  return b;
}

customers.get(
  "/",
  requireAnyPermission("customers.view", "quotations.view", "invoices.view", "payments.view", "workorders.view"),
  validate(pageQuery.extend({ q: z.string().trim().max(80).optional(), status: z.enum(["active", "inactive", "all"]).default("active"), type: z.string().optional(), withBalance: z.coerce.boolean().optional() }), "query"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const q = req.query as unknown as { page: number; limit: number; q?: string; status: string; type?: string; withBalance?: boolean };
    const filter: Record<string, unknown> = { companyId };
    if (q.status !== "all") filter.status = q.status;
    if (q.type) filter.type = q.type;
    if (q.q) {
      const rx = new RegExp(escapeRegex(q.q), "i");
      filter.$or = [{ name: rx }, { contactPerson: rx }, { phone: rx }, { email: rx }, { gstin: rx }, { "billingAddress.city": rx }];
    }
    const [items, total] = await Promise.all([
      Customer.find(filter).sort({ name: 1 }).skip((q.page - 1) * q.limit).limit(q.limit).lean(),
      Customer.countDocuments(filter),
    ]);
    let out: unknown[] = items;
    if (q.withBalance && items.length) {
      const ids = items.map((c) => c._id);
      const bal = await BizInvoice.aggregate([
        { $match: { companyId, customerId: { $in: ids }, status: { $in: ["issued", "partially_paid"] } } },
        { $group: { _id: "$customerId", outstanding: { $sum: "$balance" }, open: { $sum: 1 } } },
      ]);
      const by = new Map(bal.map((b) => [String(b._id), b]));
      out = items.map((c) => ({ ...c, outstanding: by.get(String(c._id))?.outstanding ?? 0, openInvoices: by.get(String(c._id))?.open ?? 0 }));
    }
    res.json(paged(out, q.page, q.limit, total));
  }),
);

customers.post(
  "/",
  requirePermission("customers.manage"),
  validate(customerBody),
  ah(async (req, res) => {
    const companyId = cid(req);
    assertGstin(req.body.gstin);
    const body = withGstState(req.body);
    // The same mobile number twice is almost always the same customer typed again.
    if (body.phone) {
      const dup = await Customer.findOne({ companyId, phone: body.phone }, { name: 1 }).lean();
      if (dup && req.query.allowDuplicate !== "1") throw conflict(`${dup.name} already has this mobile number. Open that customer, or save anyway if it is a different customer.`, "DUPLICATE_CUSTOMER", { customerId: dup._id, name: dup.name });
    }
    const c = await Customer.create({ ...body, companyId, createdBy: req.auth!.userId });
    await audit(req, { action: "biz.customer.create", entity: "Customer", entityId: c._id, after: body });
    res.status(201).json({ customer: c });
  }),
);

customers.get(
  "/:id",
  requireAnyPermission("customers.view", "quotations.view", "invoices.view", "payments.view", "workorders.view"),
  ah(async (req, res) => {
    const companyId = cid(req);
    const c = await Customer.findOne({ _id: req.params.id, companyId }).lean();
    if (!c) throw notFound("Customer");
    const day = await today(companyId);
    const [quotations, workOrders, invoices, payments] = await Promise.all([
      Quotation.find({ companyId, customerId: c._id }, { number: 1, status: 1, date: 1, validUntil: 1, "totals.grandTotal": 1, isLatest: 1, revision: 1, title: 1 }).sort({ date: -1, createdAt: -1 }).limit(100).lean(),
      WorkOrder.find({ companyId, customerId: c._id }, { number: 1, status: 1, scheduledDate: 1, "totals.grandTotal": 1, title: 1, createdAt: 1 }).sort({ createdAt: -1 }).limit(100).lean(),
      BizInvoice.find({ companyId, customerId: c._id }, { number: 1, status: 1, date: 1, dueDate: 1, "totals.grandTotal": 1, balance: 1, amountPaid: 1, creditedAmount: 1 }).sort({ date: -1, createdAt: -1 }).limit(200).lean(),
      BizPayment.find({ companyId, customerId: c._id }).sort({ date: -1, createdAt: -1 }).limit(200).lean(),
    ]);
    const live = invoices.filter((i) => !["draft", "cancelled"].includes(i.status));
    const stats = {
      quotations: quotations.length,
      approvedQuotations: quotations.filter((q) => q.status === "approved").length,
      invoiced: live.reduce((a, i) => a + (i.totals?.grandTotal ?? 0), 0),
      credited: live.reduce((a, i) => a + (i.creditedAmount ?? 0), 0),
      received: payments.filter((p) => p.status === "confirmed" || p.status === "refunded").reduce((a, p) => a + p.amount - (p.refundedAmount ?? 0), 0),
      outstanding: live.filter((i) => i.status === "issued" || i.status === "partially_paid").reduce((a, i) => a + Math.max(0, i.balance ?? 0), 0),
      overdue: live.filter((i) => displayStatus(i, day) === "overdue").reduce((a, i) => a + (i.balance ?? 0), 0),
      pendingPayments: payments.filter((p) => p.status === "pending").reduce((a, p) => a + p.amount, 0),
      /** Confirmed money not yet applied to an invoice: an advance, or an overpayment. */
      unappliedCredit: payments.filter((p) => p.status === "confirmed").reduce((a, p) => a + Math.max(0, unallocated(p)), 0),
    };
    res.json({
      customer: c,
      stats: { ...stats, totalBusinessValue: stats.invoiced - stats.credited },
      quotations,
      workOrders,
      invoices: invoices.map((i) => ({ ...i, displayStatus: displayStatus(i, day) })),
      payments,
    });
  }),
);

customers.patch(
  "/:id",
  requirePermission("customers.manage"),
  validate(customerBody.partial()),
  ah(async (req, res) => {
    const companyId = cid(req);
    assertGstin(req.body.gstin);
    const before = await Customer.findOne({ _id: req.params.id, companyId }).lean();
    if (!before) throw notFound("Customer");
    const body = withGstState({ ...req.body, billingAddress: req.body.billingAddress ? { ...before.billingAddress, ...req.body.billingAddress } : undefined });
    if (!body.billingAddress) delete body.billingAddress;
    // Locations keep their ids, so documents that point at one keep working.
    if (body.locations) body.locations = body.locations.map((l: { _id?: string }) => ({ ...l, _id: l._id ? new Types.ObjectId(l._id) : new Types.ObjectId() }));
    const after = await Customer.findOneAndUpdate({ _id: before._id }, { $set: body }, { new: true }).lean();
    await audit(req, { action: "biz.customer.update", entity: "Customer", entityId: before._id, before, after: body });
    res.json({ customer: after });
  }),
);

/* ---------------- service catalogue ---------------- */
export const catalog = Router();
catalog.use(requireBusiness("billing"));

const itemBody = z.object({
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).default(""),
  category: z.string().trim().max(80).default(""),
  unit: z.string().trim().max(20).default("nos"),
  rate: z.number().int().min(0).max(1e13),
  taxRateBp: z.number().int().min(0).max(10000).default(1800),
  hsnSac: z.string().trim().max(12).default(""),
  active: z.boolean().default(true),
});

catalog.get(
  "/",
  requireAnyPermission("quotations.view", "invoices.view", "workorders.view"),
  validate(z.object({ q: z.string().trim().max(80).optional(), all: z.coerce.boolean().optional() }), "query"),
  ah(async (req, res) => {
    const q = req.query as { q?: string; all?: boolean };
    const filter: Record<string, unknown> = { companyId: cid(req) };
    if (!q.all) filter.active = true;
    if (q.q) filter.$or = [{ name: new RegExp(escapeRegex(q.q), "i") }, { category: new RegExp(escapeRegex(q.q), "i") }];
    res.json({ items: await ServiceItem.find(filter).sort({ usedCount: -1, name: 1 }).limit(300).lean() });
  }),
);

catalog.post(
  "/",
  requireAnyPermission("quotations.manage", "invoices.manage", "finance.settings"),
  validate(itemBody),
  ah(async (req, res) => {
    const companyId = cid(req);
    if (!req.body.taxRateBp && req.body.taxRateBp !== 0) req.body.taxRateBp = (await bizSettings(companyId)).tax?.defaultRateBp ?? 1800;
    const item = await ServiceItem.create({ ...req.body, companyId });
    await audit(req, { action: "biz.catalog.create", entity: "ServiceItem", entityId: item._id, after: req.body });
    res.status(201).json({ item });
  }),
);

catalog.patch(
  "/:id",
  requireAnyPermission("quotations.manage", "invoices.manage", "finance.settings"),
  validate(itemBody.partial()),
  ah(async (req, res) => {
    const item = await ServiceItem.findOneAndUpdate({ _id: req.params.id, companyId: cid(req) }, { $set: req.body }, { new: true }).lean();
    if (!item) throw notFound("Service");
    await audit(req, { action: "biz.catalog.update", entity: "ServiceItem", entityId: item._id, after: req.body });
    res.json({ item });
  }),
);
