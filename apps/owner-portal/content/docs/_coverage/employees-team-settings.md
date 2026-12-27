# Coverage: employees, team & roles, settings

Checked against the code on 2026-12-27. Paths are relative to the repo root.

| Topic | Article (slug#anchor) | Status | Evidence |
|---|---|---|---|
| Adding employees | employees/add-and-invite-employees | Available | apps/owner-portal/app/(app)/employees/page.tsx; components/employees/employee-form.tsx; backend/src/modules/employees/employees.routes.ts (POST /) |
| E-mail invitation | employees/add-and-invite-employees#what-happens-next | Available | backend/src/modules/employees/employees.service.ts (sendInvitation, 72 h, mailer) |
| Share link (WhatsApp / copy) | employees/add-and-invite-employees#step-by-step | Available | components/invitation-dialog.tsx |
| "Share employee app" (download link + company code) | employees/add-and-invite-employees#frequently-asked-questions | Available | components/share-app-dialog.tsx; lib/field-app.ts |
| Easy join / self-registration by employees | employees/common-employee-scenarios#frequently-asked-questions | Not in ChefoTrack | Login requires an existing Employee record (auth.service.ts login); no self-join route |
| Bulk import of employees (CSV/Excel) | employees/add-and-invite-employees#frequently-asked-questions | Not in ChefoTrack | No import route in employees.routes.ts; no UI |
| Employee registration / activation | employees/employee-passwords-and-sign-in | Available | app/(auth)/activate/page.tsx; employees.routes.ts (/activate, /activate/info); auth.routes.ts (/otp/*, /reset-password); employee-android ui/activate, ui/password |
| Setting / resetting employee passwords | employees/employee-passwords-and-sign-in#reset-an-employees-password-done-by-you | Available | employees.routes.ts (/:id/reset-password, /invite); app/(app)/employees/[id]/page.tsx |
| Employee self-service forgot password (4-digit code) | employees/employee-passwords-and-sign-in#forgot-password-done-by-the-employee | Available | auth.routes.ts (/otp/request, /otp/verify); auth.service.ts (CODE_TTL_S, CODE_MAX_TRIES); ResetPasswordScreen.kt |
| Employee sign-in methods, lockout | employees/employee-passwords-and-sign-in#how-an-employee-signs-in | Available | auth.service.ts login (LOCK_AFTER 5, LOCK_MINUTES 15); auth.schemas.ts; employee-android ui/login/Login.kt |
| Employee ID / code | employees/add-and-invite-employees#fields-explained | Available | employees.routes.ts employeeBody (regex, max 30, CODE_IN_USE); models/identity.ts (unique companyId+code, uppercase) |
| Department / designation assignment | employees/edit-employee-details#manage-departments-and-designations-from-the-form; settings/company-profile#departments-and-designations | Available | components/employees/managed-select.tsx; settings.routes.ts (departments/designations, IN_USE) |
| Supervisor assignment | employees/edit-employee-details#what-each-change-does; users-roles/team-members#set-the-team-of-a-supervisor | Available (dropdown lists only supervisors, admins and the owner) | employee-form.tsx (owner/admin only); employees.routes.ts assertRefs; users.routes.ts PUT /:id/team |
| Editing employee information | employees/edit-employee-details | Available | employees.routes.ts PATCH /:id; employee-form.tsx |
| Employee photo | employees/edit-employee-details#change-the-photo | Available | employees.routes.ts POST /:id/photo |
| Activate / suspend / deactivate | employees/activate-suspend-deactivate | Available | employees.routes.ts PATCH /:id/status; employees/[id]/page.tsx |
| Removing (deleting) employees | employees/activate-suspend-deactivate#frequently-asked-questions | Partly available (API `DELETE /employees/:id` soft-deletes, but the portal has no delete button; Deactivate is the supported way) | employees.routes.ts DELETE /:id; no caller in apps/owner-portal |
| What each status costs (billing) | employees/activate-suspend-deactivate#what-each-status-costs | Available | backend/src/modules/billing/billing.service.ts (BILLABLE, recordToday, billingSweep hourly) |
| Employee profile | employees/employee-profile | Available | employees/[id]/page.tsx; employees.routes.ts GET /:id |
| Employee history (attendance, activity, leave, route) | employees/employee-profile#the-profile-page | Partly available (day-by-day history on profile tabs; record-change history only via Audit log, no per-employee change log) | employees/[id]/page.tsx (AttendanceMonth, ActivityTimeline, EmployeeLeaves); dashboard.routes.ts auditRoutes |
| Employee access management | employees/activate-suspend-deactivate; employees/employee-passwords-and-sign-in; users-roles/supervisor-scope | Available | employees.routes.ts; middleware/auth.ts |
| Common scenarios (new joiner, leaver, wrong phone, re-invite, rejoin, lost phone) | employees/common-employee-scenarios | Available | employees.routes.ts; employees.service.ts assertLoginFree |
| Roles (owner, admin, supervisor, accountant, manager, employee) | users-roles/roles-overview | Available | packages/shared-types/src/index.ts (ROLES, STAFF_ROLES); models/settings.ts DEFAULT_ROLE_PERMISSIONS; components/shell/nav.ts; lib/auth.tsx homeFor |
| Permissions catalogue (all keys) | users-roles/permissions-catalogue#the-permissions-catalogue | Available | shared-types PERMISSIONS; lib/labels.ts permissionLabel |
| Owner changes permissions | users-roles/permissions-catalogue#step-by-step | Available | settings.routes.ts sections.permissions (owner check); components/settings/rules-sections.tsx RolePermissions |
| Custom roles / per-person permissions | users-roles/roles-overview#frequently-asked-questions | Not in ChefoTrack | Fixed ROLES; permissions stored per role only |
| Transfer company ownership / second owner | users-roles/roles-overview#frequently-asked-questions | Not in ChefoTrack | users.routes.ts manages STAFF_ROLES only |
| Supervisor scope (direct reports + zone supervisors) | users-roles/supervisor-scope | Available | middleware/auth.ts supervisorScope, employeeFilter, assertEmployeeInScope |
| Adding team members (users) | users-roles/team-members | Available | app/(app)/users/page.tsx; backend/src/modules/users/users.routes.ts |
| "User does not have permission" behaviour | troubleshooting/user-does-not-have-permission | Available | components/shell/guard.tsx NoAccess; middleware/auth.ts requirePermission (MISSING_PERMISSION); lib/api.ts errorMessage |
| Settings overview (all tabs) | settings/overview | Available | app/(app)/settings/page.tsx TABS |
| Company profile, logo, time zone, company code | settings/company-profile | Available | components/settings/company-sections.tsx CompanyProfile; settings.routes.ts PATCH /company, /company/logo |
| Attendance rules | settings/attendance-rules | Available | rules-sections.tsx AttendanceRules; settings.routes.ts sections.attendance; attendance.service.ts recompute/finalStatus |
| "Late after" rule | settings/attendance-rules#how-the-numbers-decide-a-days-status | Removed from Attendance rules (lateness uses the shift's Grace period, set under Settings → Shifts) | attendance.service.ts recompute (grace = shift.graceMinutes ?? lateAfterMinutes) |
| Location / tracking settings | settings/tracking-settings | Available | rules-sections.tsx TrackingRules; settings.routes.ts sections.tracking |
| Shifts (summary) | settings/shifts-and-holidays#shifts | Available | company-sections.tsx Shifts/ShiftDialog; settings.routes.ts /shifts |
| Shift "Break allowance" | settings/shifts-and-holidays#add-or-edit-a-shift | Removed from the shift form (the company Daily break allowance is the only allowance) | models/settings.ts Shift.breakMinutes; attendance.service.ts uses settings.breaks.allowedMinutes |
| Holidays | settings/shifts-and-holidays#holidays | Available | rules-sections.tsx Holidays; settings.routes.ts sections.holidays |
| Notifications (rules + channels) | settings/notifications | Available | rules-sections.tsx NotificationRules; lib/labels.ts notificationRules; services/notify.ts notifyStaff |
| Notifications page / bell | settings/notifications#the-notifications-page | Available | app/(app)/notifications/page.tsx; components/shell/app-shell.tsx; notifications.routes.ts; models/platform.ts (120-day TTL) |
| Personal e-mail notification preference | — | Partly available (API `PATCH /me/preferences` exists; no portal UI, so not documented) | backend/src/modules/me/me.routes.ts |
| Breaks settings | settings/breaks-and-leave-quotas#breaks | Available | rules-sections.tsx BreakRules |
| Long break alert | settings/breaks-and-leave-quotas#breaks | Available (one notification per running break past the limit, rule "Long break" in Settings → Notifications; also highlighted on the Breaks page) | jobs/index.ts longBreakSweep; services/notify.ts longBreak; app/(app)/breaks/page.tsx (longAfter) |
| Leave settings (quotas, summary) | settings/breaks-and-leave-quotas#leave-quotas | Available | rules-sections.tsx LeaveQuotas; leaves.routes.ts balance |
| Task settings (summary) | settings/task-settings | Available | components/settings/task-sections.tsx; settings.routes.ts sections.tasks |
| Features / modules | settings/modules-and-features | Available | rules-sections.tsx FeatureSwitches; settings.routes.ts paidModuleGate, withModuleDependencies |
| Data retention | settings/data-retention | Available | rules-sections.tsx Retention; jobs/index.ts retentionSweep (every 6 h) |
| Permissions section in Settings | users-roles/permissions-catalogue | Available | rules-sections.tsx RolePermissions |
| Security (own password, sessions) | settings/account-and-security | Available | components/settings/account-sections.tsx AccountSecurity/Sessions; auth.routes.ts /change-password, /sessions |
| Two-factor authentication | — | Not in ChefoTrack | No 2FA in auth.service.ts / auth.routes.ts |
| Account management: export & deactivate company | settings/export-and-deactivate | Available | account-sections.tsx DataAndCompany; settings.routes.ts /export, /deactivate |
| Support from Settings | settings/account-and-security#support | Available | account-sections.tsx Support; me.routes.ts /support |
| Audit log page | settings/audit-log | Available (record filter has friendly names; Settings covers CompanySettings, BizSettings and Company) | app/(app)/audit/page.tsx; components/audit-detail.tsx; dashboard.routes.ts auditRoutes; utils/audit.ts |
| Troubleshooting: employee cannot log in | troubleshooting/employee-cannot-log-in | Available | auth.service.ts login error codes; Login.kt describe() |
| Troubleshooting: invitation link not working / expired | troubleshooting/invitation-link-not-working | Available | auth.service.ts issueOneTime/consumeOneTime/peekOneTime; activate/page.tsx |
| Troubleshooting: user does not have permission | troubleshooting/user-does-not-have-permission | Available | guard.tsx; middleware/auth.ts |
| Troubleshooting: employee not counted / billed unexpectedly | troubleshooting/employee-billed-unexpectedly | Available | billing.service.ts BILLABLE/recordToday; employees.routes.ts status + reset-password |
