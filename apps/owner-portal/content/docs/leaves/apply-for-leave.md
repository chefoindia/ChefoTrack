---
id: leaves-apply
title: "Apply for leave and cancel it (ChefoTrack Field)"
slug: leaves/apply-for-leave
category: leaves
order: 20
description: "How an employee requests full-day or half-day leave in ChefoTrack Field, follows its status, and cancels it."
audience: [employee, owner, admin, supervisor]
module: leaves
permissions: []
status: available
keywords: [apply leave, leave application, request leave, take leave, half day leave, cancel leave, withdraw leave, leave status, leave history, chuti, leave from app]
related: [leaves/leave-types-and-balances, leaves/approve-leave, field-app/overview, troubleshooting/leave-request-not-visible]
reviewed: 2026-12-27
---

Employees request time off from the **Leaves** tab of ChefoTrack Field. The request goes to the owner, admins and their supervisor for approval, and the employee follows its status in the same tab.

## What it does

- Shows the employee's **Balance** for each leave type this year.
- Lets the employee **Apply** for a full-day leave (one or more dates) or a **Half day**.
- Lists all their **Requests** (the latest 100) with status **Pending**, **Approved**, **Rejected** or **Cancelled**, and any note from the approver.
- Lets the employee **Cancel request** for a pending leave, or an approved leave that has not started.

## Who can use it

Every employee with ChefoTrack Field, when **Leave requests** is switched on for the company.

## Before you start

- The **Leaves** tab appears only when **Settings → Modules & features → Leave requests** is on.
- The phone must be online to apply or cancel.

## Where to find it

ChefoTrack Field → **Leaves** tab (bottom bar).

## Step by step

### Apply

1. Open the **Leaves** tab and tap **Apply**.
2. Under **Leave type**, choose **Casual**, **Sick**, **Paid** or **Unpaid**. Each shows how many days are left, or "No limit".
3. Tap **From date** and pick the first day. Days before today (company time) cannot be picked.
4. For a single half day, tick **Half day** ("A single date; To is the same as From"). Otherwise tap **To date** and pick the last day.
5. In **Reason**, write why you need the leave (at least 3 characters, up to 500).
6. Tap **Submit application**. The app shows "Leave request sent for approval."

<!-- screenshot: android:Leaves | Apply for leave sheet with leave type, From date, To date, Half day and Reason -->

### Cancel

1. In **Requests**, find the leave and tap **Cancel request**.
2. Read **Cancel this leave?** and tap **Cancel leave** (or **Keep it**).
3. The app shows "Leave cancelled."

## Fields explained

| Field | What to enter | Required | Notes |
|---|---|---|---|
| Leave type | Casual, Sick, Paid or Unpaid | Yes | Only the types your company offers. |
| From date | First day | Yes | Today or later. |
| To date | Last day | Yes, unless Half day | On or after From. At most 60 days in one request. |
| Half day | Tick | No | From and To are the same date; counts 0.5 day. |
| Reason | Why | Yes | 3–500 characters. |

## Rules the server checks

| Message | Why |
|---|---|
| "Leave cannot start in the past. Ask your administrator for a correction." | From is before today. |
| "A single leave request can cover at most 60 days." | Range too long. |
| "You already have leave requested for some of these dates." | Overlaps a pending or approved leave. |
| "These dates are all weekly offs or holidays." | Nothing to deduct. |
| "Only 2 day(s) of sick leave are available." | Not enough balance (pending requests count too). |
| "This leave type is not offered by your company." | The type is not in your company's list. |

## Example

Swati Panda, a sales executive in Cuttack, needs leave for her sister's wedding from Thursday 14 January to Saturday 16 January 2027. Her shift runs Monday to Saturday and 14 January (Makar Sankranti) is a company holiday.

- She chooses **Casual**, From 14 Jan, To 16 Jan, reason "Sister's wedding at Kendrapara".
- Days counted: 15 and 16 January = **2 days** (14 January is a holiday).
- Her casual balance drops from 9 to 7 straight away (pending days count), and the request shows **Pending**.

## What happens next

- Owners, admins and Swati's supervisor get "Leave request: Swati Panda — Swati Panda requested 2 day(s) of casual leave from 2027-01-14 to 2027-01-16." (in-app and e-mail by default).
- When decided, Swati gets a push notification "Leave approved" or "Leave rejected" and an entry in the app's **Notifications**. The note, if any, appears under the request.
- If approved, the dates show **On leave** in attendance, check-in is blocked on those dates, and the missed check-in alarm stays quiet.
- If she cancels an approved leave before it starts, the **On leave** days are removed from attendance and the days return to her balance.

## Common mistakes

- **Applying for yesterday.** Past leave cannot be requested in the app; ask your administrator to fix the attendance.
- **Cancelling a leave that has started.** "Leave that has started cannot be cancelled here. Ask your administrator."
- **Using Half day for two half days.** Each half day is a separate request for one date.

## Troubleshooting

If the owner cannot see the request, see [Leave request is not visible](/docs/troubleshooting/leave-request-not-visible).

## Frequently asked questions

### Can I edit a leave after sending it?

No. Cancel it and apply again.

### Does a half-day leave stop me checking in?

No. You check in for the half you work.

### Can I see my leaves offline?

Yes, the last loaded list is shown. Applying and cancelling need internet.
