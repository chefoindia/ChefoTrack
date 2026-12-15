"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { Check, ImageUp, Moon, Pencil, Plus, Star, Trash2, X } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { TIMEZONES, WEEKDAYS } from "@/lib/format";
import { applyServerErrors, useApiMutation } from "@/lib/queries";
import { HHMM } from "@/lib/validation";
import type { Ref, SettingsResponse, Shift } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/switch";
import { EmptyState } from "@/components/ui/states";
import { toast } from "@/components/ui/toast";
import { FormAlert } from "@/components/auth-ui";
import { ReadOnlyNote, SaveBar, Section } from "./common";

/* ---------------- company profile ---------------- */
const companySchema = z.object({
  name: z.string().trim().min(2, "Enter the company name").max(120),
  phone: z.string().trim().max(20),
  industry: z.string().trim().max(80),
  line: z.string().trim().max(240),
  city: z.string().trim().max(80),
  state: z.string().trim().max(80),
  pin: z.string().trim().max(12),
  timezone: z.string().min(1),
});
type CompanyValues = z.infer<typeof companySchema>;

export function CompanyProfile({ data }: { data: SettingsResponse }) {
  const { can, reloadMe } = useAuth();
  const qc = useQueryClient();
  const c = data.company;
  const fileRef = useRef<HTMLInputElement>(null);
  const values = (): CompanyValues => ({
    name: c.name,
    phone: c.phone ?? "",
    industry: c.industry ?? "",
    line: c.address?.line ?? "",
    city: c.address?.city ?? "",
    state: c.address?.state ?? "",
    pin: c.address?.pin ?? "",
    timezone: c.timezone,
  });
  const form = useForm<CompanyValues>({ resolver: zodResolver(companySchema), defaultValues: values() });
  useEffect(() => form.reset(values()), [c]); // eslint-disable-line react-hooks/exhaustive-deps
  const { register, formState: { errors, isDirty } } = form;
  const save = useApiMutation(
    (v: CompanyValues) =>
      api.patch("/settings/company", { name: v.name, phone: v.phone, industry: v.industry, timezone: v.timezone, address: { line: v.line, city: v.city, state: v.state, pin: v.pin } }),
    {
      success: "Company profile saved",
      invalidate: [["settings"]],
      onSuccess: () => reloadMe(),
      onError: (e) => applyServerErrors(e, form.setError, ["name", "phone", "industry", "timezone"]),
    },
  );
  const logo = useApiMutation((f: File) => api.upload("/settings/company/logo", "logo", f), {
    success: "Logo updated",
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["settings"] });
      reloadMe();
    },
  });
  const ro = !can("settings.manage");
  const zones = TIMEZONES.includes(c.timezone) ? TIMEZONES : [c.timezone, ...TIMEZONES];
  return (
    <form onSubmit={form.handleSubmit((v) => save.mutate(v))} noValidate>
      <ReadOnlyNote />
      <Section
        title="Company profile"
        description={`Company code ${c.code} · registered e-mail ${c.email}`}
        footer={<SaveBar dirty={isDirty} saving={save.isPending} onReset={() => form.reset(values())} />}
      >
        <div className="mb-6 flex items-center gap-4">
          {c.logoUrl ? (
            <span className="relative size-16 overflow-hidden rounded-xl bg-white ring-1 ring-line">
              <Image src={c.logoUrl} alt="Company logo" fill sizes="64px" className="object-contain" />
            </span>
          ) : (
            <Avatar name={c.name} size={64} className="rounded-xl" />
          )}
          <div>
            <p className="text-sm font-medium text-ink">Logo</p>
            <p className="text-xs text-muted">PNG or JPG, shown in the portal sidebar.</p>
            {!ro && (
              <>
                <Button variant="outline" size="sm" className="mt-2" onClick={() => fileRef.current?.click()} loading={logo.isPending}>
                  <ImageUp /> Upload logo
                </Button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) logo.mutate(f);
                    e.target.value = "";
                  }}
                />
              </>
            )}
          </div>
        </div>
        <fieldset disabled={ro} className="grid gap-4 sm:grid-cols-2">
          <Field label="Company name" htmlFor="co-name" required error={errors.name?.message}>
            <Input id="co-name" aria-invalid={!!errors.name} {...register("name")} />
          </Field>
          <Field label="Phone" htmlFor="co-phone" error={errors.phone?.message}>
            <Input id="co-phone" type="tel" {...register("phone")} />
          </Field>
          <Field label="Industry" htmlFor="co-industry">
            <Input id="co-industry" {...register("industry")} />
          </Field>
          <Field label="Time zone" htmlFor="co-tz" error={errors.timezone?.message} hint="Changing it shifts how future days are counted.">
            <Select id="co-tz" {...register("timezone")}>
              {zones.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Address" htmlFor="co-line" className="sm:col-span-2">
            <Input id="co-line" {...register("line")} />
          </Field>
          <Field label="City" htmlFor="co-city">
            <Input id="co-city" {...register("city")} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="State" htmlFor="co-state">
              <Input id="co-state" {...register("state")} />
            </Field>
            <Field label="PIN" htmlFor="co-pin">
              <Input id="co-pin" {...register("pin")} />
            </Field>
          </div>
        </fieldset>
      </Section>
    </form>
  );
}

