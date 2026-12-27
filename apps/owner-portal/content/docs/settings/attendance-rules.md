---
id: settings-attendance-rules
title: "Attendance rules"
slug: settings/attendance-rules
category: settings
order: 50
description: "Every field in Settings → Attendance rules: early departure, half and full day thresholds, overtime, earliest check-in, auto check-out, location and geofence rules, and attendance locking."
audience: [owner, admin]
module: settings
permissions: [settings.manage]
status: available
keywords: [attendance rules, late mark, early departure, half day, full day, minimum working hours, overtime, auto checkout, earliest check-in, lock attendance, require location, geofence check-in, gps accuracy, weekly off]
related: [shifts/attendance-rules, attendance/working-hours-calculation, settings/shifts-and-holidays, settings/overview]
reviewed: 2026-12-27
---

**Attendance rules** decide how ChefoTrack turns check-ins and check-outs into Present, Late, Half day and other statuses, and when a check-in is allowed.

## Who can use it

Everyone in the portal can read it. Saving needs *Change company settings* (`settings.manage`), the owner by default.

## Where to find it

**Sidebar → Company → Settings → Attendance rules**

<!-- screenshot: /settings?tab=attendance | Attendance rules with the shift note, number rows and switches -->
![Screenshot of the Settings → Attendance rules page in the ChefoTrack Owner portal](/docs-assets/portal/settings-attendance.webp "Settings → Attendance rules — shown with an example company")

## Step by step

1. Open **Settings → Attendance rules**.
2. Change the numbers and switches.
3. Click **Save changes**. You see *Attendance rules saved*.

## Fields explained

A note at the top of the page says where three related settings live: when a check-in counts as late (the **Grace period**) and which days are working days are set on each shift under **Settings → Shifts**, and geofenced check-in uses each zone's own radius.

| Field | What it means | Allowed | Default |
|---|---|---|---|
| Early departure | Leaving this many minutes before shift end is flagged | 0–240 min | 15 |
| Minimum working time | Below this, the day does not count as present | 0–1440 min | 240 |
| Half day from | Worked time that counts as a half day | 0–1440 min | 240 |
| Full day from | Worked time that counts as a full day | 0–1440 min | 480 |
| Overtime after | Worked time beyond which overtime is counted (if enabled) | 0–1440 min | 540 |
| Earliest check-in | How long before shift start check-in opens | 0–720 min | 120 |
| Auto check-out after | Open days are closed as incomplete after this long | 60–2880 min | 960 |
| Accuracy limit | Fixes less accurate than this are flagged "poor accuracy" | 10–5000 m | 150 |
| Lock attendance after | Manual edits and corrections are refused for older days; 0 = never lock | 0–365 days | 7 |
| Count overtime | Track worked time beyond the overtime threshold | On/Off | Off |
| Require location at check-in | The app must send a location fix to check in or out | On/Off | On |
| Require being inside a zone | Refuse check-in outside the employee's assigned zones (inside each zone's own radius). Shown only when Work zones is on | On/Off | Off |

**Half day from** cannot be more than **Full day from**: *Half-day threshold cannot exceed the full-day threshold*.

## How the numbers decide a day's status

When a day is closed (the employee checked out), ChefoTrack compares the **worked time** (check-in to check-out, minus breaks and any off-duty time between a check-out and a second check-in):

| Worked time | Status |
|---|---|
| At least **Full day from** | **Present**, or **Late** if the check-in was late |
| At least **Half day from**, or at least **Minimum working time** | **Half day** |
| Less than both | **Absent** |

A check-in is **late** when it is later than the shift start plus that shift's **Grace period** (set on each shift under **Settings → Shifts**).

## Example

A Bhubaneswar housekeeping contractor has a 08:00–17:00 shift with a **Grace period** of 10 minutes, and sets **Half day from** 240, **Full day from** 480, **Minimum working time** 240 and **Auto check-out after** 720.

- Sunita checks in at 08:08 → not late (08:00 + 10 = 08:10).
- Rabi checks in at 08:15 and checks out at 17:00 with a 45-minute break: worked 8 h 45 min − 45 min = 8 h = 480 min → **Late**.
- Geeta works 4 h 30 min (270 min) → at least 240 → **Half day**.
- Mohan checks in but never checks out → 12 hours after his check-in the day is closed automatically with status **Incomplete** and the flag **Auto-closed**.

## Common mistakes

- **Setting Lock attendance after to 0 without meaning to.** 0 means attendance is *never* locked, so old days can be edited at any time.
- **Turning on Require being inside a zone before assigning zones.** Employees without the right zone cannot check in.

## Frequently asked questions

### Do changes affect past days?

The rules apply to attendance worked out from now on. Read the attendance articles for how days are recalculated.

### Where are grace period and working days set?

On each shift, under **Settings → Shifts**. See [Shifts and holidays](/docs/settings/shifts-and-holidays).
