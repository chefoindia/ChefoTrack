---
id: troubleshooting-employee-billing
title: "An employee is billed unexpectedly, or not counted"
slug: troubleshooting/employee-billed-unexpectedly
category: troubleshooting
order: 40
description: "Why an employee appears on your ChefoTrack bill when you did not expect it, or does not appear, and how employee status decides the per-employee charge."
audience: [owner, admin]
module: employees
permissions: [employees.manage]
status: available
keywords: [billed for inactive employee, employee charged, billing wrong, why am I charged, employee not counted, per employee price, active employee count, employee-days, deactivated still billed, invited employee billing]
related: [employees/activate-suspend-deactivate, employees/employee-profile, settings/export-and-deactivate]
reviewed: 2026-12-27
---

## Problem

Your ChefoTrack bill (**Billing → Usage**) shows an employee you thought you had removed, charges more days than you expected, or does not show someone you expected to be counted.

## Possible causes

ChefoTrack charges per **Active** employee per day. Only the status **Active** counts. Common reasons for a surprise:

1. **The employee was Active on that day.** A day counts if the employee was Active at any check that day (ChefoTrack checks every hour and whenever someone is activated). Deactivating someone in the afternoon still counts that day.
2. **Someone set their password today.** An employee becomes **Active**, and counts for that day, the moment they set their password from an invitation or a new password link.
3. **A password reset on the same day.** After **Reset password** the employee goes back to **Invited** and is not billed until they set the new password, but a day on which they were already Active still counts.
4. **You deactivated a team member, not the employee.** Portal users on **Team** are not billed; the employee record on **Employees** is what counts. A person who is both must be deactivated on **Employees**.
5. **Not counted:** the employee is still **Invited** (has not set a password, or has not used a new password link yet), or is **Suspended**/**Inactive**.
6. **Free trial days** are counted and shown, but not charged.

## How to identify the issue

1. Open **Billing** and look at **Usage** for the month. The table lists each **Employee** with **Active dates**, **Days charged** and the amount; the chart shows active employees per day.
2. Open **Employees**, filter **Active**, and compare with your expectation.
3. Open the employee and check the status badge.
4. In **Audit log**, type `employee.status` to see when the status changed and who changed it.

## How to fix it

1. Anyone who has left: **Employees → (employee) → ⋯ → Deactivate**. They stop being counted from the next day.
2. Anyone on a long break: **⋯ → Suspend**.
3. Someone you activated by mistake before they joined: **Suspend** them until they start.
4. To check a charge, multiply: price per employee × days charged ÷ days in the month. For example ₹99 × 12 ÷ 30 = ₹39.60.

## Expected result

From the next day, only employees with status **Active** appear with new days in **Usage**. Days already passed stay on the bill.

## When to contact support

If **Usage** shows days for an employee on dates when the audit log shows they were not Active, or you believe a bill is wrong, contact ChefoTech: **+91 99381 79834** (phone/WhatsApp), +91 97777 05759, **chefoindia25@gmail.com**, with the bill month and the employee's ID.
