---
id: security-sessions
title: "Sessions and signed-in devices"
slug: security-privacy/sessions-and-devices
category: security-privacy
order: 20
description: "How ChefoTrack keeps you signed in, how long a session lasts, how to see every browser and phone signed in to your account, and how to sign them out."
audience: [owner, admin, supervisor, manager, accountant]
module: security-privacy
permissions: []
status: available
keywords: [session, sessions, signed in devices, sign out everywhere, logout all devices, remember me, stay signed in, session expired, refresh token, access token, lost phone, stolen laptop]
related: [security-privacy/passwords, security-privacy/security-best-practices, getting-started/sign-in-to-the-owner-portal]
reviewed: 2026-12-27
---

This article explains, in plain words, how ChefoTrack keeps you signed in and how to sign out devices you no longer use.

## What it does

When you sign in, ChefoTrack gives your browser (or the employee's phone) two keys:

- A **short key** that proves who you are on every click. It lasts **15 minutes**.
- A **renewal key** that quietly gets a new short key before the old one runs out. It lasts **30 days** and is replaced with a fresh one each time it is used.

On the web, the renewal key is kept in a protected browser cookie that page scripts cannot read. In ChefoTrack Field it is stored encrypted on the phone.

Each sign-in is a **session**. You can list your sessions and end any of them.

## Why it matters

- You stay signed in for up to 30 days of inactivity on a browser, without typing your password every day.
- If a renewal key is ever copied and used by someone else, ChefoTrack notices that an old key was reused and ends that whole chain of sessions.
- If you lose a laptop or phone, you can sign it out from another device.

## Who can use it

Every portal user manages their own sessions. Nobody can see or end another person's sessions from this page.

## Where to find it

**Settings → Account & security → Signed-in sessions** (also from the account menu → **Account & security**).

<!-- screenshot: /settings?tab=account | Signed-in sessions list with Web browser and Android app rows and the "Sign out everywhere" button -->
![Screenshot of the Settings → Account & security page in the ChefoTrack Owner portal](/docs-assets/portal/settings-account.webp "Settings → Account & security — shown with an example company")

## Step by step: sign out one device

1. Open **Settings → Account & security**.
2. Under **Signed-in sessions**, find the row. Each row shows **Web browser** or **Android app**, the IP address, *last used …* and *expires …*.
3. Click **Sign out** on that row. You see *Session signed out*.

*Signing out a session stops it from refreshing; it ends within 15 minutes.*

## Step by step: sign out everywhere

1. Click **Sign out everywhere** (top right of **Signed-in sessions**).
2. Confirm **Sign out everywhere?** — *Every browser and device signed in to your account, including this one, is signed out.*
3. Click **Sign out everywhere**. You are taken to the sign-in page.

## What ends a session automatically

| Event | Effect |
|---|---|
| You click **Sign out** in the account menu | That browser's session ends |
| 30 days pass without the session being used | The session expires |
| You reset your password with **Forgot password?** | All your sessions end |
| The owner or an admin suspends your account | Your sessions stop working |
| An employee's password is reset by the employer | That employee's sessions end |
| The company is deactivated by the owner | Every session in the company ends |
| The company is suspended by ChefoTech | Nobody in the company can renew a session |

When the browser cannot renew a session, you see the sign-in page with *Your session ended. Sign in again to continue.*

Changing your password while signed in does **not** end other sessions. Use **Sign out everywhere** afterwards if you think someone else knows your old password.

## Example

Owner Mamata Sahu signed in on a cyber-café computer in Puri and forgot to sign out. From her phone she opens **Settings → Account & security**, sees a **Web browser** row with an unfamiliar IP *last used 2 hours ago*, and clicks **Sign out** on it. Within 15 minutes that computer is signed out.

## Common mistakes

- Thinking **Sign out** on a row is instant. The other device can keep working for up to 15 minutes.
- Signing out everywhere on the office computer that shows the live map on a TV. It will need to sign in again.

## Frequently asked questions

### Why was I signed out although I did not click Sign out?

The session expired after 30 days, your password was reset, someone signed out all sessions, or your account or company was suspended.

### Can I stay signed in on two computers?

Yes. Each browser has its own session and appears in the list.

### Does the employee app have the same list?

Employees' app sign-ins appear as sessions on their own account. Employers end them by suspending the employee or resetting their password.
