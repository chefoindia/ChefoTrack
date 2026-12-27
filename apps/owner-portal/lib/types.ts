/* Response shapes of ChefoTrack Core, as the portal reads them.
   The vocabulary (roles, permissions, statuses, socket events, LiveEmployee) comes from @chefotrack/shared-types. */
import type {
  AttendanceStatus,
  EmploymentStatus,
  LeaveType,
  LiveEmployee,
  Permission,
  Role,
  TrackingState,
  ZoneType,
} from "@chefotrack/shared-types";

export type { LiveEmployee, Permission, Role };

export interface Paged<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
}

export interface Ref {
  _id: string;
  name: string;
}

export interface Company {
  _id: string;
  name: string;
  code: string;
  email: string;
  phone: string;
  address?: { line?: string; city?: string; state?: string; pin?: string };
  industry?: string;
  logoUrl?: string | null;
  timezone: string;
  status: "active" | "suspended" | "deactivated";
  ownerUserId?: string;
  emailVerifiedAt?: string | null;
  createdAt?: string;
}

export interface User {
  _id: string;
  companyId: string | null;
  role: Role;
  name: string;
  email?: string;
  phone?: string;
  status: "invited" | "active" | "suspended" | "inactive";
  employeeId?: string | null;
  emailVerifiedAt?: string | null;
  lastLoginAt?: string | null;
  notificationPrefs?: { email: boolean; browser: boolean };
  createdAt?: string;
}

export interface MeResponse {
  user: User;
  company: Company | null;
  employee: unknown;
  permissions: Permission[];
}

export interface AuthResponse {
  accessToken: string;
  user: User;
  company: Company | null;
  employee: unknown;
  devVerificationLink?: string;
  /** Development only: the 4-digit e-mail verification code. */
  devVerificationCode?: string;
}

export interface Invitation {
  link: string;
  companyCode: string;
  employeeCode?: string;
  emailed: boolean;
  expiresInHours: number;
}

export interface Shift {
  _id: string;
  name: string;
  start: string;
  end: string;
  graceMinutes: number;
  breakMinutes: number;
  workingDays: number[];
  isDefault: boolean;
}

export interface Employee {
  _id: string;
  code: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  photoUrl?: string | null;
  departmentId?: Ref | null;
  designationId?: Ref | null;
  supervisorUserId?: (Ref & { email?: string; role?: Role }) | null;
  joiningDate?: string | null;
  status: EmploymentStatus;
  zoneIds?: (Ref & { type?: ZoneType; active?: boolean })[] | string[];
  shiftId?: (Ref & { start: string; end: string }) | null;
  trackingConsentAt?: string | null;
  userId?: string | null;
  createdAt?: string;
}

export interface Device {
  _id: string;
  deviceId: string;
  manufacturer?: string;
  model?: string;
  osVersion?: string;
  appVersion?: string;
  lastSeenAt?: string;
}

export interface TrackingSession {
  _id: string;
  employeeId: string | Ref;
  state: TrackingState;
  startedAt: string;
  stoppedAt?: string | null;
  lastHeartbeatAt?: string | null;
  lastLocationAt?: string | null;
  serviceConfirmedAt?: string | null;
  diagnostics?: {
    locationPermission?: string;
    backgroundPermission?: boolean;
    gpsEnabled?: boolean;
    batteryOptimized?: boolean;
    serviceRunning?: boolean;
    notificationPermission?: boolean;
    battery?: number;
    network?: string;
    appVersion?: string;
    pendingUploads?: number;
    at?: string;
  };
  interruptions?: { at: string; reason?: string; resolvedAt?: string | null }[];
  pointCount?: number;
}

export interface LastLocation {
  lat: number;
  lng: number;
  accuracy?: number | null;
  speed?: number | null;
  battery?: number | null;
  network?: string | null;
  deviceTime?: string;
  receivedAt?: string;
  address?: string | null;
}

export interface EmployeeProfile {
  employee: Employee;
  account: { _id: string; status: User["status"]; lastLoginAt?: string | null; email?: string; phone?: string } | null;
  devices: Device[];
  trackingSession: TrackingSession | null;
  lastLocation: LastLocation | null;
}

export interface Fix {
  at?: string | null;
  deviceAt?: string | null;
  lat?: number | null;
  lng?: number | null;
  accuracy?: number | null;
  address?: string | null;
  zoneId?: string | null;
  zoneName?: string | null;
  insideZone?: boolean | null;
  zoneDistance?: number | null;
  source?: "app" | "manual" | "correction" | "system";
}

