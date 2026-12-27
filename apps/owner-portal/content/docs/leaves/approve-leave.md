---
id: leaves-approve
title: "Approve or reject leave requests"
slug: leaves/approve-leave
category: leaves
order: 30
description: "How owners, admins and supervisors review leave requests in the owner portal, check the balance, approve or reject with a note, and see leave history."
audience: [owner, admin, supervisor]
module: leaves
permissions: [leaves.view, leaves.approve]
status: available
keywords: [approve leave, reject leave, leave approval, pending leave, leave requests, leave history, leave register, sanction leave, leave report, leave notification]
related: [leaves/leave-types-and-balances, leaves/apply-for-leave, attendance/how-attendance-works, troubleshooting/leave-request-not-visible, users-roles/permissions-catalogue]
reviewed: 2026-12-27
---

Leave requests from ChefoTrack Field arrive on the **Leaves** page of the owner portal. This article shows how to decide them and where to find leave history.

```video
title: Approve a leave request
src: /docs-assets/video/approve-leave.mp4
captions: /docs-assets/video/approve-leave.vtt
poster: /docs-assets/video/approve-leave.webp
duration: 0:21
transcript: Leave requests from the app wait under Leaves → Pending.
Check the dates, the type and the reason.
Click Approve. The employee is told on their phone.
Approved days count as leave in attendance and reports.
```

## What it does

- Lists every leave request with filters **Pending**, **Approved**, **Rejected**, **Cancelled** and **All**, and by employee.
- Shows the employee's balance for the year while you decide.
- **Approve** marks the leave dates as **On leave** in attendance and tells the employee.
- **Reject** tells the employee, with your note.

## Who can use it

- Seeing the page needs *View leave* (`leaves.view`).
- Approving and rejecting needs *Approve leave* (`leaves.approve`). The owner, admins and supervisors have both by default. Supervisors see and decide only for their own people.
- Nobody can approve their **own** leave: "You cannot approve your own leave."

## Before you start

**Leave requests** must be on in **Settings → Modules & features**; otherwise the **Leaves** page is hidden.

## Where to find it

- **Sidebar → People → Leaves**.
- One employee's requests: **Sidebar → People → Employees →** *employee* **→ Leaves** tab.

## Step by step

1. Go to **Leaves**. The **Pending** filter is selected when the page opens.
2. Read the row: **Employee**, **Type**, **Dates** ("Half day" under it if so), **Days**, **Reason**, **Status**.
3. Click **Approve** or **Reject**.
4. The dialog shows the request ("Casual leave · 2 days · 15 Jan – 16 Jan"), the employee's **Balance this year** for each type with the requested type highlighted, and the reason.
5. Optionally type a **Note to the employee** (up to 300 characters).
6. Click **Approve** or **Reject**. You see "Leave approved" or "Leave rejected".

<!-- screenshot: /leaves | Approve leave dialog with Balance this year and Note to the employee -->
![Screenshot of the Leaves page in the ChefoTrack Owner portal](/docs-assets/portal/leaves.webp "Leaves — shown with an example company")

To see one person's balance at any time, choose them in the **All employees** filter: a **Leave balance** card shows each type with available days, "used · pending · quota".

## Example

On Monday morning a supervisor at a security agency in Bhubaneswar opens **Leaves** and sees three pending requests:

1. Ajit, **Sick**, 1 day, today: balance 10 left. **Approve**, note "Get well soon."
2. Manoj, **Casual**, 3 days next week: balance 1 left plus 3 pending. The supervisor checks the roster and clicks **Reject** with "Two guards already off that week. Please pick other dates."
3. Lipsa, **Unpaid**, half day Friday: **Approve**.

## What happens next

When you **approve** a full-day leave:

- each date from **From** to **To** is marked **On leave** in attendance with the note "casual leave" (a day the employee actually checked in is kept as worked);
- the employee cannot check in on those dates and is not reminded;
- the employee gets a push "Leave approved" and an in-app notification "Your casual leave from 2027-01-15 to 2027-01-16 was approved." plus your note.

When you **reject**: the days return to the balance and the employee is notified the same way.

A half-day leave, once approved, counts 0.5 against the balance but does not change attendance.

The decision, who made it (shown as "by *name*") and your note stay on the request. Every approval and rejection is also in the **Audit log**.

## Leave history and reports

- **Leaves → All** shows every request, grouped by status, with the latest start dates first in each group.
- **Reports → Leaves** lists requests for a period (Emp ID, Name, Type, From, To, Days, Status, Decided by, Reason), downloadable as CSV, Excel or PDF.

## Notifications for staff

New requests notify owners, admins (when they have *View notifications*) and the employee's supervisors through the **Leave request** rule in **Settings → Notifications** (in-app and e-mail on by default). No notification is sent when an employee cancels.

## Common mistakes

- **Deciding an already decided request.** "This leave was already decided." Refresh the page.
- **Expecting to edit the dates.** Approve applies the request as sent. Reject with a note and ask the employee to apply again.
- **Expecting to cancel an approved leave from the portal.** There is no cancel button for staff. The employee can cancel an approved leave before it starts; after that, change attendance with [manual entry](/docs/attendance/manual-entry).

## Frequently asked questions

### Can I apply leave on behalf of an employee?

No. Leave requests are made only from ChefoTrack Field. For a day already passed, use manual entry with the status **On leave**.

### Does approving leave change the balance?

The balance already counted the request while it was pending. After approval it moves from pending to used.

### Can a supervisor approve leave for someone outside their team?

No. Supervisors only see and decide for employees assigned to them.
