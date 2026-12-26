/* The ChefoTrack Field (employee) Android app. Until it is live on Google Play the website hosts the
   APK in public/downloads; update these lines whenever a new APK is copied there. */
export const FIELD_APP = {
  file: "/downloads/chefotrack-field.apk",
  version: "1.1.0",
  sizeMb: 2.9,
  minAndroid: "Android 8.0",
};

/** Android application id (apps/employee-android/app/build.gradle.kts). */
export const ANDROID_PACKAGE = "in.chefotech.chefotrack.field";
export const PLAY_STORE_URL = `https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE}`;

/** Set NEXT_PUBLIC_PLAY_STORE_LIVE=true (Vercel → Settings → Environment Variables) once the app is live on Google Play. */
export const ON_PLAY_STORE = process.env.NEXT_PUBLIC_PLAY_STORE_LIVE === "true";

/** Where employees install the app: Google Play once live, else the APK on this website. */
export const INSTALL_URL = ON_PLAY_STORE ? PLAY_STORE_URL : FIELD_APP.file;

/** The public page employees open to install the app; carries the company code when known. */
export function fieldAppPage(origin: string, companyCode?: string) {
  return `${origin}/get-app${companyCode ? `?c=${encodeURIComponent(companyCode)}` : ""}`;
}

/** The message an owner sends to employees (WhatsApp, SMS or copy). */
export function fieldAppMessage(origin: string, companyName: string, companyCode?: string) {
  return [
    `Please install the ChefoTrack Field app for ${companyName} attendance:`,
    ON_PLAY_STORE ? PLAY_STORE_URL : fieldAppPage(origin, companyCode),
    "",
    `After installing, sign in with company code ${companyCode ?? "(ask your manager)"} and your employee ID.`,
  ].join("\n");
}

/** True in a browser on an Android phone (where intent:// links can open the app). */
export function isAndroid() {
  return typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent);
}

/**
 * Chrome on Android: open this invitation in ChefoTrack Field (its "Set your password" screen), or the
 * install page when the app is not installed. Works even before App Links are verified.
 */
export function openInviteInApp(host: string, token: string, fallback: string) {
  return `intent://${host}/activate?token=${encodeURIComponent(token)}#Intent;scheme=https;package=${ANDROID_PACKAGE};S.browser_fallback_url=${encodeURIComponent(fallback)};end`;
}

/** Chrome on Android: open ChefoTrack Field, or [fallback] when it is not installed. */
export function openApp(fallback: string) {
  return `intent:#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=${ANDROID_PACKAGE};S.browser_fallback_url=${encodeURIComponent(fallback)};end`;
}
