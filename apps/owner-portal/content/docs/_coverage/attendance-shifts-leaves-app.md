# Coverage: Attendance & breaks, Shifts & holidays, Leave management, ChefoTrack Field app, related troubleshooting

Checked against the code on 2026-12-27. Paths are relative to the repo root. `…/field/` = `apps/employee-android/app/src/main/java/in/chefotech/chefotrack/field/`.

## Attendance

| Topic | Article (slug#anchor) | Status | Evidence |
|---|---|---|---|
| Understanding attendance (record, statuses, states) | attendance/how-attendance-works#statuses | Available | `backend/src/models/workforce.ts` (Attendance, one per employee per shift date); `ATTENDANCE_STATUSES` in `packages/shared-types/src/index.ts`; labels in `apps/owner-portal/lib/labels.ts` |
| Check-in and check-out | attendance/check-in-check-out | Available | `backend/src/modules/attendance/attendance.service.ts` `checkIn`/`checkOut`; `attendance.routes.ts` `POST /check-in`, `/check-out` (CONSENT_REQUIRED); `…/field/ui/home/HomeScreen.kt`, `HomeViewModel.kt` |
| GPS-based attendance (fix quality, mock, accuracy flag) | attendance/check-in-check-out#what-is-recorded | Available | `HomeViewModel.withFix` (25 s / ≤30 m check-in, 20 s check-out); `LocationFetcher.bestFix`; `flagsFor` (`maxAccuracyMeters` 150, `mock_location`) |
| Timestamps (server clock vs device clock) | attendance/check-in-check-out#what-is-recorded | Available | `fix.at` "SERVER time — authoritative", `deviceAt` reference only (`models/workforce.ts`); `utils/time.ts`; app `ServerTimeAnchor` in `AttendanceRepository.kt` |
| Attendance locations (address, zone stamp) | attendance/check-in-check-out#what-is-recorded | Available | `fillAddress` (background reverse geocode), `zoneStamp` in `attendance.service.ts`; `FixCard` in `components/attendance/day-detail-sheet.tsx` |
| Check-in rules (too early, on leave, geofence, require location) | attendance/check-in-check-out#what-the-server-checks | Available | `checkIn` (TOO_EARLY via `earliestCheckInMinutes` 120, ON_LEAVE, NO_ZONE/OUTSIDE_ZONE when `features.zones && requireGeofence`, LOCATION_REQUIRED) |
| Working-hours calculation | attendance/working-hours-calculation#worked-time | Available | `recompute` in `attendance.service.ts` (checkout − checkin − breaks − offDuty); `minutesBetween` rounding in `utils/time.ts` |
| Day status rules (present/late/half day/absent) | attendance/working-hours-calculation#status-of-a-closed-day | Available | `finalStatus` (full ≥ fullDay; half ≥ min(halfDay, fullDay) or ≥ minWorking; else absent) |
| Late arrival detection | attendance/working-hours-calculation#late-arrival | Available (late = check-in after shift start + the shift's Grace period; the "Late after" field was removed from Attendance rules) | `recompute`: `grace = att.shift?.graceMinutes ?? rules.lateAfterMinutes`; `lateMinutes` counted from shift start |
| Early departure detection | attendance/working-hours-calculation#early-departure | Available | `recompute`: `earlyDepartureMinutes` (15) before `shift.endAt` |
| Overtime | attendance/working-hours-calculation#overtime | Available | `recompute`: `overtimeEnabled` (off), `overtimeAfterMinutes` (540) |
| Automatic check-out / incomplete days | attendance/working-hours-calculation#automatic-check-out | Available | `autoCheckoutSweep` in `backend/src/jobs/index.ts` (every 5 min, `autoCheckoutAfterMinutes` 960, close at min(shift end, last seen), status `incomplete`, flag `auto_closed_missing_checkout`) |
| Break management | attendance/breaks | Available | `startBreak`/`endBreak` in `attendance.service.ts`; `/breaks` routes in `modules/tracking/tracking.routes.ts` (`requireFeature("breaks")` on start only); `app/(app)/breaks/page.tsx`; `BreakRules` in `components/settings/rules-sections.tsx`; feature opt-in (`featureOn`) |
| Long-break alert | attendance/breaks#long-break-notification | Available (one notification per break to owner, admins and the employee's supervisors via rule `longBreak`, checked every 2 min; also highlighted on the Breaks page) | `longBreakSweep` in `jobs/index.ts` (`breaks:long` every 2 minutes, `BreakRecord.longAlertAt`); `notify.ts` RULE_DEFAULTS `longBreak`; `app/(app)/breaks/page.tsx` |
| Shift "Break allowance" | shifts/manage-shifts#fields-explained | Removed (no longer on the shift form or list; the only allowance is Settings → Breaks → Daily break allowance) | `Shift.breakMinutes` only in `settings.routes.ts` / `company-sections.tsx`; `endBreak` uses `settings.breaks.allowedMinutes` |
| Multiple check-ins / check in again with reason (`recheckIn`) | attendance/check-in-again | Available | `RECHECKIN_REASONS`, `resumes`, `offDutyMinutes` in `attendance.service.ts`; `RecheckInSheet` in `HomeScreen.kt`; `features.recheckIn` default true; distance (history + report) sums every `TrackingSession` of the attendance via `trackDistance` |
| Absent records | attendance/how-attendance-works#how-days-without-a-check-in-are-filled-in | Available | `expectedStatus` (leave → holiday → weekly off → pending/absent after shift end); `finalizeDaySweep` hourly, skips employees created < 24 h ago |
| Attendance history & calendar (portal) | attendance/attendance-register-and-history#employee-month-calendar | Available | `app/(app)/attendance/page.tsx` (Daily register / Records / Correction requests); month grid in `app/(app)/employees/[id]/page.tsx` |
| Attendance history & calendar (app) | field-app/history-and-profile#history-tab | Available | `…/field/ui/history/History.kt`; `…/field/ui/profile/AttendanceCalendar.kt`; `GET /attendance/me` (default 30 days) |
| Attendance corrections (employee request + approval) | attendance/corrections | Available | `POST /attendance/corrections` (`requireFeature("corrections")`, one pending per day, lock), `POST /corrections/:id/:decision` (`corrections.approve`), `applyTimes`; `CorrectionSheet` in `History.kt`; `Corrections` tab in `attendance/page.tsx` |
| Corrections for overnight check-outs | attendance/corrections#common-mistakes | Partly available (app correction form puts both times on the chosen date; use manual entry for after-midnight check-outs) | `HistoryViewModel.requestCorrection` uses `day.atTime(...)` for both |
| Manual entries by admins | attendance/manual-entry | Available | `PUT /attendance/manual` (`attendance.manage`, reason, audit, lock); `components/attendance/manual-entry.tsx` (status override, next-day check-out) |
| Attendance lock | shifts/attendance-rules#how-the-lock-counts-days | Available | `assertNotLocked`: `date < today − lockAfterDays` refused (default 7; 0 = never) |
| Attendance reports (summary) | attendance/attendance-register-and-history#attendance-reports | Available | `REPORT_TYPES` in `backend/src/modules/reports/reports.routes.ts` (attendance, summary, late, overtime, breaks, leaves; csv/xlsx/pdf) |
| Offline attendance behaviour | attendance/offline-attendance | Partly available (only location points are queued offline; check-in, check-out, breaks, leave and corrections need a connection) | `HomeScreen.ActionArea` ("Connect to the internet to check in."); Room `location_queue` in `data/db/AppDatabase.kt`; `BatchUploader.kt` (MAX_BATCH 500); `TrackingRepository.UPLOAD_THRESHOLD` 10; `SyncWorker.kt` (15 min, on reconnect); server `ingestBatch` rejects `too_old`/`outside_work_session` |
| Missed check-in alarm (`missedCheckInAlarm`) | attendance/missed-check-in-alarm | Available | `…/field/tracking/CheckInReminder.kt`, `…/field/domain/ReminderSchedule.kt` (shift start + minutes, working days, dayOff, once a day, `setAndAllowWhileIdle`); `features.missedCheckInAlarmMinutes` default 15 |
| Voice announcements (`voiceAnnouncements`) | attendance/missed-check-in-alarm#voice-announcements | Available | `…/field/tracking/VoiceAnnouncer.kt` (en-IN, fallback English); texts in `AttendanceRepository.kt` |
| Owner's "not checked in" alert + employee push | attendance/missed-check-in-alarm#server-reminder-and-owner-alert | Available | `notCheckedInSweep` in `jobs/index.ts` (every 10 min, after grace + 30 min, once per day) |
| Check-in radius setting | shifts/attendance-rules#fields-explained | Removed from Attendance rules (geofenced check-in uses each zone's own radius) | `checkInRadiusMeters` appears only in `models/settings.ts`, `settings.routes.ts`, `rules-sections.tsx`, `lib/types.ts`; `zoneStamp` uses `z.radius` |
| Offline check-in (queued and sent later) | attendance/offline-attendance#frequently-asked-questions | Not in ChefoTrack | check-in requires `!today.fromCache`; no queue for attendance calls |
| Selfie / photo at check-in | — | Not in ChefoTrack | no photo field in `fixSchema` or `attendance` model |

## Shifts, working days & holidays

| Topic | Article (slug#anchor) | Status | Evidence |
|---|---|---|---|
| Creating and editing shifts | shifts/manage-shifts#step-by-step | Available | `POST/PATCH/DELETE /settings/shifts` in `settings.routes.ts` (`settings.manage`); `Shifts`/`ShiftDialog` in `components/settings/company-sections.tsx` |
| Default shift (created at sign-up) | shifts/manage-shifts#what-it-does | Available | `auth.service.ts` creates "General shift" (isDefault); `DEFAULT_SHIFT` conflict on delete |
| Assigning shifts to employees | shifts/manage-shifts#assign-a-shift-to-an-employee | Available | `shiftId` in `components/employees/employee-form.tsx` ("Empty = the company's default shift"); `shiftForEmployee` |
| Working days | shifts/manage-shifts#fields-explained | Available | `Shift.workingDays` (ISO 1–7, default Mon–Sat, min 1) |
| Start / end times | shifts/manage-shifts#fields-explained | Available | `HHMM` validation; "A shift cannot start and end at the same time." |
| Grace periods | shifts/manage-shifts#fields-explained | Available | `graceMinutes` 0–120, default 10 |
| Late/early configuration | shifts/attendance-rules#fields-explained | Available | `sections.attendance` in `settings.routes.ts`; `AttendanceRules` in `rules-sections.tsx` |
| Shift-based calculation | shifts/manage-shifts#how-the-shift-is-used | Available | `shiftWindow`, shift snapshot on the record in `checkIn`; `leaveDays` uses shift working days |
| Multiple shifts | shifts/manage-shifts#example | Available | any number of `Shift` docs per company |
| Shift rosters (different shift per day / rotation) | shifts/manage-shifts#frequently-asked-questions | Not in ChefoTrack | one `shiftId` per employee |
| Overnight shifts | shifts/overnight-shifts | Available | `isOvernight` (`end <= start`), `shiftDateFor` in `attendance.service.ts`; overnight badge and note in `company-sections.tsx`; next-day checkbox in `manual-entry.tsx` |
| Holidays | shifts/holidays-and-weekly-offs | Available | `PATCH /settings/holidays` (≤100, company-wide); `Holidays` in `rules-sections.tsx`; used by `expectedStatus`, `dayOffReason`, `leaveDays` |
| Weekly offs | shifts/holidays-and-weekly-offs#how-they-affect-chefotrack | Available (weekly offs are the days not ticked in the shift's Working days; the Weekly off days field was removed from Attendance rules) | `expectedStatus`, `dayOffReason`, `leaveDays` all prefer `shift.workingDays` |
| Branch-wise / optional holidays | shifts/holidays-and-weekly-offs#frequently-asked-questions | Not in ChefoTrack | `holidays: [{date, name}]` only |
| Common configuration errors | shifts/common-configuration-errors | Available | validation messages in `settings.routes.ts` and `rules-sections.tsx` |

## Leave management

| Topic | Article (slug#anchor) | Status | Evidence |
|---|---|---|---|
| Leave types (casual, sick, paid, unpaid) | leaves/leave-types-and-balances#leave-types | Available | `LEAVE_TYPES` in shared-types; defaults 12/12/15/0 in `models/settings.ts` |
| Owner-defined / renamed leave types | leaves/leave-types-and-balances#frequently-asked-questions | Not in ChefoTrack (only quotas of the four fixed types can be changed) | `sections.leave` enum `["casual","sick","paid","unpaid"]`; `LeaveQuotas` edits quotas only |
| Leave quotas configuration | leaves/leave-types-and-balances#step-by-step | Available | `PATCH /settings/leave`; `LeaveQuotas` (0–365, step 0.5) |
| Balances | leaves/leave-types-and-balances#how-the-balance-is-worked-out | Available | `balances()` in `leaves.routes.ts` (quota − approved − pending, per calendar year of `from`; unpaid = null/unlimited) |
| Carry-forward, accrual, per-employee adjustment | leaves/leave-types-and-balances#common-mistakes | Not in ChefoTrack | no such fields in `LeaveRequest` or settings |
| Leave day counting (working days, half day 0.5) | leaves/leave-types-and-balances#how-leave-days-are-counted | Available | `leaveDays()` in `leaves.routes.ts` |
| Applying (employee app) | leaves/apply-for-leave#apply | Available | `POST /leaves` (past start refused, ≤60 days, overlap, balance); `…/field/ui/leaves/Leaves.kt` `ApplySheet` |
| Cancelling | leaves/apply-for-leave#cancel | Available | `POST /leaves/:id/cancel` (pending, or approved not started); removes `on_leave` rows without check-in |
| Cancelling by staff in the portal | leaves/approve-leave#common-mistakes | Not in ChefoTrack | no staff cancel route |
| Approving / rejecting | leaves/approve-leave#step-by-step | Available | `POST /leaves/:id/:decision` (`leaves.approve`, own leave refused, scope); `app/(app)/leaves/page.tsx` |
| Effect on attendance | leaves/leave-types-and-balances#what-happens-on-the-attendance-side | Available | approval upserts `on_leave` for every date in range unless checked in; half-day leave skipped; `onLeaveOn` blocks check-in |
| Leave history | leaves/approve-leave#leave-history-and-reports | Available | Leaves page filters; employee profile Leaves tab; `GET /leaves/me` (last 100); Reports → Leaves |
| Leave notifications | leaves/approve-leave#notifications-for-staff | Available | `notifyStaff` rule `leaveRequest`; `notifyUser` + `pushToEmployees` on decision; no notification on cancel |
| Applying leave on behalf of an employee | leaves/approve-leave#frequently-asked-questions | Not in ChefoTrack | `POST /leaves` is `requireEmployee` only |

## ChefoTrack Field (Android app)

| Topic | Article (slug#anchor) | Status | Evidence |
|---|---|---|---|
| App overview | field-app/overview | Available | `…/field/ui/navigation/AppNav.kt` (tabs Today, History, Tasks, Leaves, Profile) |
| Install and first sign-in | field-app/sign-in-and-activation#first-time-from-the-invitation-link | Available | `…/field/ui/activate/Activate.kt`, `…/field/ui/login/Login.kt`; Play Store install in getting-started/install-the-field-app; minSdk 26 in `apps/employee-android/app/build.gradle.kts` |
| Joining a company | field-app/overview#how-an-employee-joins-a-company | Partly available (only through the employer's invitation or credentials; no self-join or company search) | Login/Activate screens; no join route |
| Location tracking notice (consent) | field-app/sign-in-and-activation#the-location-tracking-notice | Available | `…/field/ui/consent/Consent.kt`; `CONSENT_REQUIRED` |
| Forgot password | field-app/sign-in-and-activation#forgot-password | Available | `…/field/ui/password/*` (4-digit e-mail code, min 8 characters) |
| Home (Today) screen | field-app/today-screen | Available | `HomeScreen.kt` |
| Permissions it asks for and why | field-app/permissions | Available | `…/field/ui/permissions/Permissions.kt`; `AndroidManifest.xml` (no camera/microphone permission); `domain/TrackingStatus.kt` problems |
| Check-in/out in the app | attendance/check-in-check-out#step-by-step | Available | see Attendance |
| Breaks in the app | attendance/breaks#take-a-break-employee | Available | `BreakSheet` in `HomeScreen.kt` |
| Leaves in the app | leaves/apply-for-leave | Available | `Leaves.kt` |
| Tasks and SOPs screens | field-app/overview#tasks-and-sops-in-the-app | Available (summary; details in tasks/ and sops/) | `…/field/ui/tasks/*`, `…/field/ui/sops/Sops.kt`; Tasks tab shown only when `features.tasks` and ≥1 task |
| Notifications | field-app/notifications | Available | `…/field/ui/notifications/NotificationsScreen.kt`; channels in `res/values/strings.xml`; correction decisions are in-app only (`notifyUser`, no push) |
| Offline behaviour | attendance/offline-attendance | Partly available (see Attendance) | see above |
| Settings / profile | field-app/history-and-profile#profile-tab | Available | `…/field/ui/profile/Profile.kt` |
| Change password, help & support, deletion request | field-app/history-and-profile#change-password | Available | `ChangePasswordDialog`, `SupportDialog` in `Profile.kt` |
| Signing out | field-app/history-and-profile#sign-out | Available | `SignOutDialogs` in `Profile.kt`; `WorkSessionManager.prepareSignOut/finishSignOut` |
| Diagnostics | field-app/diagnostics | Available | `…/field/ui/diagnostics/Diagnostics.kt` |
| Language options | field-app/overview#language | Not in ChefoTrack (English only) | only `res/values/strings.xml`; UI strings hard-coded in English; TTS `Locale("en","IN")` |
| Updating the app | field-app/overview#updating-the-app | Partly available (through Google Play; no in-app update prompt) | no update check in code; `BootReceiver` handles `MY_PACKAGE_REPLACED` |
| iPhone (iOS) app | field-app/overview#frequently-asked-questions | Not in ChefoTrack | only `apps/employee-android` |

## Troubleshooting

| Topic | Article (slug#anchor) | Status | Evidence |
|---|---|---|---|
| Employee cannot check in | troubleshooting/employee-cannot-check-in | Available | error codes and messages in `attendance.service.ts`, `HomeViewModel.kt`, `LocationFetcher.kt` |
| Attendance is not synchronising / offline data not uploading | troubleshooting/attendance-not-synchronising | Available | `BatchUploader.kt`, `SyncWorker.kt`, `Diagnostics.kt` (Sync now), `staleSessionSweep` |
| Leave request is not visible | troubleshooting/leave-request-not-visible | Available | `leaves.routes.ts` (scope via `employeeFilter`), `features.leaves`, Leaves page filters |
| Check-in time looks wrong | troubleshooting/check-in-time-looks-wrong | Available | server-time `at`, company `timezone`, `shiftDateFor`, `autoCheckoutSweep` |
| Missed check-in alarm not ringing | troubleshooting/missed-check-in-alarm-not-ringing | Available | `CheckInReminder.kt`, `ReminderSchedule.kt`, Diagnostics "Test reminder" |
