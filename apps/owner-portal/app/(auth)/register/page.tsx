"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, ArrowRight, Building2, Check, Clock, MailCheck, UserRound } from "lucide-react";
import { ApiError, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { TIMEZONES } from "@/lib/format";
import { HHMM, passwordSchema, phoneSchema } from "@/lib/validation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { AuthHeading, FormAlert, PasswordInput, passwordRule } from "@/components/auth-ui";

const schema = z
  .object({
    companyName: z.string().trim().min(2, "Enter your company name").max(120),
    companyEmail: z.string().trim().email("Enter a valid company e-mail"),
    companyPhone: phoneSchema,
    industry: z.string().trim().max(80),
    address: z.string().trim().max(240),
    city: z.string().trim().max(80),
    state: z.string().trim().max(80),
    pin: z.string().trim().max(12),
    ownerName: z.string().trim().min(2, "Enter your name").max(80),
    ownerEmail: z.string().trim().email("Enter a valid e-mail"),
    ownerPhone: phoneSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
    timezone: z.string().min(1),
    shiftStart: HHMM,
    shiftEnd: HHMM,
  })
  .refine((d) => d.password === d.confirmPassword, { message: "Passwords do not match", path: ["confirmPassword"] })
  .refine((d) => d.shiftStart !== d.shiftEnd, { message: "A shift cannot start and end at the same time", path: ["shiftEnd"] });
type Values = z.infer<typeof schema>;

const STEPS: { title: string; icon: typeof Building2; fields: FieldPath<Values>[] }[] = [
  { title: "Company", icon: Building2, fields: ["companyName", "companyEmail", "companyPhone", "industry", "address", "city", "state", "pin"] },
  { title: "Owner", icon: UserRound, fields: ["ownerName", "ownerEmail", "ownerPhone", "password", "confirmPassword"] },
  { title: "Working hours", icon: Clock, fields: ["timezone", "shiftStart", "shiftEnd"] },
];

const browserTz = () => {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";
    // Some browsers still report the legacy alias.
    return tz === "Asia/Calcutta" ? "Asia/Kolkata" : tz;
  } catch {
    return "Asia/Kolkata";
  }
};