/* ---------------- shifts ---------------- */
const shiftSchema = z
  .object({
    name: z.string().trim().min(1, "Name the shift").max(60),
    start: HHMM,
    end: HHMM,
    graceMinutes: z.number({ invalid_type_error: "Enter minutes" }).int().min(0).max(120),
    breakMinutes: z.number({ invalid_type_error: "Enter minutes" }).int().min(0).max(480),
    workingDays: z.array(z.number()).min(1, "Pick at least one working day"),
    isDefault: z.boolean(),
  })
  .refine((d) => d.start !== d.end, { message: "A shift cannot start and end at the same time", path: ["end"] });
type ShiftValues = z.infer<typeof shiftSchema>;

const overnight = (s: { start: string; end: string }) => s.end <= s.start;

export function Shifts({ data }: { data: SettingsResponse }) {
  const { can } = useAuth();
  const [edit, setEdit] = useState<Shift | "new" | null>(null);
  const [del, setDel] = useState<Shift | null>(null);
  const remove = useApiMutation((id: string) => api.delete(`/settings/shifts/${id}`), { success: "Shift deleted", invalidate: [["settings"]], onSuccess: () => setDel(null) });
  const ro = !can("settings.manage");
  return (
    <>
      <ReadOnlyNote />
      <Section
        title="Shifts"
        description="Working hours used for late marks, early departures and the daily register. Employees without a shift use the default."
        actions={
          !ro && (
            <Button size="sm" onClick={() => setEdit("new")}>
              <Plus /> Add shift
            </Button>
          )
        }
      >
        {data.shifts.length === 0 ? (
          <EmptyState title="No shifts" />
        ) : (
          <ul className="divide-y divide-line rounded-lg border border-line">
            {data.shifts.map((s) => (
              <li key={s._id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-sm font-medium text-ink">
                    {s.name}
                    {s.isDefault && (
                      <Badge tone="brand">
                        <Star className="size-3" /> Default
                      </Badge>
                    )}
                    {overnight(s) && (
                      <Badge tone="info">
                        <Moon className="size-3" /> Overnight
                      </Badge>
                    )}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {s.start} – {s.end} · grace {s.graceMinutes} min · break {s.breakMinutes} min ·{" "}
                    {WEEKDAYS.filter((w) => s.workingDays.includes(w.n))
                      .map((w) => w.short)
                      .join(", ")}
                  </p>
                </div>
                {!ro && (
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon-sm" onClick={() => setEdit(s)} aria-label={`Edit ${s.name}`}>
                      <Pencil />
                    </Button>
                    <Button variant="ghost" size="icon-sm" onClick={() => setDel(s)} aria-label={`Delete ${s.name}`} disabled={s.isDefault}>
                      <Trash2 />
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>
      <ShiftDialog shift={edit} onClose={() => setEdit(null)} />
      <ConfirmDialog
        open={!!del}
        onOpenChange={(o) => !o && setDel(null)}
        title={`Delete ${del?.name}?`}
        description="Shifts still used by employees can't be deleted — move those people to another shift first."
        confirmLabel="Delete shift"
        loading={remove.isPending}
        onConfirm={() => {
          if (del) remove.mutate(del._id);
        }}
      />
    </>
  );
}

function ShiftDialog({ shift, onClose }: { shift: Shift | "new" | null; onClose: () => void }) {
  const qc = useQueryClient();
  const s = shift && shift !== "new" ? shift : null;
  const [error, setError] = useState<string | null>(null);
  const values = (): ShiftValues => ({
    name: s?.name ?? "",
    start: s?.start ?? "09:30",
    end: s?.end ?? "18:30",
    graceMinutes: s?.graceMinutes ?? 10,
    breakMinutes: s?.breakMinutes ?? 60,
    workingDays: s?.workingDays ?? [1, 2, 3, 4, 5, 6],
    isDefault: s?.isDefault ?? false,
  });
  const form = useForm<ShiftValues>({ resolver: zodResolver(shiftSchema), defaultValues: values() });
  useEffect(() => {
    if (shift) {
      form.reset(values());
      setError(null);
    }
  }, [shift]); // eslint-disable-line react-hooks/exhaustive-deps
  const { register, watch, setValue, formState: { errors, isSubmitting } } = form;
  const days = watch("workingDays");
  const start = watch("start");
  const end = watch("end");
  const onSubmit = form.handleSubmit(async (v) => {
    setError(null);
    try {
      if (s) await api.patch(`/settings/shifts/${s._id}`, v);
      else await api.post("/settings/shifts", v);
      toast.success(s ? "Shift saved" : "Shift added");
      qc.invalidateQueries({ queryKey: ["settings"] });
      onClose();
    } catch (e) {
      if (!applyServerErrors(e, form.setError, ["name", "start", "end", "graceMinutes", "breakMinutes", "workingDays"])) setError(errorMessage(e));
    }
  });
  return (
    <Dialog
      open={!!shift}
      onOpenChange={(o) => !o && onClose()}
      title={s ? `Edit ${s.name}` : "Add shift"}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="shift-form" loading={isSubmitting}>
            Save shift
          </Button>
        </>
      }
    >
      <form id="shift-form" onSubmit={onSubmit} noValidate className="space-y-4">
        {error && <FormAlert>{error}</FormAlert>}
        <Field label="Name" htmlFor="sh-name" required error={errors.name?.message}>
          <Input id="sh-name" placeholder="e.g. Morning shift" aria-invalid={!!errors.name} {...register("name")} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Starts" htmlFor="sh-start" error={errors.start?.message}>
            <Input id="sh-start" type="time" {...register("start")} />
          </Field>
          <Field label="Ends" htmlFor="sh-end" error={errors.end?.message}>
            <Input id="sh-end" type="time" {...register("end")} />
          </Field>
        </div>
        {start && end && start !== end && overnight({ start, end }) && (
          <p className="flex items-center gap-2 rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-800">
            <Moon className="size-3.5" /> Overnight shift: it ends the next day. Attendance is counted on the day the shift starts.
          </p>
        )}
        <div className="grid grid-cols-2 gap-4">
          <Field label="Grace period" htmlFor="sh-grace" error={errors.graceMinutes?.message} hint="Minutes before a check-in counts as late">
            <Input id="sh-grace" type="number" min={0} max={120} {...register("graceMinutes", { valueAsNumber: true })} />
          </Field>
          <Field label="Break allowance" htmlFor="sh-break" error={errors.breakMinutes?.message} hint="Minutes">
            <Input id="sh-break" type="number" min={0} max={480} {...register("breakMinutes", { valueAsNumber: true })} />
          </Field>
        </div>
        <Field label="Working days" error={errors.workingDays?.message}>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Working days">
            {WEEKDAYS.map((w) => {
              const on = days.includes(w.n);
              return (
                <button
                  key={w.n}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setValue("workingDays", on ? days.filter((d) => d !== w.n) : [...days, w.n].sort(), { shouldDirty: true, shouldValidate: true })}
                  className={cn("rounded-lg border px-3 py-1.5 text-xs font-medium", on ? "border-brand-500 bg-brand-50 text-brand-700" : "border-line text-muted hover:text-ink")}
                >
                  {w.short}
                </button>
              );
            })}
          </div>
        </Field>
        <label className="flex items-center gap-2.5 text-sm">
          <Checkbox checked={watch("isDefault")} onCheckedChange={(v) => setValue("isDefault", v === true, { shouldDirty: true })} />
          Make this the default shift
        </label>
      </form>
    </Dialog>
  );
}

/* ---------------- departments & designations ---------------- */
export function OrgLists({ data }: { data: SettingsResponse }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <NamedList path="departments" title="Departments" items={data.departments} />
      <NamedList path="designations" title="Designations" items={data.designations} />
    </div>
  );
}

function NamedList({ path, title, items }: { path: "departments" | "designations"; title: string; items: Ref[] }) {
  const { can } = useAuth();
  const ro = !can("settings.manage");
  const [name, setName] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [del, setDel] = useState<Ref | null>(null);
  const singular = title.slice(0, -1).toLowerCase();
  const add = useApiMutation((n: string) => api.post(`/settings/${path}`, { name: n }), {
    success: `${title.slice(0, -1)} added`,
    invalidate: [["settings"]],
    onSuccess: () => setName(""),
  });
  const rename = useApiMutation((v: { id: string; name: string }) => api.patch(`/settings/${path}/${v.id}`, { name: v.name }), {
    success: "Renamed",
    invalidate: [["settings"], ["employees"]],
    onSuccess: () => setEditId(null),
  });
  const remove = useApiMutation((id: string) => api.delete(`/settings/${path}/${id}`), { success: "Deleted", invalidate: [["settings"]], onSuccess: () => setDel(null) });
  return (
    <Section title={title} description={`${items.length} ${items.length === 1 ? singular : title.toLowerCase()}`}>
      {!ro && (
        <form
          className="mb-4 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) add.mutate(name.trim());
          }}
        >
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={`New ${singular}`} aria-label={`New ${singular} name`} maxLength={80} />
          <Button type="submit" loading={add.isPending} disabled={!name.trim()}>
            <Plus /> Add
          </Button>
        </form>
      )}
      {items.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">No {title.toLowerCase()} yet.</p>
      ) : (
        <ul className="divide-y divide-line rounded-lg border border-line">
          {items.map((d) => (
            <li key={d._id} className="flex items-center gap-2 px-3 py-2">
              {editId === d._id ? (
                <form
                  className="flex flex-1 gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (editName.trim()) rename.mutate({ id: d._id, name: editName.trim() });
                  }}
                >
                  <Input autoFocus value={editName} onChange={(e) => setEditName(e.target.value)} aria-label="New name" maxLength={80} />
                  <Button type="submit" size="icon" variant="outline" aria-label="Save name" loading={rename.isPending}>
                    <Check />
                  </Button>
                  <Button size="icon" variant="ghost" aria-label="Cancel" onClick={() => setEditId(null)}>
                    <X />
                  </Button>
                </form>
              ) : (
                <>
                  <span className="flex-1 text-sm text-ink">{d.name}</span>
                  {!ro && (
                    <>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Rename ${d.name}`}
                        onClick={() => {
                          setEditId(d._id);
                          setEditName(d.name);
                        }}
                      >
                        <Pencil />
                      </Button>
                      <Button variant="ghost" size="icon-sm" aria-label={`Delete ${d.name}`} onClick={() => setDel(d)}>
                        <Trash2 />
                      </Button>
                    </>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={!!del}
        onOpenChange={(o) => !o && setDel(null)}
        title={`Delete ${del?.name}?`}
        description={`A ${singular} still used by employees can't be deleted — reassign them first.`}
        confirmLabel="Delete"
        loading={remove.isPending}
        onConfirm={() => {
          if (del) remove.mutate(del._id);
        }}
      />
    </Section>
  );
}
