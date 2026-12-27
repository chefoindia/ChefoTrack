---
id: troubleshooting-company-code-incorrect
title: "Company code is incorrect (employee cannot sign in with employee ID)"
slug: troubleshooting/company-code-incorrect
category: troubleshooting
order: 20
description: "What to do when an employee cannot sign in to ChefoTrack Field with the company code and employee ID."
audience: [owner, admin, supervisor, employee]
module: getting-started
permissions: []
status: available
keywords: [company code wrong, invalid company code, company code not working, employee id not working, check the company code, cannot login app, field app login, wrong code, enter your company code]
related: [getting-started/company-code, getting-started/install-the-field-app, troubleshooting/forgot-password, employees/add-and-invite-employees]
reviewed: 2026-12-27
---

## Problem

On the ChefoTrack Field sign-in screen, **Sign in with employee ID**, the employee enters **Company code**, **Employee ID** and **Password**, and the app says *Incorrect login details.* with the hint *Check the company code, employee ID and password.* (or *Enter your company code* when the box is empty).

## Possible causes

- The company code is mistyped (for example O typed for 0, or a code from a different company).
- The employee ID is not the one saved on the employee's profile.
- The employee was removed from the company.
- The employee has not set a password yet (the app then says *Set your password first*).
- The password is wrong. For safety, the app gives the same message whether the code, the ID or the password is wrong.
- The employee was suspended (*This account is suspended. Contact your company administrator.*) or their employee profile is not active (*Your employee profile is not active. Contact your employer.*).
- The employee typed an employee ID on **Sign in with e-mail or mobile**. The app then points them to *Sign in with employee ID*.

## How to identify the issue

1. The owner or admin opens **Sidebar → Company → Settings → Company profile** and reads *Company code …* under the title (also shown at the bottom of the sidebar).
2. Open **Employees**, find the person and check their **Employee ID** and status (invited, active, suspended).
3. Compare both with what the employee typed. Letters can be typed in small or capital letters; they are treated the same.

## How to fix it

1. Send the employee the correct company code. The easiest way: **Dashboard → Share employee app → Copy message**, which contains the code.
2. Confirm the employee ID from their profile and send it to them.
3. If the employee is **invited**, send their invitation link again so they can set a password.
4. If the password may be wrong, ask the employee to tap **Forgot password?** in the app (needs an e-mail on their profile), or reset their password from their employee page.
5. If the employee is **suspended**, make them active again if they should work.
6. Ask the employee to try again. If they have an e-mail or mobile number on their profile, they can also use **Sign in with e-mail or mobile**, which does not need the company code.

## Expected result

The employee signs in, accepts the **Location tracking notice** (first time only) and sees the home screen with the check-in button.

## When to contact support

If the code, ID and status are all correct, a fresh password has been set and sign-in still fails, contact ChefoTech: **+91 99381 79834** (phone/WhatsApp), +91 97777 05759, **chefoindia25@gmail.com**. Give the company code, the employee ID and the exact message. Never send the password.
