---
id: getting-started-onboarding-checklist
title: "Onboarding checklist for a new business"
slug: getting-started/onboarding-checklist
category: getting-started
order: 15
description: "A step-by-step plan for a new business to go from registering on ChefoTrack to the first employee check-in, in the order that works best."
audience: [owner]
module: getting-started
permissions: []
status: available
keywords: [setup, set up, getting started, first steps, onboarding, checklist, quick start, how to start, initial setup, configure company, new account]
related: [getting-started/register-your-company, modules/turn-modules-on-and-off, getting-started/install-the-field-app, employees/add-and-invite-employees, attendance/check-in-check-out]
reviewed: 2026-12-27
---

This checklist takes a new company from sign-up to its first check-in. Most owners finish it in under an hour. ChefoTrack has no built-in checklist screen, so keep this page open while you work.

## What it does

It puts the setup steps in an order where each step has what it needs: modules before rules, shifts before employees, employees before the app.

## Who can use it

The **company owner**. Several steps (modules, role permissions, billing details) can only be done by the owner. Other settings need *Change company settings* (`settings.manage`), which admins do not have by default.

## Before you start

- An e-mail address and a 10-digit Indian mobile number for yourself.
- A list of your employees: name, an employee ID you choose for each (for example `EMP001`), and their mobile number or e-mail.
- Your working hours, weekly off day and this year's holidays.

## Step by step

```flow
Register -> Verify e-mail -> Choose modules -> Company profile -> Shifts and holidays -> Departments -> Rules -> Invite staff -> Add employees -> Share the app -> First check-in -> Check billing
```

### 1. Register your company

Go to https://track.chefo.in/register and complete **Your account** and **Your company**. Your 14-day free trial starts immediately. Write down the **Company code** shown on the success screen.
Guide: [Register your company](/docs/getting-started/register-your-company).

### 2. Verify your e-mail

Type the 4-digit code from your e-mail on the success screen, or later from the yellow bar's **Verify with code** button. The welcome kit is sent after this.

### 3. Choose your modules

On **What will you use ChefoTrack for?** switch on what you need, then click **Continue**. If you click **Decide later**, everything stays at its starting value (Attendance, Leave requests and SOPs on; Work zones, Tasks, Breaks, Customers and Quotation & Billing off). You can change this any time under **Settings → Modules & features**.
Guide: [Turn modules on and off](/docs/modules/turn-modules-on-and-off).

<!-- screenshot: /onboarding/modules | "What will you use ChefoTrack for?" with module cards switched on and off -->
![Screenshot of the Choose your modules page in the ChefoTrack Owner portal](/docs-assets/portal/onboarding-modules.webp "Choose your modules — shown with an example company")

### 4. Complete the company profile

**Settings → Company profile**: check the name, phone, address, time zone, and click **Upload logo**. The logo appears in the sidebar and on quotation and invoice PDFs.
Guide: [Company profile](/docs/company/company-profile).

### 5. Set shifts, weekly offs and holidays

- **Settings → Shifts**: your company starts with **General shift**, 9:30 AM – 6:30 PM, the default. Change its hours to your own. Click **Add shift** for other timings (for example a night shift 22:00–06:00). On each shift, set the **Grace period** and untick the weekly off days under **Working days** (Sunday is off by default).
- **Settings → Holidays**: add this year's holidays, for example 26 January (Republic Day), Raja Sankranti, Rath Yatra, Durga Puja and Diwali dates.

### 6. Add departments and designations (optional)

**Settings → Departments & designations**: for example departments *Service*, *Sales*, *Accounts*; designations *Technician*, *Senior Technician*, *Supervisor*.
Guide: [Departments and designations](/docs/company/departments-and-designations).

### 7. Review the rules

Check the defaults under **Settings**: **Attendance rules** (early departure, half day, full day, auto check-out), **Tracking**, **Leave quotas** (12 casual, 12 sick, 15 paid, unpaid 0 per year by default) and **Notifications**. The defaults suit most service businesses.

### 8. Invite your staff to the portal (optional)

**Sidebar → Company → Team**: invite admins, supervisors, accountants or managers. Then decide what each role may do under **Settings → Role permissions** (only the owner can change this).
To build a reporting line, see [Supervisors and reporting](/docs/company/supervisors-and-reporting).

### 9. Add your first employee

**Sidebar → People → Employees → Add employee**. Fill in **Full name**, **Employee ID**, and **E-mail** or **Mobile** (one of them is required). Optionally pick the department, designation, **Supervisor**, **Shift** and **Zones**. Send the invitation link.
Guide: [Add and invite employees](/docs/employees/add-and-invite-employees).

### 10. Share the app

**Dashboard → Share employee app → Share on WhatsApp**. The employee installs ChefoTrack Field, opens their invitation link and sets a password.
Guide: [Install ChefoTrack Field](/docs/getting-started/install-the-field-app).

### 11. See the first check-in

Ask the employee to accept the tracking notice, allow location, and tap check-in. Within a minute the **Dashboard** shows **Checked in 1**, the check-in appears under **Recent activity**, and the person appears on the **Live map**.
Guide: [Check in and check out](/docs/attendance/check-in-check-out).

### 12. Look at billing

**Sidebar → Company → Billing** shows your free-trial end date and the estimate for this month. Add the name, address, e-mail and phone you want printed on bills under **Billing details**.
Guide: [Billing page, bills and payment](/docs/subscription/billing-page-and-invoices).

## Example

Ranjit Mohanty runs **Utkal Pest Solutions** in Cuttack with 1 supervisor and 9 technicians.

| Step | What he did |
|---|---|
| 1–2 | Registered at 10:00 AM, code `UTK8RD`, verified the e-mail |
| 3 | Switched on Work zones and Tasks; left Breaks off |
| 5 | Kept General shift 09:30–18:30; added *Night pest control* 21:00–05:00; holidays for 2027 |
| 8 | Invited supervisor Lipsa Nayak from Team |
| 9 | Added 9 technicians `UPS01`–`UPS09` with Lipsa as **Supervisor** |
| 10 | Shared the app on the technicians' WhatsApp group |
| 11 | First check-in at 11:20 AM from `UPS03` |

## What happens next

- During the 14-day trial nothing is charged; days are counted and shown on **Billing**.
- After the trial each active employee costs ₹99 a month, by the day. For Ranjit's 9 technicians a full month is 9 × ₹99 = ₹891.

## Common mistakes

- Adding employees before creating their shift. They then use the default shift until you change it.
- Sending the app link without each person's invitation link.
- Turning on Work zones together with the attendance rule that requires check-in inside a zone, before any zone is set up. Employees then see *No work zone is set up for you. Ask your administrator.* and cannot check in.
- Giving an admin *Change company settings* without meaning to; this lets them change every rule.

## Frequently asked questions

### Can I come back to "Choose your modules" later?

The same switches are always under **Settings → Modules & features**.

### Do I have to finish everything on day one?

No. Only registration and adding an employee are needed before the first check-in. Everything else can be changed at any time.

### Can ChefoTech help me set it up?

Yes. Call or WhatsApp +91 99381 79834, or e-mail chefoindia25@gmail.com. The sign-up page says *we will set it up with you.*
