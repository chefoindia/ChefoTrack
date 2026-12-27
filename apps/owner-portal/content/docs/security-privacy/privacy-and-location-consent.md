---
id: security-privacy-location-consent
title: "Employee privacy, location consent and company data isolation"
slug: security-privacy/privacy-and-location-consent
category: security-privacy
order: 30
description: "What data ChefoTrack collects, when an employee's location is shared, the tracking notice employees accept, who can see the data, and how each company's data is kept separate."
audience: [owner, admin, supervisor, employee]
module: security-privacy
permissions: []
status: available
keywords: [privacy, location consent, tracking consent, gps tracking, employee privacy, data collected, personal data, dpdp, data protection, who can see location, tracking after work, data isolation, data security, spy, background tracking]
related: [security-privacy/data-retention-export-and-deletion, attendance/check-in-check-out, getting-started/install-the-field-app, security-privacy/security-best-practices]
reviewed: 2026-12-27
---

This article explains what ChefoTrack collects about employees, when location is shared, how employees agree to it, and how your company's data is kept apart from every other company.

## What it does

ChefoTrack shares an employee's location with their employer **only between check-in and check-out**. Before the first check-in, the employee must read and accept a plain-language tracking notice in the app. While location is being shared, the phone always shows a notification.

## When location is shared

```flow
Not checked in (nothing recorded) -> Check-in -> Location shared, notification showing -> Check-out -> Nothing recorded
```

- **Before check-in and after check-out, nothing is recorded.** The server also refuses any location point sent outside a working session.
- During a break, location keeps being shared unless the company turns off tracking during breaks under **Settings → Tracking**.
- If the employee forgets to check out, the day is closed automatically after the company's auto check-out time (16 hours by default) and location sharing stops.
- If the employee turns off location or GPS, or the phone stops the app, the employer sees that tracking was **interrupted** and why. The app never hides its notification or works around a permission the employee turned off.
- With **Voice on check-in and check-out** switched on, the phone also says aloud that location is now being shared, for example *"Checked in. Your location is now being shared with Kalinga Cool Services until you check out."*

## The tracking notice employees accept

The first time an employee signs in to ChefoTrack Field, the app shows **Location tracking notice** — *Please read before your first check-in*:

| Point | What the notice says |
|---|---|
| What | Your location, battery and network, and whether GPS and tracking are on. |
| When | Only from check-in to check-out. A notification shows while it is shared. |
| Who sees it | The employer and the people they allow. Never sold or used for ads. |
| Why | Attendance, work-site visits and your route. Fake locations are reported. |
| To stop | Check out. If you turn off location, the employer is told it was interrupted. |
| Kept for | As long as the employer sets; older location points are deleted automatically. |

The employee ticks **I have read and understood this notice.** and taps **Accept and continue**, or taps **Not now — sign out**. ChefoTrack records when they accepted. Check-in is refused until the notice is accepted: *Accept the location tracking notice in the app before checking in.*

## What data is collected

| Kind | Examples |
|---|---|
| Identity and contact | Name, e-mail, mobile number, employee ID, department, designation, optional photo |
| Attendance | Check-in and check-out times (from the server's clock), breaks, leave requests, corrections |
| Location (working time only) | Latitude/longitude, accuracy, speed, direction, altitude, whether Android flagged a fake (mock) location |
| Device diagnostics | Battery level, network type, whether location permission and GPS are on, app version, phone make and model |
| Account and security | Sign-in times, active sessions, the audit log of important actions |

ChefoTrack does not collect contacts, call logs, messages or app usage. The only photos are those an employee submits as task proof (when Tasks is on; camera-only by default) and an optional profile photo.

## Who can see it

- **Your company**: the owner and admins; supervisors only for the employees in their team; other staff only what their permissions allow.
- **ChefoTech**: platform administrators, only to give support. Opening an employee's location history requires a written reason and is recorded in your company's **Audit log**.
- **Service providers** that run parts of the service under contract (database hosting, e-mail delivery, file storage, push notifications), as listed in the privacy policy.

ChefoTech does not sell personal data, does not show advertising and does not use the data to profile anyone.

## How your company's data is kept separate

Every record in ChefoTrack belongs to one company. When someone signs in, their company is fixed inside their sign-in key, and every request is limited to that company's records. A user of one company cannot open another company's employees, attendance or locations, even by changing a web address; such a request is answered as if the record does not exist.

Data travels over encrypted connections (HTTPS). Passwords and one-time codes are stored only as hashes.

## Who can use it

- Employees accept the notice in ChefoTrack Field.
- Owners and admins decide the tracking settings (**Settings → Tracking**) and how long location history is kept (**Settings → Data retention**).

## What happens next

See [Data retention, export and account deletion](/docs/security-privacy/data-retention-export-and-deletion) for how long data is kept and how to remove it.

## Common mistakes

- Telling employees the app tracks them all day. It does not; tell them it shares location only while they are checked in.
- Expecting a location for an employee who did not check in. There is none.
- Asking employees to switch off battery-saving features without explaining why. The app's notice and the employee's right to turn off location stay in place either way.

## Frequently asked questions

### Can an employer secretly track an employee?

No. There is no hidden mode. The notice must be accepted, a notification is always visible while location is shared, and nothing is recorded outside check-in to check-out.

### Can the employee see their own data?

Yes. The app shows their attendance history, and they can ask their employer or ChefoTech for a copy of the data held about them, as described in the privacy policy at https://track.chefo.in/privacy.

### What law does ChefoTrack follow?

ChefoTrack collects only what attendance and field tracking need, in line with the data-minimisation idea of India's Digital Personal Data Protection Act, 2023. Under the terms of service (https://track.chefo.in/terms) your company, as the employer, must tell employees that ChefoTrack is used, what it records and why, have a lawful basis to do so, use location data only for work, and handle employees' requests to see, correct or delete their data.
