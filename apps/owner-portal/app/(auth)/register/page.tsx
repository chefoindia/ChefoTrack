"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, ArrowRight, Check, Clock, MailCheck, Phone } from "lucide-react";
import { ApiError, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { HHMM, passwordSchema } from "@/lib/validation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { AuthHeading, FormAlert, PasswordInput, passwordRule } from "@/components/auth-ui";
import { VerifyEmailCode } from "@/components/verify-email-code";

const schema = z.object({
  ownerName: z.string().trim().min(2, "Enter your name").max(80),
  ownerPhone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s-]/g, "").replace(/^(\+91|0)(?=\d{10}$)/, ""))
    .refine((v) => /^[6-9]\d{9}$/.test(v), "Enter your 10-digit mobile number"),
  ownerEmail: z.string().trim().email("Enter a valid e-mail"),
  companyName: z.string().trim().min(2, "Enter your company or shop name").max(120),
  password: passwordSchema,
  industry: z.string().max(80),
  address: z.string().trim().max(240),
  city: z.string().trim().max(80),
  state: z.string().trim().max(80),
  pin: z.string().trim().refine((v) => v === "" || /^\d{6}$/.test(v), "Enter a 6-digit PIN code, or leave it blank"),
  shiftStart: HHMM,
  shiftEnd: HHMM,
}).refine((d) => d.shiftStart !== d.shiftEnd, { message: "Start and end cannot be the same time", path: ["shiftEnd"] });
type Values = z.infer<typeof schema>;
type FormIn = z.input<typeof schema>;

/** Three short steps. Only the first (and the company name) is required; the rest is filled
    in when known and can always be changed in Settings. Every field here is one the
    sign-up API already stores. */
const STEPS: { title: string; note: string; fields: FieldPath<FormIn>[] }[] = [
  { title: "Your account", note: "You sign in with these.", fields: ["ownerName", "ownerPhone", "ownerEmail", "password"] },
  { title: "Your company", note: "Only the name is needed. The rest helps us set things up for you.", fields: ["companyName", "industry", "address", "city", "state", "pin"] },
  { title: "Working hours", note: "Used to mark staff late. You can add more shifts and holidays later.", fields: ["shiftStart", "shiftEnd"] },
];
const stepOf = (f: FieldPath<FormIn>) => Math.max(0, STEPS.findIndex((s) => s.fields.includes(f)));

/** One tap instead of typing. Stored as the company's industry; can be changed in Settings. */
const WORK = ["Field sales", "Delivery", "Service & repair", "Construction", "Security", "Other"];

const browserTz = () => {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";
    // Some browsers still report the legacy alias.
    return tz === "Asia/Calcutta" ? "Asia/Kolkata" : tz;
  } catch {
    return "Asia/Kolkata";
  }
};

const ampm = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

