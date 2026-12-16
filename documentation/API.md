# ChefoTrack Core API — v1

Base URL: `http://localhost:5070/api/v1` (development). Interactive docs at
`/api/docs` (non-production); machine-readable at `/api/v1/openapi.json`
(generated from the mounted routers, so it never lists a route that does not exist).

## Conventions

- JSON in, JSON out. Dates are ISO-8601 UTC instants; calendar days are `YYYY-MM-DD`
  **in the company's time zone** (`company.timezone`, default `Asia/Kolkata`).
- Auth: `Authorization: Bearer <accessToken>` (15-minute JWT).
- Errors are always `{ "error": { "code": "STRING", "message": "Human text", "details"?: any } }`.
  Show `message` to the user; branch on `code`. Common codes: `VALIDATION` (400, `details` = `[{path, message}]`),
  `UNAUTHORIZED`/`TOKEN_INVALID` (401 → refresh), `FORBIDDEN`/`MISSING_PERMISSION` (403), `NOT_FOUND` (404),
  `DUPLICATE`/`CONFLICT`/specific codes (409: e.g. `ALREADY_CHECKED_IN`, `NOT_CHECKED_IN`, `ALREADY_ON_BREAK`, `NOT_ON_BREAK`, `CORRECTION_PENDING`, `ALREADY_DECIDED`, `LEAVE_OVERLAP`, `LEAVE_STARTED`, `NOT_CANCELLABLE`), `PLAN_*` (402), `ACCOUNT_LOCKED` (429), `COMPANY_SUSPENDED` (403).
- Paged lists: query `page` (1-based), `limit` (≤200) → `{ items, page, limit, total }`.
- Ids are 24-hex Mongo ids. Every record carries `companyId`; the server **never** takes `companyId` from the client.
- Roles: `super_admin`, `company_owner`, `company_admin`, `supervisor`, `employee`.
- Permissions (owner has all; admin/supervisor sets are company-configurable):
  `employees.view|manage`, `attendance.view|manage`, `tracking.view`, `history.view`, `zones.view|manage`,
  `breaks.view`, `leaves.view|approve`, `corrections.approve`, `reports.view|export`, `notifications.view`, `settings.manage`.
- Supervisors only ever see employees whose `supervisorUserId` is them **or** who are assigned to a zone they supervise.

## Auth

| Method | Path | Body / notes |
|---|---|---|
| POST | `/auth/company/register` | `{companyName, companyEmail, companyPhone, ownerName, ownerEmail, ownerPhone, password, confirmPassword, address?, city?, state?, pin?, industry?, timezone?, shiftStart?="09:30", shiftEnd?="18:30"}` → 201 `{accessToken, user, company, employee:null, devVerificationLink?}` + sets refresh cookie. Password ≥8 with a letter and a digit. |
| POST | `/auth/login` | `{identifier, password, platform:"web"|"android", companyCode?, deviceId?, device?:{manufacturer,model,osVersion,appVersion}}`. `identifier` = e-mail, mobile, or employee ID (then `companyCode` required). Web → `{accessToken, user, company, employee}` + HttpOnly cookie `ct_rt` (path `/api/v1/auth`). Android → also `{refreshToken, refreshExpiresAt}` in the body. Employees may **only** use `platform:"android"` (`USE_FIELD_APP`), staff only web (`USE_OWNER_PORTAL`). 5 bad passwords → locked 15 min. |
| POST | `/auth/refresh` | Web: empty body, cookie sent (`credentials:"include"`). Android: `{refreshToken}`. → new `{accessToken}` (+ new `refreshToken` for Android). Rotation: re-using an old refresh token revokes the whole session family (401 `REFRESH_REVOKED`). |
| POST | `/auth/logout` | Revokes the refresh token (cookie or body). |
| POST | `/auth/forgot-password` | `{email}` → always `{ok, message}` (no enumeration); `devLink` in dev. |
| POST | `/auth/otp/request` | `{email}` → e-mails a **4-digit code** (10 min, 5 tries, resend after 60 s); same answer for unknown e-mails; `devCode` in dev. Used for forgot password **and** first-time activation of invited accounts. |
| POST | `/auth/otp/verify` | `{email, code}` → `{resetToken}`; `OTP_INVALID` (`details.attemptsLeft`) / `OTP_EXPIRED`. |
| POST | `/auth/reset-password` | `{token, password, confirmPassword}` — token from the old link or from `/otp/verify`; activates an invited account; revokes all sessions. |
| POST | `/auth/verify-email/send` | signed in → e-mails a 4-digit verification code (alias: `/auth/resend-verification`). |
| POST | `/auth/verify-email/code` | signed in, `{code}` → marks the e-mail verified. |
| POST | `/auth/verify-email` | `{token}` |
| POST | `/auth/resend-verification` | auth |
| GET | `/auth/me` | → `{user, company, employee, permissions: string[]}` |
| POST | `/auth/change-password` | `{currentPassword, newPassword}` |
| GET/DELETE/POST | `/auth/sessions`, `/auth/sessions/:id`, `/auth/sessions/revoke-all` | Device/session management |

