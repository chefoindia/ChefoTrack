---
id: troubleshooting-invitation-link
title: "Invitation link is not working or has expired"
slug: troubleshooting/invitation-link-not-working
category: troubleshooting
order: 20
description: "What to do when an employee or team member says the ChefoTrack invitation or password link says it cannot be used, is incomplete, or has expired."
audience: [owner, admin, employee]
module: employees
permissions: [employees.manage]
status: available
keywords: [invitation link expired, link not working, this link cannot be used, invalid link, activation link expired, invitation link incomplete, resend invitation, password link expired, link already used]
related: [employees/add-and-invite-employees, employees/employee-passwords-and-sign-in, users-roles/team-members, troubleshooting/employee-cannot-log-in]
reviewed: 2026-12-27
---

## Problem

The person opens their invitation or password link and sees:

- **This link cannot be used** — *This link is invalid or has expired. Ask for a new one.*, or
- **Invitation link incomplete**, or
- the link opens but setting the password fails with the same expired message.

## Possible causes

1. **More than 72 hours have passed** since the link was made.
2. **The link was already used once.** Each link works one time only.
3. **A newer link was made** (Resend invitation, Reset password, or a second invitation). Making a new link stops all older ones.
4. **The link was cut off** when copied — part of the `token=` is missing.
5. **The account was already activated**; there is nothing left to activate.

## How to identify the issue

1. Open **Employees →** the person (or **Team** for a portal user).
2. Look at the status and buttons:
   - **Invited** with **Resend invitation** → they never finished; a new link is needed.
   - **Active** with **Reset password** → they already activated. They should sign in instead.
3. Ask when they received the link and whether you sent more than one.

## How to fix it

1. **Employee not yet active:** on their profile click **Resend invitation** (or **Send new password link** after a reset).
2. **Team member not yet active:** on **Team**, click **⋯ → Resend invitation**.
3. Send the new link with **Share on WhatsApp** or **Copy message** — not a screenshot, and not the old message.
4. Ask them to tap the newest link within 72 hours and set a password straight away.
5. **Already active and forgot the password:** click **Reset password** on the employee's profile, or the person uses **Forgot password?** with their e-mail.
6. **Employee with an e-mail:** instead of a link, they can tap **Activate my account** (or **Forgot password?**) in ChefoTrack Field and use the 4-digit code from their e-mail.

## Expected result

The page or app shows **Welcome, (name)**, they choose a password, and see **Your password is set** (employees) or **Your account is ready** (portal users). The status changes to **Active**.

## When to contact support

If a fresh link, opened within minutes, still says it cannot be used, contact ChefoTech: **+91 99381 79834** (phone/WhatsApp), +91 97777 05759, **chefoindia25@gmail.com**, with the person's name, company code and the time you sent the link.
