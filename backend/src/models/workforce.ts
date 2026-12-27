import { Schema, model, InferSchemaType, HydratedDocument } from "mongoose";
import { ATTENDANCE_STATUSES, LEAVE_TYPES, TRACKING_STATES, ZONE_TYPES } from "@chefotrack/shared-types";

const { ObjectId } = Schema.Types;

const fix = {
  at: { type: Date, default: null }, // SERVER time — authoritative
  deviceAt: { type: Date, default: null }, // device clock, reference only
  lat: { type: Number, default: null },
  lng: { type: Number, default: null },
  accuracy: { type: Number, default: null },
  address: { type: String, default: null },
  zoneId: { type: ObjectId, ref: "Zone", default: null },
  zoneName: { type: String, default: null },
  insideZone: { type: Boolean, default: null },
  zoneDistance: { type: Number, default: null }, // metres from the zone centre
  source: { type: String, enum: ["app", "manual", "correction", "system"], default: "app" },
};

/* ---------------- Attendance (one per employee per shift date) ---------------- */
const attendanceSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", required: true },
    employeeId: { type: ObjectId, ref: "Employee", required: true },
    date: { type: String, required: true }, // YYYY-MM-DD, the shift's start date in the company zone
    shift: {
      shiftId: { type: ObjectId, ref: "Shift", default: null },
      name: String,
      start: String,
      end: String,
      graceMinutes: Number,
      startAt: Date,
      endAt: Date,
    },
    state: { type: String, enum: ["open", "on_break", "closed"], default: "open" },
    status: { type: String, enum: ATTENDANCE_STATUSES, default: "pending" },
    checkIn: fix,
    checkOut: fix,
    workedMinutes: { type: Number, default: 0 },
    breakMinutes: { type: Number, default: 0 },
    overtimeMinutes: { type: Number, default: 0 },
    late: { type: Boolean, default: false },
    lateMinutes: { type: Number, default: 0 },
    earlyDeparture: { type: Boolean, default: false },
    earlyMinutes: { type: Number, default: 0 },
    trackingSessionId: { type: ObjectId, ref: "TrackingSession", default: null },
    flags: { type: [String], default: [] }, // e.g. poor_accuracy, outside_zone, mock_location
    manual: { type: Boolean, default: false },
    note: { type: String, default: "" },
    /**
     * Each time the employee checked in again after checking out the same day. The time between
     * checkedOutAt and at is off duty and is not counted as worked.
     */
    resumes: {
      type: [
        {
          checkedOutAt: Date,
          at: Date,
          reason: String,
          note: String,
          lat: Number,
          lng: Number,
          accuracy: Number,
          _id: false,
        },
      ],
      default: [],
    },
    offDutyMinutes: { type: Number, default: 0 },
  },
  { timestamps: true },
);
attendanceSchema.index({ companyId: 1, employeeId: 1, date: 1 }, { unique: true });
attendanceSchema.index({ companyId: 1, date: 1, status: 1 });
attendanceSchema.index({ companyId: 1, state: 1 });
export type AttendanceDoc = HydratedDocument<InferSchemaType<typeof attendanceSchema>>;
export const Attendance = model("Attendance", attendanceSchema);

/* ---------------- Attendance corrections ---------------- */
const correctionSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", required: true },
    employeeId: { type: ObjectId, ref: "Employee", required: true },
    attendanceId: { type: ObjectId, ref: "Attendance", default: null },
    date: { type: String, required: true },
    requestedCheckIn: { type: Date, default: null },
    requestedCheckOut: { type: Date, default: null },
    reason: { type: String, required: true },
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
    requestedBy: { type: ObjectId, ref: "User", required: true },
    reviewedBy: { type: ObjectId, ref: "User", default: null },
    reviewedAt: { type: Date, default: null },
    reviewNote: { type: String, default: "" },
  },
  { timestamps: true },
);
correctionSchema.index({ companyId: 1, status: 1, createdAt: -1 });
export const AttendanceCorrection = model("AttendanceCorrection", correctionSchema);

/* ---------------- Breaks ---------------- */
const breakSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", required: true },
    employeeId: { type: ObjectId, ref: "Employee", required: true },
    attendanceId: { type: ObjectId, ref: "Attendance", required: true },
    type: { type: String, default: "break" },
    startAt: { type: Date, required: true },
    endAt: { type: Date, default: null },
    minutes: { type: Number, default: 0 },
    /** When the "break running long" alert went out, so it is sent once per break. */
    longAlertAt: { type: Date, default: null },
    startLat: Number,
    startLng: Number,
    endLat: Number,
    endLng: Number,
  },
  { timestamps: true },
);
breakSchema.index({ companyId: 1, employeeId: 1, startAt: -1 });
breakSchema.index({ attendanceId: 1 });
export const BreakRecord = model("BreakRecord", breakSchema);

