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

/* ---------------- Custom task inputs (owner-defined) ---------------- */
export const TASK_FIELD_TYPES = ["text", "textarea", "number", "date", "select", "yes_no"] as const;
const taskFieldSchema = new Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true, trim: true },
    type: { type: String, enum: TASK_FIELD_TYPES, default: "text" },
    required: { type: Boolean, default: false },
    options: { type: [String], default: [] },
    hint: { type: String, default: "" },
  },
  { _id: false },
);

/* ---------------- Default access of each staff role ----------------
   The owner changes these per company under Settings → Role permissions. A company saved before a
   role existed has no list for it; the server then uses the default below. */
export const DEFAULT_ROLE_PERMISSIONS: Record<"company_admin" | "supervisor" | "accountant" | "manager", string[]> = {
  company_admin: [
    "employees.view", "employees.manage", "attendance.view", "attendance.manage", "tracking.view",
    "history.view", "zones.view", "zones.manage", "breaks.view", "leaves.view", "leaves.approve",
    "corrections.approve", "reports.view", "reports.export", "notifications.view",
  ],
  supervisor: [
    "employees.view", "attendance.view", "tracking.view", "history.view", "zones.view", "breaks.view",
    "leaves.view", "leaves.approve", "corrections.approve", "reports.view", "notifications.view",
  ],
  /** Money: quotations to look up, invoices, payments, refunds and the financial reports. */
  accountant: [
    "customers.view", "customers.manage", "quotations.view", "workorders.view", "invoices.view", "invoices.manage",
    "invoices.issue", "payments.view", "payments.record", "payments.confirm", "refunds.manage", "finance.reports",
    "notifications.view",
  ],
  /** Work: customers, quotations and work orders; sees invoices and payments but does not change them. */
  manager: [
    "customers.view", "customers.manage", "quotations.view", "quotations.manage", "quotations.approve", "workorders.view",
    "workorders.manage", "invoices.view", "payments.view", "payments.record", "employees.view", "notifications.view",
  ],
};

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
      taskSubmitted: channel,
      taskOverdue: channel,
      longBreak: channel,
    },
    /** Permissions granted to each non-owner role. The owner always has all. */
    permissions: {
      company_admin: { type: [String], default: () => [...DEFAULT_ROLE_PERMISSIONS.company_admin] },
      supervisor: { type: [String], default: () => [...DEFAULT_ROLE_PERMISSIONS.supervisor] },
      accountant: { type: [String], default: () => [...DEFAULT_ROLE_PERMISSIONS.accountant] },
      manager: { type: [String], default: () => [...DEFAULT_ROLE_PERMISSIONS.manager] },
    },
    retention: {
      locationDays: { type: Number, default: 90 },
    },
    /**
     * What this company uses. Owners differ: some do not want leave or breaks in the app at all.
     * Turning a feature off hides it in ChefoTrack Field and the server refuses its employee routes
     * with FEATURE_DISABLED; records already made stay readable in the portal.
     */
    features: {
      leaves: { type: Boolean, default: true },
      breaks: { type: Boolean, default: false }, // opt-in: hidden in the app until the owner turns it on
      sops: { type: Boolean, default: true },
      corrections: { type: Boolean, default: true },
      /** After checking out, the employee may check in again the same day, giving a reason. */
      recheckIn: { type: Boolean, default: true },
      /** The phone speaks on check-in / check-out ("Your location is now shared with …"). */
      voiceAnnouncements: { type: Boolean, default: true },
      /** Alarm on the phone when the employee has not checked in this many minutes after shift start. */
      missedCheckInAlarm: { type: Boolean, default: true },
      missedCheckInAlarmMinutes: { type: Number, default: 15 },
      /** Work zones (geofences): zone check-in rule, inside/outside labels, zone alerts. Off unless the owner turns it on. */
      zones: { type: Boolean, default: false },
      /** The Employee tracking module as a whole (₹ per active employee a month): check-in, attendance,
          live tracking, zones, tasks, leaves, breaks, SOPs. Off: none of it runs, the employee pages are
          hidden, and employees are not charged for the days it is off. Its own switches below keep their
          values and apply again when it is switched back on. On unless turned off. */
      workforce: { type: Boolean, default: true },
      /** Live location tracking during duty: the phone shares location, Live map and Location history.
          Off: the phone shares nothing after check-in and the server stores no route. Check-in and
          check-out still record where they happened, as attendance proof. On unless turned off. */
      tracking: { type: Boolean, default: true },
      /** The attendance register page in the owner portal. Check-in and tracking do not depend on it. */
      attendance: { type: Boolean, default: true },
      /** Tasks: the owner assigns work, the employee submits photo proof. */
      tasks: { type: Boolean, default: false }, // opt-in: the owner turns Tasks on in Settings → Features
      /** Customer list with service locations and history. Opt-in. Quotation & Billing needs it. */
      customers: { type: Boolean, default: false },
      /** Quotations, work orders, invoices, payments, receipts, credit notes. Opt-in; needs customers. */
      billing: { type: Boolean, default: false },
      /* The sections of Quotation & Billing, each with its own switch. They only matter while billing is
         on. Off: the section's pages are hidden and nothing new can be made in it; what was saved stays
         and can still be opened by link. On unless turned off. */
      quotations: { type: Boolean, default: true },
      workOrders: { type: Boolean, default: true },
      invoices: { type: Boolean, default: true },
      /** The Payments page. Recording a payment on an invoice or an advance on a quotation still works. */
      payments: { type: Boolean, default: true },
      /** Credit notes and refunds. Needs invoices. */
      creditNotes: { type: Boolean, default: true },
      financeReports: { type: Boolean, default: true },
    },
    /** When the owner went through "Choose your modules" after signing up (null = not yet). */
    onboarding: {
      modulesChosenAt: { type: Date, default: null },
    },
    /**
     * How tasks work in this company. Every owner runs tasks differently, so the form fields, the proof
     * asked for and the review step are settings, not code. Defaults: title, description, assignee,
     * deadline, optional key points and files; proof = 1–5 photos taken with the camera; owner approves.
     */
    tasks: {
      requireDeadline: { type: Boolean, default: true },
      usePriority: { type: Boolean, default: true },
      allowKeyPoints: { type: Boolean, default: true },
      allowAttachments: { type: Boolean, default: true },
      /** Extra inputs on the owner's task form. */
      createFields: { type: [taskFieldSchema], default: [] },
      proofPhotosMin: { type: Number, default: 1 },
      proofPhotosMax: { type: Number, default: 5 },
      /** Photos must be taken with the camera in the app; the gallery and files are not offered. */
      cameraOnly: { type: Boolean, default: true },
      /** "off" | "optional" | "required": a written note with the submission. */
      proofNote: { type: String, enum: ["off", "optional", "required"], default: "optional" },
      /** Extra inputs the employee fills in when submitting. */
      submitFields: { type: [taskFieldSchema], default: [] },
      /** Submissions wait for the owner's approval; off = a submission completes the task. */
      requireApproval: { type: Boolean, default: true },
      /** The employee may still submit after the deadline (marked late). */
      allowLateSubmission: { type: Boolean, default: true },
      /** Push a reminder this many minutes before the deadline; 0 = none. */
      reminderMinutes: { type: Number, default: 60 },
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
    /** Paid modules, one entry per stretch of time a module was switched on. The owner agreed to the
        price shown (kept here) when switching it on; the month's invoice charges the days it was on. */
    addons: {
      type: [
        {
          key: { type: String, required: true },
          price: { type: Number, required: true },
          startedAt: { type: Date, required: true },
          endedAt: { type: Date, default: null },
          acceptedBy: { type: String, default: "" },
          acceptedById: { type: ObjectId, default: null },
          endedBy: { type: String, default: "" },
          _id: false,
        },
      ],
      default: [],
    },
    /** Stretches of time the Employee tracking module was switched off. Employees are not charged
        for a day it was off from start to end. */
    workforcePauses: {
      type: [{ startedAt: { type: Date, required: true }, endedAt: { type: Date, default: null }, by: { type: String, default: "" }, endedBy: { type: String, default: "" }, _id: false }],
      default: [],
    },
    /** Details printed on the company's invoices ("Bill to"). Empty = taken from the company profile. */
    billing: {
      legalName: { type: String, default: "" },
      address: { type: String, default: "" },
      gstin: { type: String, default: "" },
      email: { type: String, default: "" },
      phone: { type: String, default: "" },
    },
  },
  { timestamps: true },
);
export const Subscription = model("Subscription", subscriptionSchema);

