import { Schema, model, Types, InferSchemaType, HydratedDocument } from "mongoose";
import { ROLES, EMPLOYMENT_STATUSES } from "@chefotrack/shared-types";

const { ObjectId } = Schema.Types;

/* ---------------- Company ---------------- */
const companySchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    /** Short code employees type at login together with their employee ID. */
    code: { type: String, required: true, unique: true, uppercase: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    address: {
      line: { type: String, default: "" },
      city: { type: String, default: "" },
      state: { type: String, default: "" },
      pin: { type: String, default: "" },
    },
    industry: { type: String, default: "" },
    logoUrl: { type: String, default: null },
    timezone: { type: String, default: "Asia/Kolkata" },
    status: { type: String, enum: ["active", "suspended", "deactivated"], default: "active", index: true },
    ownerUserId: { type: ObjectId, ref: "User" },
    emailVerifiedAt: { type: Date, default: null },
    /** When the welcome mail + joining kit went out (sent once, after the owner confirms the e-mail). */
    welcomeKitSentAt: { type: Date, default: null },
    deactivatedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
export type CompanyDoc = HydratedDocument<InferSchemaType<typeof companySchema>>;
export const Company = model("Company", companySchema);

/* ---------------- User (every login: platform, owner side and employees) ---------------- */
const userSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", default: null, index: true },
    role: { type: String, enum: ROLES, required: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, lowercase: true, trim: true, default: undefined },
    phone: { type: String, trim: true, default: undefined },
    passwordHash: { type: String, default: null, select: false },
    status: { type: String, enum: ["invited", "active", "suspended", "inactive"], default: "active" },
    employeeId: { type: ObjectId, ref: "Employee", default: null },
    emailVerifiedAt: { type: Date, default: null },
    passwordChangedAt: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
    failedLogins: { type: Number, default: 0 },
    lockedUntil: { type: Date, default: null },
    notificationPrefs: { email: { type: Boolean, default: true }, browser: { type: Boolean, default: true } },
  },
  { timestamps: true },
);
userSchema.index({ email: 1 }, { unique: true, partialFilterExpression: { email: { $type: "string" } } });
userSchema.index({ phone: 1 }, { unique: true, partialFilterExpression: { phone: { $type: "string" } } });
export type UserDoc = HydratedDocument<InferSchemaType<typeof userSchema>>;
export const User = model("User", userSchema);

/* ---------------- Refresh sessions (rotation with reuse detection) ---------------- */
const refreshSessionSchema = new Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true, index: true },
    companyId: { type: ObjectId, ref: "Company", default: null },
    family: { type: String, required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    platform: { type: String, enum: ["web", "android"], default: "web" },
    deviceId: { type: String, default: null },
    userAgent: { type: String, default: "" },
    ip: { type: String, default: "" },
    lastUsedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
    revokedReason: { type: String, default: null },
  },
  { timestamps: true },
);
refreshSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const RefreshSession = model("RefreshSession", refreshSessionSchema);

/* ---------------- One-time tokens (verify email, reset password, invitation) ---------------- */
const oneTimeTokenSchema = new Schema(
  {
    purpose: { type: String, enum: ["verify_email", "reset_password", "invite"], required: true },
    userId: { type: ObjectId, ref: "User", required: true },
    companyId: { type: ObjectId, ref: "Company", default: null },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    usedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
oneTimeTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
oneTimeTokenSchema.index({ userId: 1, purpose: 1 });
export const OneTimeToken = model("OneTimeToken", oneTimeTokenSchema);

/* ---------------- Four-digit e-mail codes (password reset / activation, e-mail verification) ---------------- */
const emailCodeSchema = new Schema(
  {
    purpose: { type: String, enum: ["reset_password", "verify_email"], required: true },
    userId: { type: ObjectId, ref: "User", required: true },
    companyId: { type: ObjectId, ref: "Company", default: null },
    codeHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
    usedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
emailCodeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 3600 });
emailCodeSchema.index({ userId: 1, purpose: 1, createdAt: -1 });
export const EmailCode = model("EmailCode", emailCodeSchema);

/* ---------------- Departments / designations ---------------- */
const named = () =>
  new Schema(
    {
      companyId: { type: ObjectId, ref: "Company", required: true },
      name: { type: String, required: true, trim: true },
    },
    { timestamps: true },
  ).index({ companyId: 1, name: 1 }, { unique: true });
export const Department = model("Department", named());
export const Designation = model("Designation", named());

/* ---------------- Employee ---------------- */
const employeeSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", required: true },
    userId: { type: ObjectId, ref: "User", default: null },
    code: { type: String, required: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, lowercase: true, trim: true, default: null },
    phone: { type: String, trim: true, default: null },
    photoUrl: { type: String, default: null },
    departmentId: { type: ObjectId, ref: "Department", default: null },
    designationId: { type: ObjectId, ref: "Designation", default: null },
    /** The supervisor is a User with role `supervisor` (or admin) in the same company. */
    supervisorUserId: { type: ObjectId, ref: "User", default: null, index: true },
    joiningDate: { type: Date, default: null },
    status: { type: String, enum: EMPLOYMENT_STATUSES, default: "invited" },
    zoneIds: [{ type: ObjectId, ref: "Zone" }],
    shiftId: { type: ObjectId, ref: "Shift", default: null },
    /** When the employee accepted the tracking notice in the app. */
    trackingConsentAt: { type: Date, default: null },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
employeeSchema.index({ companyId: 1, code: 1 }, { unique: true });
employeeSchema.index({ companyId: 1, status: 1, departmentId: 1 });
export type EmployeeDoc = HydratedDocument<InferSchemaType<typeof employeeSchema>>;
export const Employee = model("Employee", employeeSchema);

/* ---------------- Employee device ---------------- */
const deviceSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", required: true },
    employeeId: { type: ObjectId, ref: "Employee", required: true },
    userId: { type: ObjectId, ref: "User", required: true },
    deviceId: { type: String, required: true },
    manufacturer: { type: String, default: "" },
    model: { type: String, default: "" },
    osVersion: { type: String, default: "" },
    appVersion: { type: String, default: "" },
    fcmToken: { type: String, default: null },
    lastSeenAt: { type: Date, default: Date.now },
    revokedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
deviceSchema.index({ employeeId: 1, deviceId: 1 }, { unique: true });
export const EmployeeDevice = model("EmployeeDevice", deviceSchema);

export const oid = (v: string | Types.ObjectId) => (typeof v === "string" ? new Types.ObjectId(v) : v);
