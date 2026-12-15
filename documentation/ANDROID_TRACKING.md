# Android tracking design (ChefoTrack Field)

## What is collected, and when
Between **check-in and check-out only**: latitude/longitude, accuracy, speed, bearing, altitude, the
provider, whether Android flags the fix as a mock location, battery percentage and network type. Nothing
before check-in or after check-out — the server also refuses points outside a working session
(`outside_work_session`) and keeps no more than a minute of clock skew after check-out.

## Lifecycle
1. Login (company code + employee ID, e-mail or mobile). The refresh token is encrypted with an
   Android Keystore AES-GCM key.
2. First run: the tracking notice (what, when, who sees it, retention, how to stop) → `POST /me/consent`.
   Check-in is refused by the server until this is accepted.
3. Permissions onboarding: notifications (13+), precise location, background location ("Allow all the
   time", 10+), battery optimisation explained with a link to the system screen.
4. **Check-in** → current fix sent with `/attendance/check-in` → server time decides; zone rules may refuse
   (`OUTSIDE_ZONE` with the distance) → the foreground service starts (`foregroundServiceType=location`,
   permanent notification) → `/tracking/start`.
5. While checked in: fixes → Room queue → `/locations/batch`; heartbeat with real diagnostics every
   `heartbeatIntervalSec`.
6. **Check-out** → service stops → queue drained.

## Adaptive intervals (from `companysettings.tracking`, re-read from the server)
| State | Detected by | Interval | Priority |
|---|---|---|---|
| Moving | speed > ~1.5 m/s or displacement > distance filter | `movingIntervalSec` (30 s) | high accuracy |
| Low movement | small displacement | `lowMovementIntervalSec` (90 s) | balanced |
| Stationary | no displacement over several fixes | `stationaryIntervalSec` (240 s) | balanced |
`distanceFilterMeters` (25 m) is the minimum displacement for a moving update.

## Offline-first upload
Each fix gets a UUID `clientId` and is stored before any upload. Batches of ≤500 are sent when online
(immediately and from a WorkManager job with a network constraint and exponential backoff). The server's
unique `(employeeId, clientId)` index makes retries harmless; the app deletes exactly the ids in `acked`
(stored, duplicate or permanently refused). The queue survives process death and reboot.

## Honesty
The app never hides its notification, never runs outside working time and never tries to defeat
permissions. If the user revokes location, turns GPS off, or Android kills the service, the app reports
it (`/tracking/heartbeat`, `/tracking/stop` with the reason) and shows a banner explaining how to fix it.
If the phone goes silent, the server marks the session `interrupted / no_updates` after
`staleAfterMinutes`. The owner's map shows the age of the last point instead of pretending it is live.

## Restart
After reboot or app update, if the user is still checked in the app restarts the service when Android
allows it; on Android 14+ where starting a location foreground service from the background is
restricted, it posts a notification asking the user to open the app instead.

## Known limits
Some OEM ROMs (Xiaomi, Oppo/Realme, Vivo, Samsung "deep sleeping apps") kill foreground services
aggressively; the Diagnostics screen shows the battery-optimisation state and the server shows the gap
honestly. See https://dontkillmyapp.com for per-vendor settings.