export interface Attendance {
  _id: string;
  employeeId: string | (Ref & { code: string; photoUrl?: string | null });
  date: string;
  state: "open" | "on_break" | "closed";
  status: AttendanceStatus;
  checkIn?: Fix;
  checkOut?: Fix;
  workedMinutes: number;
  breakMinutes: number;
  overtimeMinutes: number;
  late: boolean;
  lateMinutes: number;
  earlyDeparture: boolean;
  earlyMinutes: number;
  /** Each time the employee checked in again after checking out that day; the gaps are not worked. */
  resumes?: { checkedOutAt?: string; at?: string; reason: string; note: string }[];
  offDutyMinutes?: number;
  flags: string[];
  manual: boolean;
  note?: string;
  shift?: { name?: string; start?: string; end?: string; startAt?: string; endAt?: string };
}

export interface BreakRecord {
  _id: string;
  employeeId: string | (Ref & { code: string });
  attendanceId: string;
  type: string;
  startAt: string;
  endAt?: string | null;
  minutes: number;
}

export interface Correction {
  _id: string;
  employeeId: string | (Ref & { code: string });
  attendanceId?: string | null;
  date: string;
  requestedCheckIn?: string | null;
  requestedCheckOut?: string | null;
  reason: string;
  status: "pending" | "approved" | "rejected";
  reviewNote?: string;
  reviewedAt?: string | null;
  createdAt: string;
}

export interface Zone {
  _id: string;
  name: string;
  type: ZoneType;
  shape: "circle" | "polygon";
  center: { lat: number; lng: number };
  radius: number;
  address?: string;
  active: boolean;
  workingHours?: { start?: string | null; end?: string | null };
  supervisorUserIds?: (Ref & { email?: string })[];
  assignedEmployees?: number;
  insideNow?: number;
}

export interface GeofenceEvent {
  _id: string;
  employeeId: (Ref & { code: string }) | string | null;
  zoneId: (Ref & { type?: ZoneType }) | string | null;
  type: "enter" | "exit";
  at: string;
  source: "server" | "device" | "check_in" | "check_out";
  lat?: number;
  lng?: number;
  accuracy?: number;
  distance?: number;
  durationMinutes?: number | null;
}

export interface LeaveRequest {
  _id: string;
  employeeId: (Ref & { code: string; photoUrl?: string | null }) | string;
  type: LeaveType;
  from: string;
  to: string;
  halfDay: boolean;
  days: number;
  reason: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
  reviewedBy?: Ref | string | null;
  reviewedAt?: string | null;
  reviewNote?: string;
  createdAt: string;
}

export interface LeaveBalance {
  type: LeaveType;
  quota: number;
  used: number;
  pending: number;
  available: number | null;
}

export interface AppNotification {
  _id: string;
  type: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  readAt?: string | null;
  createdAt: string;
}

export interface StaffUser extends User {
  directReports: number;
  zones: Ref[];
}

export interface DashboardBilling {
  pricePerEmployee: number;
  gstPercent: number;
  activeEmployees: number;
  monthlyEstimate: number;
  trialEndsAt: string | null;
}

export interface NotificationChannel {
  inApp: boolean;
  email: boolean;
}

export interface CompanySettings {
  attendance: {
    weeklyOffDays: number[];
    lateAfterMinutes: number;
    earlyDepartureMinutes: number;
    minWorkingMinutes: number;
    halfDayMinutes: number;
    fullDayMinutes: number;
    overtimeEnabled: boolean;
    overtimeAfterMinutes: number;
    lockAfterDays: number;
    requireLocation: boolean;
    requireGeofence: boolean;
    checkInRadiusMeters: number;
    maxAccuracyMeters: number;
    earliestCheckInMinutes: number;
    autoCheckoutAfterMinutes: number;
  };
  tracking: {
    movingIntervalSec: number;
    lowMovementIntervalSec: number;
    stationaryIntervalSec: number;
    distanceFilterMeters: number;
    staleAfterMinutes: number;
    trackDuringBreaks: boolean;
    heartbeatIntervalSec: number;
  };
  breaks: { allowedMinutes: number; types: string[]; longBreakAlertMinutes: number };
  leave: { types: { type: LeaveType; annualQuota: number }[] };
  holidays: { date: string; name: string }[];
  notifications: Record<string, NotificationChannel>;
  permissions: { company_admin: Permission[]; supervisor: Permission[]; accountant?: Permission[]; manager?: Permission[] };
  retention: { locationDays: number };
  /** Older company documents may lack some keys: a missing boolean means on, missing minutes means 15. */
  features?: Partial<CompanyFeatures>;
  tasks?: Partial<TaskSettings>;
}

