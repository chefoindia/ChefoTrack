import { Schema, model, InferSchemaType, HydratedDocument } from "mongoose";

/* Quotation & Billing — customers, quotations, work orders, invoices, payments,
   credit notes, refunds and the PDF templates of a service business.

   Money is stored as WHOLE PAISE (integers), never as rupees with decimals:
   ₹1,234.50 is 123450. Tax rates are basis points: 18% is 1800. Quantities
   keep up to three decimals. Every total is worked out again on the server
   (modules/business/money.ts); totals sent by a browser are never trusted.

   Collections carry a `biz_` prefix so they never mix with ChefoTrack's own
   subscription invoices and payments (Invoice, Payment). */

const { ObjectId, Mixed } = Schema.Types;
const s = (d = "") => ({ type: String, default: d, trim: true });

/* ---------------- shared parts ---------------- */
export const addressShape = {
  line: s(),
  city: s(),
  state: s(),
  /** GST state code, "21" for Odisha. Decides CGST + SGST or IGST. */
  stateCode: s(),
  pin: s(),
  country: s("India"),
};
const addressSchema = new Schema(addressShape, { _id: false });

const historySchema = new Schema(
  {
    at: { type: Date, default: Date.now },
    action: { type: String, required: true },
    by: { type: ObjectId, ref: "User", default: null },
    byName: s(),
    note: s(),
    meta: { type: Mixed, default: null },
  },
  { _id: false },
);

/** What the customer agreed to, and how it was recorded. */
const approvalSchema = new Schema(
  {
    at: { type: Date, required: true },
    method: { type: String, enum: ["approval_link", "signed_document", "email", "whatsapp", "verbal", "in_person", "other"], required: true },
    approverName: s(),
    note: s(),
    attachmentUrl: { type: String, default: null },
    recordedBy: { type: ObjectId, ref: "User", default: null },
    recordedByName: s(),
  },
  { _id: false },
);

/** The customer as printed on a document. A snapshot, so editing the customer later never changes an issued document. */
const partySchema = new Schema(
  {
    name: s(),
    contactPerson: s(),
    phone: s(),
    email: s(),
    gstin: s(),
    billingAddress: { type: addressSchema, default: () => ({}) },
  },
  { _id: false },
);

const serviceLocationSchema = new Schema({ label: s(), ...addressShape }, { _id: false });

/** One service line. Inputs first, then the figures the server worked out. */
const lineSchema = new Schema({
  catalogItemId: { type: ObjectId, ref: "ServiceItem", default: null },
  name: { type: String, required: true, trim: true },
  description: s(),
  category: s(),
  hsnSac: s(),
  quantity: { type: Number, required: true },
  unit: s("nos"),
  rate: { type: Number, required: true },
  discountType: { type: String, enum: ["percent", "amount", null], default: null },
  /** Basis points for "percent", paise for "amount". */
  discountValue: { type: Number, default: 0 },
  taxRateBp: { type: Number, default: 0 },
  /* computed */
  gross: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  docDiscount: { type: Number, default: 0 },
  taxable: { type: Number, default: 0 },
  cgst: { type: Number, default: 0 },
  sgst: { type: Number, default: 0 },
  igst: { type: Number, default: 0 },
  total: { type: Number, default: 0 },
  /* work orders only */
  /** What was actually done; null = as quoted. */
  actualQuantity: { type: Number, default: null },
  source: { type: String, enum: ["quotation", "additional", "manual"], default: "manual" },
  /** Additional work waits for the customer's approval before it can be billed. */
  approvalStatus: { type: String, enum: ["approved", "pending", "rejected"], default: "approved" },
  approval: { type: approvalSchema, default: null },
  /** Work-order line taken off the job (not done). Kept, struck through, never billed. */
  removed: { type: Boolean, default: false },
  removedNote: s(),
  /** The work-order line an invoice line came from. */
  workOrderId: { type: ObjectId, ref: "WorkOrder", default: null },
});

const chargeSchema = new Schema({
  label: { type: String, required: true, trim: true },
  amount: { type: Number, required: true },
  taxRateBp: { type: Number, default: 0 },
  cgst: { type: Number, default: 0 },
  sgst: { type: Number, default: 0 },
  igst: { type: Number, default: 0 },
  total: { type: Number, default: 0 },
});

