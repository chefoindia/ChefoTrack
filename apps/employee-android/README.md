# ChefoTrack Field (Android)

The employee app of **ChefoTrack** by ChefoTech: attendance (check-in / check-out, breaks), leave,
corrections, notifications, and transparent work-time location sharing. It talks to **ChefoTrack Core**
(`backend/`, contract in `documentation/API.md`).

- App id `in.chefotech.chefotrack.field`, minSdk 26, target/compile SDK 35.
- Kotlin 2.0.21, Jetpack Compose (Material 3), Hilt, Retrofit + OkHttp + kotlinx.serialization, Room,
  DataStore, WorkManager, FusedLocationProvider, optional Firebase Cloud Messaging.

## Build

Requirements: JDK 17+ (Android Studio's bundled JBR works) and an Android SDK with platform 35 and
build-tools 35.

```bash
# point Gradle at the SDK once (local.properties is git-ignored)
echo "sdk.dir=D:/Android/Sdk" > local.properties

# Windows Git Bash / Linux / macOS
JAVA_HOME="/c/Program Files/Android/Android Studio/jbr" sh ./gradlew assembleDebug
sh ./gradlew testDebugUnitTest lintDebug
```

The APK is `app/build/outputs/apk/debug/app-debug.apk`. Install with `adb install -r app/build/outputs/apk/debug/app-debug.apk`.

`gradlew` must keep LF line endings (`.gitattributes` enforces it).

## Configure the API URL

The base URL is compiled in as `BuildConfig.API_BASE_URL`. Set it in `local.properties` (wins), or
`gradle.properties`, or on the command line with `-Pchefotrack.apiBaseUrl=…`:

| Where the app runs | `chefotrack.apiBaseUrl` |
|---|---|
| Production, the live API on Render (default for every build) | `https://chefotrack-api-v0yq.onrender.com/` |
| Android emulator, backend on this PC | `http://10.0.2.2:5070/` |
| Real phone over USB (`adb reverse tcp:5070 tcp:5070`) | `http://127.0.0.1:5070/` |
| Real phone on the same Wi-Fi as the PC | `http://<PC-LAN-IP>:5070/` (e.g. `http://192.168.1.20:5070/`) — allow port 5070 in the Windows firewall |

`chefotrack.portalUrl` (default `https://track.chefo.in/`) is the Owner portal, named in the
`USE_OWNER_PORTAL` sign-in message. Its host is also where invitation links
(`https://track.chefo.in/activate?token=…`) open the app's **Set your password** screen (Android App
Links). Publishing on Google Play: see [`documentation/PLAY_STORE.md`](../../documentation/PLAY_STORE.md).

**Clear-text HTTP** is allowed only in **debug** builds and only for `10.0.2.2`, `localhost`,
`127.0.0.1` and the host of `chefotrack.apiBaseUrl` when that is `http://`. The
`network_security_config.xml` is generated per variant by `app/build.gradle.kts`; release builds are
HTTPS-only.

## Push notifications (FCM) — optional

1. In the Firebase console add an Android app with package `in.chefotech.chefotrack.field`.
2. Download `google-services.json` into `app/` (it is git-ignored).
3. Rebuild. The `com.google.gms.google-services` plugin is applied **only when that file exists**.

Without the file the build still succeeds, Firebase never initialises, and the app works normally
without push (`PushRegistrar` checks `FirebaseApp.getApps(context).isEmpty()`). With it, the app
registers the FCM token with `PUT /me/device` after sign-in and on every token refresh, and shows
the backend's pushes (check-in reminders, leave and correction decisions) on the "Attendance and
leave updates" channel. The backend also needs its Firebase service account configured.

## Sign-in and session

- **E-mail or mobile + password** is the main sign-in. "Sign in with employee ID" switches to company
  code + employee ID + password. Server errors are shown with what to do next (`BAD_CREDENTIALS`,
  `ACCOUNT_LOCKED`, `NOT_ACTIVATED` → "Set your password", `USE_OWNER_PORTAL`, `EMPLOYEE_INACTIVE`,
  `COMPANY_SUSPENDED`, network).
