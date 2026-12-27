---
id: subscription-pricing-trial
title: "Pricing, free trial and how your bill is worked out"
slug: subscription/pricing-and-free-trial
category: subscription
order: 10
description: "ChefoTrack costs ₹99 per active employee per month, charged by the day, two modules: Employee tracking at ₹99 per active employee per month and Quotation & Billing at ₹299 per month, charged by the day, with a 14-day free trial. Worked examples included."
audience: [owner, admin]
module: subscription
permissions: []
status: available
keywords: [price, pricing, cost, plan, subscription, free trial, trial period, per employee, per user, prorated, pro rata, proration, monthly fee, how much, charges, rate, 99 rupees, 299, plans]
related: [subscription/billing-page-and-invoices, modules/turn-modules-on-and-off, troubleshooting/employee-billed-unexpectedly, faq/general]
reviewed: 2026-12-27
---

This article explains exactly what ChefoTrack charges, who is counted and how each month's bill is calculated, with worked examples.

## What it does

ChefoTrack has **two modules**, no plans and no tiers. You pay only for the modules that are switched on:

- **Employee tracking: ₹99 per active employee per month**, charged by the day. Switch it off and employees are not charged from the next day.
- **Quotation & Billing: ₹299 per month for the whole company**, charged by the day while it is switched on.
- **14 days free** for every new company. Days in the trial are counted and shown, but not charged.
- **No limits**: add as many employees, zones and supervisors as you need.
- **Nothing is switched off** if a bill is late.

If GST applies to ChefoTrack's fees, it is added on top and shown as its own line on the bill. When no GST is shown, the price above is the final amount.

## Who is charged

| Who | Charged? |
|---|---|
| Employee whose status is **active** (has set a password) | Yes, ₹99/month by the day |
| Employee still **invited** (not signed in yet) | No |
| **Suspended** or **deactivated** employee | No |
| **Removed** (deleted) employee | No, after the day of removal |
| Company owner, admins, supervisors, accountants, managers | No |

## How a day is counted

- Each day, in your company's time zone, ChefoTrack notes which employees were active. If someone was active at any point that day, the day counts for them.
- One employee-day costs **₹99 ÷ number of days in that month**: about ₹3.19 in a 31-day month, ₹3.30 in a 30-day month, ₹3.54 in a 28-day February.
- A day on which an employee was active for part of the day (for example the day they were removed or suspended, if they were active earlier that day) still counts.
- Each employee's amount is **₹99 × days charged ÷ days in the month**, rounded to the paisa.
- Quotation & Billing works the same way: **₹299 × days it was on ÷ days in the month**. A day counts if the module was on for any part of it.
- Trial days are never charged, for employees or for Quotation & Billing.

## When the free trial ends

The trial starts at the moment you register and lasts 14 days. The last free day is the 14th day after the registration date. For example, a company registered on **5 January 2027** has free days up to and including **19 January 2027**; charging starts on 20 January.

The **Billing** page shows *Free trial until 19 January 2027* and the dashboard shows **Free trial till …** while it runs.

## Worked examples

### Example 1 — the first month after a trial

Kalinga Cool Services registered on 5 January 2027 and had 8 technicians active from that day.

- January has 31 days. Free: 5–19 January. Charged: 20–31 January = **12 days**.
- Per technician: ₹99 × 12 ÷ 31 = ₹38.32
- 8 technicians: 8 × ₹38.32 = **₹306.56**

The bill for January is made on 1 February.

### Example 2 — a full month with a joiner, a leaver and a suspended employee

February 2027 has 28 days. Utkal Pest Solutions has:

| Employee | Active days | Calculation | Amount |
|---|---|---|---|
| 10 technicians, whole month | 28 each | 10 × ₹99 × 28 ÷ 28 | ₹990.00 |
| Ravi, joined and set his password on 15 Feb | 15–28 = 14 | ₹99 × 14 ÷ 28 | ₹49.50 |
| Priya, removed on 10 Feb | 1–10 = 10 | ₹99 × 10 ÷ 28 | ₹35.36 |
| Ganesh, suspended all month | 0 | — | ₹0.00 |
| Owner and 2 supervisors | — | not charged | ₹0.00 |
| **Employees subtotal** | | | **₹1,074.86** |

### Example 3 — adding Quotation & Billing

The same company switches on Quotation & Billing on **11 March 2027** and keeps it on.

- March has 31 days; 11–31 March = 21 days.
- ₹299 × 21 ÷ 31 = **₹202.55** for March.
- From April: ₹299 for each full month.

If the 11 technicians stay active all of March: 11 × ₹99 = ₹1,089.00. March total = ₹1,089.00 + ₹202.55 = **₹1,291.55** (plus GST if GST is charged).

### Example 4 — switching Quotation & Billing off

Switched off on **20 April 2027** (April has 30 days). 1–20 April = 20 days are charged, because it was on for part of 20 April: ₹299 × 20 ÷ 30 = **₹199.33**. From 21 April nothing is charged for it. Customers, quotations and invoices are kept.

## Where to find it

- **Sidebar → Company → Billing**: the **How your bill is worked out** card lists these rules, and **Usage** shows each employee's days for any month.
- **Dashboard**: the billing chip shows, for example, *12 active × ₹99 ≈ ₹1,188/month*.

## Who can use it

The **Billing** page is for the **company owner** and **admins**. Other roles do not see it.

## Common mistakes

- Counting supervisors and admins as paid users. Only employees who use the Field app are charged.
- Expecting invited employees to be charged. They are free until they set a password.
- Expecting a fixed ₹99 for someone who joined mid-month. They are charged only for their active days.
- Forgetting to suspend or remove people who have left. An active employee is charged even if they never check in.

## Frequently asked questions

### Is there a yearly plan or discount?

No. ChefoTrack has only the monthly per-employee price and the optional Quotation & Billing module.

### Is there a minimum number of employees?

No. A company with 1 active employee pays ₹99 for a full month.

### Do I pay for employees who did not check in?

Yes, if their status is active. Billing counts active employees, not attendance. Suspend people who are on long leave or have left.

### What happens if I do not pay on time?

The **Billing** page says *Your account keeps working meanwhile.* and *Nothing is switched off if a bill is late. We will simply call you.* The [Terms of service](https://track.chefo.in/terms) say the same: an unpaid bill does not switch anything off and reminders are sent. If bills stay unpaid for a long time, ChefoTech contacts the owner and may suspend the account only after written notice.

### Is a card or bank mandate required?

No. You pay each bill by UPI or bank transfer. See [Billing page, bills and payment](/docs/subscription/billing-page-and-invoices).