const totalsSchema = new Schema(
  {
    /** Quantity × rate, all lines. */
    subtotal: { type: Number, default: 0 },
    itemDiscount: { type: Number, default: 0 },
    docDiscount: { type: Number, default: 0 },
    /** Lines after both discounts. */
    taxable: { type: Number, default: 0 },
    chargesTaxable: { type: Number, default: 0 },
    cgst: { type: Number, default: 0 },
    sgst: { type: Number, default: 0 },
    igst: { type: Number, default: 0 },
    tax: { type: Number, default: 0 },
    roundOff: { type: Number, default: 0 },
    grandTotal: { type: Number, default: 0 },
    taxBreakup: { type: [{ rateBp: Number, taxable: Number, cgst: Number, sgst: Number, igst: Number, _id: false }], default: [] },
  },
  { _id: false },
);

/** Everything a quotation and an invoice share. */
const commercial = {
  items: { type: [lineSchema], default: [] },
  charges: { type: [chargeSchema], default: [] },
  discount: {
    type: { type: String, enum: ["percent", "amount", null], default: null },
    value: { type: Number, default: 0 },
  },
  /** intra = CGST + SGST, inter = IGST, none = no GST (exempt, composition or not registered). */
  taxMode: { type: String, enum: ["intra", "inter", "none"], default: "intra" },
  /** GST place of supply, as a state code. */
  placeOfSupply: s(),
  reverseCharge: { type: Boolean, default: false },
  roundOff: { type: Boolean, default: true },
  totals: { type: totalsSchema, default: () => ({}) },
  notes: s(),
  terms: s(),
  paymentTerms: s(),
};

const common = {
  companyId: { type: ObjectId, ref: "Company", required: true },
  customerId: { type: ObjectId, ref: "Customer", required: true },
  customer: { type: partySchema, default: () => ({}) },
  serviceLocation: { type: serviceLocationSchema, default: null },
  createdBy: { type: ObjectId, ref: "User", default: null },
  history: { type: [historySchema], default: [] },
};

/* ---------------- Customer ---------------- */
const customerLocationSchema = new Schema({ label: { type: String, required: true, trim: true }, ...addressShape, contactPerson: s(), phone: s(), notes: s() });

const customerSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", required: true },
    name: { type: String, required: true, trim: true },
    contactPerson: s(),
    phone: s(),
    email: { type: String, default: "", trim: true, lowercase: true },
    billingAddress: { type: addressSchema, default: () => ({}) },
    locations: { type: [customerLocationSchema], default: [] },
    gstin: { type: String, default: "", trim: true, uppercase: true },
    type: { type: String, enum: ["individual", "business", "government", "other"], default: "business" },
    notes: s(),
    status: { type: String, enum: ["active", "inactive"], default: "active" },
    createdBy: { type: ObjectId, ref: "User", default: null },
  },
  { timestamps: true },
);
customerSchema.index({ companyId: 1, name: 1 });
customerSchema.index({ companyId: 1, phone: 1 });
export type CustomerDoc = HydratedDocument<InferSchemaType<typeof customerSchema>>;
export const Customer = model("Customer", customerSchema, "biz_customers");

/* ---------------- Service catalogue ---------------- */
const serviceItemSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", required: true },
    name: { type: String, required: true, trim: true },
    description: s(),
    category: s(),
    unit: s("nos"),
    rate: { type: Number, default: 0 },
    taxRateBp: { type: Number, default: 1800 },
    hsnSac: s(),
    active: { type: Boolean, default: true },
    usedCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);
serviceItemSchema.index({ companyId: 1, name: 1 });
export const ServiceItem = model("ServiceItem", serviceItemSchema, "biz_service_items");

