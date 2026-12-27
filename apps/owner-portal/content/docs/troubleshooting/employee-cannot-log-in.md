---
id: troubleshooting-employee-cannot-log-in
title: "Employee cannot log in to the app"
slug: troubleshooting/employee-cannot-log-in
category: troubleshooting
order: 10
description: "Fix ChefoTrack Field sign-in problems: incorrect login details, set your password first, account locked, employee account not active, company code needed, or trying to sign in on the web portal."
audience: [owner, admin, employee]
module: employees
permissions: [employees.manage]
status: available
keywords: [employee cannot login, cannot sign in, login failed, incorrect login details, set your password first, account locked, too many attempts, your employee account is not active, employees sign in with the chefotrack field app, company code required, app login problem, login error]
related: [employees/employee-passwords-and-sign-in, troubleshooting/invitation-link-not-working, employees/activate-suspend-deactivate]
reviewed: 2026-12-27
---

## Problem

An employee cannot sign in to ChefoTrack Field, or sees an error on the sign-in screen.

## Possible causes

| Message the employee sees | Cause |
|---|---|
| **Incorrect login details.** | Wrong password, wrong e-mail/mobile, or wrong company code or employee ID |
| **Set your password first** | They have not used their invitation link yet, or you reset their password and they have not used the new link |
| **Too many attempts. Try again after (n) minutes.** | 5 wrong passwords in a row lock the account for 15 minutes |
| **Your employee account is not active.** | The employee is Suspended or Inactive (deactivated) |
| **This account is suspended. Contact your company administrator.** | The sign-in account is suspended or inactive |
| **Enter your company code with your employee ID.** | They typed an employee ID in the e-mail/mobile box |
| **ChefoTrack Field is for employees. Owners sign in at the ChefoTrack Owner portal.** | They are using a portal (staff) account in the app |
| **Employees sign in with the ChefoTrack Field app.** (on the website) | An employee is trying to sign in at the Owner portal |
| **This company account is suspended. Contact ChefoTech support.** | Your company account is suspended or deactivated |
| **Cannot reach the ChefoTrack server** | No internet on the phone |

## How to identify the issue

1. Ask the employee for the exact message on the screen.
2. In the portal open **Employees →** the employee. Check:
   - the **status** badge next to the name (Active, Invited, Suspended, Inactive);
   - **Account** in **Details** (for example *Invited* or *Active · last sign-in 2 days ago*);
   - **E-mail**, **Mobile** and the **employee ID** under the name.
3. Check your **company code** under **Settings → Company profile**.

## How to fix it

1. **Incorrect login details:** check the details with them. With employee ID, they must tap **Sign in with employee ID** and fill **Company code**, **Employee ID** and **Password**. If they forgot the password, click **Reset password** on their profile and send the link, or they can tap **Forgot password?** if they have an e-mail.
2. **Set your password first:** click **Resend invitation** (or **Send new password link**) on their profile and share it on WhatsApp. If they have an e-mail, they can also tap **Activate my account** in the app and use the 4-digit code.
3. **Too many attempts:** wait 15 minutes, or reset the password.
4. **Your employee account is not active:** if they should work, open **⋯ → Activate**.
5. **Company code:** in employee-ID mode both the company code and employee ID are needed.
6. **Portal user in the app:** staff use the Owner portal in a browser. If this person also needs to check in, add them as an employee with a different e-mail or mobile number.
7. **Employee on the website:** ask them to install ChefoTrack Field (**Share employee app** on the Employees page) and sign in there.
8. **Company suspended:** contact ChefoTech support.

## Expected result

The employee signs in and sees today's attendance screen. Their phone appears under **Devices** on their profile.

## When to contact support

If the details are right, the employee is **Active**, the password was just reset, and sign-in still fails, contact ChefoTech: **+91 99381 79834** (phone/WhatsApp), +91 97777 05759, **chefoindia25@gmail.com**. Send the company code, employee ID, the exact message and a screenshot.
