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
    status: { type: String, enum: ["open", "in_progress", "resolved"], default: "open" },
    reply: { type: String, default: "" },
  },
  { timestamps: true },
);
export const SupportRequest = model("SupportRequest", supportSchema);