export interface CompanyFeatures {
  leaves: boolean;
  breaks: boolean;
  sops: boolean;
  corrections: boolean;
  recheckIn: boolean;
  voiceAnnouncements: boolean;
  missedCheckInAlarm: boolean;
  missedCheckInAlarmMinutes: number;
  zones: boolean;
  tasks: boolean;
  /** The Employee tracking module as a whole (paid per active employee; on unless turned off).
      Off: every employee feature is off and the employee pages are hidden. */
  workforce: boolean;
  /** Live location tracking during duty (on unless turned off). Off: no Live map, no Location history. */
  tracking: boolean;
  /** The Attendance page in this portal (on unless turned off). */
  attendance: boolean;
  /** Customer list (opt-in). */
  customers: boolean;
  /** Quotation & Billing (opt-in; needs customers). */
  billing: boolean;
  /** Sections of Quotation & Billing (on unless switched off; only while billing is on). */
  quotations: boolean;
  workOrders: boolean;
  invoices: boolean;
  /** The Payments page; recording payments on invoices and quotations works either way. */
  payments: boolean;
  /** Credit notes and refunds; off while invoices are off. */
  creditNotes: boolean;
  financeReports: boolean;
}

export type TaskFieldType = "text" | "textarea" | "number" | "date" | "select" | "yes_no";
export interface TaskFieldDef {
  key: string;
  label: string;
  type: TaskFieldType;
  required: boolean;
  options: string[];
  hint: string;
}
export interface TaskSettings {
  requireDeadline: boolean;
  usePriority: boolean;
  allowKeyPoints: boolean;
  allowAttachments: boolean;
  createFields: TaskFieldDef[];
  proofPhotosMin: number;
  proofPhotosMax: number;
  cameraOnly: boolean;
  proofNote: "off" | "optional" | "required";
  submitFields: TaskFieldDef[];
  requireApproval: boolean;
  allowLateSubmission: boolean;
  reminderMinutes: number;
}
export type TaskStatus = "open" | "submitted" | "rework" | "approved" | "cancelled";
export type TaskPriority = "low" | "normal" | "high" | "urgent";
export interface TaskAnswer {
  key: string;
  label: string;
  type: TaskFieldType;
  value: string | number | boolean;
}
export interface TaskFile {
  url: string;
  name: string;
  mime: string;
  size: number;
}
export interface TaskPhoto {
  url: string;
  capturedAt: string | null;
  lat: number | null;
  lng: number | null;
  accuracy: number | null;
  source: string;
}
export interface TaskSubmission {
  _id: string;
  at: string;
  photos: TaskPhoto[];
  note: string;
  answers: TaskAnswer[];
  late: boolean;
  address: string | null;
  decision: "approved" | "rework" | null;
  decidedAt: string | null;
  decidedBy: Ref | null;
  reviewNote: string;
}
type TaskAssignee = { _id: string; name: string; code: string; photoUrl?: string | null; phone?: string; email?: string };
export interface TaskListItem {
  _id: string;
  number: number;
  ref: string;
  title: string;
  assigneeId: TaskAssignee;
  priority: TaskPriority;
  deadline: string | null;
  status: TaskStatus;
  overdue: boolean;
  seenAt: string | null;
  submittedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  submissionCount: number;
  lastPhotos: string[];
  lastReviewNote: string | null;
  attachments: TaskFile[];
  keyPoints: string[];
}
export interface Task extends Omit<TaskListItem, "lastPhotos" | "submissionCount" | "lastReviewNote"> {
  description: string;
  details: TaskAnswer[];
  proof: { photosMin: number; photosMax: number; cameraOnly: boolean; note: string; fields: TaskFieldDef[]; requireApproval: boolean; allowLate: boolean };
  submissions: TaskSubmission[];
  createdBy: Ref;
  cancelledAt: string | null;
  cancelReason: string;
}
export interface TaskSummary {
  open: number;
  submitted: number;
  rework: number;
  approved: number;
  cancelled: number;
  overdue: number;
  dueToday: number;
  active: number;
}

export interface SettingsResponse {
  company: Company;
  settings: CompanySettings;
  shifts: Shift[];
  departments: Ref[];
  designations: Ref[];
  billing: { pricePerEmployee: number; gstPercent: number; currency: string; freeTrialDays: number; addons?: Record<string, { name: string; price: number }> };
  permissionCatalog: Permission[];
}

export interface DashboardResponse {
  date: string;
  timezone: string;
  counts: {
    total: number;
    checkedIn: number;
    onBreak: number;
    checkedOut: number;
    notCheckedIn: number;
    late: number;
    onLeave: number;
    absent: number;
    weeklyOff: number;
    holiday: number;
  };
  tracking: { live: number; delayed: number; interrupted: number; insideZone: number; outsideZone: number };
  pending: { leaves: number; corrections: number };
  zones: number;
  trend: { date: string; present: number; late: number; halfDay: number; absent: number; onLeave: number; workedHours: number }[];
  activity: { type: string; at: string; text: string; late: boolean }[];
  billing: DashboardBilling;
}