export default function RegisterPage() {
  const { register: registerCompany } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ devLink?: string; email: string; code?: string } | null>(null);
  const tz = browserTz();
  const zones = TIMEZONES.includes(tz) ? TIMEZONES : [tz, ...TIMEZONES];
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: {
      companyName: "", companyEmail: "", companyPhone: "", industry: "", address: "", city: "", state: "", pin: "",
      ownerName: "", ownerEmail: "", ownerPhone: "", password: "", confirmPassword: "",
      timezone: tz, shiftStart: "09:30", shiftEnd: "18:30",
    },
  });
  const { register, formState: { errors, isSubmitting } } = form;

  // When the step changes, the "Continue" button is replaced by "Create company" in the same spot;
  // ignore a submit that arrives right after (a double click on Continue must not register).
  const [stepAt, setStepAt] = useState(0);
  const next = async () => {
    if (await form.trigger(STEPS[step].fields)) {
      setStep((s) => s + 1);
      setStepAt(Date.now());
    }
  };

  const onSubmit = form.handleSubmit(
    async (v) => {
      setError(null);
      try {
        const r = await registerCompany(v);
        setDone({ devLink: r.devVerificationLink, email: v.ownerEmail, code: r.me.company?.code });
      } catch (e) {
        if (e instanceof ApiError) {
          const issues = e.fieldIssues;
          const conflicts: Record<string, FieldPath<Values>> = { COMPANY_EXISTS: "companyEmail", EMAIL_IN_USE: "ownerEmail", PHONE_IN_USE: "ownerPhone" };
          let firstStep = -1;
          for (const i of issues) {
            const f = i.path as FieldPath<Values>;
            form.setError(f, { type: "server", message: i.message });
            const s = STEPS.findIndex((st) => st.fields.includes(f));
            if (s >= 0 && (firstStep < 0 || s < firstStep)) firstStep = s;
          }
          if (conflicts[e.code]) {
            const f = conflicts[e.code];
            form.setError(f, { type: "server", message: e.message });
            firstStep = STEPS.findIndex((st) => st.fields.includes(f));
          }
          if (firstStep >= 0) {
            setStep(firstStep);
            return;
          }
        }
        setError(errorMessage(e));
      }
    },
    (errs) => {
      const s = STEPS.findIndex((st) => st.fields.some((f) => f in errs));
      if (s >= 0) setStep(s);
    },
  );

  if (done) {
    return (
      <>
        <div className="mb-5 flex size-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <MailCheck className="size-6" />
        </div>
        <AuthHeading title="Your company is registered" description={`We sent a verification link to ${done.email}. Your 14-day trial has started.`} />
        {done.code && (
          <div className="mb-4 rounded-xl border border-line bg-white p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">Company code</p>
            <p className="mt-1 font-mono text-2xl font-semibold tracking-widest text-brand-700">{done.code}</p>
            <p className="mt-1 text-xs text-muted">Employees type this with their employee ID when they sign in to ChefoTrack Field.</p>
          </div>
        )}
        {done.devLink && (
          <div className="mb-5">
            <FormAlert tone="info">
              <b>Development mode</b> — e-mail is not sent. Verify with this link:{" "}
              <a href={done.devLink} className="break-all font-medium underline">
                {done.devLink}
              </a>
            </FormAlert>
          </div>
        )}
        <Button size="lg" className="w-full" onClick={() => router.push("/dashboard")}>
          Go to dashboard <ArrowRight />
        </Button>
      </>
    );
  }

  return (
    <>
      <AuthHeading title="Register your company" description="Set up ChefoTrack in a few minutes. No card needed for the trial." />
      <ol className="mb-7 grid grid-cols-3 gap-2" aria-label="Registration steps">
        {STEPS.map((s, i) => (
          <li key={s.title} aria-current={i === step ? "step" : undefined}>
            <div className={cn("h-1 rounded-full", i <= step ? "bg-brand-500" : "bg-line")} />
            <p className={cn("mt-2 flex items-center gap-1.5 text-xs font-medium", i === step ? "text-brand-700" : i < step ? "text-ink" : "text-muted")}>
              {i < step ? <Check className="size-3.5" /> : <s.icon className="size-3.5" />}
              {s.title}
            </p>
          </li>
        ))}
      </ol>
      {error && (
        <div className="mb-4">
          <FormAlert>{error}</FormAlert>
        </div>
      )}
      <form
        onSubmit={(e) => {
          if (step < STEPS.length - 1) {
            e.preventDefault();
            void next();
          } else if (Date.now() - stepAt < 600) e.preventDefault();
          else void onSubmit(e);
        }}
        noValidate
        className="space-y-4"
      >
        {step === 0 && (
          <>
            <Field label="Company name" htmlFor="companyName" required error={errors.companyName?.message}>
              <Input id="companyName" autoFocus autoComplete="organization" aria-invalid={!!errors.companyName} {...register("companyName")} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Company e-mail" htmlFor="companyEmail" required error={errors.companyEmail?.message}>
                <Input id="companyEmail" type="email" autoComplete="email" aria-invalid={!!errors.companyEmail} {...register("companyEmail")} />
              </Field>
              <Field label="Company phone" htmlFor="companyPhone" required error={errors.companyPhone?.message}>
                <Input id="companyPhone" type="tel" autoComplete="tel" placeholder="98xxxxxxxx" aria-invalid={!!errors.companyPhone} {...register("companyPhone")} />
              </Field>
            </div>
            <Field label="Industry" htmlFor="industry" error={errors.industry?.message}>
              <Input id="industry" placeholder="e.g. Field sales, Logistics, Construction" {...register("industry")} />
            </Field>
            <Field label="Address" htmlFor="address" error={errors.address?.message}>
              <Input id="address" autoComplete="street-address" {...register("address")} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="City" htmlFor="city">
                <Input id="city" autoComplete="address-level2" {...register("city")} />
              </Field>
              <Field label="State" htmlFor="state">
                <Input id="state" autoComplete="address-level1" {...register("state")} />
              </Field>
              <Field label="PIN" htmlFor="pin" error={errors.pin?.message}>
                <Input id="pin" inputMode="numeric" autoComplete="postal-code" {...register("pin")} />
              </Field>
            </div>
          </>
        )}
        {step === 1 && (
          <>
            <Field label="Your name" htmlFor="ownerName" required error={errors.ownerName?.message}>
              <Input id="ownerName" autoFocus autoComplete="name" aria-invalid={!!errors.ownerName} {...register("ownerName")} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Your e-mail" htmlFor="ownerEmail" required error={errors.ownerEmail?.message} hint="You sign in with this.">
                <Input id="ownerEmail" type="email" autoComplete="email" aria-invalid={!!errors.ownerEmail} {...register("ownerEmail")} />
              </Field>
              <Field label="Your mobile" htmlFor="ownerPhone" required error={errors.ownerPhone?.message}>
                <Input id="ownerPhone" type="tel" autoComplete="tel" aria-invalid={!!errors.ownerPhone} {...register("ownerPhone")} />
              </Field>
            </div>
            <Field label="Password" htmlFor="password" required error={errors.password?.message} hint={passwordRule}>
              <PasswordInput id="password" autoComplete="new-password" aria-invalid={!!errors.password} {...register("password")} />
            </Field>
            <Field label="Confirm password" htmlFor="confirmPassword" required error={errors.confirmPassword?.message}>
              <PasswordInput id="confirmPassword" autoComplete="new-password" aria-invalid={!!errors.confirmPassword} {...register("confirmPassword")} />
            </Field>
          </>
        )}
        {step === 2 && (
          <>
            <Field label="Time zone" htmlFor="timezone" required error={errors.timezone?.message} hint="Attendance days and times are counted in this zone.">
              <Select id="timezone" {...register("timezone")}>
                {zones.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Shift starts" htmlFor="shiftStart" required error={errors.shiftStart?.message}>
                <Input id="shiftStart" type="time" aria-invalid={!!errors.shiftStart} {...register("shiftStart")} />
              </Field>
              <Field label="Shift ends" htmlFor="shiftEnd" required error={errors.shiftEnd?.message} hint="Earlier than the start = overnight shift.">
                <Input id="shiftEnd" type="time" aria-invalid={!!errors.shiftEnd} {...register("shiftEnd")} />
              </Field>
            </div>
            <p className="rounded-lg bg-brand-50 px-3.5 py-2.5 text-xs text-brand-800">
              This becomes your default “General shift”. You can add more shifts, weekly offs and holidays later in Settings.
            </p>
          </>
        )}
        <div className="flex items-center justify-between gap-3 pt-2">
          {step > 0 ? (
            <Button variant="ghost" onClick={() => setStep((s) => s - 1)}>
              <ArrowLeft /> Back
            </Button>
          ) : (
            <span />
          )}
          {step < STEPS.length - 1 ? (
            <Button key="continue" type="submit">
              Continue <ArrowRight />
            </Button>
          ) : (
            <Button key="submit" type="submit" loading={isSubmitting}>
              Create company
            </Button>
          )}
        </div>
      </form>
      <p className="mt-8 text-center text-sm text-muted">
        Already registered?{" "}
        <Link href="/login" className="font-medium text-brand-600 hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}