## Employees (staff)

| Method | Path | Notes |
|---|---|---|
| GET | `/employees?q&status&departmentId&designationId&supervisorUserId&zoneId&page&limit` | `employees.view`. Items populate `departmentId{name}`, `designationId{name}`, `supervisorUserId{name}`. |
| POST | `/employees` | `employees.manage`. `{name, code, email?, phone?, departmentId?, designationId?, supervisorUserId?, joiningDate?, zoneIds?, shiftId?, sendInvite?=true}` (email or phone required). → 201 `{employee, invitation:{link, companyCode, employeeCode, emailed, expiresInHours}}`. The **link** can be shared by WhatsApp/SMS; no password is ever generated or shown. |
| GET | `/employees/:id` | → `{employee, account, devices, trackingSession, lastLocation}` |
| PATCH | `/employees/:id` | any create field |
| PATCH | `/employees/:id/status` | `{status: active|suspended|inactive}` — suspend/inactive revokes sessions |
| DELETE | `/employees/:id` | soft delete (history kept) |
| POST | `/employees/:id/photo` | multipart `photo` (Cloudinary) |
| POST | `/employees/invite` | `{employeeId}` re-send invitation |
| POST | `/employees/:id/reset-password` | invalidates the password, returns a new invitation link |
| POST | `/employees/activate` | **public** `{token, password, confirmPassword}` (token from the invitation link `…/activate?token=`) → `{ok, role}`. Also used by admins/supervisors. |

## Staff users (`/users`, owner & admin)
`GET /users` (with `directReports`, `zones`), `POST /users {name,email,phone?,role:company_admin|supervisor}` → `{user, invitation}`,
`PATCH /users/:id`, `PATCH /users/:id/status`, `POST /users/:id/invite`, `PUT /users/:id/team {employeeIds}`.
Only the owner manages admins.

## Settings (`settings.manage` for writes)
`GET /settings` → `{company, settings, shifts, departments, designations, subscription:{planKey,status,limits}, permissionCatalog}`.
`settings` sections: `attendance`, `tracking`, `breaks`, `leave.types[]`, `holidays[]`, `notifications{rule:{inApp,email}}`, `permissions{company_admin[],supervisor[]}`, `retention.locationDays`.
`PATCH /settings/company`, `POST /settings/company/logo` (multipart `logo`), `PATCH /settings/{attendance|tracking|breaks|notifications|leave|holidays|permissions|retention}` (partial bodies; `holidays` body = `{holidays:[{date,name}]}`, `leave` body = `{types:[{type,annualQuota}]}`; permissions owner-only).
Shifts: `GET/POST /settings/shifts`, `PATCH/DELETE /settings/shifts/:id` — `{name, start:"HH:mm", end:"HH:mm", graceMinutes, breakMinutes, workingDays:[1..7], isDefault}`; end ≤ start = overnight.
Departments/designations: `GET/POST /settings/{departments|designations}`, `PATCH/DELETE …/:id` `{name}` → `{item}` / `{items}`.
`GET /settings/export` (owner, JSON download), `POST /settings/deactivate {password, confirm:"DEACTIVATE"}`.

## Attendance