/* ---------------- Quotation (each revision is its own document) ---------------- */
export const QUOTATION_STATUSES = ["draft", "sent", "viewed", "approved", "rejected", "expired", "revised", "cancelled"] as const;
const quotationSchema = new Schema(
  {
    ...common,
    /** QUO-2026-0001; a revision adds "-R2", "-R3". */
    number: { type: String, required: true },
    baseNumber: { type: String, required: true },
    revision: { type: Number, default: 1 },
    /** The first version; every revision points at it. */
    rootId: { type: ObjectId, ref: "Quotation", default: null },
    previousId: { type: ObjectId, ref: "Quotation", default: null },
    supersededById: { type: ObjectId, ref: "Quotation", default: null },
    isLatest: { type: Boolean, default: true },
    changeNote: s(),
    status: { type: String, enum: QUOTATION_STATUSES, default: "draft" },
    date: { type: String, required: true },
    validUntil: { type: String, required: true },
    reference: s(),
    title: s(),
    assignedEmployeeId: { type: ObjectId, ref: "Employee", default: null },
    ...commercial,
    /** Advance asked for on acceptance. */
    advance: {
      type: { type: String, enum: ["none", "fixed", "percent"], default: "none" },
      value: { type: Number, default: 0 },
      amount: { type: Number, default: 0 },
    },
    sentAt: { type: Date, default: null },
    sentTo: s(),
    viewedAt: { type: Date, default: null },
    approval: { type: approvalSchema, default: null },
    rejection: { at: { type: Date, default: null }, reason: s(), by: s() },
    /** Link the customer opens to see, approve or reject. */
    shareToken: { type: String, default: null },
    workOrderId: { type: ObjectId, ref: "WorkOrder", default: null },
  },
  { timestamps: true },
);
quotationSchema.index({ companyId: 1, number: 1 }, { unique: true });
quotationSchema.index({ companyId: 1, status: 1, date: -1 });
quotationSchema.index({ companyId: 1, customerId: 1, date: -1 });
quotationSchema.index({ rootId: 1, revision: 1 });
quotationSchema.index({ shareToken: 1 }, { unique: true, partialFilterExpression: { shareToken: { $type: "string" } } });
export type QuotationDoc = HydratedDocument<InferSchemaType<typeof quotationSchema>>;
export const Quotation = model("Quotation", quotationSchema, "biz_quotations");

/* ---------------- Work order ---------------- */
export const WORK_ORDER_STATUSES = ["pending", "scheduled", "in_progress", "on_hold", "completed", "cancelled"] as const;
const workOrderSchema = new Schema(
  {
    ...common,
    number: { type: String, required: true },
    quotationId: { type: ObjectId, ref: "Quotation", default: null },
    quotationNumber: s(),
    title: s(),
    description: s(),
    status: { type: String, enum: WORK_ORDER_STATUSES, default: "pending" },
    scheduledDate: { type: String, default: null },
    actualDate: { type: String, default: null },
    completedAt: { type: Date, default: null },
    assignedEmployeeIds: [{ type: ObjectId, ref: "Employee" }],
    taskIds: [{ type: ObjectId, ref: "Task" }],
    ...commercial,
    /** The quoted total, kept to show the difference against the actual work. */
    quotedTotal: { type: Number, default: 0 },
    completionNotes: s(),
    attachments: { type: [{ url: String, name: String, kind: { type: String, default: "file" }, at: { type: Date, default: Date.now }, _id: false }], default: [] },
    invoiceId: { type: ObjectId, ref: "BizInvoice", default: null },
  },
  { timestamps: true },
);
workOrderSchema.index({ companyId: 1, number: 1 }, { unique: true });
workOrderSchema.index({ companyId: 1, status: 1, scheduledDate: 1 });
workOrderSchema.index({ companyId: 1, customerId: 1, createdAt: -1 });
workOrderSchema.index({ quotationId: 1 });
export type WorkOrderDoc = HydratedDocument<InferSchemaType<typeof workOrderSchema>>;
export const WorkOrder = model("WorkOrder", workOrderSchema, "biz_work_orders");

/* ---------------- Invoice ---------------- */
export const INVOICE_STATUSES = ["draft", "issued", "partially_paid", "paid", "cancelled", "credited"] as const;
const bizInvoiceSchema = new Schema(
  {
    ...common,
    /** Given when the invoice is issued, never before: drafts do not use up numbers. */
    number: { type: String, default: null },
    status: { type: String, enum: INVOICE_STATUSES, default: "draft" },
    date: { type: String, required: true },
    dueDate: { type: String, required: true },
    quotationIds: [{ type: ObjectId, ref: "Quotation" }],
    workOrderIds: [{ type: ObjectId, ref: "WorkOrder" }],
    reference: s(),
    title: s(),
    ...commercial,
    /** Confirmed payments applied to this invoice. Worked out from the payments, never typed. */
    amountPaid: { type: Number, default: 0 },
    creditedAmount: { type: Number, default: 0 },
    balance: { type: Number, default: 0 },
    issuedAt: { type: Date, default: null },
    issuedBy: { type: ObjectId, ref: "User", default: null },
    cancelledAt: { type: Date, default: null },
    cancelReason: s(),
    lastReminderAt: { type: Date, default: null },
    /** The browser's id for "create": pressing Save twice makes one invoice. */
    requestId: { type: String, default: null },
  },
  { timestamps: true },
);
bizInvoiceSchema.index({ companyId: 1, number: 1 }, { unique: true, partialFilterExpression: { number: { $type: "string" } } });
bizInvoiceSchema.index({ companyId: 1, status: 1, dueDate: 1 });
bizInvoiceSchema.index({ companyId: 1, customerId: 1, date: -1 });
bizInvoiceSchema.index({ workOrderIds: 1 });
bizInvoiceSchema.index({ companyId: 1, requestId: 1 }, { unique: true, partialFilterExpression: { requestId: { $type: "string" } } });
export type BizInvoiceDoc = HydratedDocument<InferSchemaType<typeof bizInvoiceSchema>>;
export const BizInvoice = model("BizInvoice", bizInvoiceSchema, "biz_invoices");

