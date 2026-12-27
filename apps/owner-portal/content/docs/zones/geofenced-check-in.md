---
id: zones-geofenced-check-in
title: "Require check-in inside a zone (geofenced check-in)"
slug: zones/geofenced-check-in
category: zones
order: 40
description: "Allow employees to check in only from inside their work zone, and understand the related attendance rules: Require location at check-in, Accuracy limit and Check-in radius."
audience: [owner, admin, employee]
module: zones
permissions: [settings.manage]
status: available
keywords: [geofence check in, restrict check in location, check in only at office, outside zone, require geofence, check-in radius, accuracy limit, location required, poor accuracy, outside zone flag]
related: [zones/how-geofencing-works, zones/assign-zones, troubleshooting/geofence-check-in-fails, location/tracking-settings]
reviewed: 2026-12-27
---

With **Require being inside a zone** on, ChefoTrack refuses a check-in made from outside the employee's work zone. This article explains the setting, exactly how the check works, and the other location rules on the same page.

## What it does

At every check-in the phone gets a fresh GPS position (it waits up to 25 seconds for a reading accurate to 30 m or better, then uses the best reading it got). The server then:

1. Finds the employee's zones — their assigned active zones, or every active zone if none are assigned.
2. Picks the **nearest** zone (the one whose edge is closest).
3. Decides inside or outside: the check-in counts as **inside** when the GPS position is within the zone's **radius** of its centre.
4. Stamps the attendance with the zone, inside/outside and the distance from the zone centre.

If **Require being inside a zone** is on:

- Outside → refused: "You are about 420 m from Head office. Check in from inside the work zone." (the distance is from the zone **centre**). In the app: "You are about 420 m from Head office. Move inside the work zone and try again."
- No zone at all → refused: "No work zone is set up for you. Ask your administrator."

If it is off, the check-in is accepted and an outside check-in gets the **Outside zone** flag ("Checked in or out outside the assigned zone.").

Check-out is **never** refused for being outside a zone; it is only stamped and flagged.

## Who can use it

- Changing the rules needs *Manage settings* (`settings.manage`) — the owner by default.
- The rule applies to every employee of the company.

## Before you start

- **Work zones** must be on. The **Require being inside a zone** switch is hidden while it is off, and the rule is not applied.
- Create zones and assign them — see [Create a work zone](/docs/zones/create-work-zone) and [Assign zones](/docs/zones/assign-zones).
- Employees should allow **Precise location**.

## Where to find it

**Sidebar → Company → Settings → Rules → Attendance rules**.

<!-- screenshot: /settings | Attendance rules with Require location at check-in, Require being inside a zone, Check-in radius and Accuracy limit -->
![Screenshot of the Settings page in the ChefoTrack Owner portal](/docs-assets/portal/settings.webp "Settings — shown with an example company")

## Step by step

1. Open **Settings → Attendance rules**.
2. Turn on **Require being inside a zone**.
3. Check **Require location at check-in** is on (default on).
4. Review **Accuracy limit** (default 150 m).
5. Save.

## Fields explained

| Field | What it does today | Default | Allowed |
|---|---|---|---|
| **Require location at check-in** | The app must send a location to check in or out; otherwise "Your location is needed to mark attendance. Turn on location and try again." | On | On / Off |
| **Require being inside a zone** | Refuse check-in outside the employee's zones (rule described above) | Off | On / Off (only with Work zones on) |
| **Accuracy limit** | A check-in or check-out position less accurate than this gets the **Poor accuracy** flag. Positions worse than twice this are ignored for zone entry/exit and left off the route. It does not refuse check-in. | 150 m | 10–5,000 m |
| **Check-in radius** | Saved, but **not used** by the check-in rule at present. The zone's own **Radius** decides inside or outside. To allow check-in farther from a site, increase that zone's radius. | 200 m | 20–50,000 m |

> [!NOTE]
> The hint under **Require being inside a zone** mentions "within the check-in radius". In the current version the server compares the position with each **zone's radius** only; **Check-in radius** has no effect.

## Example

**Head office – Saheed Nagar** has a radius of 120 m. Require being inside a zone is on.

| Employee | Distance from centre | Accuracy | Result |
|---|---|---|---|
| Lipika (inside the office) | 45 m | ± 18 m | Checked in "at Head office" |
| Bikash (tea stall across the road) | 160 m | ± 25 m | Refused: "You are about 160 m from Head office…" |
| Sanjay (basement parking, poor GPS) | 110 m | ± 180 m | Checked in, inside, flagged **Poor accuracy** (180 m > 150 m) |

## What happens next

- A successful check-in inside a zone also records an **Entered** event (source **Check-in**) and sets the person as inside that zone.
- The notification to staff says "*name* checked in at 9:32 AM at Head office" or "…, outside Head office".
- Flags (**Outside zone**, **Poor accuracy**, **Mock location**) show on the attendance day.

## Common mistakes

- **Raising Check-in radius** to fix refused check-ins. It has no effect; edit the zone radius instead.
- **Assigning only one site** to staff who work at several.
- **Zone centre placed on the wrong building.** The refusal message's distance is measured from the centre — a large distance from a person standing at the site usually means the centre is misplaced.
- **Approximate location** allowed on the phone: positions can be far off and check-in is refused.

## Troubleshooting

See [Geofence check-in fails](/docs/troubleshooting/geofence-check-in-fails).

## Frequently asked questions

### Does GPS accuracy count against the employee at check-in?
No. For check-in, a position within the radius counts as inside even if the accuracy is poor; poor accuracy only adds a flag.

### Can I require it for some employees only?
Not directly. The rule is company-wide, but you can control where each person may check in by assigning zones.

### Is check-out restricted too?
No. Check-out is allowed anywhere and is stamped inside/outside.