- **Forgot password / First time? Set your password** are the same in-app flow
  (`documentation/AUTH_OTP_AND_SOPS.md`): e-mail → `POST /auth/otp/request` → 4-digit code
  (`/auth/otp/verify`, attempts left on `OTP_INVALID`, new code on `OTP_EXPIRED`, resend after 60 s)
  → new password (`/auth/reset-password`) → back to sign-in with the e-mail filled in. Debug builds
  show the server's `devCode` when it sends one.
- **Profile → Change password** (`POST /auth/change-password`). **Sign out**: a checked-in employee is
  offered "Check out & sign out"; queued location points are uploaded first, and if some cannot be,
  the app asks before deleting them; then `POST /auth/logout` and the local wipe.
- `POST /auth/login` with `platform:"android"`, a random install `deviceId` (UUID generated once —
  never a hardware id) and device info. Employee ID sign-in needs the company code; e-mail and
  mobile do not.
- The access token (15 min) and refresh token are encrypted with an **Android Keystore AES-256-GCM**
  key (`TokenCipher`) before they are written to DataStore. Nothing is backed up
  (`allowBackup=false`, data-extraction rules exclude everything).
- An OkHttp `Authenticator` refreshes on 401 **single-flight** (a mutex in `TokenRefresher`):
  refresh tokens rotate and re-using an old one revokes the whole session, so parallel 401s wait
  for one refresh and reuse its result. If the server refuses the refresh (revoked / expired /
  account off) the app stops tracking, wipes local data and returns to sign-in with the reason.

## Permissions — what and why

| Permission | Why | When it is asked |
|---|---|---|
| Notifications (Android 13+) | The tracking notification must be visible; reminders and decisions | Onboarding step 1 |
| Precise location (`FINE` + `COARSE`) | Check-in zone check and route during work | Onboarding step 2 |
| "Allow all the time" (`ACCESS_BACKGROUND_LOCATION`, Android 10+) | Keep sharing while the screen is off; restart after reboot | Onboarding step 3, after foreground location, with an explanation; Android shows the choice on its settings page |
| `FOREGROUND_SERVICE_LOCATION` (Android 14+) | Required for the location-type foreground service | Install-time |
| `RECEIVE_BOOT_COMPLETED` | Resume (visibly) after a reboot only if still checked in | Install-time |
| Battery optimisation | Not a permission: the app explains and opens the system list; it does **not** use `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` | Onboarding step 4 (recommended) |

The walkthrough can be reopened from Profile → Permissions or Diagnostics. Before the first check-in
the employee must accept the **tracking notice** (what is collected, when, who sees it, why, how to
stop, retention) → `POST /me/consent {accepted:true, noticeVersion:"1"}`.

## Tracking design

**Only while checked in.** `WorkSessionManager` starts `LocationTrackingService` right after a
successful check-in and stops it on check-out, on sign-out, and whenever the server says there is no
open session (`/attendance/today`, heartbeat `session:null`, or `NOT_CHECKED_IN` from
`/tracking/start`). The service itself refuses to run if the cached state is "not checked in".

**Visible.** A `foregroundServiceType="location"` service with an ongoing notification on its own
channel: *"ChefoTrack is sharing your location while you are checked in"* plus the check-in time;
tapping it opens the app. It says when sharing is paused for a break or interrupted (GPS off /
permission off). There is no hidden mode and no keep-alive trick.

**Adaptive intervals** (`AdaptiveIntervalPolicy`, all values from the server's tracking config and
re-read from `/attendance/today` and every heartbeat response):

| Mode | Detected when | Interval | Priority |
|---|---|---|---|
| Moving | speed > 1.5 m/s, or covering ground at that pace | `movingIntervalSec` | HIGH_ACCURACY |
| Low movement | moved more than the distance filter (beyond the fix's accuracy) or 0.5–1.5 m/s | `lowMovementIntervalSec` | HIGH_ACCURACY |
| Stationary | 3 consecutive readings without movement | `stationaryIntervalSec` | BALANCED_POWER |

`distanceFilterMeters` is applied in the app, not in the provider request (a provider-side filter
would stop fixes while still, so stillness could never be detected): a fix is queued when it is at
least the filter away from the last queued fix, or once per stationary interval as a "still here"
point. If `trackDuringBreaks` is false, location updates pause during a break (the notification says
so) and heartbeats continue.

**Queue and upload.** Every queued fix gets a UUID `clientId`, `isMock` (`Location.isMock` /
`isFromMockProvider`), battery %, network type and an ISO time with offset, and is stored in Room
(`location_queue`) — it survives offline periods, process death and reboots. Uploads go to
`POST /locations/batch` in batches of ≤ 500: when 10+ fixes are waiting, every ~60 s, when the
network comes back, and through WorkManager (an expedited one-time job with a network constraint
and exponential backoff, plus a 15-minute periodic job) as the durable fallback. **Only ids listed in
`acked` are deleted.** A point the server's schema refuses (400 `VALIDATION` naming
`points.<i>.…`) is dropped so it cannot block the queue; values are also sanitised to the server's
ranges before they are queued.

