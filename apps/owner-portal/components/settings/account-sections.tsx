"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, LifeBuoy, LogOut, Monitor, Smartphone, TriangleAlert } from "lucide-react";
import { api, downloadFile, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { applyServerErrors, useApiMutation } from "@/lib/queries";
import { passwordSchema } from "@/lib/validation";
import type { SessionRow, SupportRequest } from "@/lib/types";
import { titleCase } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";
import { toast } from "@/components/ui/toast";
import { FormAlert, PasswordInput } from "@/components/auth-ui";
import { Section } from "./common";

/* ---------------- change password + sessions ---------------- */
const pwSchema = z
  .object({ currentPassword: z.string().min(1, "Enter your current password"), newPassword: passwordSchema, confirm: z.string() })
  .refine((d) => d.newPassword === d.confirm, { message: "Passwords don't match", path: ["confirm"] })
  .refine((d) => d.newPassword !== d.currentPassword, { message: "Choose a password different from the current one", path: ["newPassword"] });
type PwValues = z.infer<typeof pwSchema>;

export function AccountSecurity() {
  const { me } = useAuth();
  const form = useForm<PwValues>({ resolver: zodResolver(pwSchema), defaultValues: { currentPassword: "", newPassword: "", confirm: "" } });
  const [error, setError] = useState<string | null>(null);
  const change = useApiMutation((v: PwValues) => api.post("/auth/change-password", { currentPassword: v.currentPassword, newPassword: v.newPassword }), {
    success: "Password changed",
    invalidate: [["sessions"]],
    onSuccess: () => form.reset(),
    onError: (e) => {
      if ((e as { code?: string }).code === "BAD_PASSWORD") form.setError("currentPassword", { message: "Current password is incorrect" });
      else if (!applyServerErrors(e, form.setError, ["currentPassword", "newPassword"])) setError(errorMessage(e));
    },
    toastErrors: false,
  });
  const { errors } = form.formState;
  return (
    <div className="space-y-6">
      <Section title="Your account" description={`${me?.user.name} · ${me?.user.email} · ${titleCase(me?.user.role ?? "")}`}>
        <form
          onSubmit={form.handleSubmit((v) => {
            setError(null);
            change.mutate(v);
          })}
          noValidate
          className="grid max-w-xl gap-4"
        >
          <p className="text-sm font-medium text-ink">Change password</p>
          {error && <FormAlert>{error}</FormAlert>}
          <Field label="Current password" htmlFor="pw-current" error={errors.currentPassword?.message}>
            <PasswordInput id="pw-current" autoComplete="current-password" aria-invalid={!!errors.currentPassword} {...form.register("currentPassword")} />
          </Field>
          <Field label="New password" htmlFor="pw-new" error={errors.newPassword?.message} hint="At least 8 characters with a letter and a number.">
            <PasswordInput id="pw-new" autoComplete="new-password" aria-invalid={!!errors.newPassword} {...form.register("newPassword")} />
          </Field>
          <Field label="Confirm new password" htmlFor="pw-confirm" error={errors.confirm?.message}>
            <PasswordInput id="pw-confirm" autoComplete="new-password" aria-invalid={!!errors.confirm} {...form.register("confirm")} />
          </Field>
          <div>
            <Button type="submit" loading={change.isPending}>
              Change password
            </Button>
          </div>
        </form>
      </Section>
      <Sessions />
    </div>
  );
}

function Sessions() {
  const { fmt, logout } = useAuth();
  const q = useQuery({ queryKey: ["sessions"], queryFn: () => api.get<{ items: SessionRow[] }>("/auth/sessions") });
  const [allOpen, setAllOpen] = useState(false);
  const revoke = useApiMutation((id: string) => api.delete(`/auth/sessions/${id}`), { success: "Session signed out", invalidate: [["sessions"]] });
  const revokeAll = useApiMutation(() => api.post("/auth/sessions/revoke-all"), {
    success: "Signed out everywhere",
    onSuccess: () => {
      setAllOpen(false);
      logout();
    },
  });
  return (
    <Section
      title="Signed-in sessions"
      description="Browsers and devices signed in to your account. Signing out a session stops it from refreshing; it ends within 15 minutes."
      actions={
        <Button variant="danger-outline" size="sm" onClick={() => setAllOpen(true)}>
          <LogOut /> Sign out everywhere
        </Button>
      }
    >
      {q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.isLoading ? (
        <Skeleton className="h-24" />
      ) : (
        <ul className="divide-y divide-line rounded-lg border border-line">
          {q.data!.items.map((s) => (
            <li key={s._id} className="flex items-center gap-3 px-4 py-3">
              {s.platform === "android" ? <Smartphone className="size-5 text-muted" /> : <Monitor className="size-5 text-muted" />}
              <div className="min-w-0 flex-1 text-sm">
                <p className="flex items-center gap-2 font-medium text-ink">
                  {s.platform === "android" ? "Android app" : "Web browser"}
                </p>
                <p className="truncate text-xs text-muted" title={s.userAgent}>
                  {s.ip ? `${s.ip} · ` : ""}last used {fmt.ago(s.lastUsedAt)} · expires {fmt.date(s.expiresAt)}
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => revoke.mutate(s._id)} loading={revoke.isPending && revoke.variables === s._id}>
                Sign out
              </Button>
            </li>
          ))}
          {q.data!.items.length === 0 && <li className="px-4 py-6 text-center text-sm text-muted">No sessions.</li>}
        </ul>
      )}
      <ConfirmDialog
        open={allOpen}
        onOpenChange={setAllOpen}
        title="Sign out everywhere?"
        description="Every browser and device signed in to your account, including this one, is signed out."
        confirmLabel="Sign out everywhere"
        loading={revokeAll.isPending}
        onConfirm={() => revokeAll.mutate(undefined)}
      />
    </Section>
  );
}

