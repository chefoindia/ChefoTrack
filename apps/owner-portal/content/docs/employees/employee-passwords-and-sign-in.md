---
id: employees-passwords-sign-in
title: "Employee passwords, activation and sign-in"
slug: employees/employee-passwords-and-sign-in
category: employees
order: 50
description: "How employees activate their account and sign in to ChefoTrack Field, how to resend an invitation, how to reset an employee's password, and how employees reset it themselves."
audience: [owner, admin, employee]
module: employees
permissions: [employees.manage]
status: available
keywords: [reset employee password, forgot password, resend invitation, activation link, set password, employee login, company code, employee id login, sign in with mobile, account locked, change password app, otp code, 4 digit code, password reset link]
related: [employees/add-and-invite-employees, troubleshooting/employee-cannot-log-in, troubleshooting/invitation-link-not-working, employees/employee-profile]
reviewed: 2026-12-27
---

This article covers everything about an employee's password: first-time activation, the three ways to sign in, resending an invitation, and resetting a forgotten password.

## What it does

- ChefoTrack never creates or shows a password. Each employee chooses their own, through a one-time link or a 4-digit code sent to their e-mail.
- Owners and admins can **resend** an invitation or **reset** a password. Resetting stops the old password at once and gives you a new link to send.

## Who can use it

- **Resend invitation** and **Reset password** need *Manage employees* (`employees.manage`).
- Employees reset their own password in ChefoTrack Field if their account has an e-mail address.

## How an employee signs in

ChefoTrack Field offers two ways on the sign-in screen:

1. **E-mail or mobile** + **Password**.
2. **Sign in with employee ID**: **Company code** + **Employee ID** + **Password**.

The company code is shown on the invitation message, on **Settings → Company profile** in the portal, and in the **Share employee app** window on the Employees page. Employees cannot sign in to the Owner portal; the portal shows *Employees sign in with the ChefoTrack Field app.*

> [!NOTE]
> After **5 wrong passwords in a row**, the account is locked for **15 minutes**: *Too many attempts. Try again after (n) minutes.*

## Password rules

- At least **8 characters**, at most 128.
- At least **one letter and one number**.
- Both boxes must match.

## Resend an invitation

Use this when an employee has not activated yet (status **Invited**), the link expired, or they lost the message.

1. Open **Employees → (employee)**.
2. Click **Resend invitation**.
3. In **Invitation ready**, click **Share on WhatsApp** or **Copy message**. If they have an e-mail, it was also e-mailed.

The new link is valid for **72 hours** and works **once**. All earlier links for this person stop working.

## Reset an employee's password (done by you)

Use this when an active employee forgot their password and has no e-mail, or you want to force a new password (for example a phone was lost).

1. Open **Employees → (employee)**.
2. Click **Reset password** (shown only when their account is active).
3. Read *Their current password stops working now and they are signed out of the app.* and click **Reset password**.
4. You see *Old password disabled. Share the new link.* The **Password reset — send them the link** window shows a **New password link** (valid 72 hours), the company code and the employee ID.
5. Send it with **Share on WhatsApp** or **Copy message**. If they have an e-mail, it was also e-mailed with the subject *(Company) reset your ChefoTrack password*.
6. The employee taps the link, chooses a new password and is signed in.

Until they use the link, the profile button reads **Send new password link**, and the app tells them *Set your password first*. Their status shows **Invited** and they are not billed, because they cannot sign in; it becomes **Active** again the moment they choose the new password.

<!-- screenshot: /employees/[id] | Reset password confirmation and the Password reset — send them the link window -->
![Screenshot of the Employee profile page in the ChefoTrack Owner portal](/docs-assets/portal/employee-detail.webp "Employee profile — shown with an example company")

## Forgot password (done by the employee)

This needs an e-mail address on the employee's account.

1. In ChefoTrack Field, tap **Forgot password?**
2. Enter the e-mail and tap **Send code**.
3. Enter the **4-digit code** from the e-mail and tap **Verify code**. The code works for 10 minutes; after 5 wrong tries it stops working. A new code can be requested after 60 seconds.
4. Enter **New password** and **Confirm new password**, then tap **Change password**.
5. Sign in with the e-mail and the new password.

The same steps work for first-time activation: when an invited employee tries to sign in, the app shows **Set your password first** with an **Activate my account** button that starts this e-mail code flow.

## Change password (signed-in employee)

In ChefoTrack Field: **Profile → Change password**.

## Example

Field executive Sanjay Mohanty of a Rourkela FMCG distributor has no e-mail and forgot his password. The admin opens **Employees → Sanjay Mohanty → Reset password**, confirms, and clicks **Share on WhatsApp**. Sanjay taps the link on his phone, ChefoTrack Field opens on **Set your password**, he chooses `Rourkela2026` and is signed in.

## What happens next

- After a reset, every signed-in phone of that employee is signed out.
- The audit log records `employee.reset_password` or `employee.invite`, and `account.activated` when the link is used.

## Common mistakes

- **Pressing Reset password while the employee is checked in.** They are signed out at once. Reset after they check out if you can.
- **Sending a screenshot of the link.** The employee has to tap the link itself. Send the text with **Share on WhatsApp** or **Copy message**.
- **Employee using the e-mail code flow with no e-mail on their account.** The app says *No e-mail on your account? Ask your employer to reset your password in ChefoTrack.* Use **Reset password** instead.

## Troubleshooting

See [Employee cannot log in to the app](/docs/troubleshooting/employee-cannot-log-in) and [Invitation link is not working or has expired](/docs/troubleshooting/invitation-link-not-working).

## Frequently asked questions

### Why is there no Reset password button?

The button appears only when the employee's account is **active**. For someone still invited (or already reset), use **Resend invitation** / **Send new password link**.

### Can I set a password for the employee myself?

No. ChefoTrack deliberately never lets anyone else choose or see an employee's password.

### Can one employee use two phones?

Yes. Every phone they sign in on is listed under **Devices** on their profile.
