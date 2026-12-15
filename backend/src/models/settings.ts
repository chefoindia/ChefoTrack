import { Schema, model, InferSchemaType, HydratedDocument } from "mongoose";

const { ObjectId } = Schema.Types;

/* ---------------- Shift ---------------- */
const shiftSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", required: true, index: true },
    name: { type: String, required: true, trim: true },
    start: { type: String, required: true }, // "HH:mm", company time zone
    end: { type: String, required: true }, // earlier than start = ends next day (overnight)
    graceMinutes: { type: Number, default: 10 },
    breakMinutes: { type: Number, default: 60 },
    workingDays: { type: [Number], default: [1, 2, 3, 4, 5, 6] }, // ISO weekdays
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true },
);
export type ShiftDoc = HydratedDocument<InferSchemaType<typeof shiftSchema>>;
export const Shift = model("Shift", shiftSchema);

/* ---------------- Company settings (one document per company) ---------------- */
const channel = { inApp: { type: Boolean, default: true }, email: { type: Boolean, default: false } };
const settingsSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", required: true, unique: true },
    attendance: {
      weeklyOffDays: { type: [Number], default: [7] },
      lateAfterMinutes: { type: Number, default: 10 }, // after shift start (beyond grace)
      earlyDepartureMinutes: { type: Number, default: 15 }, // before shift end
      minWorkingMinutes: { type: Number, default: 240 },
      halfDayMinutes: { type: Number, default: 240 },
      fullDayMinutes: { type: Number, default: 480 },
      overtimeEnabled: { type: Boolean, default: false },
      overtimeAfterMinutes: { type: Number, default: 540 },
      lockAfterDays: { type: Number, default: 7 }, // corrections/manual edits refused after this
      requireLocation: { type: Boolean, default: true },
      requireGeofence: { type: Boolean, default: false },
      checkInRadiusMeters: { type: Number, default: 200 },
      maxAccuracyMeters: { type: Number, default: 150 }, // fixes worse than this are flagged
      earliestCheckInMinutes: { type: Number, default: 120 }, // before shift start
      autoCheckoutAfterMinutes: { type: Number, default: 960 }, // open session closed as "incomplete"
    },
    tracking: {
      movingIntervalSec: { type: Number, default: 30 },
      lowMovementIntervalSec: { type: Number, default: 90 },
      stationaryIntervalSec: { type: Number, default: 240 },
      distanceFilterMeters: { type: Number, default: 25 },
      staleAfterMinutes: { type: Number, default: 10 },
      trackDuringBreaks: { type: Boolean, default: true },
      heartbeatIntervalSec: { type: Number, default: 120 },
    },
    breaks: {
      allowedMinutes: { type: Number, default: 60 },
      types: { type: [String], default: ["lunch", "tea", "personal"] },
      longBreakAlertMinutes: { type: Number, default: 45 },
    },
    leave: {
      types: {
        type: [{ type: { type: String }, annualQuota: Number, _id: false }],
        default: [
          { type: "casual", annualQuota: 12 },
          { type: "sick", annualQuota: 12 },
          { type: "paid", annualQuota: 15 },
          { type: "unpaid", annualQuota: 0 },
        ],
      },
    },
    holidays: { type: [{ date: String, name: String, _id: false }], default: [] },
    notifications: {
      checkIn: channel,
      checkOut: channel,
      zoneEnter: channel,
      zoneExit: channel,
      notCheckedIn: { inApp: { type: Boolean, default: true }, email: { type: Boolean, default: true } },
      late: channel,
      leaveRequest: { inApp: { type: Boolean, default: true }, email: { type: Boolean, default: true } },
      correctionRequest: { inApp: { type: Boolean, default: true }, email: { type: Boolean, default: true } },
      locationUnavailable: channel,
      locationStale: channel,
    },
    /** Permissions granted to each non-owner role. The owner always has all. */
    permissions: {
      company_admin: {
        type: [String],
        default: [
          "employees.view", "employees.manage", "attendance.view", "attendance.manage", "tracking.view",
          "history.view", "zones.view", "zones.manage", "breaks.view", "leaves.view", "leaves.approve",
          "corrections.approve", "reports.view", "reports.export", "notifications.view",
        ],
      },
      supervisor: {
        type: [String],
        default: [
          "employees.view", "attendance.view", "tracking.view", "history.view", "zones.view", "breaks.view",
          "leaves.view", "leaves.approve", "corrections.approve", "reports.view", "notifications.view",
        ],
      },
    },
    retention: {
      locationDays: { type: Number, default: 90 },
    },
  },
  { timestamps: true },
);
export type SettingsDoc = HydratedDocument<InferSchemaType<typeof settingsSchema>>;
export const CompanySettings = model("CompanySettings", settingsSchema);

/* ---------------- Plans and subscriptions ---------------- */
const planSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    description: { type: String, default: "" },
    /** Prices are set by ChefoTech in the admin panel; never hardcoded. */
    priceMonthly: { type: Number, default: null },
    currency: { type: String, default: "INR" },
    limits: {
      maxEmployees: { type: Number, default: 25 },
      maxSupervisors: { type: Number, default: 3 },
      maxZones: { type: Number, default: 5 },
      historyRetentionDays: { type: Number, default: 30 },
      reports: { type: Boolean, default: true },
      advancedAnalytics: { type: Boolean, default: false },
      exports: { type: Boolean, default: true },
    },
    active: { type: Boolean, default: true },
    sort: { type: Number, default: 0 },
  },
  { timestamps: true },
);
export const Plan = model("Plan", planSchema);

const subscriptionSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", required: true, unique: true },
    planKey: { type: String, required: true },
    status: { type: String, enum: ["trial", "active", "past_due", "suspended", "cancelled"], default: "trial" },
    trialEndsAt: { type: Date, default: null },
    currentPeriodEnd: { type: Date, default: null },
    history: { type: [{ at: Date, planKey: String, status: String, by: String, _id: false }], default: [] },
  },
  { timestamps: true },
);
export const Subscription = model("Subscription", subscriptionSchema);
