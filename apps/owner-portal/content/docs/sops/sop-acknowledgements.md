---
id: sops-acknowledgements-employee-access
title: "Reading SOPs in the app and tracking acknowledgements"
slug: sops/sop-acknowledgements
category: sops
order: 20
description: "How employees open SOPs in ChefoTrack Field and confirm they have read them, and how owners and supervisors see who has acknowledged each version."
audience: [owner, admin, supervisor, employee]
module: sops
permissions: []
status: available
keywords: [acknowledge sop, sop read, i have read and understood, company sops app, sop pending, who read sop, sop tracking, sop acknowledgement, sop not showing, read policy]
related: [sops/create-sops]
reviewed: 2026-12-27
---

Once an SOP is published, the employees it is addressed to can read it on their phone and confirm they have read it. This article shows both sides: the employee in ChefoTrack Field and the owner in the portal.

## What it does

- Employees see every **published** SOP addressed to them (all employees, or their department), newest first.
- An SOP that asks for acknowledgement shows a **New** or **Updated** label until the employee taps **I have read and understood this**.
- The owner portal shows, for the current version, the **Acknowledged** list with date and time, and the **Pending** list.

## Who can use it

- **Employees**: read and acknowledge in the app.
- **Owner, admins and supervisors**: see acknowledgement progress in the portal. Supervisors see published and archived SOPs only.

## Before you start

- The SOP must be **Published**. Drafts and archived SOPs are not shown in the app.
- **SOPs** must be on under **Settings → Modules & features → Employee app features**. When it is off, the app hides SOPs and the portal hides the SOPs page.
- For department SOPs, the employee must belong to one of the chosen departments.

## Where to find it

- **ChefoTrack Field**: **Profile** tab → **Company SOPs**. Tapping an SOP notification ("New SOP: …" or "SOP updated: …") in the app's notification list also opens it.
- **Owner portal**: **Sidebar → Company → SOPs** → click an SOP.

<!-- screenshot: app Company SOPs | Company SOPs list with a New label and the line "1 to read and acknowledge" -->

## Step by step (employee)

1. Open **Profile** and tap **Company SOPs**. The top line says how many are left, for example "2 to read and acknowledge", or "You are up to date with every SOP that needs your acknowledgement."
2. Tap an SOP. You see its category, **Version**, the published date, the text and any **Attachments** (tap to open them).
3. Read it fully.
4. Tap **I have read and understood this** at the bottom. The screen then shows "You acknowledged this on …" and the list shows **Read**.

SOPs that do not ask for acknowledgement have no button; you just read them.

## Step by step (owner or supervisor)

1. Open **SOPs**. The **Acknowledged** column shows, for example, **9 / 14**.
2. Click the SOP. The right side shows **Addressed to**, **Acknowledged (version 2)** with the progress bar, then two lists:
   - **Acknowledged**: each employee with the date and time they confirmed.
   - **Pending**: employees who have not yet confirmed this version.
3. Click a name to open that employee's profile. Lists longer than 12 names have **Show all**.

<!-- screenshot: /sops/[id] | SOP page with the Acknowledged and Pending lists on the right -->

## How acknowledgement is counted

- An acknowledgement belongs to one **version**. When the title or text changes, the version goes up and the count for the new version starts at 0. Earlier acknowledgements are kept but no longer counted.
- The audience is worked out when you look at it: all active and invited employees (or those in the chosen departments) who are not deleted. If an employee joins a department later, they appear in **Pending**. If they move out, they drop off the list.
- Acknowledging twice has no effect; the first time is kept.
- Each acknowledgement is also recorded in the **Audit log**.

## Example

Odisha Fresh Mart publishes "Cash counter closing procedure" v1 to 14 employees. By Friday, 12 have acknowledged. The owner opens the SOP, sees Jyoti Nayak and Sanjay Rout under **Pending**, and calls them. The next month the procedure changes (a new step for UPI settlements). The owner edits the text, it becomes v2, all 14 get "SOP updated: Cash counter closing procedure", and the count goes back to **0 / 14**.

## Common mistakes

- **Looking for SOPs on the Today screen.** They are under **Profile → Company SOPs**.
- **Expecting a reminder to go out.** ChefoTrack notifies only on publishing and on a new version. Follow up with the **Pending** list.
- **Thinking an employee "read" an SOP because they opened it.** Only the button counts; opening is not tracked.

## Troubleshooting

- **The employee does not see an SOP.** Check that it is **Published**, that it is addressed to **All employees** or to the employee's department, that SOPs are switched on, and ask the employee to pull down to refresh the list.
- **An employee shows in Pending but says they acknowledged.** They acknowledged an older version. Ask them to open the SOP again and tap the button for the new version.
- **"Could not load SOPs".** The phone has no internet, or SOPs were just turned off by the company.

## Frequently asked questions

### Can I export the acknowledgement list?

No. There is no export for SOP acknowledgements. The SOP page lists names and times.

### Is there a quiz or test on the SOP?

No. Acknowledgement is a single confirmation button.

### Can an employee un-acknowledge?

No.
