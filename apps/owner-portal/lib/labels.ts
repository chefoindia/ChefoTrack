import type { Freshness, Permission, TrackingState } from "@chefotrack/shared-types";

export type Tone = "neutral" | "brand" | "success" | "warning" | "danger" | "accent" | "info";

export const attendanceStatus: Record<string, { label: string; tone: Tone }> = {
  present: { label: "Present", tone: "success" },
  late: { label: "Late", tone: "warning" },
  half_day: { label: "Half day", tone: "accent" },
  absent: { label: "Absent", tone: "danger" },
  on_leave: { label: "On leave", tone: "info" },
  holiday: { label: "Holiday", tone: "neutral" },
  weekly_off: { label: "Weekly off", tone: "neutral" },
  pending: { label: "Not checked in", tone: "neutral" },
  incomplete: { label: "Incomplete", tone: "danger" },
};

export const attendanceState: Record<string, { label: string; tone: Tone }> = {
  open: { label: "Working", tone: "success" },
  on_break: { label: "On break", tone: "accent" },
  closed: { label: "Checked out", tone: "neutral" },
};

export const liveAttendanceState: Record<string, { label: string; tone: Tone }> = {
  checked_in: { label: "Checked in", tone: "success" },
  on_break: { label: "On break", tone: "accent" },
  checked_out: { label: "Checked out", tone: "neutral" },
  not_checked_in: { label: "Not checked in", tone: "neutral" },
};

export const employmentStatus: Record<string, { label: string; tone: Tone }> = {
  invited: { label: "Invited", tone: "info" },
  active: { label: "Active", tone: "success" },
  suspended: { label: "Suspended", tone: "warning" },
  inactive: { label: "Inactive", tone: "neutral" },
};

export const trackingState: Record<TrackingState, { label: string; tone: Tone; reason: string }> = {
  active: { label: "Tracking active", tone: "success", reason: "The phone is sending location updates." },
  interrupted: { label: "Interrupted", tone: "danger", reason: "No updates from the phone — the app may have been stopped or the phone is offline." },
  permission_lost: { label: "Permission lost", tone: "danger", reason: "Location permission was denied or background location was turned off." },
  gps_off: { label: "GPS off", tone: "danger", reason: "Location services (GPS) are turned off on the phone." },
  stopped: { label: "Stopped", tone: "neutral", reason: "Tracking ended with the working session." },
};

export const freshness: Record<Freshness, { label: string; tone: Tone; color: string }> = {
  live: { label: "Live", tone: "success", color: "#16a34a" },
  delayed: { label: "Delayed", tone: "warning", color: "#f59e0b" },
  last_known: { label: "Last known", tone: "neutral", color: "#8a94a6" },
  none: { label: "No location", tone: "neutral", color: "#c2c9d6" },
};

export const BAD_TRACKING: TrackingState[] = ["interrupted", "permission_lost", "gps_off"];

