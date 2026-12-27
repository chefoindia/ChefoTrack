---
id: troubleshooting-cannot-sign-in-portal
title: "Cannot sign in to the Owner portal"
slug: troubleshooting/cannot-sign-in-to-portal
category: troubleshooting
order: 10
description: "Fix sign-in problems on the ChefoTrack Owner portal: incorrect login details, locked account, not activated, suspended account or company, and employee accounts."
audience: [owner, admin, supervisor, manager, accountant]
module: security-privacy
permissions: []
status: available
keywords: [cannot login, can't sign in, login failed, incorrect login details, account locked, too many attempts, login not working, suspended, not activated, session ended, sign in error, unable to login]
related: [getting-started/sign-in-to-the-owner-portal, troubleshooting/forgot-password, security-privacy/passwords, security-privacy/sessions-and-devices]
reviewed: 2026-12-27
---

## Problem

You type your e-mail or mobile number and password at https://track.chefo.in/login, click **Sign in**, and get an error instead of the dashboard.

## Possible causes

| Message on screen | Cause |
|---|---|
| *Incorrect login details.* | Wrong password, an e-mail or mobile number with no account, or a mobile number typed in a different format from the one saved |
| *Too many attempts. Try again after N minutes.* | 5 wrong passwords in a row; the account is locked for 15 minutes |
| *Activate your account from the invitation first.* / *Set your password from the link your employer sent you first.* | You were invited but have not set a password yet, or your password was reset by your company |
| *This account is suspended. Contact your company administrator.* | The owner or an admin suspended your portal account |
| *This company account is suspended. Contact ChefoTech support.* | The company was suspended by ChefoTech or deactivated by its owner |
| *Employees sign in with the ChefoTrack Field app.* | This is an employee account, not a portal account |
| *Too many requests, please try again later.* (or similar) | Many sign-in attempts from your network in 15 minutes |
| *Your session ended. Sign in again to continue.* | Not an error: your session expired or was signed out |

## How to identify the issue

1. Read the exact message under the **Sign in to ChefoTrack** heading and match it in the table above.
2. If it is *Incorrect login details.*, try signing in with your **e-mail** instead of your mobile number. If that works, the mobile number format was the problem.
3. Ask yourself whether you have ever set a password. If you only received an invitation, you have not.

## How to fix it

1. **Incorrect login details**:
   1. Check Caps Lock, and click the eye button in **Password** to see what you typed.
   2. If you use a mobile number, type the same digits saved on your account. Owners who registered with the sign-up form should type the 10-digit number without +91 or 0, for example `9000022345`.
   3. Still failing? Click **Forgot password?** and reset it. See [Forgot password](/docs/troubleshooting/forgot-password).
2. **Account locked**: wait the number of minutes shown, or reset your password now; a reset removes the lock at once.
3. **Not activated**: open the invitation e-mail or link and choose a password. No link? Go to **Forgot password?**, enter your e-mail and use the 4-digit code; this also activates an invited account.
4. **Account suspended**: ask your company owner or admin to make your account active again under **Team**.
5. **Company suspended or deactivated**: the owner should contact ChefoTech support.
6. **Employee account**: install ChefoTrack Field on an Android phone and sign in there. See [Install ChefoTrack Field](/docs/getting-started/install-the-field-app).
7. **Too many requests**: wait 15 minutes and try once with the correct details.

## Expected result

You are taken to the **Dashboard** (owner, admin, supervisor) or **Business overview** (accountant, manager).

## When to contact support

Contact ChefoTech if you are the owner and:

- the company shows as suspended;
- you no longer have access to the e-mail on your account, so you cannot receive a reset code;
- you are sure the password is right and the account is not locked, but sign-in still fails.

Phone/WhatsApp **+91 99381 79834** (or +91 97777 05759), e-mail **chefoindia25@gmail.com**. Mention your company name, company code and the exact message. Never send your password.
