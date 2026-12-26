"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2, Download, Smartphone } from "lucide-react";
import { ApiError, errorMessage, request } from "@/lib/api";
import { applyServerErrors } from "@/lib/queries";
import { passwordSchema } from "@/lib/validation";
import { INSTALL_URL, ON_PLAY_STORE, fieldAppPage, isAndroid, openApp, openInviteInApp } from "@/lib/field-app";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/input";
import { AuthHeading, FormAlert, PasswordInput, passwordRule } from "@/components/auth-ui";

const schema = z
  .object({ password: passwordSchema, confirmPassword: z.string() })
  .refine((d) => d.password === d.confirmPassword, { message: "Passwords do not match", path: ["confirmPassword"] });
type Values = z.infer<typeof schema>;

interface LoginDetails {
  companyName: string | null;
  companyCode: string | null;
  employeeCode: string | null;
  email: string | null;
  phone: string | null;
}
interface InviteInfo extends LoginDetails {
  name: string;
  role: string;
}

function Activate() {
  const token = useSearchParams().get("token") ?? "";
  const [info, setInfo] = useState<InviteInfo | null>(null);
  const [infoError, setInfoError] = useState<string | null>(null);
  const [done, setDone] = useState<{ role: string; login: LoginDetails | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [android, setAndroid] = useState(false);
  const [origin, setOrigin] = useState("");
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { password: "", confirmPassword: "" } });

  useEffect(() => {
    setAndroid(isAndroid());
    setOrigin(window.location.origin);
    if (!token) return;
    request<InviteInfo>("/employees/activate/info", { query: { token }, noRefresh: true })
      .then(setInfo)
      // Only a dead link blocks the form; anything else (offline, older API) still lets them set a password.
      .catch((e) => {
        if (e instanceof ApiError && e.code === "TOKEN_EXPIRED") setInfoError(errorMessage(e));
      });
  }, [token]);

  const onSubmit = form.handleSubmit(async (v) => {
    setError(null);
    try {
      const r = await request<{ ok: boolean; role: string; login?: LoginDetails }>("/employees/activate", { method: "POST", body: { token, ...v }, noRefresh: true });
      setDone({ role: r.role, login: r.login ?? null });
    } catch (e) {
      if (!applyServerErrors(e, form.setError, ["password", "confirmPassword"])) setError(errorMessage(e));
    }
  });

  if (!token) {
    return <AuthHeading title="Invitation link incomplete" description="Open the invitation link you received again, or ask your company administrator to resend it." />;
  }
  if (infoError && !done) {
    return (
      <>
        <AuthHeading title="This link cannot be used" description={infoError} />
        <p className="text-sm text-muted">Invitation and reset links work once and expire after 72 hours. Ask your employer to send you a new one.</p>
        <Button asChild variant="outline" size="lg" className="mt-6 w-full">
          <Link href="/login">Go to sign in</Link>
        </Button>
      </>
    );
  }

  const installPage = origin ? (ON_PLAY_STORE ? INSTALL_URL : fieldAppPage(origin, info?.companyCode ?? undefined)) : INSTALL_URL;

  if (done?.role === "employee") {
    const l = done.login;
    return (
      <>
        <div className="mb-5 flex size-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <Smartphone className="size-6" />
        </div>
        <AuthHeading title="Your password is set" description="Now sign in on your phone with the ChefoTrack Field app." />
        {l?.companyCode && l.employeeCode && (
          <div className="mb-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-line bg-surface/60 p-3">
              <p className="text-xs text-muted">Company code</p>
              <p className="font-mono text-lg font-semibold tracking-wider text-ink">{l.companyCode}</p>
            </div>
            <div className="rounded-xl border border-line bg-surface/60 p-3">
              <p className="text-xs text-muted">Employee ID</p>
              <p className="font-mono text-lg font-semibold tracking-wider text-ink">{l.employeeCode}</p>
            </div>
          </div>
        )}
        <div className="space-y-3">
          {android && (
            <Button asChild size="lg" className="w-full">
              <a href={openApp(installPage)}>
                <Smartphone /> Open ChefoTrack Field
              </a>
            </Button>
          )}
          <Button asChild size="lg" variant={android ? "outline" : "primary"} className="w-full">
            <a href={installPage} {...(!ON_PLAY_STORE && installPage === INSTALL_URL ? { download: true } : {})}>
              <Download /> {ON_PLAY_STORE ? "Get it on Google Play" : "Get the app"}
            </a>
          </Button>
        </div>
        <p className="mt-5 text-sm text-muted">
          Sign in with the company code and employee ID above{l?.email ? <>, or with <b className="text-ink">{l.email}</b></> : null}, and the password you just chose.
        </p>
        <p className="mt-4 text-xs text-muted">This web portal is for owners, admins and supervisors — employees use the app.</p>
      </>
    );
  }
  if (done) {
    return (
      <>
        <div className="mb-5 flex size-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="size-6" />
        </div>
        <AuthHeading title="Your account is ready" description="Sign in to the ChefoTrack Owner portal with your e-mail and the password you just set." />
        <Button asChild size="lg" className="w-full">
          <Link href="/login">Sign in</Link>
        </Button>
      </>
    );
  }

  const first = info?.name?.trim().split(/\s+/)[0];
  const isEmployee = info?.role === "employee";
  return (
    <>
      <AuthHeading
        title={first ? `Welcome, ${first}` : "Set your password"}
        description={
          info?.companyName
            ? `${info.companyName} uses ChefoTrack${isEmployee ? " for attendance" : ""}. Choose a password to finish. ${passwordRule}`
            : `Choose a password to finish setting up ChefoTrack. ${passwordRule}`
        }
      />
      {android && isEmployee && (
        <div className="mb-5 rounded-xl border border-brand-100 bg-brand-50/60 p-4">
          <p className="mb-3 text-sm text-ink">Easiest on your phone: open this link in the ChefoTrack Field app. You are signed in as soon as you choose a password.</p>
          <Button asChild size="lg" className="w-full">
            <a href={openInviteInApp(window.location.host, token, installPage)}>
              <Smartphone /> Open in the app
            </a>
          </Button>
          <p className="mt-2 text-xs text-muted">No app yet? This button takes you to {ON_PLAY_STORE ? "Google Play" : "the download page"} first.</p>
        </div>
      )}
      {error && (
        <div className="mb-4">
          <FormAlert>{error}</FormAlert>
        </div>
      )}
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="Password" htmlFor="password" error={form.formState.errors.password?.message}>
          <PasswordInput id="password" autoComplete="new-password" autoFocus={!android} aria-invalid={!!form.formState.errors.password} {...form.register("password")} />
        </Field>
        <Field label="Confirm password" htmlFor="confirmPassword" error={form.formState.errors.confirmPassword?.message}>
          <PasswordInput id="confirmPassword" autoComplete="new-password" aria-invalid={!!form.formState.errors.confirmPassword} {...form.register("confirmPassword")} />
        </Field>
        <Button type="submit" size="lg" variant={android && isEmployee ? "outline" : "primary"} className="w-full" loading={form.formState.isSubmitting}>
          {android && isEmployee ? "Set password here instead" : "Set password"}
        </Button>
      </form>
    </>
  );
}

export default function ActivatePage() {
  return (
    <Suspense>
      <Activate />
    </Suspense>
  );
}
