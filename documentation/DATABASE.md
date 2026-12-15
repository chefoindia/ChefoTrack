# Database (MongoDB, database `chefotrack`)

24 collections — kept deliberately small because the Atlas cluster has a cluster-wide collection cap.

| Collection | Purpose | Key indexes |
|---|---|---|
| `companies` | Tenant: name, unique `code` (employee login), e-mail, phone, address, time zone, status, owner | `code` ⊥, `email` ⊥, `status` |
| `users` | Every login (super admin, owner, admin, supervisor, employee): role, `companyId`, hash, status, lockout | `email` ⊥ (partial), `phone` ⊥ (partial), `companyId` |
| `refreshsessions` | Refresh tokens (sha256 only), family, platform, device, revoke reason | `tokenHash` ⊥, `family`, TTL `expiresAt` |
| `onetimetokens` | verify e-mail / reset password / invitation (sha256 only, single use) | `tokenHash` ⊥, TTL `expiresAt` |
| `employees` | Profile, `code` (employee ID), department/designation, `supervisorUserId`, `zoneIds`, `shiftId`, status, consent time, soft delete | `{companyId, code}` ⊥, `{companyId, status, departmentId}`, `supervisorUserId` |
| `employeedevices` | Phones: model/OS/app, FCM token | `{employeeId, deviceId}` ⊥ |
| `departments`, `designations` | Per-company lists | `{companyId, name}` ⊥ |
| `shifts` | start/end (HH:mm, company zone), grace, break, working days, default | `companyId` |
| `companysettings` | One per company: attendance rules, tracking intervals, breaks, leave quotas, holidays, notification rules, role permissions, retention | `companyId` ⊥ |
| `attendances` | One per employee per shift date: check-in/out fixes (server time, device time, accuracy, zone, source), status, worked/break/overtime/late/early, flags, tracking session | `{companyId, employeeId, date}` ⊥, `{companyId, date, status}`, `{companyId, state}` |
| `attendancecorrections` | Requests + decisions | `{companyId, status, createdAt}` |
| `breakrecords` | Breaks per attendance | `{companyId, employeeId, startAt}`, `attendanceId` |
| `trackingsessions` | One per working session: state, diagnostics, interruptions (reason, resolved), counters | `{companyId, stoppedAt, state}`, `{employeeId, startedAt}` |
| `locationrecords` | Every accepted fix (GeoJSON point), accuracy/speed/battery/network/mock, device & received time, `delayed` | `{employeeId, clientId}` ⊥ (idempotency), `{companyId, employeeId, deviceTime}`, `{companyId, receivedAt}`, `loc` 2dsphere |
| `lastlocations` | Latest fix per employee (live map) + server zone states | `employeeId` ⊥, `companyId` |
| `zones` | Circle (center, radius), type, active, hours, supervisors; `polygon` reserved; soft delete | `{companyId, deletedAt, active}` |
| `geofenceevents` | enter/exit with time, fix, accuracy, distance, minutes inside, source | `{companyId, at}`, `{companyId, employeeId, at}`, `{companyId, zoneId, at}` |
| `leaverequests` | Type, dates, days (working days only), status, reviewer | `{companyId, status, from}`, `{companyId, employeeId, from}` |
| `notifications` | One per recipient | `{userId, readAt, createdAt}`, TTL 120 days |
| `auditlogs` | Append-only: actor, action, entity, before/after, meta, IP | `{companyId, createdAt}`, `{entity, entityId}` |
| `plans`, `subscriptions` | Plan limits/prices (data), company subscription + history | `key` ⊥, `companyId` ⊥ |
| `supportrequests` | Company → ChefoTech | — |
| `agendaJobs` | Background job state (Agenda) | Agenda's own |

⊥ = unique.

## Retention
`locationrecords` older than `min(companySettings.retention.locationDays, plan.historyRetentionDays)`
are deleted by the `locations:retention` job. Attendance, breaks, leaves and geofence events are kept
(they are the employer's records). One-time tokens and refresh sessions expire through TTL indexes;
notifications after 120 days.

## Transactions
Company registration (company + owner + settings + shift + subscription) runs in one transaction,
so MongoDB must be a replica set (Atlas is).
