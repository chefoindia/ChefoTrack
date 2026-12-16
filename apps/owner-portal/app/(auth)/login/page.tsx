"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Smartphone } from "lucide-react";
import { ApiError, errorMessage } from "@/lib/api";
import { homeFor, useAuth } from "@/lib/auth";
import { safeNext } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { AuthHeading, FormAlert, PasswordInput } from "@/components/auth-ui";
import { LegalLinks } from "@/components/legal";

const schema = z.object({
  identifier: z.string().trim().min(1, "Enter your e-mail or mobile number"),
  password: z.string().min(1, "Enter your password"),
});
type Values = z.infer<typeof schema>;

function targetFor(role: string, next: string | null) {
  const home = homeFor(role as never);
  if (!next) return home;
  // Super admins live under /admin; company staff never do.
  if (role === "super_admin" ? next.startsWith("/admin") : !next.startsWith("/admin")) return next;
  return home;
}

function LoginForm() {
  const { login, status, me } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [error, setError] = useState<ApiError | Error | null>(null);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { identifier: "", password: "" } });

  useEffect(() => {
    if (status === "authenticated" && me) router.replace(targetFor(me.user.role, next));
  }, [status, me, next, router]);

  const onSubmit = form.handleSubmit(async (v) => {
    setError(null);
    try {
      const m = await login(v.identifier, v.password);
      router.replace(targetFor(m.user.role, next));
    } catch (e) {
      setError(e as Error);
    }
  });

  const code = error instanceof ApiError ? error.code : null;
  return (
    <>
      <AuthHeading title="Sign in to ChefoTrack" description="For company owners, administrators and supervisors." />
      {params.get("reason") === "expired" && !error && (
        <div className="mb-4">
          <FormAlert tone="info">Your session ended. Sign in again to continue.</FormAlert>
        </div>
      )}
      {error && (
        <div className="mb-4">
          {code === "USE_FIELD_APP" ? (
            <FormAlert tone="warning">
              <span className="flex gap-2.5">
                <Smartphone className="mt-0.5 size-4 shrink-0" />
                <span>
                  <b>Employees sign in with the ChefoTrack Field app.</b> Install it on your Android phone and sign in with your company code and
                  employee ID (or your e-mail). This portal is for owners, admins and supervisors.
                </span>
              </span>
            </FormAlert>
          ) : (
            <FormAlert>{errorMessage(error)}</FormAlert>
          )}
        </div>
      )}
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="E-mail or mobile number" htmlFor="identifier" error={form.formState.errors.identifier?.message}>
          <Input
            id="identifier"
            autoComplete="username"
            autoFocus
            placeholder="you@company.com"
            aria-invalid={!!form.formState.errors.identifier}
            {...form.register("identifier")}
          />
        </Field>
        <Field label="Password" htmlFor="password" error={form.formState.errors.password?.message}>
          <PasswordInput id="password" autoComplete="current-password" aria-invalid={!!form.formState.errors.password} {...form.register("password")} />
        </Field>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link href="/forgot-password?first=1" className="text-sm font-medium text-brand-600 hover:underline">
            First time? Set your password
          </Link>
          <Link href="/forgot-password" className="text-sm font-medium text-brand-600 hover:underline">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" size="lg" className="w-full" loading={form.formState.isSubmitting}>
          Sign in
        </Button>
      </form>
      <p className="mt-8 text-center text-sm text-muted">
        New to ChefoTrack?{" "}
        <Link href="/register" className="font-medium text-brand-600 hover:underline">
          Register your company
        </Link>
      </p>
      <LegalLinks className="mt-6 flex flex-wrap justify-center gap-4 text-xs text-muted" />
    </>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