Employee (Field app):
- `POST /attendance/check-in` `{lat, lng, accuracy, isMock?, deviceTime?, address?, deviceId?}` → 201 `{attendance, trackingSession, serverTime}`.
  - **Checking in again** the same day after a check-out: without `resume` → 409 `RECHECKIN_REASON_REQUIRED` (`details.reasons`). Send `resume: {reason: more_work|called_back|checked_out_by_mistake|travel_for_work|other, note (3–300 chars)}` → 201; the first check-in is kept, a new tracking session starts, `attendance.resumes[]` records `{checkedOutAt, at, reason, note}` and the gap is `offDutyMinutes` (not worked). Owners/admins get a "checked in again" notification with the reason. Off when `features.recheckIn` is false → 409 `ALREADY_CHECKED_OUT`.
- `GET /attendance/today` also returns `features` (see below), `dayOff` (`on_leave`|`holiday`|`weekly_off`|null), `workingDays`, `weeklyOffDays` — the phone uses them for its missed-check-in alarm.
- **Company feature switches** — `PATCH /settings/features` (settings.manage) `{leaves, breaks, sops, corrections, recheckIn, voiceAnnouncements, missedCheckInAlarm: boolean, missedCheckInAlarmMinutes: 0–240}`. A switched-off feature is hidden in the app and its employee routes answer 403 `FEATURE_DISABLED` (leave apply, break start, `/me/sops`, correction requests). Missing keys on older companies count as on; minutes default to 15.
  Errors: `CONSENT_REQUIRED`, `ALREADY_CHECKED_IN`, `ALREADY_CHECKED_OUT`, `ON_LEAVE`, `TOO_EARLY`, `LOCATION_REQUIRED`, `OUTSIDE_ZONE` (details `{distance, zone}`), `NO_ZONE`.
  **The server's clock decides the time**; `deviceTime` is kept for reference only.
- `POST /attendance/check-out` same body → `{attendance, serverTime}`. Ends any open break and the tracking session.
- `GET /attendance/today` → `{serverTime, timezone, date, shift{name,start,end,startAt,endAt}, attendance|null, breaks[], trackingSession|null, tracking{movingIntervalSec, lowMovementIntervalSec, stationaryIntervalSec, distanceFilterMeters, staleAfterMinutes, trackDuringBreaks, heartbeatIntervalSec}, breakTypes[], breakAllowanceMinutes, requireLocation, requireGeofence, consentAccepted}`
- `GET /attendance/me?from&to` → `{items, summary{status:count}, workedMinutes}`

Attendance object: `{_id, employeeId, date, state: open|on_break|closed, status: present|absent|late|half_day|on_leave|holiday|weekly_off|pending|incomplete, checkIn{at, deviceAt, lat, lng, accuracy, zoneName, insideZone, source}, checkOut{…}, workedMinutes, breakMinutes, overtimeMinutes, late, lateMinutes, earlyDeparture, earlyMinutes, flags[], manual, note, shift{name,start,end,startAt,endAt}}`.
Flags: `mock_location`, `poor_accuracy`, `outside_zone`, `non_working_day`, `auto_closed_missing_checkout`.

Staff:
- `GET /attendance?date|from&to&employeeId&status&departmentId&flag&page&limit` (`attendance.view`) — items populate `employeeId{name,code,photoUrl}`.
- `GET /attendance/daily?date&departmentId` → `{date, timezone, counts{status:n}, rows:[{employee, attendance|null, status}]}` (the register, including people with no record).
- `GET /attendance/:id` → `{attendance, breaks, trackingSession, corrections}`
- `PUT /attendance/manual` (`attendance.manage`) `{employeeId, date, checkIn?, checkOut?, status?, reason}` — audited, refused when older than `lockAfterDays` (`ATTENDANCE_LOCKED`).
- Corrections: `POST /attendance/corrections {date, requestedCheckIn?, requestedCheckOut?, reason, employeeId? (staff)}`,
  `GET /attendance/corrections/list?status`, `POST /attendance/corrections/:id/approve|reject {note?}` (`corrections.approve`).

## Breaks
Employee: `POST /breaks/start {type, lat?, lng?}` (type ∈ `breakTypes`), `POST /breaks/end {lat?, lng?}` → `{break, attendance, overAllowance?}`.
`GET /breaks?employeeId&from&to&open` (employee: own; staff: `breaks.view`).

## Tracking & locations

