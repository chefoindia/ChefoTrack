"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2, Smartphone } from "lucide-react";
import { errorMessage, request } from "@/lib/api";
import { applyServerErrors } from "@/lib/queries";
import { passwordSchema } from "@/lib/validation";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/input";
import { AuthHeading, FormAlert, PasswordInput, passwordRule } from "@/components/auth-ui";

const schema = z
  .object({ password: passwordSchema, confirmPassword: z.string() })
  .refine((d) => d.password === d.confirmPassword, { message: "Passwords do not match", path: ["confirmPassword"] });
type Values = z.infer<typeof schema>;

function Activate() {
  const token = useSearchParams().get("token") ?? "";
  const [role, setRole] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { password: "", confirmPassword: "" } });
  const onSubmit = form.handleSubmit(async (v) => {
    setError(null);
    try {
      const r = await request<{ ok: boolean; role: string }>("/employees/activate", { method: "POST", body: { token, ...v }, noRefresh: true });
      setRole(r.role);
    } catch (e) {
      if (!applyServerErrors(e, form.setError, ["password", "confirmPassword"])) setError(errorMessage(e));
    }
  });

  if (!token) {
    return <AuthHeading title="Invitation link incomplete" description="Open the invitation link you received again, or ask your company administrator to resend it." />;
  }
  if (role === "employee") {
    return (
      <>
        <div className="mb-5 flex size-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <Smartphone className="size-6" />
        </div>
        <AuthHeading title="Your account is ready" description="One more step — sign in on your phone." />
        <ol className="space-y-3 rounded-xl border border-line bg-white p-5 text-sm text-ink">
          <li className="flex gap-3">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-500 text-xs font-semibold text-white">1</span>
            Install <b>ChefoTrack Field</b> on your Android phone (your administrator will share the app).
          </li>
          <li className="flex gap-3">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-500 text-xs font-semibold text-white">2</span>
            Sign in with your <b>company code</b> and <b>employee ID</b> (both are in your invitation), or with your e-mail, and the password you just set.
          </li>
          <li className="flex gap-3">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-500 text-xs font-semibold text-white">3</span>
            Read the location notice in the app. Location is recorded only between your check-in and check-out.
          </li>
        </ol>
        <p className="mt-6 text-xs text-muted">This web portal is for owners, admins and supervisors — employees use the app.</p>
      </>
    );
  }
  if (role) {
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
  return (
    <>
      <AuthHeading title="Activate your account" description={`Choose a password to finish setting up ChefoTrack. ${passwordRule}`} />
      {error && (
        <div className="mb-4">
          <FormAlert>{error}</FormAlert>
        </div>
      )}
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="Password" htmlFor="password" error={form.formState.errors.password?.message}>
          <PasswordInput id="password" autoComplete="new-password" autoFocus aria-invalid={!!form.formState.errors.password} {...form.register("password")} />
        </Field>
        <Field label="Confirm password" htmlFor="confirmPassword" error={form.formState.errors.confirmPassword?.message}>
          <PasswordInput id="confirmPassword" autoComplete="new-password" aria-invalid={!!form.formState.errors.confirmPassword} {...form.register("confirmPassword")} />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={form.formState.isSubmitting}>
          Activate account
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