export interface LiveResponse {
  serverTime: string;
  staleAfterMinutes: number;
  items: LiveEmployee[];
}

export interface HistoryPoint {
  lat: number;
  lng: number;
  accuracy: number | null;
  speed: number | null;
  battery: number | null;
  t: string;
  delayed: boolean;
  isMock: boolean | null;
}

export interface HistoryResponse {
  employee: Ref & { code: string; photoUrl?: string | null };
  date: string;
  timezone: string;
  attendance: Attendance[];
  points: HistoryPoint[];
  /** [lat, lng, ISO time] per continuous stretch; follows the roads when `snapped`. */
  segments: [number, number, string][][];
  snapped?: boolean;
  gaps: { from: string; to: string; minutes: number; fromAddress?: string | null; toAddress?: string | null }[];
  stops: { lat: number; lng: number; from: string; to: string; minutes: number; address?: string | null }[];
  /** Street addresses (null while a lookup is still running; filled on the next load). */
  addresses?: {
    start: string | null;
    end: string | null;
    fixes: Record<string, { in: string | null; out: string | null }>;
    zoneEvents: Record<string, string | null>;
  };
  distanceMeters: number;
  pointCount: number;
  downsampled: boolean;
  zoneEvents: GeofenceEvent[];
  breaks: BreakRecord[];
  interruptions: { at: string; reason?: string; resolvedAt?: string | null }[];
  zones: Pick<Zone, "_id" | "name" | "center" | "radius" | "type">[];
  start: HistoryPoint | null;
  end: HistoryPoint | null;
}

export interface ActivityEvent {
  at: string;
  type: string;
  title: string;
  detail?: string;
  lat?: number | null;
  lng?: number | null;
}

export interface ReportTable {
  title: string;
  columns: { key: string; label: string }[];
  rows: Record<string, string | number | null>[];
}

export interface AuditEntry {
  _id: string;
  companyId?: string | null;
  actorId?: string | null;
  actorRole?: string | null;
  actorName?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
  meta?: unknown;
  ip?: string | null;
  createdAt: string;
}

export interface SupportRequest {
  _id: string;
  companyId: string | (Ref & { code: string });
  userId: string | (Ref & { email?: string });
  subject: string;
  message: string;
  status: "open" | "in_progress" | "resolved";
  reply?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface SessionRow {
  _id: string;
  platform: "web" | "android";
  userAgent?: string;
  ip?: string;
  lastUsedAt?: string;
  createdAt?: string;
  expiresAt?: string;
}

/** Populated reference or bare id → display name. */
export const refName = (v: unknown, fallback = "—"): string =>
  v && typeof v === "object" && "name" in (v as object) ? String((v as { name: string }).name) : fallback;
export const refId = (v: unknown): string | null =>
  v == null ? null : typeof v === "string" ? v : typeof v === "object" && "_id" in (v as object) ? String((v as { _id: string })._id) : null;

/* ---------------- e-mail codes (4-digit OTP) ---------------- */

export interface OtpRequestResponse {
  ok: boolean;
  message?: string;
  expiresInSeconds?: number;
  resendAfterSeconds?: number;
  /** Development only (mail off). Never rely on it. */
  devCode?: string;
}

export interface OtpVerifyResponse {
  resetToken: string;
  expiresInSeconds: number;
}

export interface VerifyEmailSendResponse {
  ok: boolean;
  alreadyVerified?: boolean;
  resendAfterSeconds?: number;
  devCode?: string;
}

/* ---------------- SOPs ---------------- */

export type SopStatus = "draft" | "published" | "archived";

export interface SopAttachment {
  url: string;
  name: string;
}

export interface SopAudience {
  all: boolean;
  departmentIds: string[];
}

export interface Sop {
  _id: string;
  companyId: string;
  title: string;
  category: string;
  body: string;
  attachments: SopAttachment[];
  audience: SopAudience;
  requireAck: boolean;
  version: number;
  status: SopStatus;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type SopListItem = Sop & { ackCount: number; audienceCount: number };

export interface SopPerson {
  _id: string;
  name: string;
  code?: string;
}

export interface SopDetailResponse {
  sop: Sop;
  acknowledged: { employee: SopPerson; at: string }[];
  pending: SopPerson[];
}

export interface SopInput {
  title: string;
  category?: string;
  body: string;
  audience?: SopAudience;
  requireAck?: boolean;
  publish?: boolean;
}