/* ---------------- Billing: ₹ per active employee per month ----------------
   No plans, no limits, no lock-outs. Each day the server notes which employees
   were active; a month's invoice charges each employee for the days they were
   active (price × days ÷ days in the month), so a mid-month joiner or leaver
   pays only for their part of the month. */
const billingDaySchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", required: true },
    /** Calendar date in the company's time zone, YYYY-MM-DD. */
    day: { type: String, required: true },
    employeeIds: { type: [ObjectId], default: [] },
    /** "live" = seen by the server on that day; "estimated" = filled in afterwards from join/remove dates. */
    source: { type: String, enum: ["live", "estimated"], default: "live" },
  },
  { timestamps: true },
);
billingDaySchema.index({ companyId: 1, day: 1 }, { unique: true });
export const BillingDay = model("BillingDay", billingDaySchema);

const invoiceLineSchema = new Schema(
  {
    employeeId: { type: ObjectId, ref: "Employee", required: true },
    name: { type: String, required: true },
    code: { type: String, default: "" },
    days: { type: Number, required: true },
    freeDays: { type: Number, default: 0 },
    firstDay: { type: String, default: null },
    lastDay: { type: String, default: null },
    amount: { type: Number, required: true },
  },
  { _id: false },
);
const party = { name: String, address: String, phone: String, email: String, gstin: String, code: String };
const invoiceSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", required: true },
    number: { type: String, required: true, unique: true },
    /** Billing month, YYYY-MM. */
    period: { type: String, required: true },
    periodStart: { type: String, required: true },
    periodEnd: { type: String, required: true },
    daysInMonth: { type: Number, required: true },
    pricePerEmployee: { type: Number, required: true },
    currency: { type: String, default: "INR" },
    lines: { type: [invoiceLineSchema], default: [] },
    /** Paid modules (Quotation & Billing): flat monthly price, charged for the days they were on. */
    addons: {
      type: [{ key: String, name: String, price: Number, days: Number, freeDays: Number, firstDay: String, lastDay: String, amount: Number, _id: false }],
      default: [],
    },
    employees: { type: Number, default: 0 },
    employeeDays: { type: Number, default: 0 },
    freeEmployeeDays: { type: Number, default: 0 },
    trialEndsOn: { type: String, default: null },
    subtotal: { type: Number, required: true },
    gstPercent: { type: Number, default: 0 },
    gstAmount: { type: Number, default: 0 },
    total: { type: Number, required: true },
    status: { type: String, enum: ["unpaid", "paid", "void"], default: "unpaid" },
    issuedAt: { type: Date, required: true },
    dueOn: { type: String, default: null },
    paidAt: { type: Date, default: null },
    paymentNote: { type: String, default: "" },
    billTo: party,
    seller: { ...party, upi: String },
  },
  { timestamps: true },
);
invoiceSchema.index({ companyId: 1, period: 1 }, { unique: true });
invoiceSchema.index({ status: 1, period: -1 });
export const Invoice = model("Invoice", invoiceSchema);

const counterSchema = new Schema({ _id: { type: String, required: true }, seq: { type: Number, default: 0 } });
export const Counter = model("Counter", counterSchema);

/* Money received against an invoice. Recorded by ChefoTech today (UPI / bank
   transfer / cash); the online gateway writes here too once it is switched on. */
const paymentSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", required: true, index: true },
    invoiceId: { type: ObjectId, ref: "Invoice", required: true, index: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: "INR" },
    method: { type: String, enum: ["upi", "bank_transfer", "cash", "cheque", "card", "netbanking", "other"], required: true },
    status: { type: String, enum: ["created", "succeeded", "failed", "refunded"], default: "succeeded" },
    provider: { type: String, default: "manual" },
    reference: { type: String, default: "" },
    note: { type: String, default: "" },
    paidAt: { type: Date, required: true },
    recordedBy: { type: String, default: "" },
  },
  { timestamps: true },
);
export const Payment = model("Payment", paymentSchema);
