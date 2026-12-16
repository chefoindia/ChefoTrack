"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, CheckCircle2, KeyRound, MailCheck, RotateCw } from "lucide-react";
import { errorMessage, request } from "@/lib/api";
import { applyServerErrors } from "@/lib/queries";
import { passwordSchema } from "@/lib/validation";
import type { OtpRequestResponse, OtpVerifyResponse } from "@/lib/types";
import { useCountdown } from "@/hooks/use-countdown";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { AuthHeading, FormAlert, PasswordInput, passwordRule } from "@/components/auth-ui";
import { DevCodeNote, OtpInput, otpErrorMessage, otpIsDead } from "@/components/otp-input";

/* One flow for "forgot password" and for first-time activation of an invited account:
   e-mail → 4-digit code → new password. See documentation/AUTH_OTP_AND_SOPS.md. */

const emailSchema = z.object({ email: z.string().trim().email("Enter a valid e-mail address") });
const pwSchema = z
  .object({ password: passwordSchema, confirmPassword: z.string() })
  .refine((d) => d.password === d.confirmPassword, { message: "Passwords do not match", path: ["confirmPassword"] });
type PwValues = z.infer<typeof pwSchema>;

type Step = "email" | "code" | "password" | "done";

function Flow() {
  const first = useSearchParams().get("first") === "1";
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [devCode, setDevCode] = useState<string | undefined>();
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [resetToken, setResetToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const cd = useCountdown();

  const emailForm = useForm<{ email: string }>({ resolver: zodResolver(emailSchema), defaultValues: { email: "" } });
  const pwForm = useForm<PwValues>({ resolver: zodResolver(pwSchema), defaultValues: { password: "", confirmPassword: "" } });

  const sendCode = async (to: string) => {
    const r = await request<OtpRequestResponse>("/auth/otp/request", { method: "POST", body: { email: to }, noRefresh: true });
    setDevCode(r.devCode);
    cd.start(r.resendAfterSeconds ?? 60);
    return r;
  };

  const onEmail = emailForm.handleSubmit(async (v) => {
    setError(null);
    try {
      await sendCode(v.email);
      setEmail(v.email);
      setCode("");
      setCodeError(null);
      setExpired(false);
      setStep("code");
    } catch (e) {
      setError(errorMessage(e));
    }
  });

  const resend = async () => {
    setResending(true);
    setCodeError(null);
    try {
      await sendCode(email);
      setCode("");
      setExpired(false);
    } catch (e) {
      setCodeError(errorMessage(e));
    } finally {
      setResending(false);
    }
  };

  const verify = async (c: string) => {
    if (c.length !== 4 || verifying) return;
    setVerifying(true);
    setCodeError(null);
    try {
      const r = await request<OtpVerifyResponse>("/auth/otp/verify", { method: "POST", body: { email, code: c }, noRefresh: true });
      setResetToken(r.resetToken);
      setStep("password");
    } catch (e) {
      setCodeError(otpErrorMessage(e));
      const dead = otpIsDead(e);
      setExpired(dead);
      setCode("");
    } finally {
      setVerifying(false);
    }
  };

  const onPassword = pwForm.handleSubmit(async (v) => {
    setError(null);
    try {
      await request("/auth/reset-password", { method: "POST", body: { token: resetToken, ...v }, noRefresh: true });
      setStep("done");
    } catch (e) {
      if (applyServerErrors(e, pwForm.setError, ["password", "confirmPassword"])) return;
      setError(errorMessage(e));
    }
  });

  if (step === "done") {
    return (
      <>
        <div className="mb-5 flex size-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="size-6" />
        </div>
        <AuthHeading
          title={first ? "Your password is set" : "Password changed"}
          description={
            first
              ? "Your account is ready. Sign in with your e-mail and the password you just chose."
              : "Every device that was signed in has been signed out. Sign in with your new password."
          }
        />
        <Button asChild size="lg" className="w-full">
          <Link href="/login">Sign in</Link>
        </Button>
      </>
    );
  }

  if (step === "password") {
    return (
      <>
        <div className="mb-5 flex size-12 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
          <KeyRound className="size-6" />
        </div>
        <AuthHeading title={first ? "Choose your password" : "Choose a new password"} description={<>For <b className="text-ink">{email}</b>. {passwordRule}</>} />
        {error && (
          <div className="mb-4">
            <FormAlert>
              {error}{" "}
              <button type="button" className="font-medium underline" onClick={() => (setError(null), setStep("email"))}>
                Start again
              </button>
            </FormAlert>
          </div>
        )}
        <form onSubmit={onPassword} className="space-y-4" noValidate>
          <Field label="New password" htmlFor="password" error={pwForm.formState.errors.password?.message} hint={passwordRule}>
            <PasswordInput id="password" autoComplete="new-password" autoFocus aria-invalid={!!pwForm.formState.errors.password} {...pwForm.register("password")} />
          </Field>
          <Field label="Confirm password" htmlFor="confirmPassword" error={pwForm.formState.errors.confirmPassword?.message}>
            <PasswordInput id="confirmPassword" autoComplete="new-password" aria-invalid={!!pwForm.formState.errors.confirmPassword} {...pwForm.register("confirmPassword")} />
          </Field>
          <Button type="submit" size="lg" className="w-full" loading={pwForm.formState.isSubmitting}>
            {first ? "Set password" : "Save new password"}
          </Button>
        </form>
      </>
    );
  }

  if (step === "code") {
    return (
      <>
        <div className="mb-5 flex size-12 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
          <MailCheck className="size-6" />
        </div>
        <AuthHeading
          title="Enter the 4-digit code"
          description={
            <>
              If <b className="text-ink">{email}</b> has a ChefoTrack account, we sent it a code. It is valid for 10 minutes.
            </>
          }
        />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void verify(code);
          }}
          noValidate
        >
          <OtpInput
            id="otp"
            value={code}
            onChange={(v) => {
              setCode(v);
              if (codeError && !expired) setCodeError(null);
            }}
            onComplete={(v) => void verify(v)}
            disabled={verifying || expired}
            invalid={!!codeError}
            autoFocus
          />
          <DevCodeNote code={devCode} />
          {codeError && (
            <div className="mt-4">
              <FormAlert tone={expired ? "warning" : "danger"}>{codeError}</FormAlert>
            </div>
          )}
          <Button type="submit" size="lg" className="mt-5 w-full" loading={verifying} disabled={code.length !== 4 || expired}>
            Continue
          </Button>
        </form>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm">
          <button
            type="button"
            className="inline-flex items-center gap-1.5 text-muted hover:text-ink"
            onClick={() => {
              setStep("email");
              setCodeError(null);
            }}
          >
            <ArrowLeft className="size-4" /> Change e-mail
          </button>
          <Button variant={expired ? "secondary" : "ghost"} size="sm" onClick={resend} disabled={cd.running} loading={resending}>
            <RotateCw /> {cd.running ? `Resend code in ${cd.left}s` : "Resend code"}
          </Button>
        </div>
        <p className="mt-6 text-xs text-muted">Didn&apos;t get it? Check spam, or make sure this is the e-mail your company has on file.</p>
      </>
    );
  }

  return (
    <>
      <AuthHeading
        title={first ? "Set your password" : "Reset your password"}
        description={
          first
            ? "Invited to ChefoTrack? Enter the e-mail your company used. We'll send a 4-digit code so you can choose your password."
            : "Enter the e-mail you sign in with. We'll send a 4-digit code to choose a new password."
        }
      />
      {error && (
        <div className="mb-4">
          <FormAlert>{error}</FormAlert>
        </div>
      )}
      <form onSubmit={onEmail} className="space-y-4" noValidate>
        <Field label="E-mail" htmlFor="email" error={emailForm.formState.errors.email?.message}>
          <Input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoFocus
            aria-invalid={!!emailForm.formState.errors.email}
            {...emailForm.register("email")}
          />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={emailForm.formState.isSubmitting}>
          Send code
        </Button>
      </form>
      <div className="mt-6 rounded-xl border border-line bg-surface/60 px-4 py-3 text-sm text-muted">
        {first ? (
          <>
            Already have a password?{" "}
            <Link href="/forgot-password" className="font-medium text-brand-600 hover:underline">
              Reset it instead
            </Link>
          </>
        ) : (
          <>
            <b className="text-ink">First time? Set your password</b> — if you were invited to ChefoTrack, this same code sets up your account.
          </>
        )}
      </div>
      <p className="mt-8 text-center text-sm text-muted">
        {first ? "Already set up?" : "Remembered it?"}{" "}
        <Link href="/login" className="font-medium text-brand-600 hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense>
      <Flow />
    </Suspense>
  );
}
