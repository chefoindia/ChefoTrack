/* The ChefoTrack Field (employee) Android app as this website hosts it. The APK sits in
   public/downloads; update these lines whenever a new APK is copied there. */
export const FIELD_APP = {
  file: "/downloads/chefotrack-field.apk",
  version: "1.0.0",
  sizeMb: 2.9,
  minAndroid: "Android 8.0",
};

/** The public page employees open to install the app; carries the company code when known. */
export function fieldAppPage(origin: string, companyCode?: string) {
  return `${origin}/get-app${companyCode ? `?c=${encodeURIComponent(companyCode)}` : ""}`;
}

/** The message an owner sends to employees (WhatsApp, SMS or copy). */
export function fieldAppMessage(origin: string, companyName: string, companyCode?: string) {
  return [
    `Please install the ChefoTrack Field app for ${companyName} attendance:`,
    fieldAppPage(origin, companyCode),
    "",
    `After installing, sign in with company code ${companyCode ?? "(ask your manager)"} and your employee ID.`,
  ].join("\n");
}
