# Architecture

```
 ChefoTrack Field (Android)                 ChefoTrack Owner (Next.js)
  ├ check-in/out, breaks, leaves             ├ dashboard, live map, history, attendance,
  ├ foreground location service              │ zones, leaves, reports, settings, team, audit
  ├ Room queue → batch upload (idempotent)   └ Super Admin (/admin)
  └ heartbeat diagnostics                          │  REST (Bearer JWT, refresh cookie)
        │ REST (Bearer JWT, refresh in body)       │  Socket.IO (JWT handshake)
        ▼                                          ▼
 ┌──────────────────────── ChefoTrack Core (Express + Socket.IO) ────────────────────────┐
 │ middleware: helmet · CORS allowlist · rate limits · mongo-sanitize · Zod validation    │
 │             authenticate → role/permission → tenant (companyId from token only)        │
 │             → supervisor scope (employeeScope)                                          │
 │ modules: auth · employees · users · settings · attendance · tracking · locations ·     │
 │          geofence · breaks · zones · leaves · notifications · dashboard · activity ·   │
 │          reports · audit · admin · subscriptions                                        │
 │ services: mailer (Brevo) · uploads (Cloudinary) · push (FCM) · notify (in-app+mail)    │
 │ jobs (Agenda on MongoDB): stale sessions · auto-checkout · not-checked-in ·            │
 │                           finalize day · retention                                      │
 └──────────────────────────────────────────┬─────────────────────────────────────────────┘
                                            ▼
                                 MongoDB (replica set) — database `chefotrack`
```

## Request path
1. `authenticate` verifies the access JWT, then resolves the user, company status and permission set
   (cached in-process for 30 s; every write that changes them calls `invalidateAuthCache`).
2. `requirePermission(...)` / `requireRole(...)` / `requireEmployee` gate the route.
3. Handlers read `companyId` **only** from `req.auth` (`cid(req)`), never from input. Supervisor
   routes add `employeeFilter(req)` / `assertEmployeeInScope(req, id)`.
4. Zod validates and *replaces* the input (unknown keys dropped). Errors leave through one
   handler as `{error:{code,message,details}}`.

## Time
All attendance arithmetic uses **server timestamps** and the **company time zone** (luxon). A
shift whose end is not after its start is overnight; hours before the end time belong to the
previous shift date. The device clock is stored (`deviceAt`, `deviceTime`) for reference only.
Location points are ordered by device time (that is when they were measured) but are accepted
only inside a server-recorded working session.

## Tracking pipeline
check-in → `TrackingSession` (state `active`) → app starts foreground service → `/tracking/start`
→ fixes queued in Room → `/locations/batch` (unique `employeeId+clientId`) → per point:
`LocationRecord`, session counters, `LastLocation` (only moves forward in time), server
geofencing → Socket.IO `employee:location` to the staff allowed to see that employee.
Heartbeats carry real diagnostics; the server derives `active | interrupted | permission_lost |
gps_off` and records every interruption with its reason. A job marks silent sessions
`interrupted / no_updates`. The live map shows `live | delayed | last_known | none`; an old point
is never presented as live.

## Geofencing
Circles today (`shape: "circle"`, `polygon` reserved in the schema). The server decides with
`circleVerdict`: a fix whose accuracy circle straddles the boundary is `uncertain` and never flips
state; fixes worse than 2× the company's accuracy limit are ignored. State per employee×zone lives in
`LastLocation.zoneStates`; transitions write `GeofenceEvent` (with time inside on exit), notify
and emit. A missing update is never treated as an exit. Device-reported geofence events are only
matched against server events (`deviceReported`).

## Realtime rooms
`company:<id>:staff` (owner + admins with `tracking.view`), `user:<id>` (notifications; supervisors
receive their people's events here), `employee:<id>`. Nothing is broadcast globally.

## Multi-tenancy & plans
Every document has `companyId` (indexed first in compound indexes). Plans are documents
(`plans`), subscriptions per company; limits (employees, supervisors, zones, history retention,
reports/exports) are enforced server-side. Prices are data set by the Super Admin.

## Why these choices
- **Agenda instead of BullMQ** — no Redis in the target environment; Agenda persists jobs in
  MongoDB, locks them (safe with several API instances) and survives restarts. Every job is idempotent.
- **Leaflet/OSM default** — works without a key or billing; the portal switches to Google Maps when
  `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` is set.
- **bcryptjs** — no native build on Windows/Alpine; cost 12.
- **Refresh rotation with families** — a replayed refresh token revokes the whole family.