/* ---------------- Tracking session ---------------- */
const trackingSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", required: true },
    employeeId: { type: ObjectId, ref: "Employee", required: true },
    attendanceId: { type: ObjectId, ref: "Attendance", required: true },
    deviceId: { type: String, default: null },
    state: { type: String, enum: TRACKING_STATES, default: "active" },
    /** True once the app has confirmed its foreground service is running. */
    serviceConfirmedAt: { type: Date, default: null },
    startedAt: { type: Date, required: true },
    stoppedAt: { type: Date, default: null },
    lastHeartbeatAt: { type: Date, default: null },
    lastLocationAt: { type: Date, default: null },
    diagnostics: {
      locationPermission: String, // "precise" | "approximate" | "denied"
      backgroundPermission: Boolean,
      gpsEnabled: Boolean,
      batteryOptimized: Boolean,
      serviceRunning: Boolean,
      notificationPermission: Boolean,
      battery: Number,
      network: String,
      appVersion: String,
      pendingUploads: Number,
      at: Date,
    },
    interruptions: { type: [{ at: Date, reason: String, resolvedAt: Date, _id: false }], default: [] },
    pointCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);
trackingSchema.index({ companyId: 1, stoppedAt: 1, state: 1 });
trackingSchema.index({ employeeId: 1, startedAt: -1 });
export type TrackingDoc = HydratedDocument<InferSchemaType<typeof trackingSchema>>;
export const TrackingSession = model("TrackingSession", trackingSchema);

/* ---------------- Location records (high volume; retention job prunes) ---------------- */
const locationSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", required: true },
    employeeId: { type: ObjectId, ref: "Employee", required: true },
    sessionId: { type: ObjectId, ref: "TrackingSession", default: null },
    attendanceId: { type: ObjectId, ref: "Attendance", default: null },
    clientId: { type: String, required: true },
    loc: { type: { type: String, enum: ["Point"], default: "Point" }, coordinates: { type: [Number], required: true } },
    accuracy: { type: Number, default: null },
    speed: { type: Number, default: null },
    bearing: { type: Number, default: null },
    altitude: { type: Number, default: null },
    battery: { type: Number, default: null },
    network: { type: String, default: null },
    provider: { type: String, default: null },
    isMock: { type: Boolean, default: null },
    trackingState: { type: String, default: null },
    deviceTime: { type: Date, required: true },
    receivedAt: { type: Date, required: true },
    /** Arrived more than two minutes after it was recorded (offline queue). */
    delayed: { type: Boolean, default: false },
  },
  { versionKey: false },
);
locationSchema.index({ employeeId: 1, clientId: 1 }, { unique: true });
locationSchema.index({ companyId: 1, employeeId: 1, deviceTime: 1 });
locationSchema.index({ companyId: 1, receivedAt: 1 });
locationSchema.index({ loc: "2dsphere" });
export const LocationRecord = model("LocationRecord", locationSchema);

/* ---------------- Latest location per employee (what the live map reads) ---------------- */
const lastLocationSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", required: true, index: true },
    employeeId: { type: ObjectId, ref: "Employee", required: true, unique: true },
    sessionId: { type: ObjectId, ref: "TrackingSession", default: null },
    lat: Number,
    lng: Number,
    accuracy: Number,
    speed: Number,
    battery: Number,
    network: String,
    isMock: Boolean,
    deviceTime: Date,
    receivedAt: Date,
    address: { type: String, default: null },
    /** The spot `address` was looked up for; a new position within 50 m of it keeps the address. */
    addressLat: { type: Number, default: null },
    addressLng: { type: Number, default: null },
    /** zoneId → server-decided state, with hysteresis. */
    zoneStates: { type: Map, of: new Schema({ inside: Boolean, since: Date }, { _id: false }), default: {} },
  },
  { timestamps: true },
);
export const LastLocation = model("LastLocation", lastLocationSchema);

/* ---------------- Zones ---------------- */
const zoneSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", required: true },
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: ZONE_TYPES, default: "office" },
    /** "circle" today; "polygon" reserved — `polygon` holds [lng, lat] rings when it lands. */
    shape: { type: String, enum: ["circle", "polygon"], default: "circle" },
    center: { lat: { type: Number, required: true }, lng: { type: Number, required: true } },
    radius: { type: Number, required: true, min: 20, max: 50000 },
    polygon: { type: [[Number]], default: undefined },
    address: { type: String, default: "" },
    active: { type: Boolean, default: true },
    workingHours: { start: { type: String, default: null }, end: { type: String, default: null } },
    supervisorUserIds: [{ type: ObjectId, ref: "User" }],
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
zoneSchema.index({ companyId: 1, deletedAt: 1, active: 1 });
export type ZoneDoc = HydratedDocument<InferSchemaType<typeof zoneSchema>>;
export const Zone = model("Zone", zoneSchema);

