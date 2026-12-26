# Publishing ChefoTrack Field on Google Play

Everything in the code is ready: the app talks to the live API
(`https://chefotrack-api-v0yq.onrender.com/`), targets Android 16 (API 36, required by Play since
31 Aug 2026), and builds a signed App Bundle. What is left happens in **Play Console** and needs the
ChefoTech Google Play developer account.

## 1. Build the bundle

```powershell
cd apps/employee-android
./gradlew bundleRelease
```

Output: `apps/employee-android/app/build/outputs/bundle/release/app-release.aab`, signed with the
upload key `keystore/chefotrack-release.jks` (alias `chefotrack`; the password is in
`local.properties`). **Back up the keystore and its password** somewhere safe outside this PC. Without
them you cannot ship updates.

Every upload needs a higher version. Bump `versionCode`/`versionName` in `app/build.gradle.kts`, or:

```powershell
./gradlew bundleRelease -Pchefotrack.versionCode=3 -Pchefotrack.versionName=1.1.1
```

## 2. Create the app in Play Console

Play Console → **Create app** → name `ChefoTrack Field`, default language English (India), **App**,
**Free**. Package name (fixed forever): `in.chefotech.chefotrack.field`.

**App signing:** accept *Google-generated key* (recommended) and upload the `.aab`. Our keystore then
acts as the **upload key** only.

> Employees who installed the APK from the website must uninstall it once before installing from Play
> (different signing key). After that, updates come from Play.

## 3. Turn on "open invitation links in the app" (App Links)

**Done (26 Dec 2026).** Play's app signing key
(`DD:21:BA:A3:…:D6:B4:4A:F8`, from Play Console → Protected with Play → App signing) is in
`apps/owner-portal/app/.well-known/assetlinks.json/route.ts` next to the upload key, so
`https://track.chefo.in/.well-known/assetlinks.json` verifies both Play installs and website APKs.
If Play ever rotates the key, add the new fingerprint there or in `ANDROID_APP_SHA256` on Vercel
(comma-separated).

Even before this step, the website's **Open in the app** button works on Android (it uses an
`intent://` link), so employees are never stuck.

## 4. Store listing

- **App name:** ChefoTrack Field
- **Short description (80):** Attendance, breaks, leave and tasks for ChefoTrack teams. Check in in one tap.
- **Full description:**

  ChefoTrack Field is the employee app for companies that use ChefoTrack by ChefoTech.

  • Check in and check out with one tap. Your employer sees attendance in real time.
  • Breaks, leave requests and your attendance history in one place.
  • Tasks from your manager, with photo proof.
  • Company SOPs and notices, with read receipts.

  Location is recorded only between check-in and check-out, and a notification shows whenever it is
  on. Your employer sets up your account: tap the link they send you, choose a password, and you are
  in.

  You need an account from your employer to use this app.

- **Category:** Business · **Contact e-mail:** chefoindia25@gmail.com · **Phone:** +91 99381 79834
- **Privacy policy:** https://track.chefo.in/privacy
- **Graphics:** `documentation/play-store/icon-512.png` and `feature-graphic-1024x500.png` (made from
  `chefotech_logo.png`), and six phone screenshots `phone-1.png` … `phone-6.png` (Today, checked in,
  Leaves, Apply for leave, location notice, sign-in), uploaded 26 Dec 2026. They were taken on a real phone
  as the REVIEW1 demo employee and framed at 1080×1920 (Play rejects the phone's 20:9 ratio). The
  status bar is hidden, and the check-in address and the map around the pin are blurred, because they show
  where the phone was.

## 5. App content (Policy → App content)

| Section | Answer |
|---|---|
| Privacy policy | https://track.chefo.in/privacy |
| Sign in details (was "App access") | **Restricted.** Done 26 Dec 2026 with a separate demo company, **Play Review Demo Co** (company code `PLAF47`, owner `chefoindia25+playreview@gmail.com`). Reviewer: employee `REVIEW1`, `chefoindia25+review1@gmail.com`. Demo employee `EMP001`. The demo company has no work zone and one shift, 00:00–23:59 every day, so reviewers can check in anywhere at any hour. Passwords are not stored here. |
| Ads | No ads |
| Content rating | Questionnaire → Utility/Productivity, no objectionable content → *Everyone* |
| Target audience | 18 and over |
| News app | No |
| Government app | No |
| Financial features | None |
| Health | None |
| **Account deletion** | Web link: https://track.chefo.in/delete-account (in-app: Profile → Help & support → delete my account) |

### Data safety

Data is encrypted in transit (HTTPS). Users can request deletion (link above). Not shared with third
parties, not sold. Collected (all **required**, for **App functionality** and **Account management**):

| Data type | Collected | Notes |
|---|---|---|
| Location → Precise location | Yes | Only between check-in and check-out; background while checked in |
| Location → Approximate location | Yes | Same |
| Personal info → Name, E-mail, Phone | Yes | Set by the employer |
| Photos | Yes | Task proof photos the employee takes |
| App info and performance → Diagnostics | Yes | Battery level, network type, GPS status while tracking |
| Device or other IDs | Yes | App-generated device ID, push token |

### Sensitive permissions

**Location permissions declaration** (`ACCESS_BACKGROUND_LOCATION`):
- *Core feature:* "Field employees' attendance route: while the employee is checked in for work, the
  app records their location so their employer can see visits and distance travelled. Tracking stops
  at check-out."
- *Why background:* "Field staff keep the phone in a pocket or use other apps (calls, maps) during work.
  A visible foreground notification shows whenever location is recorded."
- *Video:* done 26 Dec 2026, https://www.youtube.com/watch?v=8t5k7O6NAnk (Unlisted, on the "Chefo"
  YouTube channel of chefoindia25@gmail.com; source file `play-store/location-demo.mp4`, 51 s). It shows
  the tracking notice → notifications → precise location → "Allow all the time" (through the app's
  Android settings) → Check in again with a reason → ongoing notification in the background → Check out.
  The phone's own notifications are blurred.
  To film the notice again for REVIEW1, clear `employees.trackingConsentAt` for that employee and clear
  the app's data: the app also remembers consent locally.

**Foreground service type `location`** (`FOREGROUND_SERVICE_LOCATION`): declared as
"User-initiated location sharing" with the same video.

Firebase push is off until `app/google-services.json` is added; the app then polls notifications
instead. That is fine for review.

## 6. Release

**Status 26 Dec 2026:** internal test 1.1.0 is live (no testers). Closed testing – Alpha holds the
same 1.1.0 bundle for India, tester list "Rakesh Biswal" (27 Gmail addresses), feedback to
chefoindia25@gmail.com. Production unlocks once 12 testers have stayed opted in for 14 days.

Start with **Testing → Internal testing** (add your team's Gmail addresses, install from the opt-in
link, try an invitation link). Then **Production** → create release → upload `.aab` → release notes →
**Send for review**. First reviews usually take a few days; apps using background location can take
longer.

## 7. After it is live

In Vercel set `NEXT_PUBLIC_PLAY_STORE_LIVE=true` and redeploy: the Get-app page, share dialog, landing
page and invitation messages then point at Google Play instead of the APK download.