/* ---------------- Payment (money in) ----------------
   A record is not money in the bank: it starts "pending" unless the person
   recording it says it has been received, and only confirmed payments count
   anywhere (invoice balances, receipts, revenue). Never deleted: a mistake
   is fixed by marking it failed, reversing it, or refunding it. */
export const PAYMENT_STATUSES = ["pending", "confirmed", "failed", "reversed", "refunded"] as const;
const allocationSchema = new Schema({
  invoiceId: { type: ObjectId, ref: "BizInvoice", required: true },
  invoiceNumber: s(),
  amount: { type: Number, required: true },
  at: { type: Date, default: Date.now },
  by: { type: ObjectId, ref: "User", default: null },
  /** Reduced later (an invoice credited after it was paid): the freed part returns to the payment. */
  releasedAmount: { type: Number, default: 0 },
  releasedNote: s(),
});
const bizPaymentSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", required: true },
    customerId: { type: ObjectId, ref: "Customer", required: true },
    customerName: s(),
    /** PAY-2026-0001, given when recorded. */
    number: { type: String, required: true },
    /** REC-2026-0001, given when the money is confirmed. */
    receiptNumber: { type: String, default: null },
    date: { type: String, required: true },
    amount: { type: Number, required: true },
    method: { type: String, required: true },
    reference: s(),
    notes: s(),
    status: { type: String, enum: PAYMENT_STATUSES, default: "pending" },
    /** advance = before the invoice (against a quotation or work order). */
    kind: { type: String, enum: ["advance", "invoice", "on_account"], default: "invoice" },
    quotationId: { type: ObjectId, ref: "Quotation", default: null },
    workOrderId: { type: ObjectId, ref: "WorkOrder", default: null },
    allocations: { type: [allocationSchema], default: [] },
    refundedAmount: { type: Number, default: 0 },
    recordedBy: { type: ObjectId, ref: "User", default: null },
    recordedByName: s(),
    confirmedAt: { type: Date, default: null },
    confirmedBy: { type: ObjectId, ref: "User", default: null },
    reversal: { at: { type: Date, default: null }, reason: s(), byName: s() },
    history: { type: [historySchema], default: [] },
    requestId: { type: String, default: null },
  },
  { timestamps: true },
);
bizPaymentSchema.index({ companyId: 1, number: 1 }, { unique: true });
bizPaymentSchema.index({ companyId: 1, receiptNumber: 1 }, { unique: true, partialFilterExpression: { receiptNumber: { $type: "string" } } });
bizPaymentSchema.index({ companyId: 1, status: 1, date: -1 });
bizPaymentSchema.index({ companyId: 1, customerId: 1, date: -1 });
bizPaymentSchema.index({ "allocations.invoiceId": 1 });
bizPaymentSchema.index({ companyId: 1, requestId: 1 }, { unique: true, partialFilterExpression: { requestId: { $type: "string" } } });
export type BizPaymentDoc = HydratedDocument<InferSchemaType<typeof bizPaymentSchema>>;
export const BizPayment = model("BizPayment", bizPaymentSchema, "biz_payments");

