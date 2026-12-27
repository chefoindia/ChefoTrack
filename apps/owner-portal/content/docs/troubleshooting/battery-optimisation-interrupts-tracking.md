---
id: troubleshooting-battery-optimisation
title: "Battery optimisation interrupts tracking"
slug: troubleshooting/battery-optimisation-interrupts-tracking
category: troubleshooting
order: 130
description: "Phone battery saving stops or slows ChefoTrack Field: 'Battery optimisation may pause sharing', Battery saver: Restricting, Delayed positions and gaps."
audience: [owner, admin, supervisor, employee]
module: location
permissions: []
status: available
keywords: [battery optimization, battery optimisation, battery saver, unrestricted battery, app sleeping, doze, tracking delayed, battery drain, background restriction]
related: [troubleshooting/background-tracking-stops, location/how-tracking-works, location/tracking-settings, location/tracking-alerts]
reviewed: 2026-12-27
---

## Problem

- Phone: warning "Battery optimisation may pause sharing — Set ChefoTrack Field to "Unrestricted" battery use so Android does not stop it while you work."
- Owner portal: **Battery saver: Restricting** on the employee's **Tracking session** card; the person often turns **Delayed** or **Interrupted**, and the route has gaps.

## Possible causes

- Android battery optimisation still applies to ChefoTrack Field (the app is not on the "Unrestricted" list).
- The phone maker's own battery or "app sleep" feature closes background apps.
- Phone-wide battery-saver mode is on.

## How to identify the issue

1. Portal: employee profile → **Tracking session → Battery saver**. "Restricting" means optimisation applies; "Off" means unrestricted.
2. Phone: **Profile → Diagnostics → Permissions & device → Battery optimisation**: "on (may pause)" or "off (unrestricted)".
3. Look at the route: regular gaps while the phone was idle point to battery saving.

## How to fix it

1. In ChefoTrack Field open **Profile → Diagnostics → Open permissions walkthrough**.
2. At **Battery: unrestricted**, tap **Open battery settings**.
3. Tap **App battery usage** (or **Battery**) and choose **Unrestricted**.
4. If the phone has its own "sleeping apps" or "auto-launch" lists, remove ChefoTrack Field from sleeping apps and allow it to run in the background.
5. Turn off phone-wide battery saver while on duty.
6. If battery life is a concern, the owner can lengthen **Interval while moving** or **Interval when stationary** in **Settings → Tracking** instead.

## Expected result

The battery step shows "Not restricted", the portal shows **Battery saver: Off**, and positions stay **Live** while the phone is idle in a pocket.

## When to contact support

If the phone keeps stopping the app after these steps, contact ChefoTech with the phone model and Android version: phone/WhatsApp **+91 99381 79834** (or +91 97777 05759), e-mail **chefoindia25@gmail.com**.