**Honest status.** `TrackingStatusRepository` derives the real state from live readings: location
permission (precise / approximate / denied), "all the time", GPS, battery optimisation, notification
permission, service running, last fix, pending uploads, last successful sync. The same object feeds
`POST /tracking/heartbeat` (every `heartbeatIntervalSec` from the service, every 15 min from the
worker) and the Home / Diagnostics screens. When tracking cannot run while checked in (permission
revoked, GPS off, service killed) the app sends `POST /tracking/stop {reason}` once per new reason,
shows a red banner explaining how to fix it, and posts an alert notification.

**Restart.** On `BOOT_COMPLETED` / `MY_PACKAGE_REPLACED`, if the cached state says checked in, the
receiver restarts the service only where Android allows it (Android 10+: needs "Allow all the
time"; Android 12+/14+: background FGS-start rules). If Android refuses, it posts "Open ChefoTrack to
resume location sharing" instead of crashing. A sync job then confirms with the server and stops the
service if the day was closed meanwhile.

**Server time is authoritative.** All displayed times come from the server; the dashboard clock and
the worked-time counter tick from the last `serverTime` plus the phone's monotonic clock, so
changing the phone clock changes nothing.

## Company SOPs

`GET /me/sops` lists the procedures the employer published for this employee (Home card "Company
SOPs — N to read", Profile → Company SOPs, and tapping a `sop.published` notification). The detail
screen (`GET /me/sops/:id`) shows the body as selectable plain text, opens attachments in the
browser, and has a sticky "I have read and understood this" button (`POST /me/sops/:id/ack`) when
the SOP asks for it.

## Known OEM caveats

Some manufacturers kill foreground services despite Android's rules (Xiaomi/MIUI/HyperOS, Oppo/ColorOS,
Realme, Vivo/FuntouchOS, OnePlus, Huawei/EMUI, Samsung "Sleeping apps"). Symptoms: the notification
disappears, Diagnostics shows "Service running: no", the owner sees *interrupted / no updates*.
Mitigations, all user-controlled: battery usage "Unrestricted"/"No restrictions", enable "Autostart"
(MIUI, ColorOS, Funtouch), lock the app in recents, and remove it from Samsung's sleeping-apps list.
See <https://dontkillmyapp.com>. The app never hides these interruptions — they are reported and shown.

## Layout

```
app/src/main/java/in/chefotech/chefotrack/field/
  data/api        Contract.kt (mirror of packages/shared-types), DTOs, Retrofit APIs, error parsing
  data/auth       TokenCipher (Keystore AES-GCM), TokenStore, TokenRefresher, interceptor/authenticator
  data/db         Room: location queue + response cache
  data/settings   DataStore settings (device id, cached state, config, sync results)
  data/repository Attendance, Tracking (queue/upload/heartbeat), Account (auth/profile/leaves/notifications)
  domain          AdaptiveIntervalPolicy, BatchUploader, PointFactory, TrackingStatus derivation
  tracking        LocationTrackingService, TrackingController, WorkSessionManager, SyncWorker, BootReceiver, …
  push            FCM registrar + messaging service (inert without google-services.json)
  ui              Compose screens + view models, theme, navigation
```

Unit tests (`app/src/test`): interval policy, queue ack handling, single-flight refresh (including
through OkHttp with MockWebServer), tracking-status derivation, error-body parsing, point sanitising,
the 4-digit code input (typing, backspace, paste) and the forgot-password state machine.