/* ---------------- Geofence events ---------------- */
const geofenceSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", required: true },
    employeeId: { type: ObjectId, ref: "Employee", required: true },
    zoneId: { type: ObjectId, ref: "Zone", required: true },
    type: { type: String, enum: ["enter", "exit"], required: true },
    at: { type: Date, required: true }, // time of the fix that decided it
    source: { type: String, enum: ["server", "device", "check_in", "check_out"], default: "server" },
    lat: Number,
    lng: Number,
    accuracy: Number,
    distance: Number,
    durationMinutes: { type: Number, default: null }, // on exit: time inside since the enter
    deviceReported: { type: Boolean, default: false }, // the phone's geofence also fired
  },
  { timestamps: true },
);
geofenceSchema.index({ companyId: 1, at: -1 });
geofenceSchema.index({ companyId: 1, employeeId: 1, at: -1 });
geofenceSchema.index({ companyId: 1, zoneId: 1, at: -1 });
export const GeofenceEvent = model("GeofenceEvent", geofenceSchema);

/* ---------------- Leave ---------------- */
const leaveSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", required: true },
    employeeId: { type: ObjectId, ref: "Employee", required: true },
    type: { type: String, enum: LEAVE_TYPES, required: true },
    from: { type: String, required: true },
    to: { type: String, required: true },
    halfDay: { type: Boolean, default: false },
    days: { type: Number, required: true },
    reason: { type: String, default: "" },
    status: { type: String, enum: ["pending", "approved", "rejected", "cancelled"], default: "pending" },
    reviewedBy: { type: ObjectId, ref: "User", default: null },
    reviewedAt: { type: Date, default: null },
    reviewNote: { type: String, default: "" },
  },
  { timestamps: true },
);
leaveSchema.index({ companyId: 1, status: 1, from: 1 });
leaveSchema.index({ companyId: 1, employeeId: 1, from: 1 });
export const LeaveRequest = model("LeaveRequest", leaveSchema);

/* ---------------- Tasks ----------------
   The owner (or an admin / supervisor) assigns a piece of work to one employee; the employee
   submits proof, photos taken with the camera plus whatever the company's task settings ask for,
   and the owner approves it or sends it back. The proof rules and the custom fields are copied
   onto the task when it is created, so changing the settings later never breaks an open task. */
const taskAnswerSchema = new Schema(
  { key: String, label: String, type: { type: String }, value: Schema.Types.Mixed },
  { _id: false },
);
const taskFieldDefSchema = new Schema(
  { key: String, label: String, type: { type: String }, required: Boolean, options: [String], hint: String },
  { _id: false },
);
const taskSubmissionSchema = new Schema(
  {
    at: { type: Date, required: true },
    photos: {
      type: [
        {
          url: String,
          capturedAt: { type: Date, default: null },
          lat: { type: Number, default: null },
          lng: { type: Number, default: null },
          accuracy: { type: Number, default: null },
          source: { type: String, default: "camera" },
          _id: false,
        },
      ],
      default: [],
    },
    note: { type: String, default: "" },
    answers: { type: [taskAnswerSchema], default: [] },
    late: { type: Boolean, default: false },
    address: { type: String, default: null },
    decision: { type: String, enum: [null, "approved", "rework"], default: null },
    decidedAt: { type: Date, default: null },
    decidedBy: { type: ObjectId, ref: "User", default: null },
    reviewNote: { type: String, default: "" },
  },
  { _id: true },
);
export const TASK_STATUSES = ["open", "submitted", "rework", "approved", "cancelled"] as const;
export const TASK_PRIORITIES = ["low", "normal", "high", "urgent"] as const;
const taskSchema = new Schema(
  {
    companyId: { type: ObjectId, ref: "Company", required: true },
    /** Per-company running number, shown as T-0001. */
    number: { type: Number, required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    keyPoints: { type: [String], default: [] },
    attachments: { type: [{ url: String, name: String, mime: String, size: Number, _id: false }], default: [] },
    assigneeId: { type: ObjectId, ref: "Employee", required: true },
    priority: { type: String, enum: TASK_PRIORITIES, default: "normal" },
    deadline: { type: Date, default: null },
    /** Answers to the company's custom task-form fields. */
    details: { type: [taskAnswerSchema], default: [] },
    status: { type: String, enum: TASK_STATUSES, default: "open" },
    /** What the employee must hand in, as set when the task was created. */
    proof: {
      photosMin: { type: Number, default: 1 },
      photosMax: { type: Number, default: 5 },
      cameraOnly: { type: Boolean, default: true },
      note: { type: String, default: "optional" },
      fields: { type: [taskFieldDefSchema], default: [] },
      requireApproval: { type: Boolean, default: true },
      allowLate: { type: Boolean, default: true },
    },
    submissions: { type: [taskSubmissionSchema], default: [] },
    seenAt: { type: Date, default: null },
    submittedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    cancelReason: { type: String, default: "" },
    reminderSentAt: { type: Date, default: null },
    overdueNotifiedAt: { type: Date, default: null },
    createdBy: { type: ObjectId, ref: "User", required: true },
    updatedBy: { type: ObjectId, ref: "User", default: null },
  },
  { timestamps: true },
);
taskSchema.index({ companyId: 1, number: 1 }, { unique: true });
taskSchema.index({ companyId: 1, status: 1, deadline: 1 });
taskSchema.index({ assigneeId: 1, status: 1, createdAt: -1 });
export type TaskDoc = HydratedDocument<InferSchemaType<typeof taskSchema>>;
export const Task = model("Task", taskSchema);