export const leaveStatus: Record<string, { label: string; tone: Tone }> = {
  pending: { label: "Pending", tone: "warning" },
  approved: { label: "Approved", tone: "success" },
  rejected: { label: "Rejected", tone: "danger" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

export const sopStatus: Record<string, { label: string; tone: Tone }> = {
  draft: { label: "Draft", tone: "neutral" },
  published: { label: "Published", tone: "success" },
  archived: { label: "Archived", tone: "warning" },
};

export const taskStatus: Record<string, { label: string; tone: Tone }> = {
  open: { label: "To do", tone: "info" },
  submitted: { label: "Waiting review", tone: "accent" },
  rework: { label: "Sent back", tone: "warning" },
  approved: { label: "Completed", tone: "success" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

export const taskPriority: Record<string, { label: string; tone: Tone }> = {
  low: { label: "Low", tone: "neutral" },
  normal: { label: "Normal", tone: "brand" },
  high: { label: "High", tone: "warning" },
  urgent: { label: "Urgent", tone: "danger" },
};

export const attendanceFlag: Record<string, { label: string; tone: Tone; hint: string }> = {
  mock_location: { label: "Mock location", tone: "danger", hint: "The phone reported a mock (fake) location provider." },
  poor_accuracy: { label: "Poor accuracy", tone: "warning", hint: "The location fix was less accurate than the company limit." },
  outside_zone: { label: "Outside zone", tone: "warning", hint: "Checked in or out outside the assigned zone." },
  non_working_day: { label: "Non-working day", tone: "info", hint: "Attendance on a weekly off or holiday." },
  auto_closed_missing_checkout: { label: "Auto-closed", tone: "danger", hint: "No check-out — the server closed the day automatically." },
};

export const zoneTypes: Record<string, string> = {
  office: "Office",
  branch: "Branch",
  customer_location: "Customer location",
  project_site: "Project site",
  construction_site: "Construction site",
  delivery_zone: "Delivery zone",
  custom: "Custom",
};

export const roleLabel: Record<string, string> = {
  super_admin: "ChefoTech admin",
  company_owner: "Owner",
  company_admin: "Admin",
  supervisor: "Supervisor",
  accountant: "Accountant",
  manager: "Manager",
  employee: "Employee",
};

export const notificationType: Record<string, { label: string; tone: Tone }> = {
  check_in: { label: "Check-in", tone: "success" },
  check_out: { label: "Check-out", tone: "neutral" },
  late: { label: "Late", tone: "warning" },
  zone_enter: { label: "Zone entry", tone: "brand" },
  zone_exit: { label: "Zone exit", tone: "accent" },
  not_checked_in: { label: "Not checked in", tone: "warning" },
  tracking_interrupted: { label: "Tracking", tone: "danger" },
  leave_request: { label: "Leave request", tone: "info" },
  leave_decided: { label: "Leave", tone: "info" },
  correction_request: { label: "Correction", tone: "info" },
  correction_decided: { label: "Correction", tone: "info" },
  auto_checkout: { label: "Auto check-out", tone: "danger" },
  "sop.published": { label: "SOP", tone: "brand" },
  "support.request": { label: "Support", tone: "warning" },
};

export const notificationRules: { key: string; label: string; hint: string }[] = [
  { key: "checkIn", label: "Check-in", hint: "An employee checks in" },
  { key: "checkOut", label: "Check-out", hint: "An employee checks out" },
  { key: "late", label: "Late arrival", hint: "Check-in after the grace period" },
  { key: "notCheckedIn", label: "Not checked in", hint: "Daily list of people who have not checked in" },
  { key: "zoneEnter", label: "Zone entry", hint: "Someone enters a zone" },
  { key: "zoneExit", label: "Zone exit", hint: "Someone leaves a zone" },
  { key: "leaveRequest", label: "Leave request", hint: "A new leave request is waiting" },
  { key: "correctionRequest", label: "Correction request", hint: "An attendance correction is waiting" },
  { key: "locationUnavailable", label: "Location unavailable", hint: "Permission lost or GPS turned off" },
  { key: "locationStale", label: "Location stale", hint: "No updates for longer than the stale limit" },
  { key: "taskSubmitted", label: "Task submitted", hint: "An employee sent proof for a task" },
  { key: "taskOverdue", label: "Task overdue", hint: "A task passed its deadline without being submitted" },
  { key: "longBreak", label: "Long break", hint: "A single break runs longer than the Long break alert time in Breaks" },
];

export const permissionLabel: Record<Permission, { label: string; group: string }> = {
  "employees.view": { label: "View employees", group: "Employees" },
  "employees.manage": { label: "Manage employees", group: "Employees" },
  "attendance.view": { label: "View attendance", group: "Attendance" },
  "attendance.manage": { label: "Edit attendance (manual entries)", group: "Attendance" },
  "corrections.approve": { label: "Approve corrections", group: "Attendance" },
  "tracking.view": { label: "View live map", group: "Tracking" },
  "history.view": { label: "View location history", group: "Tracking" },
  "zones.view": { label: "View zones", group: "Zones" },
  "zones.manage": { label: "Manage zones", group: "Zones" },
  "breaks.view": { label: "View breaks", group: "Breaks & leave" },
  "leaves.view": { label: "View leave", group: "Breaks & leave" },
  "leaves.approve": { label: "Approve leave", group: "Breaks & leave" },
  "reports.view": { label: "View reports", group: "Reports" },
  "reports.export": { label: "Export reports & routes", group: "Reports" },
  "notifications.view": { label: "Receive notifications", group: "Other" },
  "settings.manage": { label: "Change company settings", group: "Other" },
  "customers.view": { label: "View customers", group: "Customers & quotations" },
  "customers.manage": { label: "Add and edit customers", group: "Customers & quotations" },
  "quotations.view": { label: "View quotations", group: "Customers & quotations" },
  "quotations.manage": { label: "Create, edit and send quotations", group: "Customers & quotations" },
  "quotations.approve": { label: "Record customer approvals", group: "Customers & quotations" },
  "workorders.view": { label: "View work orders", group: "Customers & quotations" },
  "workorders.manage": { label: "Create and update work orders", group: "Customers & quotations" },
  "invoices.view": { label: "View invoices", group: "Billing" },
  "invoices.manage": { label: "Create and edit draft invoices", group: "Billing" },
  "invoices.issue": { label: "Issue, cancel and credit invoices", group: "Billing" },
  "payments.view": { label: "View payments", group: "Billing" },
  "payments.record": { label: "Record payments", group: "Billing" },
  "payments.confirm": { label: "Confirm, fail or reverse payments", group: "Billing" },
  "refunds.manage": { label: "Refund money", group: "Billing" },
  "finance.reports": { label: "Financial reports", group: "Billing" },
  "templates.manage": { label: "Design document templates", group: "Billing" },
  "finance.settings": { label: "Billing settings (GST, numbering, bank)", group: "Billing" },
};

export const subscriptionStatus: Record<string, { label: string; tone: Tone }> = {
  trial: { label: "Trial", tone: "info" },
  active: { label: "Active", tone: "success" },
  past_due: { label: "Past due", tone: "warning" },
  suspended: { label: "Suspended", tone: "danger" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

export const companyStatus: Record<string, { label: string; tone: Tone }> = {
  active: { label: "Active", tone: "success" },
  suspended: { label: "Suspended", tone: "danger" },
  deactivated: { label: "Deactivated", tone: "neutral" },
};