/* ---------------- Credit note ---------------- */
const creditNoteSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", required: true },
    customerId: { type: ObjectId, ref: "Customer", required: true },
    customer: { type: partySchema, default: () => ({}) },
    number: { type: String, required: true },
    invoiceId: { type: ObjectId, ref: "BizInvoice", required: true },
    invoiceNumber: s(),
    date: { type: String, required: true },
    kind: { type: String, enum: ["full", "partial"], default: "partial" },
    reason: { type: String, required: true, trim: true },
    taxMode: { type: String, enum: ["intra", "inter", "none"], default: "intra" },
    lines: { type: [{ description: String, taxable: Number, taxRateBp: Number, cgst: Number, sgst: Number, igst: Number, total: Number, _id: false }], default: [] },
    taxable: { type: Number, default: 0 },
    tax: { type: Number, default: 0 },
    amount: { type: Number, required: true },
    status: { type: String, enum: ["issued"], default: "issued" },
    createdBy: { type: ObjectId, ref: "User", default: null },
    createdByName: s(),
    history: { type: [historySchema], default: [] },
  },
  { timestamps: true },
);
creditNoteSchema.index({ companyId: 1, number: 1 }, { unique: true });
creditNoteSchema.index({ companyId: 1, invoiceId: 1 });
export const CreditNote = model("CreditNote", creditNoteSchema, "biz_credit_notes");

/* ---------------- Refund (money out) ---------------- */
const refundSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", required: true },
    customerId: { type: ObjectId, ref: "Customer", required: true },
    customerName: s(),
    number: { type: String, required: true },
    paymentId: { type: ObjectId, ref: "BizPayment", required: true },
    paymentNumber: s(),
    creditNoteId: { type: ObjectId, ref: "CreditNote", default: null },
    invoiceId: { type: ObjectId, ref: "BizInvoice", default: null },
    date: { type: String, required: true },
    amount: { type: Number, required: true },
    method: { type: String, required: true },
    reference: s(),
    reason: { type: String, required: true, trim: true },
    approvedBy: { type: ObjectId, ref: "User", default: null },
    approvedByName: s(),
    history: { type: [historySchema], default: [] },
  },
  { timestamps: true },
);
refundSchema.index({ companyId: 1, number: 1 }, { unique: true });
refundSchema.index({ companyId: 1, date: -1 });
export const Refund = model("Refund", refundSchema, "biz_refunds");

/* ---------------- Document templates ---------------- */
export const DOC_TYPES = ["quotation", "invoice", "receipt", "work_order", "credit_note", "statement", "report"] as const;
export type DocType = (typeof DOC_TYPES)[number];
const docTemplateSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", required: true },
    docType: { type: String, enum: DOC_TYPES, required: true },
    name: { type: String, required: true, trim: true },
    /** The built-in design it started from. */
    preset: s(),
    isDefault: { type: Boolean, default: false },
    /** What documents print with. */
    design: { type: Mixed, required: true },
    /** Unsaved work in the designer ("Save draft"); null when there is none. */
    draft: { type: Mixed, default: null },
    version: { type: Number, default: 1 },
    versions: { type: [{ version: Number, design: Mixed, savedAt: Date, savedBy: String, note: String, _id: false }], default: [] },
    archivedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
docTemplateSchema.index({ companyId: 1, docType: 1, isDefault: -1 });
export const DocTemplate = model("DocTemplate", docTemplateSchema, "biz_templates");

/* ---------------- Billing settings (one per company) ---------------- */
const seriesSchema = (prefix: string) =>
  new Schema(
    {
      prefix: s(prefix),
      start: { type: Number, default: 1 },
      pad: { type: Number, default: 4 },
      /** calendar = 2026, fy = 2026-27, fy_short = 26-27, none = no year. */
      yearFormat: { type: String, enum: ["calendar", "fy", "fy_short", "none"], default: "calendar" },
      separator: s("-"),
    },
    { _id: false },
  );
export const NUMBER_SERIES = { quotation: "QUO", invoice: "INV", payment: "PAY", receipt: "REC", work_order: "WO", credit_note: "CN", refund: "RF" } as const;
export type SeriesKey = keyof typeof NUMBER_SERIES;

const bizSettingsSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", required: true, unique: true },
    /** Legal name on documents; empty = the company name. */
    legalName: s(),
    gstin: { type: String, default: "", trim: true, uppercase: true },
    pan: { type: String, default: "", trim: true, uppercase: true },
    /** Where the business is registered for GST: decides CGST + SGST or IGST. */
    stateCode: s(),
    address: { type: addressSchema, default: () => ({}) },
    phone: s(),
    email: s(),
    website: s(),
    currency: s("INR"),
    dateFormat: { type: String, enum: ["dd/MM/yyyy", "dd-MM-yyyy", "d MMM yyyy", "MMM d, yyyy", "yyyy-MM-dd"], default: "dd/MM/yyyy" },
    /** Month the financial year starts (4 = April, India). */
    fyStartMonth: { type: Number, default: 4 },
    numbering: {
      quotation: { type: seriesSchema("QUO"), default: () => ({ prefix: "QUO" }) },
      invoice: { type: seriesSchema("INV"), default: () => ({ prefix: "INV" }) },
      payment: { type: seriesSchema("PAY"), default: () => ({ prefix: "PAY" }) },
      receipt: { type: seriesSchema("REC"), default: () => ({ prefix: "REC" }) },
      work_order: { type: seriesSchema("WO"), default: () => ({ prefix: "WO" }) },
      credit_note: { type: seriesSchema("CN"), default: () => ({ prefix: "CN" }) },
      refund: { type: seriesSchema("RF"), default: () => ({ prefix: "RF" }) },
    },
    tax: {
      /** gst = registered (CGST/SGST/IGST); none = not registered, no tax lines at all. */
      regime: { type: String, enum: ["gst", "none"], default: "gst" },
      rates: { type: [Number], default: [0, 500, 1200, 1800, 2800] },
      defaultRateBp: { type: Number, default: 1800 },
      roundOff: { type: Boolean, default: true },
      showHsnSac: { type: Boolean, default: true },
    },
    defaults: {
      quotationValidityDays: { type: Number, default: 15 },
      invoiceDueDays: { type: Number, default: 7 },
      quotationTerms: s("1. Prices are valid until the date shown above.\n2. Work starts after this quotation is accepted.\n3. Any extra work is quoted separately and done only after your approval."),
      invoiceTerms: s("1. Please pay by the due date.\n2. Quote the invoice number with your payment."),
      paymentTerms: s("50% advance on acceptance, balance on completion."),
      notes: s("Thank you for your business."),
      advanceType: { type: String, enum: ["none", "fixed", "percent"], default: "none" },
      advanceValue: { type: Number, default: 0 },
      /** Extra work added to a work order waits for the customer's approval. Off: it is billed straight away. */
      additionalWorkNeedsApproval: { type: Boolean, default: false },
    },
    bank: {
      accountName: s(),
      accountNumber: s(),
      ifsc: { type: String, default: "", trim: true, uppercase: true },
      bankName: s(),
      branch: s(),
      upiId: s(),
    },
    signature: {
      imageUrl: { type: String, default: null },
      stampUrl: { type: String, default: null },
      label: s("Authorised signatory"),
    },
    paymentMethods: {
      type: [{ key: String, label: String, active: { type: Boolean, default: true }, _id: false }],
      default: [
        { key: "cash", label: "Cash", active: true },
        { key: "upi", label: "UPI", active: true },
        { key: "bank_transfer", label: "Bank transfer", active: true },
        { key: "neft_rtgs", label: "NEFT / RTGS", active: true },
        { key: "cheque", label: "Cheque", active: true },
        { key: "card", label: "Card", active: true },
        { key: "other", label: "Other", active: true },
      ],
    },
    units: { type: [String], default: ["nos", "hours", "days", "visits", "pieces", "meters", "sq ft", "kg", "litres", "set", "job", "month"] },
    categories: { type: [String], default: ["Labour", "Material", "Installation", "Repair", "Maintenance", "Inspection", "Transport"] },
  },
  { timestamps: true },
);
export type BizSettingsDoc = HydratedDocument<InferSchemaType<typeof bizSettingsSchema>>;
export const BizSettings = model("BizSettings", bizSettingsSchema, "biz_settings");

/* ---------------- Mail contacts ---------------- */
/** Every address the company has e-mailed a document to, so the send dialog can suggest it next time. */
const mailContactSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", required: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    /** The customer the address was last used for, shown next to the suggestion. */
    name: { type: String, default: "", trim: true },
    uses: { type: Number, default: 0 },
    lastUsedAt: { type: Date, default: () => new Date() },
  },
  { timestamps: true },
);
mailContactSchema.index({ companyId: 1, email: 1 }, { unique: true });
mailContactSchema.index({ companyId: 1, lastUsedAt: -1 });
export const MailContact = model("MailContact", mailContactSchema, "biz_mail_contacts");
