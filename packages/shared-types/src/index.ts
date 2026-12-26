/* ChefoTrack shared contract — the vocabulary the API, the owner portal and the
   Android app agree on. The Android app mirrors these strings in
   `in.chefotech.chefotrack.field.data.api.Contract`. Change one, change both. */

export const ROLES = ["super_admin", "company_owner", "company_admin", "supervisor", "accountant", "manager", "employee"] as const;
export type Role = (typeof ROLES)[number];

/** Owner-side staff the owner invites to the portal. Each one's access is set under Settings → Role permissions. */
export const STAFF_ROLES = ["company_admin", "supervisor", "accountant", "manager"] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];
/** Everyone who signs in to the owner portal for a company. */
export const PORTAL_ROLES = ["company_owner", ...STAFF_ROLES] as const;

/** Quotation & Billing permissions (customers, quotations, work orders, invoices, payments). */
export const BUSINESS_PERMISSIONS = [
  "customers.view",
  "customers.manage",
  "quotations.view",
  "quotations.manage",
  "quotations.approve",
  "workorders.view",
  "workorders.manage",
  "invoices.view",
  "invoices.manage",
  "invoices.issue",
  "payments.view",
  "payments.record",
  "payments.confirm",
  "refunds.manage",
  "finance.reports",
  "templates.manage",
  "finance.settings",
] as const;
export type BusinessPermission = (typeof BUSINESS_PERMISSIONS)[number];

/** Permission keys a company owner can grant to admins, supervisors, accountants and managers. */
export const PERMISSIONS = [
  ...BUSINESS_PERMISSIONS,
  "employees.view",
  "employees.manage",
  "attendance.view",
  "attendance.manage",
  "tracking.view",
  "history.view",
  "zones.view",
  "zones.manage",
  "breaks.view",
  "leaves.view",
  "leaves.approve",
  "corrections.approve",
  "reports.view",
  "reports.export",
  "notifications.view",
  "settings.manage",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const ATTENDANCE_STATUSES = [
  "present",
  "absent",
  "late",
  "half_day",
  "on_leave",
  "holiday",
  "weekly_off",
  "pending",
  "incomplete",
] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export const EMPLOYMENT_STATUSES = ["invited", "active", "suspended", "inactive"] as const;
export type EmploymentStatus = (typeof EMPLOYMENT_STATUSES)[number];

export const ZONE_TYPES = [
  "office",
  "branch",
  "customer_location",
  "project_site",
  "construction_site",
  "delivery_zone",
  "custom",
] as const;
export type ZoneType = (typeof ZONE_TYPES)[number];

export const LEAVE_TYPES = ["casual", "sick", "paid", "unpaid"] as const;
export type LeaveType = (typeof LEAVE_TYPES)[number];

/** How fresh a location is, as the owner sees it. Never shown as "live" unless it is. */
export const FRESHNESS = ["live", "delayed", "last_known", "none"] as const;
export type Freshness = (typeof FRESHNESS)[number];

/** Tracking session state, as last verified by the server (never assumed). */
export const TRACKING_STATES = ["active", "interrupted", "permission_lost", "gps_off", "stopped"] as const;
export type TrackingState = (typeof TRACKING_STATES)[number];

export const GEOFENCE_EVENT_TYPES = ["enter", "exit"] as const;
export type GeofenceEventType = (typeof GEOFENCE_EVENT_TYPES)[number];

/** Socket.IO events the server sends to owner-side clients. */
export const SOCKET_EVENTS = {
  location: "employee:location",
  checkedIn: "employee:checked-in",
  checkedOut: "employee:checked-out",
  trackingStatus: "employee:tracking-status",
  zoneEnter: "employee:zone-enter",
  zoneExit: "employee:zone-exit",
  breakStart: "employee:break-start",
  breakEnd: "employee:break-end",
  attendanceUpdated: "attendance:updated",
  notificationNew: "notification:new",
} as const;

export interface ApiError {
  error: { code: string; message: string; details?: unknown };
}

export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
}

export interface LiveEmployee {
  employeeId: string;
  code: string;
  name: string;
  photoUrl?: string | null;
  department?: string | null;
  supervisorId?: string | null;
  attendanceState: "checked_in" | "on_break" | "checked_out" | "not_checked_in";
  trackingState: TrackingState | null;
  freshness: Freshness;
  location: null | {
    lat: number;
    lng: number;
    accuracy: number | null;
    speed: number | null;
    battery: number | null;
    network: string | null;
    deviceTime: string;
    receivedAt: string;
    address?: string | null;
  };
  zone: null | { id: string; name: string; inside: boolean };
  outsideAssignedZones: boolean;
}

/** One point as the Android app sends it (batch upload). `clientId` makes the upload idempotent. */
export interface LocationPointInput {
  clientId: string;
  lat: number;
  lng: number;
  accuracy?: number | null;
  speed?: number | null;
  bearing?: number | null;
  altitude?: number | null;
  battery?: number | null;
  network?: string | null;
  provider?: string | null;
  isMock?: boolean | null;
  trackingState?: string | null;
  deviceTime: string;
}
