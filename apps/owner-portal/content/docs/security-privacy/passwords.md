---
id: security-passwords
title: "Passwords: change, forgot and reset"
slug: security-privacy/passwords
category: security-privacy
order: 10
description: "ChefoTrack password rules, how to change your password, how to reset a forgotten one with a 4-digit e-mail code, and what happens after too many wrong attempts."
audience: [owner, admin, supervisor, manager, accountant, employee]
module: security-privacy
permissions: []
status: available
keywords: [password, change password, forgot password, reset password, otp, 4 digit code, verification code, account locked, too many attempts, password rules, new password, set password, pasword]
related: [troubleshooting/forgot-password, security-privacy/sessions-and-devices, troubleshooting/cannot-sign-in-to-portal, security-privacy/security-best-practices]
reviewed: 2026-12-27
---

This article covers everything about ChefoTrack passwords for portal users: the rules, changing your password, and resetting it if you forget it.

## What it does

- Every ChefoTrack account (owner, staff and employee) signs in with a password.
- You can change your password while signed in.
- If you forget it, ChefoTrack e-mails a **4-digit code** to the e-mail on your account, and you choose a new password.
- The same code flow also sets the first password of an **invited** account and activates it.

ChefoTrack never e-mails, shows or generates a password for you. Passwords and codes are stored only in scrambled (hashed) form, so nobody at your company or at ChefoTech can read them.

## Who can use it

Everyone with a ChefoTrack account. Employees reset their password in the ChefoTrack Field app (**Forgot password?** on the sign-in screen); portal users do it in the browser.

## Password rules

- At least **8 characters** (up to 128).
- At least **one letter** and **one number**.
- When changing, the new password must differ from the current one.

Good: `Kalinga2027@AC`. Not accepted: `12345678` (no letter), `password` (no number), `Ab1` (too short).

## Change your password (signed in)

**Where:** account menu (your name, top right) → **Account & security**, or **Settings → Account & security**.

1. Under **Change password**, type your **Current password**.
2. Type a **New password** (*At least 8 characters with a letter and a number.*).
3. Type it again in **Confirm new password**.
4. Click **Change password**. You see *Password changed*.

<!-- screenshot: /settings?tab=account | Account & security with the Change password form and Signed-in sessions -->
![Screenshot of the Settings → Account & security page in the ChefoTrack Owner portal](/docs-assets/portal/settings-account.webp "Settings → Account & security — shown with an example company")

Changing your password does not sign out your other devices. To do that, click **Sign out everywhere** below the form. See [Sessions and signed-in devices](/docs/security-privacy/sessions-and-devices).

## Reset a forgotten password

**Where:** https://track.chefo.in/login → **Forgot password?**

1. On **Reset your password**, type the **E-mail** you sign in with and click **Send code**.
2. Open your e-mail. The subject is *"1234 is your ChefoTrack code"* with your own 4 digits.
3. On **Enter the 4-digit code**, type the code. It is checked as soon as the fourth digit is entered (or click **Continue**).
4. On **Choose a new password**, type the **New password** and **Confirm password**.
5. Click **Save new password**.
6. You see **Password changed** — *Every device that was signed in has been signed out. Sign in with your new password.* Click **Sign in**.

<!-- screenshot: /forgot-password | "Enter the 4-digit code" screen with four boxes and "Resend code" -->
![Screenshot of the Forgot password page in the ChefoTrack Owner portal](/docs-assets/portal/forgot-password.webp "Forgot password — shown with an example company")

### Rules for the code

| Rule | Value |
|---|---|
| Code length | 4 digits |
| Valid for | 10 minutes |
| Wrong tries allowed | 5; after that the code stops working |
| Resend | After 60 seconds (**Resend code in Ns**) |
| A new code | Cancels the previous one |

For privacy, the page always says a code was sent, even if the e-mail has no ChefoTrack account. If you get nothing, check that you typed the e-mail your company has on file.

If you have a reset e-mail with a **Choose a new password** button instead of a code, that link works once, for one hour, and opens the **Choose a new password** page.

## What happens next

- After a reset, **every** session of your account (browsers and phones) is signed out.
- A reset also clears a sign-in lock and marks your e-mail as verified.
- If the account was **invited**, it becomes **active**; for an employee, they become billable from that day.
- The reset is recorded in your company's **Audit log**.

## Too many wrong passwords

After **5 wrong passwords in a row**, the account is locked for **15 minutes**. Sign-in shows *Too many attempts. Try again after N minutes.* Wait, or reset the password (a reset removes the lock at once).

## Example

Supervisor Lipsa Nayak forgets her password on a Monday morning. She clicks **Forgot password?**, enters lipsa@utkalpest.example, receives code 4827, enters it, chooses `Utkal2027Lipsa` and signs in. The laptop she left signed in at the office is signed out automatically.

## Common mistakes

- Entering a mobile number on the reset page. The code goes by e-mail only.
- Using a code older than 10 minutes, or the previous code after clicking **Resend code**.
- Copying a password with a space at the end.

## Troubleshooting

| Message | Meaning |
|---|---|
| *Wrong code. N tries left.* | Retype the code. |
| *This code has expired or was used too many times. Ask for a new code.* | Click **Resend code**. |
| *Current password is incorrect* | The current password you typed is wrong. Use **Forgot password?** if needed. |
| *Passwords do not match* | The two new password boxes differ. |
| *This link is invalid or has expired. Ask for a new one.* | Start again from **Forgot password?**. |

Full guide: [Forgot password](/docs/troubleshooting/forgot-password).

## Frequently asked questions

### Can the owner see or set an employee's password?

No. Anyone with *Manage employees* (`employees.manage`) can reset an employee's password from the employee's page: the old password stops working at once, the employee is signed out everywhere, and a new link is made for the employee to choose a password themselves. Until they use it, the app says *Set your password from the link your employer sent you first.*

### Can I reset my password with my mobile number?

No. Reset codes are sent by e-mail only. If your account has no e-mail, ask your company owner or admin.

### Does ChefoTech ever ask for my code?

No. The e-mail says: *Please do not share it with anyone; ChefoTech staff will never ask you for it.*
