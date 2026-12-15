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

export interface Plan {
  _id: string;
  key: string;
  name: string;
  description?: string;
  priceMonthly?: number | null;
  currency?: string;
  limits: {
    maxEmployees: number;
    maxSupervisors: number;
    maxZones: number;
    historyRetentionDays: number;
    reports: boolean;
    advancedAnalytics: boolean;
    exports: boolean;
  };
  active: boolean;
  sort: number;
}

export interface Entitlements {
  planKey: string;
  status: string;
  limits: Plan["limits"];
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
  permissions: { company_admin: Permission[]; supervisor: Permission[] };
  retention: { locationDays: number };
}

export interface SettingsResponse {
  company: Company;
  settings: CompanySettings;
  shifts: Shift[];
  departments: Ref[];
  designations: Ref[];
  subscription: Entitlements;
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
  subscription: Entitlements;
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
  segments: [number, number, string][][];
  gaps: { from: string; to: string; minutes: number }[];
  stops: { lat: number; lng: number; from: string; to: string; minutes: number }[];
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
