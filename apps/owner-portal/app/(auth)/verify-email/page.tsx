"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";
import { errorMessage, request } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/states";
import { AuthHeading } from "@/components/auth-ui";

/* The token is single-use, so the request is shared per token: React Strict Mode runs effects twice
   in development and a second POST would report "expired" after the first one succeeded. */
const inflight = new Map<string, Promise<unknown>>();

function Verify() {
  const token = useSearchParams().get("token") ?? "";
  const { status, reloadMe } = useAuth();
  const [state, setState] = useState<"working" | "ok" | "error">(token ? "working" : "error");
  const [error, setError] = useState<string>(token ? "" : "This link is missing its token.");

  useEffect(() => {
    if (!token) return;
    let p = inflight.get(token);
    if (!p) {
      p = request("/auth/verify-email", { method: "POST", body: { token }, noRefresh: true });
      inflight.set(token, p);
    }
    p.then(
      () => {
        setState("ok");
        reloadMe();
      },
      (e) => {
        setError(errorMessage(e));
        setState("error");
      },
    );
  }, [token, reloadMe]);

  if (state === "working") {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-sm text-muted">
        <Spinner /> Verifying your e-mail…
      </div>
    );
  }
  if (state === "ok") {
    return (
      <>
        <div className="mb-5 flex size-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="size-6" />
        </div>
        <AuthHeading title="E-mail verified" description="Thanks — your e-mail address is confirmed." />
        <Button asChild size="lg" className="w-full">
          <Link href={status === "authenticated" ? "/dashboard" : "/login"}>{status === "authenticated" ? "Go to dashboard" : "Sign in"}</Link>
        </Button>
      </>
    );
  }
  return (
    <>
      <div className="mb-5 flex size-12 items-center justify-center rounded-xl bg-danger-50 text-danger-500">
        <XCircle className="size-6" />
      </div>
      <AuthHeading title="We couldn't verify this link" description={error} />
      <p className="text-sm text-muted">
        Signed in already? You can send a new verification e-mail from <b>Settings → Account</b>.
      </p>
      <Button asChild variant="outline" size="lg" className="mt-6 w-full">
        <Link href={status === "authenticated" ? "/settings?tab=account" : "/login"}>{status === "authenticated" ? "Open settings" : "Sign in"}</Link>
      </Button>
    </>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <Verify />
    </Suspense>
  );
}
