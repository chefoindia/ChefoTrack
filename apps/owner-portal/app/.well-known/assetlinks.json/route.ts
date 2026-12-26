import { ANDROID_PACKAGE } from "@/lib/field-app";

/* Android App Links: proves this website belongs to ChefoTrack Field, so invitation and password
   links (https://<portal>/activate?token=…) open straight in the app instead of the browser.

   Android checks the certificate that signed the installed app:
   - the release/upload key below (APKs from this website, internal testing builds), and
   - Google Play's app signing key: copy its SHA-256 from Play Console → Test and release → App
     integrity → App signing, and put it in ANDROID_APP_SHA256 on Vercel (several: comma-separated).
   See documentation/PLAY_STORE.md. */

const RELEASE_KEY_SHA256 = "94:BF:C7:0E:59:BB:08:C9:60:BD:4D:BC:5D:1F:94:78:95:0C:2B:61:EB:49:B2:62:90:9B:6C:DD:D1:BF:0C:BA";

export const dynamic = "force-static";

export function GET() {
  const extra = (process.env.ANDROID_APP_SHA256 ?? "")
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter((s) => /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(s));
  const fingerprints = [...new Set([RELEASE_KEY_SHA256, ...extra])];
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
