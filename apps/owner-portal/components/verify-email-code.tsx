"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, RotateCw } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { VerifyEmailSendResponse } from "@/lib/types";
import { useCountdown } from "@/hooks/use-countdown";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { FormAlert } from "@/components/auth-ui";
import { DevCodeNote, OtpInput, otpErrorMessage, otpIsDead } from "@/components/otp-input";

/* Verify the signed-in user's e-mail with the 4-digit code (POST /auth/verify-email/send + /code).
   Used inline on the register success screen and inside the app-shell banner's dialog. */
export function VerifyEmailCode({
  email,
  sendOnMount,
  initialDevCode,
  initialCooldown = 0,
  onVerified,
}: {
  email?: string;
  /** Send a fresh code when this mounts (the banner); registration has already sent one. */
  sendOnMount?: boolean;
  initialDevCode?: string;
  /** Seconds before "Resend" is allowed (e.g. 60 right after registration). */
  initialCooldown?: number;
  onVerified?: () => void;
}) {
  const { reloadMe } = useAuth();
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState<string | undefined>(initialDevCode);
  const [error, setError] = useState<string | null>(null);
  const [dead, setDead] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(!sendOnMount);
  const [verifying, setVerifying] = useState(false);
  const [done, setDone] = useState(false);
  const cd = useCountdown();
  const started = useRef(false);

  const send = async () => {
    setSending(true);
    setError(null);
    try {
      const r = await api.post<VerifyEmailSendResponse>("/auth/verify-email/send");
      if (r.alreadyVerified) {
        await reloadMe();
        setDone(true);
        toast.success("Your e-mail is already verified.");
        onVerified?.();
        return;
      }
      setDevCode(r.devCode);
      setCode("");
      setDead(false);
      setSent(true);
      cd.start(r.resendAfterSeconds ?? 60);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    // Strict Mode runs effects twice; the ref keeps it to one e-mail.
    if (started.current) return;
    started.current = true;
    if (sendOnMount) void send();
    else if (initialCooldown > 0) cd.start(initialCooldown);
  }, []);

  const verify = async (c: string) => {
    if (c.length !== 4 || verifying) return;
    setVerifying(true);
    setError(null);
    try {
      await api.post("/auth/verify-email/code", { code: c });
      await reloadMe();
      setDone(true);
      toast.success("E-mail verified");
      onVerified?.();
    } catch (e) {
      setError(otpErrorMessage(e));
      setDead(otpIsDead(e));
      setCode("");
    } finally {
      setVerifying(false);
    }
  };

  if (done) {
    return (
      <div className="flex flex-col items-center gap-2 py-4 text-center">
        <CheckCircle2 className="size-8 text-emerald-600" />
        <p className="text-sm font-medium text-ink">Your e-mail is verified.</p>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void verify(code);
      }}
      noValidate
    >
      <p className="mb-4 text-center text-sm text-muted">
        {sending && !sent ? (
          "Sending a code…"
        ) : (
          <>
            Enter the 4-digit code we sent to {email ? <b className="text-ink">{email}</b> : "your e-mail"}. It is valid for 10 minutes.
          </>
        )}
      </p>
      <OtpInput
        value={code}
        onChange={(v) => {
          setCode(v);
          if (error && !dead) setError(null);
        }}
        onComplete={(v) => void verify(v)}
        disabled={verifying || dead || (!sent && sending)}
        invalid={!!error}
        autoFocus
        label="E-mail verification code"
      />
      <DevCodeNote code={devCode} />
      {error && (
        <div className="mt-4">
          <FormAlert tone={dead ? "warning" : "danger"}>{error}</FormAlert>
        </div>
      )}
      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Button variant={dead ? "secondary" : "ghost"} size="sm" onClick={send} disabled={cd.running} loading={sending && sent}>
          <RotateCw /> {cd.running ? `Resend code in ${cd.left}s` : sent ? "Resend code" : "Send code"}
        </Button>
        <Button type="submit" loading={verifying} disabled={code.length !== 4 || dead}>
          Verify e-mail
        </Button>
      </div>
    </form>
  );
}

export function VerifyEmailDialog({ open, onOpenChange, email }: { open: boolean; onOpenChange: (o: boolean) => void; email?: string }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} size="sm" title="Verify your e-mail" description="This keeps your account secure and lets us reach you about it.">
      {open && <VerifyEmailCode email={email} sendOnMount onVerified={() => setTimeout(() => onOpenChange(false), 900)} />}
    </Dialog>
  );
}
