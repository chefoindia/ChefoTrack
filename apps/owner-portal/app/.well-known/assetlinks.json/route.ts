import { ANDROID_PACKAGE } from "@/lib/field-app";

/* Android App Links: proves this website belongs to ChefoTrack Field, so invitation and password
   links (https://<portal>/activate?token=…) open straight in the app instead of the browser.

   Android checks the certificate that signed the installed app:
   - the release/upload key (APKs downloaded from this website), and
   - Google Play's app signing key (every install from Google Play), from Play Console → Protected
     with Play → App signing.
   If Play ever rotates its key, add the new one in ANDROID_APP_SHA256 on Vercel (comma-separated)
   or here. See documentation/PLAY_STORE.md. */

const RELEASE_KEY_SHA256 = "94:BF:C7:0E:59:BB:08:C9:60:BD:4D:BC:5D:1F:94:78:95:0C:2B:61:EB:49:B2:62:90:9B:6C:DD:D1:BF:0C:BA";
const PLAY_SIGNING_KEY_SHA256 = "DD:21:BA:A3:46:EB:5D:DD:C5:08:68:E0:02:44:E6:39:56:B5:41:FC:7D:E3:5A:26:95:34:0A:E4:D6:B4:4A:F8";

export const dynamic = "force-static";

export function GET() {
  const extra = (process.env.ANDROID_APP_SHA256 ?? "")
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter((s) => /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(s));
  const fingerprints = [...new Set([PLAY_SIGNING_KEY_SHA256, RELEASE_KEY_SHA256, ...extra])];
  return Response.json(
    [
      {
        relation: ["delegate_permission/common.handle_all_urls"],
        target: { namespace: "android_app", package_name: ANDROID_PACKAGE, sha256_cert_fingerprints: fingerprints },
      },
    ],
    { headers: { "Cache-Control": "public, max-age=3600" } },
  );
}
