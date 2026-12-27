---
id: getting-started-install-field-app
title: "Install ChefoTrack Field and connect employees to your company"
slug: getting-started/install-the-field-app
category: getting-started
order: 60
description: "How to share the ChefoTrack Field Android app with employees, how they install it, and how their phone gets connected to your company."
audience: [owner, admin, supervisor, employee]
module: getting-started
permissions: [employees.manage]
status: available
keywords: [install app, download app, apk, play store, google play, share app, whatsapp link, employee app, field app, connect employee, join company, get app, android app]
related: [employees/add-and-invite-employees, getting-started/company-code, attendance/check-in-check-out, getting-started/onboarding-checklist]
reviewed: 2026-12-27
---

Employees mark attendance with **ChefoTrack Field**, an Android app. This article shows how to send them the app and how each phone gets linked to your company.

## What it does

- The **Share employee app** dialog gives you one link to send to all your employees. It opens a page that installs the app and shows your company code.
- Each employee's **invitation link** (made when you add them under **Employees**) connects that person to your company: they choose a password and are signed in.

Installing the app alone does not connect a phone to your company. The employee must also be added under **Employees** and sign in with their own account.

## Who can use it

- **Share employee app** on the dashboard needs *Manage employees* (`employees.manage`). The owner always has it; admins have it by default.
- Adding and inviting employees also needs *Manage employees*.

## Before you start

- Each employee needs an **Android phone with Android 8.0 or newer**. There is no iPhone app.
- Add the employee under **Employees** first. See [Add and invite employees](/docs/employees/add-and-invite-employees).

## Where to find it

**Sidebar → Overview → Dashboard → Share employee app** (button at the top right).

## Step by step: share the app

1. Open the **Dashboard**.
2. Click **Share employee app**. The dialog **Share the employee app** opens.
3. Choose one:
   - **Share on WhatsApp** — opens WhatsApp with a ready message.
   - Copy the **Download link** with the copy button.
   - **Copy message** — copies the full message to paste into SMS or any chat.
   - **Download APK** (or **Open on Google Play**, once the app is live on Google Play) — gets the app file on this device.
4. Click **Done**.

<!-- screenshot: /dashboard | "Share the employee app" dialog with WhatsApp button, download link and company code -->
![Screenshot of the Dashboard page in the ChefoTrack Owner portal](/docs-assets/portal/dashboard.webp "Dashboard — shown with an example company")

The ready message reads:

> Please install the ChefoTrack Field app for (your company) attendance:
> (link)
> After installing, sign in with company code (your code) and your employee ID.

## Step by step: what the employee does

The link opens the page **ChefoTrack Field** (`/get-app`), which shows the app version and size, your company code, and these steps.

While the app is installed from the website (before Google Play):

1. Tap **Download the app**. If Chrome warns about the file, tap **Download anyway**.
2. Open the downloaded file. If asked, allow **Install unknown apps** for Chrome (or the file manager), then tap **Install**.
3. Tap the invitation link the manager sent (WhatsApp, SMS or e-mail). It opens the app: choose a password and you are signed in.
4. Next time, sign in with the company code and your employee ID, or your e-mail.

Once the app is on Google Play, step 1 becomes **Get it on Google Play**, then **Install**. A **Download the APK** link stays available for phones without Google Play.

<!-- screenshot: /get-app?c=KALQ7M | Public install page on a phone showing the download button and "Your company code" -->

## How a phone gets connected to your company

```flow
Owner adds employee (Employees) -> Invitation link sent -> Employee installs ChefoTrack Field -> Employee opens the link and sets a password -> Account becomes active -> Tracking notice accepted -> First check-in
```

- The employee shows as **invited** until they set a password. Invited employees are not charged.
- Setting the password makes the account **active**. From that day the employee is billable (after your free trial).
- An employee without the link can open the app and use **Forgot password?** with the e-mail on their profile: a 4-digit code arrives and they choose a password. This also activates an invited account.
- When an employee signs in, ChefoTrack remembers the phone (make, model, Android version and app version) on their profile.

## What happens next

On first sign-in the app shows the **Location tracking notice**. The employee must tick *I have read and understood this notice.* and tap **Accept and continue** before the first check-in; then the app asks for location, notification and battery permissions. See [Check in and check out](/docs/attendance/check-in-check-out).

## Example

Mamata Sahu, owner of a 20-person housekeeping agency in Puri, clicks **Share employee app → Share on WhatsApp** and sends the message to her staff group. Then, for each staff member she has added under **Employees**, she sends their personal invitation link. By evening, 17 staff have set passwords and show as active.

## Common mistakes

- Sending only the download link and not each person's invitation. Without an account the employee cannot sign in.
- Asking employees to sign in to the Owner portal. They see *Employees sign in with the ChefoTrack Field app.*
- Installing from the website and later from Google Play without uninstalling first. The two copies are signed differently; uninstall the website copy once before installing from Google Play.

## Troubleshooting

- **"Install blocked" or nothing happens after download**: allow **Install unknown apps** for Chrome or the file manager in Android settings.
- **Invitation link says it cannot be used**: invitation links work once and expire after 72 hours. Send a new invitation from the employee's page.
- **App says "Check the company code, employee ID and password."**: see [Company code is incorrect](/docs/troubleshooting/company-code-incorrect).

## Frequently asked questions

### Is the app free for employees?

Yes. Employees do not pay anything. The company pays ₹99 per active employee per month after the free trial.

### Does the app track the employee all day?

No. Location is shared only between check-in and check-out, with a notification showing the whole time.
