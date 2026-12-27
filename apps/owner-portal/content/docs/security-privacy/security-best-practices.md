---
id: security-best-practices
title: "Security best practices for owners"
slug: security-privacy/security-best-practices
category: security-privacy
order: 50
description: "A practical checklist to keep your ChefoTrack company secure: passwords, e-mail verification, staff permissions, sessions, the audit log and leavers."
audience: [owner, admin]
module: security-privacy
permissions: []
status: available
keywords: [security, best practices, secure account, protect account, audit log, permissions, least privilege, leaver, ex employee, shared password, phishing, safety tips]
related: [security-privacy/passwords, security-privacy/sessions-and-devices, security-privacy/privacy-and-location-consent, company/supervisors-and-reporting]
reviewed: 2026-12-27
---

ChefoTrack has strong protections built in, but a few habits on your side matter just as much. Use this checklist.

## Why use it

Your ChefoTrack account shows where your field team is during working hours and holds their personal details. Keeping it secure protects your employees and your business.

## Who can use it

The **company owner** and **admins**. Some steps (role permissions, export, deactivation) are owner-only.

## Step by step

1. **Verify your e-mail.** If the yellow bar *Please verify … to keep your account secure* is showing, click **Verify with code**. Password reset codes go to this e-mail.
2. **Use a strong, unique password.** At least 8 characters with letters and numbers; do not reuse a password from another site. Change it under **Settings → Account & security**.
3. **Never share sign-ins.** Invite each admin, supervisor, accountant and manager from **Team** with their own e-mail. Every action in the **Audit log** is then tied to the right person.
4. **Give the least access needed.** Review **Settings → Role permissions** (owner only). Admins do not get *Change company settings* by default; grant it only if needed. Use the **Supervisor** role for team leads, so they see only their team.
5. **Never share e-mail codes.** ChefoTech staff will never ask for your 4-digit code or your password.
6. **Sign out shared computers.** Use **Sign out** from the account menu. If you forgot, use **Settings → Account & security → Signed-in sessions** to sign that browser out.
7. **Act on leavers the same day.** Suspend or remove employees who leave (this also stops billing for them), and remove staff from **Team**.
8. **Reset passwords you suspect are known.** For an employee, reset the password from their page; for yourself, use **Forgot password?**, which signs out every device.
9. **Check the Audit log monthly.** **Sidebar → Company → Audit log** (owner and admins) records sign-ins, employee and staff changes, settings changes, manual attendance edits, leave decisions, exports and more.
10. **Keep location history only as long as you need it.** Set **Settings → Data retention** to match your real need (default 90 days).
11. **Tell your employees.** Explain that the app shares location only between check-in and check-out, and that they accept a notice before the first check-in. See [Employee privacy and location consent](/docs/security-privacy/privacy-and-location-consent).

<!-- screenshot: /audit | Audit log list showing sign-ins and settings changes with user and time -->
![Screenshot of the Audit log page in the ChefoTrack Owner portal](/docs-assets/portal/audit-log.webp "Audit log — shown with an example company")

## What ChefoTrack already does for you

- Passwords and codes are stored only as hashes.
- 5 wrong passwords lock the account for 15 minutes.
- Sign-in, registration and code requests are rate-limited.
- Sessions renew with keys that change on every use; reuse of an old key ends the session chain.
- Each company's data is separated; a user can never read another company's records.
- ChefoTech support access to location history needs a written reason and is recorded in your audit log.

## Example

When technician Sunil leaves Kalinga Cool Services on 15 March, the owner suspends him on **Employees** the same afternoon. His app is signed out, he stops being billed after that day, and his past attendance stays in reports.

## Common mistakes

- One shared "office" login for all supervisors.
- Giving every admin *Change company settings* and *Export reports & routes* "just in case".
- Leaving ex-employees active, which both costs money and keeps their access.

## Frequently asked questions

### Does ChefoTrack support two-step sign-in (2FA)?

No. ChefoTrack signs in with a password. E-mail codes are used only for e-mail verification, first-time activation and password reset.

### Who at ChefoTech can see my data?

Only platform administrators, to give support. Location history access needs a stated reason and is recorded in your company's audit log.
