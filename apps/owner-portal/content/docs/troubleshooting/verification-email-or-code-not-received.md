---
id: troubleshooting-verification-code-not-received
title: "Did not receive the verification e-mail or 4-digit code"
slug: troubleshooting/verification-email-or-code-not-received
category: troubleshooting
order: 30
description: "What to do when the ChefoTrack e-mail verification code, password reset code or activation code does not arrive, or says it has expired."
audience: [owner, admin, supervisor, manager, accountant, employee]
module: security-privacy
permissions: []
status: available
keywords: [otp not received, code not received, verification email not received, no email, email not coming, resend code, code expired, wrong code, spam folder, verify email, 4 digit code, otp expired]
related: [getting-started/register-your-company, security-privacy/passwords, troubleshooting/forgot-password, troubleshooting/cannot-sign-in-to-portal]
reviewed: 2026-12-27
---

## Problem

You are waiting for a ChefoTrack e-mail with a 4-digit code (to verify your e-mail, set your first password or reset your password) and it has not arrived, or the code you typed is refused.

## Possible causes

- The e-mail went to **Spam**, **Promotions** or **Updates**.
- The e-mail address was mistyped when registering, or (for reset) it is not the e-mail on your ChefoTrack account. For privacy, the reset page says a code was sent even when no account has that e-mail.
- You asked for a new code less than **60 seconds** after the last one. Nothing new is sent; the earlier code still works.
- You used an **old code** after asking for a new one. Each new code cancels the previous one.
- The code is older than **10 minutes**.
- **5 wrong tries** were made on the code.
- Too many code requests in a short time (limit per 15 minutes).
- Your account has no e-mail (some employees have only a mobile number). Codes are sent by e-mail only.

## How to identify the issue

1. Search your mailbox, including Spam, for **ChefoTrack**. Verification e-mails have a subject like *"1234 is your ChefoTrack verification code"*; reset and activation e-mails *"1234 is your ChefoTrack code"*.
2. Check the e-mail address shown on the screen (for example *If you@example.com has a ChefoTrack account, we sent it a code.*). Is it spelled correctly?
3. Read the message under the code boxes:
   - *Wrong code. N tries left.* — the code was mistyped.
   - *This code has expired or was used too many times. Ask for a new code.* — the code is dead.
   - *A code was sent less than a minute ago. Use that code, or try again shortly.* — wait.

## How to fix it

1. Wait one minute and check Spam again. Mark the e-mail **Not spam** so future codes arrive in the inbox.
2. If the e-mail address is wrong:
   - On the reset page, click **Change e-mail** and type the right one.
   - For e-mail verification after sign-up, the address can only be changed by ChefoTech support.
3. Click **Resend code** once the countdown (*Resend code in Ns*) has finished. Use only the newest code.
4. Type the code within 10 minutes.
5. For e-mail verification, you can also click **Confirm my e-mail** in the e-mail; that link works for 48 hours.
6. To get a fresh verification code while signed in, use the yellow bar's **Verify with code** button; it sends a new code. If you dismissed the bar, it comes back when you reload the portal. (The error page of an expired link mentions **Settings → Account**, but the **Account & security** tab has no verify button; use the yellow bar.)
7. Employees with no e-mail: ask the employer to reset your password from your employee page; they send you a new link by WhatsApp or SMS.

## Expected result

- Verification: *E-mail verified*, the yellow bar disappears, and the welcome e-mail with your joining kit follows.
- Reset or activation: the **Choose a new password** (or **Choose your password**) screen opens.

## When to contact support

If no ChefoTrack e-mail arrives after two resends and checking Spam, or you need to change the registered e-mail, contact ChefoTech: **+91 99381 79834** (phone/WhatsApp), +91 97777 05759, **chefoindia25@gmail.com**. Tell them the e-mail address you are waiting on. Never share the code itself.
