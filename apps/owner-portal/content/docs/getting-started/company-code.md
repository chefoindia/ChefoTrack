---
id: getting-started-company-code
title: "Your company code explained"
slug: getting-started/company-code
category: getting-started
order: 40
description: "What the ChefoTrack company code is, where to find it, how employees use it with their employee ID, and whether it can be changed."
audience: [owner, admin, supervisor, employee]
module: getting-started
permissions: []
status: available
keywords: [company code, org code, organisation code, organization id, company id, employee id login, comapny code, code for app, join company]
related: [getting-started/install-the-field-app, troubleshooting/company-code-incorrect, company/company-profile, getting-started/register-your-company]
reviewed: 2026-12-27
---

Every ChefoTrack company has a short **company code**. This article explains what it is for and where to find it.

## What it does

The company code tells ChefoTrack which company an employee belongs to when they sign in to the ChefoTrack Field app with an **employee ID**. Employee IDs only need to be unique inside one company (two companies can both have an employee `EMP001`), so the app needs the company code to know whose `EMP001` is signing in.

## Why use it

Many field staff have no e-mail address. With the company code and their employee ID they can sign in using only what their employer gave them.

## Who can use it

- **Owners and staff** see the code in the portal and share it with employees.
- **Employees** type it in ChefoTrack Field, on the **Sign in with employee ID** screen.

The Owner portal never asks for the company code. Owners and staff sign in with e-mail or mobile number.

## Where to find it

| Place | What you see |
|---|---|
| Portal sidebar, bottom | Your company name and **Code** followed by the code |
| **Settings → Company profile** | *Company code XXXXXX · registered e-mail …* under the section title |
| **Dashboard → Share employee app** | **Company code (employees type this when signing in)** |
| The registration success screen | A **Company code** box |
| The install page `/get-app?c=CODE` | **Your company code**, when the link carries it |
| Employee invitation screen, after the employee sets a password | **Company code** and **Employee ID** side by side |

<!-- screenshot: /dashboard | Sidebar footer showing the company name and "Code KALQ7M" -->
![Screenshot of the Dashboard page in the ChefoTrack Owner portal](/docs-assets/portal/dashboard.webp "Dashboard — shown with an example company")

## How the code is made

At registration ChefoTrack takes the first three letters of the company name (letters only, in capitals, padded with X if the name has fewer letters) and adds three random characters. For example, **Kalinga Cool Services** might get `KALQ7M`. The random part uses only letters and the digits 2–9, leaving out look-alike characters such as O, 0, I and 1.

## Step by step: how an employee uses it

1. The employee opens ChefoTrack Field.
2. They choose **Sign in with employee ID**.
3. They type the **Company code**, their **Employee ID** (for example `EMP001`) and their password.
4. They tap **Sign in**.

ChefoTrack reads the company code and the employee ID in capitals, so `kalq7m` works the same as `KALQ7M`, and `kcs014` the same as `KCS014`.

Employees who have an e-mail or mobile number on their profile can instead choose **Sign in with e-mail or mobile**, which does not need the company code.

## Example

Kalinga Cool Services (code `KALQ7M`) adds technician Bikash Behera with employee ID `KCS014`. Bikash installs the app and signs in with company code `KALQ7M`, employee ID `KCS014` and the password he chose from his invitation link.

## What happens next

After a successful sign-in the employee sees the location tracking notice (first time only) and then the home screen with the check-in button.

## Common mistakes

- Confusing the company code with the employee ID. The company code is the same for everyone in the company; the employee ID is different for each person.
- Typing the letter O for the digit 0, or I for 1. The code never contains 0, 1, O or I in its random part, but the first three letters come from your company name and can contain O or I.
- Sharing an old screenshot from a different company the employee worked for.

## Troubleshooting

If the app says *Check the company code, employee ID and password.*, see [Company code is incorrect](/docs/troubleshooting/company-code-incorrect).

## Frequently asked questions

### Can I change my company code?

No. There is no setting for it in the portal. If you have a strong reason, contact ChefoTech support at +91 99381 79834 or chefoindia25@gmail.com.

### Is the company code secret?

It is not a password, so sharing it with your employees is expected. On its own it does not let anyone sign in; a person also needs a valid employee ID and that employee's password.

### Do supervisors or admins need the company code?

No. Everyone who uses the Owner portal signs in with e-mail or mobile number and password.