Employee:
- `POST /tracking/start` diagnostics → `{session, serverTime, tracking, config}` — call once the foreground service is running.
- `POST /tracking/heartbeat` diagnostics `{locationPermission: precise|approximate|denied, backgroundPermission, gpsEnabled, batteryOptimized, serviceRunning, notificationPermission, battery, network, appVersion, pendingUploads}` → `{session, serverTime, tracking:boolean, config}`. Server derives `state`: location permission denied → `permission_lost` (background permission off is only a warning kept in `diagnostics`); GPS off → `gps_off`; service not running → `interrupted`; else `active`. Every change is shown to the owner with the reason.
- `POST /tracking/stop {reason: stopped_by_user|service_stopped|location_permission_revoked|gps_disabled}` — report that tracking stopped on the phone (this is **not** a check-out).
- `GET /tracking/status`
- `POST /locations/batch {points:[{clientId, lat, lng, accuracy?, speed?, bearing?, altitude?, battery?, network?, provider?, isMock?, trackingState?, deviceTime}]}` (1–500) → `{accepted, duplicates, rejected:[{clientId, reason}], acked:[clientId], serverTime}`.
  **Idempotent** on `clientId` (UUID per point). Delete every id in `acked` from the local queue (stored, duplicate, or permanently refused: `outside_work_session`, `future_time`, `too_old`, `bad_time`). Points are only accepted inside a working session (check-in → check-out).
- `POST /geofence/device-event {zoneId, type: enter|exit, at}` — optional; the server's own decision stays authoritative.

Staff:
- `GET /tracking/live?departmentId&zoneId&supervisorUserId` (`tracking.view`) → `{serverTime, staleAfterMinutes, items: LiveEmployee[]}`
  `LiveEmployee = {employeeId, code, name, photoUrl, department, supervisorId, attendanceState: checked_in|on_break|checked_out|not_checked_in, trackingState: active|interrupted|permission_lost|gps_off|stopped|null, freshness: live|delayed|last_known|none, location:{lat,lng,accuracy,speed,battery,network,deviceTime,receivedAt,address}|null, zone:{id,name,inside}|null, outsideAssignedZones}`.
  **Never render a `delayed`/`last_known` point as live** — show its age.
- `GET /tracking/sessions?employeeId&state&open`
- `GET /locations/latest?employeeId`
- `GET /locations/history?employeeId&date` (`history.view`, audited) → `{employee, date, timezone, attendance[], points:[{lat,lng,accuracy,speed,battery,t,delayed,isMock}], segments:[[[lat,lng,t]…]…], gaps:[{from,to,minutes}], stops:[{lat,lng,from,to,minutes}], distanceMeters, pointCount, downsampled, zoneEvents[], breaks[], interruptions[], zones[], start, end}`.
  Draw each **segment** as its own polyline; never join across a gap.
- `GET /locations/history/export?employeeId&date` (CSV), `GET /locations/points?employeeId&from&to` (raw, paged).
- `GET /geofence/events?employeeId&zoneId&type&from&to` (`zones.view`) — `source`: `server` | `check_in` | `device`.

## Zones (`zones.view` / `zones.manage`)
`GET /zones?includeInactive` → items with `assignedEmployees`, `insideNow`, `supervisorUserIds[{name}]`.
`POST /zones {name, type: office|branch|customer_location|project_site|construction_site|delivery_zone|custom, center:{lat,lng}, radius (20–50000 m), address?, active?, workingHours?:{start,end}, supervisorUserIds?}` (circle only today; `polygon` reserved).
`GET /zones/:id` → `{zone, employees, insideNow}`, `PATCH /zones/:id`, `DELETE /zones/:id`, `POST /zones/:id/employees {add:[], remove:[]}`.

## Leaves
Employee: `POST /leaves {type: casual|sick|paid|unpaid, from, to, halfDay?, reason}` (`INSUFFICIENT_BALANCE`, `LEAVE_OVERLAP`), `GET /leaves/me` → `{items, balances:[{type, quota, used, pending, available}]}`, `POST /leaves/:id/cancel`.
Staff: `GET /leaves?status&employeeId&from&to`, `GET /leaves/balance/:employeeId`, `POST /leaves/:id/approve|reject {note?}`.

## SOPs (`/sops` staff, `/me/sops` employee)

Owner/admin write, supervisors read, employees read and acknowledge published SOPs addressed to
them (all employees or chosen departments). Editing a published SOP's title/body raises its version
and asks everyone to acknowledge again. Full contract: [AUTH_OTP_AND_SOPS.md](AUTH_OTP_AND_SOPS.md).

