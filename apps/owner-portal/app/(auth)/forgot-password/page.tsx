"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { MailCheck } from "lucide-react";
import { errorMessage, request } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { AuthHeading, FormAlert } from "@/components/auth-ui";

const schema = z.object({ email: z.string().trim().email("Enter a valid e-mail address") });

export default function ForgotPasswordPage() {
  const [done, setDone] = useState<{ message: string; devLink?: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<{ email: string }>({ resolver: zodResolver(schema), defaultValues: { email: "" } });
  const onSubmit = form.handleSubmit(async (v) => {
    setError(null);
    try {
      setDone(await request<{ message: string; devLink?: string }>("/auth/forgot-password", { method: "POST", body: v, noRefresh: true }));
    } catch (e) {
      setError(errorMessage(e));
    }
  });

  if (done) {
    return (
      <>
        <div className="mb-5 flex size-12 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
          <MailCheck className="size-6" />
        </div>
        <AuthHeading title="Check your e-mail" description={done.message} />
        {done.devLink && (
          <FormAlert tone="info">
            Development mode — e-mail is not sent. Use this link:{" "}
            <a href={done.devLink} className="break-all font-medium underline">
              {done.devLink}
            </a>
          </FormAlert>
        )}
        <p className="mt-8 text-sm">
          <Link href="/login" className="font-medium text-brand-600 hover:underline">
            Back to sign in
          </Link>
        </p>
      </>
    );
  }
  return (
    <>
      <AuthHeading title="Reset your password" description="Enter the e-mail you sign in with. We'll send a link to choose a new password." />
      {error && (
        <div className="mb-4">
          <FormAlert>{error}</FormAlert>
        </div>
      )}
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="E-mail" htmlFor="email" error={form.formState.errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" autoFocus aria-invalid={!!form.formState.errors.email} {...form.register("email")} />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={form.formState.isSubmitting}>
          Send reset link
        </Button>
      </form>
      <p className="mt-8 text-center text-sm text-muted">
        Remembered it?{" "}
        <Link href="/login" className="font-medium text-brand-600 hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}