/* ---------------- export + deactivate (owner) ---------------- */
export function DataAndCompany() {
  const { isRole, me, logout } = useAuth();
  const owner = isRole("company_owner");
  const router = useRouter();
  const [exporting, setExporting] = useState(false);
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [typed, setTyped] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const deactivate = useApiMutation(() => api.post("/settings/deactivate", { password, confirm: typed }), {
    toastErrors: false,
    onSuccess: async () => {
      toast.info("Company deactivated");
      await logout();
      router.replace("/login");
    },
    onError: (e) => setErr(errorMessage(e)),
  });
  const runExport = async () => {
    setExporting(true);
    try {
      await downloadFile("/settings/export", {}, `chefotrack-${me?.company?.code ?? "company"}-export.json`);
      toast.success("Export downloaded");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setExporting(false);
    }
  };
  if (!owner)
    return (
      <Section title="Company data">
        <p className="text-sm text-muted">Only the company owner can export company data or deactivate the company.</p>
      </Section>
    );
  return (
    <div className="space-y-6">
      <Section title="Export company data" description="A JSON file with your company profile, settings, staff, employees, zones and attendance. Location points are not included.">
        <Button variant="outline" onClick={runExport} loading={exporting}>
          <Download /> Download export
        </Button>
      </Section>
      <Section title={<span className="text-danger-600">Deactivate company</span>} description="Everyone is signed out, the apps stop working and tracking stops. Data is kept for the retention period. Contact support to reactivate.">
        <Button variant="danger" onClick={() => (setOpen(true), setErr(null), setPassword(""), setTyped(""))}>
          <TriangleAlert /> Deactivate company
        </Button>
      </Section>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Deactivate the company?"
        description="This signs out every employee and staff member immediately."
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" disabled={!password || typed !== "DEACTIVATE"} loading={deactivate.isPending} onClick={() => deactivate.mutate(undefined)}>
              Deactivate
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {err && <FormAlert>{err}</FormAlert>}
          <Field label="Your password" htmlFor="deact-pw">
            <PasswordInput id="deact-pw" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <Field label={<>Type <span className="font-mono font-semibold">DEACTIVATE</span> to confirm</>} htmlFor="deact-typed">
            <Input id="deact-typed" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
          </Field>
        </div>
      </Dialog>
    </div>
  );
}

/* ---------------- support ---------------- */
const supportSchema = z.object({
  subject: z.string().trim().min(3, "At least 3 characters").max(120),
  message: z.string().trim().min(5, "Tell us a little more").max(4000),
});
type SupportValues = z.infer<typeof supportSchema>;

export function Support() {
  const { fmt } = useAuth();
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ["support"], queryFn: () => api.get<{ items: SupportRequest[] }>("/me/support") });
  const form = useForm<SupportValues>({ resolver: zodResolver(supportSchema), defaultValues: { subject: "", message: "" } });
  const send = useApiMutation((v: SupportValues) => api.post("/me/support", v), {
    success: "Message sent — we'll reply by e-mail",
    onSuccess: () => {
      form.reset();
      qc.invalidateQueries({ queryKey: ["support"] });
    },
    onError: (e) => applyServerErrors(e, form.setError, ["subject", "message"]),
  });
  const { errors } = form.formState;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Section title="Contact support" description="ChefoTech · +91 99381 79834 / +91 97777 05759 · chefoindia25@gmail.com">
        <form onSubmit={form.handleSubmit((v) => send.mutate(v))} noValidate className="space-y-4">
          <Field label="Subject" htmlFor="sup-subject" error={errors.subject?.message}>
            <Input id="sup-subject" aria-invalid={!!errors.subject} {...form.register("subject")} />
          </Field>
          <Field label="Message" htmlFor="sup-message" error={errors.message?.message}>
            <Textarea id="sup-message" rows={6} aria-invalid={!!errors.message} {...form.register("message")} />
          </Field>
          <Button type="submit" loading={send.isPending}>
            <LifeBuoy /> Send
          </Button>
        </form>
      </Section>
      <Section title="Your requests">
        {list.isError ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} />
        ) : list.isLoading ? (
          <Skeleton className="h-24" />
        ) : !list.data!.items.length ? (
          <p className="py-6 text-center text-sm text-muted">No requests yet.</p>
        ) : (
          <ul className="space-y-3">
            {list.data!.items.map((s) => (
              <li key={s._id} className="rounded-lg border border-line p-3">
                <p className="flex items-center justify-between gap-2 text-sm font-medium text-ink">
                  {s.subject}
                  <Badge tone={s.status === "resolved" ? "success" : s.status === "open" ? "warning" : "info"}>{titleCase(s.status)}</Badge>
                </p>
                <p className="mt-1 line-clamp-2 text-xs text-muted">{s.message}</p>
                {s.reply && <p className="mt-2 rounded bg-brand-50 px-2 py-1.5 text-xs text-brand-800">Reply: {s.reply}</p>}
                <p className="mt-1 text-[11px] text-muted">{fmt.shortDateTime(s.createdAt)}</p>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