## Notifications (any signed-in user)
`GET /notifications?unread&type&page` → paged + `unread`; `GET /notifications/unread-count`; `POST /notifications/:id/read`; `POST /notifications/read-all`.
Types: `check_in`, `check_out`, `late`, `zone_enter`, `zone_exit`, `not_checked_in`, `tracking_interrupted`, `leave_request`, `leave_decided`, `correction_request`, `correction_decided`, `auto_checkout`.

## Me
`GET /me/profile` (employee), `POST /me/consent {accepted:true, noticeVersion}` (employee, required before first check-in),
`PUT /me/device {deviceId, fcmToken?, manufacturer?, model?, osVersion?, appVersion?}`, `PATCH /me/preferences {email?, browser?}`,
`PATCH /me/name {name}` (staff), `POST/GET /me/support` (staff → ChefoTech).

## Dashboard, activity, reports, audit
- `GET /dashboard` → `{date, timezone, counts{total, checkedIn, onBreak, checkedOut, notCheckedIn, late, onLeave, absent, weeklyOff, holiday}, tracking{live, delayed, interrupted, insideZone, outsideZone}, pending{leaves, corrections}, zones, trend:[{date, present, late, halfDay, absent, onLeave, workedHours}] (14 days), activity:[{type, at, text, late}], subscription}`
- `GET /activity?employeeId&date` → `{events:[{at, type, title, detail?, lat?, lng?}], leaves}`; `GET /activity/feed` (paged geofence feed).
- `GET /reports` → types; `GET /reports/:type?from&to&employeeId&departmentId&format=json|csv|xlsx|pdf` — types `attendance, summary, late, overtime, breaks, zones, distance, leaves`; JSON = `{title, columns:[{key,label}], rows:[…]}`. Non-JSON needs `reports.export`.
- `GET /audit?action&entity` (owner/admin).

## Super admin (`/admin`, role `super_admin`)
`GET /admin/stats`, `GET /admin/companies?q&status`, `GET /admin/companies/:id`, `PATCH /admin/companies/:id/status {status: active|suspended, reason}`,
`PUT /admin/companies/:id/subscription {planKey, status, trialEndsAt?, currentPeriodEnd?}`,
`GET /admin/companies/:id/employees?q` (name/ID picker, no locations),
`POST /admin/companies/:id/history-access {employeeId, date, reason (≥10 chars)}` (audited every time),
`GET/POST /admin/plans`, `PATCH /admin/plans/:key` (prices are data — never hardcoded), `GET /admin/audit`, `GET/PATCH /admin/support`.

## Realtime (Socket.IO)
Connect to the server origin (`http://localhost:5070`, path `/socket.io`) with `auth: { token: accessToken }`. Bad/expired token → `connect_error` `"UNAUTHORIZED"` (refresh, then reconnect).
Rooms are assigned by the server: owner/admins with `tracking.view` get the whole company; supervisors get only their people; everyone gets their own notifications.

| Event | Payload |
|---|---|
| `ready` | `{role}` |
| `employee:location` | `LiveEmployee` |
| `employee:checked-in` / `employee:checked-out` | `{employeeId, name, code, at, attendance}` |
| `employee:tracking-status` | `{employeeId, name, sessionId, state, previous, reason, at, view: LiveEmployee}` |
| `employee:zone-enter` / `employee:zone-exit` | `{employeeId, name, zoneId, zoneName, at, event}` |
| `employee:break-start` / `employee:break-end` | `{employeeId, name, type?, at, minutes?}` |
| `attendance:updated` | `{employeeId, date, attendance}` |
| `notification:new` | notification document |

## Background jobs (Agenda, MongoDB-backed)
`tracking:stale` (1 min: no location or heartbeat for `staleAfterMinutes` → `interrupted / no_updates`),
`attendance:auto-checkout` (5 min: open days past `autoCheckoutAfterMinutes` → `incomplete`, flagged),
`attendance:not-checked-in` (10 min: once a day per company, after shift start + grace + 30 min),
`attendance:finalize-day` (hourly: yesterday's absent / leave / off rows), `locations:retention` (6 h: deletes points past retention, capped by plan).
