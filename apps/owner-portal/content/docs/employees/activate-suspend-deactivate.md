---
id: employees-status
title: "Activate, suspend or deactivate an employee"
slug: employees/activate-suspend-deactivate
category: employees
order: 40
description: "What the employee statuses Invited, Active, Suspended and Inactive mean, how to change them, what happens to sign-in, tracking and history, and which statuses are billed."
audience: [owner, admin]
module: employees
permissions: [employees.manage]
status: available
keywords: [deactivate employee, suspend employee, remove employee, delete employee, employee left, resign, terminate, block employee, reactivate employee, rehire, employee status, inactive, billing per employee, stop billing]
related: [employees/common-employee-scenarios, employees/employee-profile, troubleshooting/employee-billed-unexpectedly, employees/employee-passwords-and-sign-in]
reviewed: 2026-12-27
---

This article explains each employee status, how to change it, and what it costs.

## What it does

Every employee has one of four statuses:

| Status | Meaning | Can sign in to ChefoTrack Field? | Billed? |
|---|---|---|---|
| **Invited** | Added, but has not set a password yet | No | No |
| **Active** | Working; has set a password | Yes | Yes |
| **Suspended** | Temporarily blocked | No | No |
| **Inactive** | Deactivated, usually because they left | No | No |

Suspending and deactivating **keep all history**: attendance, breaks, leave, location history, tasks and audit entries stay.

## Who can use it

Needs *Manage employees* (`employees.manage`): the owner and admins by default.

## Where to find it

**Sidebar → People → Employees → (employee) → ⋯ (More actions)**

<!-- screenshot: /employees/[id] | The More actions menu open, showing Upload photo, Suspend and Deactivate -->
![Screenshot of the Employee profile page in the ChefoTrack Owner portal](/docs-assets/portal/employee-detail.webp "Employee profile — shown with an example company")

## Step by step

### Suspend an employee

1. Open the employee's profile.
2. Click **⋯** and choose **Suspend**.
3. Read *They are signed out of the app immediately and cannot check in until you activate them again. History is kept.*
4. Click **Suspend**. You see *Employee suspended — signed out of the app*.

### Deactivate an employee (someone leaves)

1. Open the employee's profile.
2. Click **⋯** and choose **Deactivate**.
3. Read *Use this when someone leaves. They are signed out, stop counting towards your plan, and their history is kept.*
4. Click **Deactivate**. You see *Employee deactivated*.

### Activate again

1. Open the profile of a **Suspended** or **Inactive** employee.
2. Click **⋯** and choose **Activate**, then **Activate** again to confirm (*They can sign in to ChefoTrack Field again.*).
3. You see *Employee activated*. They sign in with their old password. If they never set one, their account stays waiting for activation: send them a link with **Resend invitation** / **Send new password link**.

Which menu items you see depends on the current status:

- **Activate** — shown for Suspended and Inactive.
- **Suspend** — shown for Active and Invited.
- **Deactivate** — shown for everything except Inactive.

## What each status costs

ChefoTrack charges one price per **active** employee per month, by the day:

- A day is charged for an employee who was **Active on that day** (in your company's time zone). ChefoTrack notes who is active every hour and whenever someone is activated, so an employee deactivated during the day is still counted for that day.
- **Invited, Suspended and Inactive** employees cost nothing on the days they are not active.
- Days inside your free trial are counted but not charged.
- Staff who only use the Owner portal (admins, supervisors, accountants, managers) are not employees and are not counted.

The price per employee is shown on the **Billing** page.

## Example

Bhubaneswar Pest Control pays ₹99 per active employee per month (check your own price under **Billing**). Field worker Manoj Pradhan leaves on 10 March. The admin deactivates him on the evening of 10 March.

- March has 31 days. Manoj was active on 1–10 March = 10 days.
- Charge for Manoj in March: ₹99 × 10 ÷ 31 = **₹31.94**.
- From 11 March he costs nothing. His attendance for 1–10 March stays in reports.

## What happens next

When you **suspend** or **deactivate**:

- The employee is signed out of ChefoTrack Field on every phone, and cannot sign in (*Your employee account is not active.*).
- Their sign-in account gets the same status.
- The change is recorded in the **Audit log** as `employee.status`.

When you **activate** an employee who has a password, they can sign in again straight away, and billing counts them from that day.

## Common mistakes

- **Adding the person again when they rejoin.** Their old employee ID, e-mail and mobile number are still reserved by the old record, so adding a new one fails. **Activate** the old record instead; all their old history is still there.
- **Suspending someone who has left.** Use **Deactivate** for leavers so your list stays clear (filter **Inactive** to see them).
- **Suspending and then activating someone who never set a password.** Activating makes the employee **Active** (and billed) even though they still cannot sign in until they use an invitation link. Send them **Resend invitation**, or keep them suspended until they are ready.

## Frequently asked questions

### Can I delete an employee completely?

There is no delete button in the portal. Use **Deactivate**: the person stops counting, cannot sign in, and their history is kept for your records. If an employee asks for their data to be deleted, see the **Delete your account** page on the ChefoTrack website or contact ChefoTech support at chefoindia25@gmail.com.

### Does deactivating delete their location history?

No. Location points are removed only by your **Data retention** setting. See [Data retention](/docs/settings/data-retention).

### What is the difference between Suspended and Inactive?

Both block sign-in and neither is billed. Use **Suspended** for a short break (investigation, long unpaid leave) and **Inactive** for people who have left.
