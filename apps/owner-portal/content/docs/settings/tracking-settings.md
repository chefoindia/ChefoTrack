---
id: settings-tracking
title: "Tracking settings: location intervals and stale limit"
slug: settings/tracking-settings
category: settings
order: 60
description: "Every field in Settings → Tracking: how often ChefoTrack Field records location while moving, slow or still, the distance filter, heartbeat, stale limit and tracking during breaks."
audience: [owner, admin]
module: settings
permissions: [settings.manage]
status: available
keywords: [tracking settings, location interval, gps interval, battery usage, distance filter, heartbeat, stale location, tracking interrupted, track during breaks, location frequency, update frequency]
related: [location/tracking-settings, location/how-tracking-works, settings/data-retention, settings/notifications]
reviewed: 2026-12-27
---

**Tracking** controls how often employees' phones record their location while they are checked in. Shorter intervals give smoother routes and use more battery.

> [!NOTE]
> Tracking only ever runs between check-in and check-out. These settings do not make ChefoTrack track anyone outside working time.

## Who can use it

Everyone in the portal can read it. Saving needs *Change company settings* (`settings.manage`), the owner by default.

## Where to find it

**Sidebar → Company → Settings → Tracking**

<!-- screenshot: /settings?tab=tracking | Tracking intervals section with the six number rows and the Track during breaks switch -->
![Screenshot of the Settings → Tracking page in the ChefoTrack Owner portal](/docs-assets/portal/settings-tracking.webp "Settings → Tracking — shown with an example company")

## Step by step

1. Open **Settings → Tracking**.
2. Change the numbers or the switch.
3. Click **Save changes**. You see *Tracking settings saved — phones pick them up at their next heartbeat*.

## Fields explained

| Field | What it means | Allowed | Default |
|---|---|---|---|
| Interval while moving | How often a moving phone records its position | 10–600 sec | 30 |
| Interval at low movement | Walking pace or slow traffic | 30–1200 sec | 90 |
| Interval when stationary | Saves battery when the phone isn't moving | 60–1800 sec | 240 |
| Distance filter | Ignore movements smaller than this | 0–500 m | 25 |
| Heartbeat | How often the app reports its permissions, GPS and battery state | 30–900 sec | 120 |
| Stale after | No update for this long marks tracking as interrupted | 2–120 min | 10 |
| Track during breaks | When off, location is not recorded while someone is on a break | On/Off | On |

## Example

A Bhubaneswar two-wheeler delivery team wants smoother routes. The owner sets **Interval while moving** to 20 seconds and keeps the rest. A Koraput agriculture field team with weak mobile signal and long stops sets **Stale after** to 30 minutes so short network drops are not reported as interruptions.

## What happens next

Phones pick up new values at their next heartbeat (every 2 minutes with the default heartbeat). The change is recorded in the **Audit log** as `settings.tracking`.

## Common mistakes

- **Very short intervals for the whole company.** A 10-second moving interval drains batteries faster. Start with the defaults.
- **A very short Stale after with patchy networks.** Phones that briefly lose signal will be shown as interrupted and may trigger *Location stale* notifications.

## Frequently asked questions

### Does a shorter interval cost more?

No. ChefoTrack's price does not depend on how many points are recorded.

### How long are location points kept?

See [Data retention](/docs/settings/data-retention).
