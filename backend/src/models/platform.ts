import { Schema, model } from "mongoose";

const { ObjectId } = Schema.Types;

/* ---------------- Notifications (one document per recipient) ---------------- */
const notificationSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", default: null },
    userId: { type: ObjectId, ref: "User", required: true },
    type: { type: String, required: true },
    title: { type: String, required: true },
    body: { type: String, default: "" },
    data: { type: Schema.Types.Mixed, default: {} },
    readAt: { type: Date, default: null },
  },
  { timestamps: true },
);
notificationSchema.index({ userId: 1, readAt: 1, createdAt: -1 });
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 120 });
export const Notification = model("Notification", notificationSchema);

/* ---------------- Audit log ---------------- */
const auditSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", default: null, index: true },
    actorId: { type: ObjectId, ref: "User", default: null },
    actorRole: { type: String, default: null },
    actorName: { type: String, default: null },
    action: { type: String, required: true },
    entity: { type: String, required: true },
    entityId: { type: String, default: null },
    before: { type: Schema.Types.Mixed, default: null },
    after: { type: Schema.Types.Mixed, default: null },
    meta: { type: Schema.Types.Mixed, default: null },
    ip: { type: String, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
auditSchema.index({ companyId: 1, createdAt: -1 });
auditSchema.index({ entity: 1, entityId: 1 });
export const AuditLog = model("AuditLog", auditSchema);

/* ---------------- Support requests (to ChefoTech) ---------------- */
const supportSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", required: true },
    userId: { type: ObjectId, ref: "User", required: true },
    subject: { type: String, required: true },
    message: { type: String, required: true },
    kind: { type: String, enum: ["general", "account_deletion"], default: "general" },
    status: { type: String, enum: ["open", "in_progress", "resolved"], default: "open" },
    reply: { type: String, default: "" },
  },
  { timestamps: true },
);
export const SupportRequest = model("SupportRequest", supportSchema);

/* ---------------- Sales leads from the public website ---------------- */
const leadSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    company: { type: String, default: "", trim: true },
    city: { type: String, default: "", trim: true },
    teamSize: { type: String, default: "" },
    interest: { type: [String], default: [] },
    message: { type: String, default: "" },
    language: { type: String, default: "en" },
    source: { type: String, default: "website" },
    status: { type: String, enum: ["new", "contacted", "demo", "won", "lost"], default: "new" },
    notes: { type: String, default: "" },
    ip: { type: String, default: null },
  },
  { timestamps: true },
);
leadSchema.index({ createdAt: -1 });
leadSchema.index({ status: 1, createdAt: -1 });
export const Lead = model("Lead", leadSchema);

/* ---------------- SOPs (company procedures) and acknowledgements ---------------- */
const sopSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", required: true },
    title: { type: String, required: true, trim: true },
    category: { type: String, default: "General", trim: true },
    body: { type: String, default: "" },
    attachments: { type: [{ _id: false, url: String, name: String }], default: [] },
    audience: {
      all: { type: Boolean, default: true },
      departmentIds: { type: [{ type: ObjectId, ref: "Department" }], default: [] },
    },
    requireAck: { type: Boolean, default: true },
    version: { type: Number, default: 1 },
    status: { type: String, enum: ["draft", "published", "archived"], default: "draft" },
    publishedAt: { type: Date, default: null },
    createdBy: { type: ObjectId, ref: "User", default: null },
    updatedBy: { type: ObjectId, ref: "User", default: null },
  },
  { timestamps: true },
);
sopSchema.index({ companyId: 1, status: 1, updatedAt: -1 });
export const Sop = model("Sop", sopSchema);

const sopAckSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", required: true },
    sopId: { type: ObjectId, ref: "Sop", required: true },
    employeeId: { type: ObjectId, ref: "Employee", required: true },
    version: { type: Number, required: true },
    at: { type: Date, default: () => new Date() },
  },
  { timestamps: false },
);
sopAckSchema.index({ sopId: 1, employeeId: 1, version: 1 }, { unique: true });
export const SopAck = model("SopAck", sopAckSchema);
