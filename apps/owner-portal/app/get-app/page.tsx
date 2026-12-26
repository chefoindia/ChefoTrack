import type { Metadata } from "next";
import Link from "next/link";
import { Download, ShieldCheck, Smartphone } from "lucide-react";
import { Logo } from "@/components/brand";
import { FIELD_APP, ON_PLAY_STORE, PLAY_STORE_URL } from "@/lib/field-app";

/* Public page employees open from the owner's WhatsApp message: install the app (Google Play once live, else the APK), sign in. */

export const metadata: Metadata = {
  title: "Get the ChefoTrack Field app",
  description: "Install ChefoTrack Field on your Android phone to check in, take breaks, ask for leave and do your tasks.",
};

export default async function GetAppPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { c } = await searchParams;
  const code = c && /^[A-Za-z0-9]{3,12}$/.test(c) ? c.toUpperCase() : null;
  return (
    <div className="flex min-h-dvh flex-col bg-surface/40">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-xl items-center justify-between gap-4 px-5">
          <Logo subtitle="by ChefoTech" />
        </div>
      </header>
      <main className="mx-auto w-full max-w-xl flex-1 px-5 py-8 sm:py-12">
        <div className="rounded-2xl border border-line bg-white p-6 shadow-xs sm:p-8">
          <div className="flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-600">
              <Smartphone className="size-6" />
            </span>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-ink">ChefoTrack Field</h1>
              <p className="text-sm text-muted">
                Android app for employees · version {FIELD_APP.version}
                {FIELD_APP.sizeMb ? ` · ${FIELD_APP.sizeMb} MB` : ""}
              </p>
            </div>
          </div>

          <a
            href={ON_PLAY_STORE ? PLAY_STORE_URL : FIELD_APP.file}
            {...(ON_PLAY_STORE ? {} : { download: true })}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3.5 text-base font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
          >
            <Download className="size-5" /> {ON_PLAY_STORE ? "Get it on Google Play" : "Download the app"}
          </a>
          {ON_PLAY_STORE && (
            <p className="mt-2 text-center text-xs text-muted">
              No Google Play on this phone?{" "}
              <a href={FIELD_APP.file} download className="font-medium text-brand-600 hover:underline">
                Download the APK
              </a>
            </p>
          )}

          {code && (
            <div className="mt-5 rounded-xl border border-line bg-surface/60 p-4 text-center">
              <p className="text-xs text-muted">Your company code</p>
              <p className="font-mono text-2xl font-semibold tracking-widest text-ink">{code}</p>
            </div>
          )}

          <ol className="mt-6 space-y-3 text-[15px] leading-relaxed text-slate-700">
            {ON_PLAY_STORE ? (
              <Step n={1}>
                Tap <b>Get it on Google Play</b>, then <b>Install</b>.
              </Step>
            ) : (
              <>
                <Step n={1}>
                  Tap <b>Download the app</b>. If Chrome warns about the file, tap <b>Download anyway</b>.
                </Step>
                <Step n={2}>
                  Open the downloaded file. If asked, allow <b>Install unknown apps</b> for Chrome (or your file manager), then tap <b>Install</b>.
                </Step>
              </>
            )}
            <Step n={ON_PLAY_STORE ? 2 : 3}>
              Tap the link your manager sent you (WhatsApp, SMS or e-mail). It opens the app: choose a password and you are signed in.
            </Step>
            <Step n={ON_PLAY_STORE ? 3 : 4}>
              Next time, sign in with the company code{code ? ` ${code}` : ""} and your employee ID, or your e-mail. Forgot your password? Tap{" "}
              <b>Forgot password?</b> in the app, or ask your manager for a new link.
            </Step>
          </ol>

          <p className="mt-6 flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" />
            Your location is shared with your company only between check-in and check-out, and the app shows you when it is on.
          </p>
          <p className="mt-4 text-xs text-muted">Needs {FIELD_APP.minAndroid} or newer.</p>
          <p className="mt-2 text-xs text-muted">
            Trouble installing? Ask your manager, or ChefoTech support:{" "}
            <a href="tel:+919938179834" className="font-medium text-brand-600 hover:underline">+91 99381 79834</a> /{" "}
            <a href="tel:+919777705759" className="font-medium text-brand-600 hover:underline">+91 97777 05759</a> ·{" "}
            <a href="mailto:chefoindia25@gmail.com" className="font-medium text-brand-600 hover:underline">chefoindia25@gmail.com</a>
          </p>
        </div>
        <p className="mt-6 text-center text-xs text-muted">
          <Link href="/privacy" className="hover:text-ink">
            Privacy
          </Link>{" "}
          ·{" "}
          <Link href="/terms" className="hover:text-ink">
            Terms
          </Link>
        </p>
      </main>
    </div>
  );
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700">{n}</span>
      <span className="[&_b]:text-ink">{children}</span>
    </li>
  );
}