export default function RegisterPage() {
  const { register: registerCompany } = useAuth();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ devLink?: string; devCode?: string; email: string; code?: string } | null>(null);
  const [verified, setVerified] = useState(false);
  const [step, setStep] = useState(0);
  const form = useForm<FormIn, unknown, Values>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: { ownerName: "", ownerPhone: "", ownerEmail: "", companyName: "", password: "", industry: "", address: "", city: "", state: "", pin: "", shiftStart: "09:30", shiftEnd: "18:30" },
  });
  const { register, formState: { errors, isSubmitting } } = form;
  const industry = form.watch("industry");
  const [start, end] = form.watch(["shiftStart", "shiftEnd"]);

  const last = step === STEPS.length - 1;
  const next = async () => {
    setError(null);
    if (await form.trigger(STEPS[step].fields, { shouldFocus: true })) setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const submit = form.handleSubmit(
    async (v) => {
      setError(null);
      try {
        const r = await registerCompany({ ...v, timezone: browserTz() });
        setDone({ devLink: r.devVerificationLink, devCode: r.devVerificationCode, email: v.ownerEmail, code: r.me.company?.code });
      } catch (e) {
        if (e instanceof ApiError) {
          // Company e-mail and phone default to the owner's, so their errors belong to those boxes.
          const map: Record<string, FieldPath<FormIn>> = { companyEmail: "ownerEmail", companyPhone: "ownerPhone", ownerEmail: "ownerEmail", ownerPhone: "ownerPhone", ownerName: "ownerName", companyName: "companyName", password: "password", address: "address", city: "city", state: "state", pin: "pin", shiftStart: "shiftStart", shiftEnd: "shiftEnd" };
          const conflicts: Record<string, FieldPath<FormIn>> = { COMPANY_EXISTS: "ownerEmail", EMAIL_IN_USE: "ownerEmail", PHONE_IN_USE: "ownerPhone" };
          // Show each problem on its own box and go back to the first step that has one.
          const bad: FieldPath<FormIn>[] = [];
          for (const i of e.fieldIssues) {
            const f = map[i.path];
            if (!f) continue;
            form.setError(f, { type: "server", message: i.message });
            bad.push(f);
          }
          if (conflicts[e.code]) {
            form.setError(conflicts[e.code], { type: "server", message: e.message });
            bad.push(conflicts[e.code]);
          }
          if (bad.length) {
            setStep(Math.min(...bad.map(stepOf)));
            return;
          }
        }
        setError(errorMessage(e));
      }
    },
    (errs) => {
      const bad = Object.keys(errs) as FieldPath<FormIn>[];
      if (bad.length) setStep(Math.min(...bad.map(stepOf)));
    },
  );
  // Enter moves to the next step; only the last step creates the account.
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    if (last) return submit(e);
    e.preventDefault();
    void next();
  };

  if (done) {
    return (
      <>
        <div className="mb-5 flex size-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <MailCheck className="size-6" />
        </div>
        <AuthHeading title="Your company is registered" description={`Your 14-day trial has started. We sent a 4-digit code (and a link) to ${done.email} to verify it.`} />
        {done.code && (
          <div className="mb-4 rounded-xl border border-line bg-white p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">Company code</p>
            <p className="mt-1 font-mono text-2xl font-semibold tracking-widest text-brand-700">{done.code}</p>
            <p className="mt-1 text-xs text-muted">Employees type this with their employee ID when they sign in to ChefoTrack Field.</p>
          </div>
        )}
        <div className="mb-5 rounded-xl border border-line bg-white p-4">
          <p className="mb-3 text-sm font-semibold text-ink">{verified ? "E-mail verified" : "Verify your e-mail now"}</p>
          <VerifyEmailCode email={done.email} initialDevCode={done.devCode} initialCooldown={60} onVerified={() => setVerified(true)} />
        </div>
        {done.devLink && !verified && (
          <p className="mb-5 text-xs text-muted">
            Development mode — e-mail is not sent. Or verify with this link:{" "}
            <a href={done.devLink} className="break-all font-medium underline">
              open verification link
            </a>
          </p>
        )}
        <Button size="lg" className="w-full" onClick={() => router.push("/onboarding/modules")}>
          {verified ? "Go to dashboard" : "Skip for now — go to dashboard"} <ArrowRight />
        </Button>
      </>
    );
  }

  return (
    <>
      <AuthHeading title="Start your free trial" description="14 days free. No card needed. Takes about a minute." />
      {error && (
        <div className="mb-4">
          <FormAlert>{error}</FormAlert>
        </div>
      )}
      <ol className="mb-5 flex gap-2" aria-label="Sign-up steps">
        {STEPS.map((st, i) => (
          <li key={st.title} className="flex-1" aria-current={i === step ? "step" : undefined}>
            <span className={cn("block h-1.5 rounded-full transition-colors", i <= step ? "bg-brand-500" : "bg-line")} />
            <span className={cn("mt-1.5 block text-xs font-medium", i === step ? "text-ink" : "text-muted")}>
              {i + 1}. {st.title}
            </span>
          </li>
        ))}
      </ol>
      <p className="mb-4 text-sm text-muted">{STEPS[step].note}</p>

      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {step === 0 && (
          <>
            <Field label="Your name" htmlFor="ownerName" required error={errors.ownerName?.message}>
              <Input id="ownerName" autoFocus autoComplete="name" placeholder="e.g. Suresh Das" aria-invalid={!!errors.ownerName} {...register("ownerName")} />
            </Field>
            <Field label="Mobile number" htmlFor="ownerPhone" required error={errors.ownerPhone?.message}>
              <div className="flex">
                <span className="inline-flex items-center rounded-l-lg border border-r-0 border-line bg-surface px-3 text-sm font-medium text-muted">+91</span>
                <Input id="ownerPhone" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={14} placeholder="98765 43210" className="rounded-l-none" aria-invalid={!!errors.ownerPhone} {...register("ownerPhone")} />
              </div>
            </Field>
            <Field label="E-mail" htmlFor="ownerEmail" required error={errors.ownerEmail?.message} hint="You sign in with this. We send a 4-digit code here to confirm it.">
              <Input id="ownerEmail" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" aria-invalid={!!errors.ownerEmail} {...register("ownerEmail")} />
            </Field>
            <Field label="Make a password" htmlFor="password" required error={errors.password?.message} hint={passwordRule}>
              <PasswordInput id="password" autoComplete="new-password" aria-invalid={!!errors.password} {...register("password")} />
            </Field>
          </>
        )}

        {step === 1 && (
          <>
            <Field label="Company or shop name" htmlFor="companyName" required error={errors.companyName?.message}>
              <Input id="companyName" autoFocus autoComplete="organization" aria-invalid={!!errors.companyName} {...register("companyName")} />
            </Field>

            <fieldset>
              <legend className="text-sm font-medium text-ink">
                What work does your team do? <span className="font-normal text-muted">(optional)</span>
              </legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {WORK.map((w) => {
                  const on = industry === w;
                  return (
                    <button
                      key={w}
                      type="button"
                      aria-pressed={on}
                      onClick={() => form.setValue("industry", on ? "" : w)}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                        on ? "border-brand-500 bg-brand-50 text-brand-700" : "border-line bg-white text-ink hover:border-brand-300",
                      )}
                    >
                      {on && <Check className="size-3.5" />}
                      {w}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="space-y-3">
              <legend className="text-sm font-medium text-ink">
                Office address <span className="font-normal text-muted">(optional)</span>
              </legend>
              <Field htmlFor="address" error={errors.address?.message}>
                <Input id="address" autoComplete="street-address" placeholder="Building, street, area" aria-label="Address" aria-invalid={!!errors.address} {...register("address")} />
              </Field>
              <div className="grid grid-cols-3 gap-3">
                <Field htmlFor="city" error={errors.city?.message}>
                  <Input id="city" autoComplete="address-level2" placeholder="City" aria-label="City" aria-invalid={!!errors.city} {...register("city")} />
                </Field>
                <Field htmlFor="state" error={errors.state?.message}>
                  <Input id="state" autoComplete="address-level1" placeholder="State" aria-label="State" aria-invalid={!!errors.state} {...register("state")} />
                </Field>
                <Field htmlFor="pin" error={errors.pin?.message}>
                  <Input id="pin" inputMode="numeric" autoComplete="postal-code" maxLength={6} placeholder="PIN" aria-label="PIN code" aria-invalid={!!errors.pin} {...register("pin")} />
                </Field>
              </div>
            </fieldset>
          </>
        )}

        {step === 2 && (
          <div className="rounded-xl border border-line bg-white px-4 py-3">
            <p className="flex items-center gap-2 text-sm text-ink">
              <Clock className="size-4 text-brand-600" />
              <span>
                Office hours: <b>{ampm(start)} – {ampm(end)}</b>
              </span>
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Field label="Starts" htmlFor="shiftStart" error={errors.shiftStart?.message}>
                <Input id="shiftStart" type="time" aria-invalid={!!errors.shiftStart} {...register("shiftStart")} />
              </Field>
              <Field label="Ends" htmlFor="shiftEnd" error={errors.shiftEnd?.message}>
                <Input id="shiftEnd" type="time" aria-invalid={!!errors.shiftEnd} {...register("shiftEnd")} />
              </Field>
            </div>
            <p className="mt-2 text-xs text-muted">Most offices keep 9:30 AM – 6:30 PM. Leave it as it is if that fits.</p>
          </div>
        )}

        <div className="flex gap-3 pt-1">
          {step > 0 && (
            <Button type="button" variant="outline" size="lg" onClick={() => { setError(null); setStep((s) => s - 1); }}>
              <ArrowLeft /> Back
            </Button>
          )}
          {last ? (
            <Button type="submit" size="lg" className="flex-1" loading={isSubmitting}>
              Create my free account <ArrowRight />
            </Button>
          ) : (
            <Button type="submit" size="lg" className="flex-1">
              Continue <ArrowRight />
            </Button>
          )}
        </div>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        Need help?{" "}
        <a href="tel:+919938179834" className="inline-flex items-center gap-1 font-medium text-brand-600 hover:underline">
          <Phone className="size-3.5" /> Call 99381 79834
        </a>{" "}
        or{" "}
        <a href="mailto:chefoindia25@gmail.com" className="font-medium text-brand-600 hover:underline">
          chefoindia25@gmail.com
        </a>{" "}
        — we will set it up with you.
      </p>
      <p className="mt-3 text-center text-sm text-muted">
        Already registered?{" "}
        <Link href="/login" className="font-medium text-brand-600 hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}
