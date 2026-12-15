"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2 } from "lucide-react";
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

function ResetForm() {
  const token = useSearchParams().get("token") ?? "";
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { password: "", confirmPassword: "" } });
  const onSubmit = form.handleSubmit(async (v) => {
    setError(null);
    try {
      await request("/auth/reset-password", { method: "POST", body: { token, ...v }, noRefresh: true });
      setDone(true);
    } catch (e) {
      if (!applyServerErrors(e, form.setError, ["password", "confirmPassword"])) setError(errorMessage(e));
    }
  });

  if (!token) {
    return (
      <>
        <AuthHeading title="Link incomplete" description="This reset link is missing its token. Open the link from your e-mail again, or ask for a new one." />
        <Link href="/forgot-password" className="text-sm font-medium text-brand-600 hover:underline">
          Request a new link
        </Link>
      </>
    );
  }
  if (done) {
    return (
      <>
        <div className="mb-5 flex size-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="size-6" />
        </div>
        <AuthHeading title="Password changed" description="Every device that was signed in has been signed out. Sign in with your new password." />
        <Button asChild size="lg" className="w-full">
          <Link href="/login">Sign in</Link>
        </Button>
      </>
    );
  }
  return (
    <>
      <AuthHeading title="Choose a new password" description={passwordRule} />
      {error && (
        <div className="mb-4">
          <FormAlert>
            {error}{" "}
            <Link href="/forgot-password" className="font-medium underline">
              Request a new link
            </Link>
          </FormAlert>
        </div>
      )}
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="New password" htmlFor="password" error={form.formState.errors.password?.message}>
          <PasswordInput id="password" autoComplete="new-password" autoFocus aria-invalid={!!form.formState.errors.password} {...form.register("password")} />
        </Field>
        <Field label="Confirm password" htmlFor="confirmPassword" error={form.formState.errors.confirmPassword?.message}>
          <PasswordInput id="confirmPassword" autoComplete="new-password" aria-invalid={!!form.formState.errors.confirmPassword} {...form.register("confirmPassword")} />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={form.formState.isSubmitting}>
          Save new password
        </Button>
      </form>
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetForm />
    </Suspense>
  );
}
