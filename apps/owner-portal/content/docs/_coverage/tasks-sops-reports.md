# Coverage: Tasks, SOPs, Reports (and their troubleshooting)

Checked against the code on 2026-12-27. Anchors follow the README rule (heading in lower case, spaces as `-`).

| Topic | Article (slug#anchor) | Status | Evidence |
|---|---|---|---|
| Understanding tasks | tasks/understanding-tasks | Available | `backend/src/modules/tasks/tasks.routes.ts`, `models/workforce.ts` (taskSchema), `app/(app)/tasks/page.tsx` |
| Creating and assigning tasks | tasks/create-and-assign-tasks#step-by-step | Available | `POST /tasks` (one task per assignee, max 50), `components/tasks/task-form.tsx` |
| Deadlines | tasks/create-and-assign-tasks#fields-explained | Available | `checkDeadline()` (required per setting, not in past, 5-min tolerance), company time zone in form |
| Extending a deadline / editing / reassigning | tasks/create-and-assign-tasks | Available | `PATCH /tasks/:id` (only open/rework; resets reminderSentAt/overdueNotifiedAt; task.unassigned notice) |
| Priorities | tasks/understanding-tasks#priorities | Available | `TASK_PRIORITIES` low/normal/high/urgent; `settings.tasks.usePriority`; label only, no sorting or reminder effect |
| Task statuses and their meaning | tasks/understanding-tasks#task-statuses | Available | `TASK_STATUSES`; portal labels `lib/labels.ts` taskStatus; app labels `ui/tasks/TaskUi.kt`; overdue = `isOverdue()` |
| Employee progress / submission with proof (photos, notes, custom fields) | tasks/submit-task-proof | Available | `POST /me/tasks/:id/submit`, `ui/tasks/TaskDetail.kt`, `TaskRepository.kt` (1600 px JPEG, no offline queue) |
| Proof photo min/max | tasks/task-settings#submitting-proof | Available | settings.tasks.proofPhotosMin 0–10 (default 1), proofPhotosMax 1–10 (default 5) |
| Camera-only proof | tasks/submit-task-proof#rules-for-proof-photos | Available | `cameraOnly` server check (source camera, capturedAt ≥ createdAt − 5 min, ≤ now + 5 min). App always uses camera regardless of setting. |
| Custom fields (types) | tasks/task-settings#your-own-fields | Available | `TASK_FIELD_TYPES` text, textarea, number, date, select, yes_no; max 20 per list; select ≥ 2 options |
| Approving or sending back | tasks/review-tasks | Available | `POST /tasks/:id/review` (rework note ≥ 3 chars) |
| Completing tasks | tasks/review-tasks#what-happens-next | Available | approved sets completedAt; requireApproval=false completes on submit |
| Cancel / reopen / delete | tasks/review-tasks | Available | `/cancel`, `/reopen`, `DELETE` (owner/admin, no proof or cancelled) |
| Late submission | tasks/submit-task-proof#submitting-after-the-deadline | Available | `proof.allowLate`, TASK_DEADLINE_PASSED |
| Notifications and reminders | tasks/task-notifications-and-reminders | Available | `tellEmployee`, `tellStaff`, `taskDeadlineSweep` every 2 min (`jobs/index.ts`), rules taskSubmitted/taskOverdue |
| Task history | tasks/review-tasks#task-history | Partly available | No dedicated history screen; submissions list in detail panel + app, plus Audit log entries (task.create/update/submitted/approved/rework/cancel/reopen/delete) |
| Task permissions | tasks/understanding-tasks#who-can-use-it | Available | Role-based (`requireRole` owner/admin/supervisor; supervisor scope); no task permission key exists |
| Settings → Tasks rules (every field) | tasks/task-settings#fields-explained | Available | `components/settings/task-sections.tsx`, `settings.routes.ts` tasks schema |
| Turning Tasks on | tasks/task-settings#before-you-start | Available | `features.tasks` default false (opt-in) |
| Tasks from work orders | tasks/create-and-assign-tasks#tasks-sent-from-a-work-order | Available | `POST /business/work-orders/:id/tasks` (fields: [], normal priority) |
| Recurring tasks, start dates, sub-task checklists | tasks/create-and-assign-tasks#frequently-asked-questions | Not in ChefoTrack | No fields in taskSchema |
| Task completion reports / task export | tasks/understanding-tasks#frequently-asked-questions | Not in ChefoTrack | `REPORT_TYPES` has no task report; only Tasks page cards and filters |
| Creating SOPs | sops/create-sops | Available | `backend/src/modules/sops/sops.routes.ts`, `components/sops/sop-editor.tsx` |
| SOP content types | sops/create-sops#fields-explained | Available | Plain-text body ≤ 20,000 chars + up to 10 attachments (portal: PDF/JPG/PNG/.docx, 10 MB; server also accepts .doc and WebP). No rich text. |
| SOP assignment / visibility | sops/create-sops#fields-explained | Available | `audience.all` or `audience.departmentIds`; employees see only published |
| SOP versioning, archive, delete | sops/create-sops#update-a-published-sop | Available | version++ when title/body change on published SOP; delete drafts only |
| Employee access to SOPs in the app | sops/sop-acknowledgements | Available | `ui/sops/Sops.kt`; entry point Profile → Company SOPs (Home has an unused onOpenSops parameter) |
| SOP acknowledgement / tracking | sops/sop-acknowledgements#how-acknowledgement-is-counted | Available | `SopAck` per version; portal Acknowledged/Pending lists |
| SOP acknowledgement reminders / export / quiz | sops/sop-acknowledgements#frequently-asked-questions | Not in ChefoTrack | Notifications only on publish/new version (`announce()`); no export route |
| Reports overview, filters | reports/overview#filters | Available | `reports.routes.ts` query (from/to/employeeId/departmentId), 93-day cap, presets in `app/(app)/reports/page.tsx` |
| Dashboard analytics (every tile/chart) | reports/dashboard-analytics | Available | `dashboard.routes.ts` counts/tracking/trend/activity/billingLine, `app/(app)/dashboard/page.tsx` |
| Attendance reports | reports/attendance-and-working-hours-reports | Available | attendance/summary types; `recompute()`, `finalStatus()`, `withLiveFigures()` |
| Working-hour reports | reports/attendance-and-working-hours-reports | Available | workedMinutes = (out − in) − breaks − off-duty |
| Late arrival report | reports/attendance-and-working-hours-reports | Available | `late` type; late = check-in > shift start + grace; lateMinutes from shift start |
| Overtime report | reports/attendance-and-working-hours-reports | Available | `overtime` type; OT = worked − overtimeAfterMinutes when overtimeEnabled |
| Break report | reports/attendance-and-working-hours-reports | Available | `breaks` type |
| Absence report | reports/attendance-and-working-hours-reports#day-status | Partly available | No dedicated absence report; absent rows in Attendance register and Absent column in summary (written by `finalizeDaySweep` for the previous day) |
| Early departure report | reports/attendance-and-working-hours-reports#frequently-asked-questions | Not in ChefoTrack | earlyDeparture stored on Attendance but not in any report |
| Leave report | reports/leave-zone-and-distance-reports#leaves | Available | `leaves` type (all statuses, Days = whole request) |
| Zone visit report | reports/leave-zone-and-distance-reports#zone-visits | Available | `zones` type (GeofenceEvent) |
| Location history / route reports | reports/leave-zone-and-distance-reports#distance-travelled | Available | `distance` type (≤ 31 days, all sessions of the day, no mock points, accuracy ≤ 100 m, > 70 m/s jumps ignored); route CSV `GET /locations/history/export` |
| Exporting (CSV/Excel/PDF) | reports/export-reports#the-formats | Available | `send()` in reports.routes.ts; PDF footer `madeWithChefoTrack()` + page numbers |
| Scheduled / e-mailed reports, custom columns | reports/overview#frequently-asked-questions | Not in ChefoTrack | No such routes or jobs |
| Troubleshooting: task not assigned / employee cannot see task | troubleshooting/task-not-visible-to-employee | Available | features.tasks opt-in, Tasks tab hidden until first task (`AppNav.kt` showTasks) |
| Troubleshooting: cannot submit task proof | troubleshooting/cannot-submit-task-proof | Available | Error codes PROOF_TOO_FEW/MANY, PROOF_NOT_CAMERA, NOTE_REQUIRED, FIELD_REQUIRED, TASK_DEADLINE_PASSED |
| Troubleshooting: report shows zero or wrong hours | troubleshooting/report-wrong-hours | Available | Summary uses stored workedMinutes (no live figures); auto-checkout → incomplete |
| Troubleshooting: report export does not download | troubleshooting/report-export-not-downloading | Available | reports.export gate, range limits, `downloadFile()` |
