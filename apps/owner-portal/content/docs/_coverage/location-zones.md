# Coverage: Live location tracking, Work zones & geofencing, related troubleshooting

Checked against the code on 2026-12-27. Paths are relative to the repo root.

| Topic | Article (slug#anchor) | Status | Evidence |
|---|---|---|---|
| Understanding live tracking | location/how-tracking-works#what-it-does | Available | `backend/src/modules/tracking/tracking.service.ts`, `apps/employee-android/.../tracking/LocationTrackingService.kt` |
| How tracking works (adaptive intervals, distance filter, heartbeat) | location/how-tracking-works#how-often-a-location-is-recorded | Available | `apps/employee-android/.../domain/AdaptiveIntervalPolicy.kt` (1.5 m/s, 0.5 m/s, 3 still readings); defaults in `backend/src/models/settings.ts` `tracking` |
| When tracking starts and stops (only while checked in) | location/how-tracking-works#when-tracking-starts-and-stops | Available | `ingestBatch` rejects `outside_work_session` (−5 min / +1 min slack); `WorkSessionManager.kt`; `LocationTrackingService.begin/applyState`; `attendance.service.ts` checkIn/checkOut create/stop `TrackingSession`; `jobs/index.ts autoCheckoutSweep` |
| Privacy / consent notice | location/how-tracking-works#privacy | Available | `ui/consent/Consent.kt`; `CONSENT_REQUIRED` in `attendance.routes.ts`; audit `history.view`/`history.export` in `tracking.routes.ts` |
| Viewing employee locations on the Live map | location/live-tracking#step-by-step | Available | `apps/owner-portal/app/(app)/live/page.tsx`, `GET /tracking/live`, `components/shell/realtime-bridge.tsx` (socket push + 60 s refetch) |
| Map navigation, markers, colours, statuses | location/live-tracking#what-the-colours-mean | Available | `lib/labels.ts` (`freshness`, `trackingState`), `components/map/people.ts`, `markers.ts`, `lib/live.ts` |
| Location history and route playback | location/location-history#step-by-step | Available | `app/(app)/history/page.tsx` (speeds 1/4/16/60), `modules/tracking/history.service.ts` |
| Timestamps (device time vs received; late points) | location/live-tracking#fields-explained-details-panel, location/location-history#how-the-numbers-are-worked-out | Available | `deviceTime`/`receivedAt`, `delayed` = received > 2 min after recording (`tracking.service.ts`) |
| Street address display | location/location-history#road-snapping-and-addresses | Partly available (addresses on route timeline, click card, check-in/out and the Live map's latest position; none when no lookup service answers or `GEOCODER=off`) | `services/geocode.ts`; `modules/tracking/live-address.ts` (`keepLiveAddress` 50 m rule, `fillLiveAddress` background lookup from `ingestBatch` and check-in); `GET /locations/address` |
| Road snapping | location/location-history#road-snapping-and-addresses | Partly available (only when the server has `GOOGLE_MAPS_API_KEY` and `ROAD_SNAP` not off; otherwise straight lines) | `services/road-snap.ts` |
| GPS accuracy | location/live-tracking#pins-and-circles, zones/how-geofencing-works#accuracy-considerations | Available | accuracy ring 10–500 m (`people.ts`); `maxAccuracyMeters` × 2 filter in `history.service.ts` and `evaluateGeofences` |
| Mock location detection | location/tracking-alerts#mock-fake-location | Partly available (detected, stored, flagged and warned on phone; left out of every server distance; not blocked, no dedicated owner alert) | `Location.isMockCompat()` in `LocationFetcher.kt`; `flagsFor` in `attendance.service.ts`; `TrackingStatus.kt` 30-min warning |
| GPS-disabled alerts | location/tracking-alerts#who-is-told | Available | `PROVIDERS_CHANGED_ACTION` receiver → heartbeat → `stateFromDiagnostics` → `gps_off` → `notifyStaff` rule `locationUnavailable` |
| Network interruption / offline queue | location/how-tracking-works#no-network-offline | Available | Room queue, `BatchUploader.kt` (≤500/batch), `UPLOAD_THRESHOLD = 10`, 60 s upload, `SyncWorker` 15-min periodic |
| Battery optimisation | location/how-tracking-works#battery-optimisation-and-background-permission | Available | `DeviceStatusReader.batteryOptimized`, Permissions step "Battery: unrestricted" (recommended, not required) |
| Background location permission | location/how-tracking-works#battery-optimisation-and-background-permission | Available | `ui/permissions/Permissions.kt`, "Allow location all the time?" sheet in `HomeScreen.kt`, `TrackingController.canStartFromBackground` |
| Tracking during breaks | location/how-tracking-works#breaks | Available | `trackDuringBreaks` (default true) in settings; `LocationTrackingService.applyState` removes updates on break when off |
| Distance travelled calculation | location/location-history#how-the-numbers-are-worked-out | Available | `utils/geo.ts trackDistance` (per session, no mock points) → `routeDistance` (skips > 70 m/s), used by `history.service.ts` and `reports.routes.ts` "Distance travelled" (all sessions of the attendance, ≤ 100 m accuracy); `DistanceAccumulator.kt` (phone: ≤ 50 m accuracy, ≥ 15 m steps, ≤ 200 km/h) |
| Alerts / notifications related to tracking | location/tracking-alerts#which-notification-setting-controls-it | Available | rules `locationUnavailable`, `locationStale` (`models/settings.ts`, `lib/labels.ts notificationRules`); `staleSessionSweep` every 1 min |
| Tracking settings & data retention | location/tracking-settings#fields-explained | Available | `components/settings/rules-sections.tsx` (TrackingRules, Retention); `retentionSweep` every 6 h |
| Per-employee tracking intervals | location/tracking-settings#frequently-asked-questions | Not in ChefoTrack | settings are company-wide only |
| What geofencing is / turning Work zones on | zones/how-geofencing-works#what-it-does | Available | `features.zones` (default false) in `models/settings.ts`; nav `feature: "zones"` |
| Creating zones | zones/create-work-zone#step-by-step | Available | `components/zones/zone-editor.tsx`, `POST /zones` |
| Radius | zones/create-work-zone#choosing-a-radius | Available | 20 m – 50 km (`zones.routes.ts`, editor slider), default 150 m |
| Editing / deactivating / deleting zones | zones/create-work-zone#edit-a-zone | Available | `PATCH /zones/:id` resets `zoneStates` on centre/radius/active change; `DELETE` soft-deletes and pulls from employees |
| Polygon zones | zones/how-geofencing-works#frequently-asked-questions | Not in ChefoTrack (reserved in model, not accepted by API) | `shape: z.literal("circle")` in `zones.routes.ts` |
| Zone working hours | zones/create-work-zone#fields-explained | Removed (no longer in the zone editor) | `zone-editor.tsx` |
| Address search in zone editor | zones/create-work-zone#frequently-asked-questions | Not in ChefoTrack | `zone-editor.tsx` has map click + lat/lng only |
| Assigning zones to employees | zones/assign-zones#assign-employees-to-a-zone | Available | `POST /zones/:id/employees`; employee form `zoneIds` |
| Assigning zone supervisors | zones/assign-zones#add-zone-supervisors | Available | `supervisorUserIds`; `supervisorScope` in `middleware/auth.ts`; `supervisorsOf` in `sockets/index.ts` |
| Check-in restriction `requireGeofence` | zones/geofenced-check-in#what-it-does | Available | `checkIn` in `attendance.service.ts` (`OUTSIDE_ZONE`, `NO_ZONE`) — only when `features.zones` is on |
| Check-in restriction `checkInRadiusMeters` | zones/geofenced-check-in#fields-explained | Removed from Attendance rules (zone radius decides) | `zoneStamp` / `checkIn` use `z.radius` |
| `maxAccuracyMeters` (Accuracy limit) | zones/geofenced-check-in#fields-explained | Available | flags `poor_accuracy`; ×2 cut-off for geofence events and route |
| How geofence validation works | zones/how-geofencing-works#how-inside-or-outside-is-decided | Available | `circleVerdict` in `utils/geo.ts` (margin = accuracy × 0.5, accuracy capped 500 m); `zoneStamp` |
| Accuracy considerations | zones/how-geofencing-works#accuracy-considerations | Available | editor hint; check-in fix ≤ 30 m within 25 s (`HomeViewModel.withFix`, `LocationFetcher.bestFix`) |
| Zone entry/exit events and alerts | zones/zone-events-and-alerts#how-an-event-is-decided | Available | `evaluateGeofences` (server-side), `GeofenceEvent`, rules `zoneEnter`/`zoneExit`, report "Zone visits" |
| Phone-side (device) geofence events | zones/zone-events-and-alerts#frequently-asked-questions | Not in ChefoTrack (API `/geofence/device-event` exists; the Android app never calls it) | no `GeofencingClient`/`device-event` in `apps/employee-android` |
| Common zone issues | zones/create-work-zone#common-mistakes, zones/geofenced-check-in#common-mistakes | Available | — |
| Troubleshooting: GPS location is unavailable | troubleshooting/gps-location-unavailable | Available | `TrackingStatus.kt` GPS_OFF, `LocationFetcher` failure messages |
| Troubleshooting: Location permission is denied | troubleshooting/location-permission-denied | Available | `Permissions.kt`, `stateFromDiagnostics` `permission_lost` |
| Troubleshooting: Background tracking stops | troubleshooting/background-tracking-stops | Available | `SyncWorker.kt`, `BootReceiver.kt`, `resume_tracking_*` strings |
| Troubleshooting: Battery optimisation interrupts tracking | troubleshooting/battery-optimisation-interrupts-tracking | Available | `DeviceStatusReader.batteryOptimized`, profile "Battery saver" |
| Troubleshooting: Employee is missing from the live map | troubleshooting/employee-missing-from-live-map | Available | `scopedEmployees` (active/suspended, supervisor scope), `peopleOnMap` (no pin without location) |
| Troubleshooting: Geofence check-in fails | troubleshooting/geofence-check-in-fails | Available | `OUTSIDE_ZONE`/`NO_ZONE` messages; `HomeViewModel.errorText` |
| Troubleshooting: Route shows straight lines or gaps | troubleshooting/route-straight-lines-or-gaps | Available | gap = max(10 min, 3 × stationary interval) in `history.service.ts`; `snapped` flag |
