"use client";

import { useEffect, useMemo, useState } from "react";
import { Controller, useForm, type FieldValues, type Path, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Trash2, X } from "lucide-react";
import { PERMISSIONS, type Permission } from "@chefotrack/shared-types";
import { useAuth } from "@/lib/auth";
import { WEEKDAYS } from "@/lib/format";
import { notificationRules, permissionLabel } from "@/lib/labels";
import { applyServerErrors } from "@/lib/queries";
import type { CompanyFeatures, CompanySettings, SettingsResponse } from "@/lib/types";
import { cn, titleCase } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox, Switch, SwitchRow } from "@/components/ui/switch";
import { NumberRow, ReadOnlyNote, SaveBar, Section, useSaveSection } from "./common";
import { inrShort } from "@/lib/billing";
import { BILLING_MODULE_PRICE_FALLBACK, ModuleChargeDialog } from "@/components/billing/module-charge-dialog";

const int = (min: number, max: number) => z.number({ invalid_type_error: "Enter a number" }).int("Whole numbers only").min(min, `At least ${min}`).max(max, `At most ${max}`);

function NumInput<T extends FieldValues>({ form, name, min, max, id }: { form: UseFormReturn<T>; name: Path<T>; min: number; max: number; id: string }) {
  const err = form.formState.errors[name];
  return <Input id={id} type="number" min={min} max={max} className="w-28" aria-invalid={!!err} {...form.register(name, { valueAsNumber: true })} />;
}

function errOf<T extends FieldValues>(form: UseFormReturn<T>, name: Path<T>) {
  return (form.formState.errors[name] as { message?: string } | undefined)?.message;
}

/* ---------------- attendance rules ---------------- */
const attendanceSchema = z
  .object({
    weeklyOffDays: z.array(z.number()),
    lateAfterMinutes: int(0, 240),
    earlyDepartureMinutes: int(0, 240),
    minWorkingMinutes: int(0, 1440),
    halfDayMinutes: int(0, 1440),
    fullDayMinutes: int(0, 1440),
    overtimeEnabled: z.boolean(),
    overtimeAfterMinutes: int(0, 1440),
    lockAfterDays: int(0, 365),
    requireLocation: z.boolean(),
    requireGeofence: z.boolean(),
    checkInRadiusMeters: int(20, 50000),
    maxAccuracyMeters: int(10, 5000),
    earliestCheckInMinutes: int(0, 720),
    autoCheckoutAfterMinutes: int(60, 2880),
  })
  .refine((d) => d.halfDayMinutes <= d.fullDayMinutes, { message: "Half-day threshold cannot exceed the full-day threshold", path: ["halfDayMinutes"] });
type AttendanceValues = z.infer<typeof attendanceSchema>;

export function AttendanceRules({ data }: { data: SettingsResponse }) {
  const { can } = useAuth();
  const zonesOn = data.settings.features?.zones === true;
  const ro = !can("settings.manage");
  const save = useSaveSection("attendance", "Attendance rules saved");
  const values = () => ({ ...data.settings.attendance }) as AttendanceValues;
  const form = useForm<AttendanceValues>({ resolver: zodResolver(attendanceSchema), defaultValues: values() });
  useEffect(() => form.reset(values()), [data.settings.attendance]); // eslint-disable-line react-hooks/exhaustive-deps
  const off = form.watch("weeklyOffDays");
  const rows: { name: keyof AttendanceValues; label: string; hint: string; unit: string; min: number; max: number }[] = [
    { name: "lateAfterMinutes", label: "Late after", hint: "Minutes after shift start (beyond the shift's grace) before a check-in is late.", unit: "min", min: 0, max: 240 },
    { name: "earlyDepartureMinutes", label: "Early departure", hint: "Leaving this many minutes before shift end is flagged.", unit: "min", min: 0, max: 240 },
    { name: "minWorkingMinutes", label: "Minimum working time", hint: "Below this, the day does not count as present.", unit: "min", min: 0, max: 1440 },
    { name: "halfDayMinutes", label: "Half day from", hint: "Worked time that counts as a half day.", unit: "min", min: 0, max: 1440 },
    { name: "fullDayMinutes", label: "Full day from", hint: "Worked time that counts as a full day.", unit: "min", min: 0, max: 1440 },
    { name: "overtimeAfterMinutes", label: "Overtime after", hint: "Worked time beyond which overtime is counted (if enabled).", unit: "min", min: 0, max: 1440 },
    { name: "earliestCheckInMinutes", label: "Earliest check-in", hint: "How long before shift start check-in opens.", unit: "min", min: 0, max: 720 },
    { name: "autoCheckoutAfterMinutes", label: "Auto check-out after", hint: "Open days are closed as incomplete after this long.", unit: "min", min: 60, max: 2880 },
    { name: "checkInRadiusMeters", label: "Check-in radius", hint: "Distance allowed from a zone when geofenced check-in is required.", unit: "m", min: 20, max: 50000 },
    { name: "maxAccuracyMeters", label: "Accuracy limit", hint: "Fixes less accurate than this are flagged “poor accuracy”.", unit: "m", min: 10, max: 5000 },
    { name: "lockAfterDays", label: "Lock attendance after", hint: "Manual edits and corrections are refused for older days. 0 = never lock.", unit: "days", min: 0, max: 365 },
  ];
  return (
    <form onSubmit={form.handleSubmit((v) => save.mutate(v, { onError: (e) => applyServerErrors(e, form.setError, Object.keys(v)) }))} noValidate>
      <ReadOnlyNote />
      <Section title="Attendance rules" footer={<SaveBar dirty={form.formState.isDirty} saving={save.isPending} onReset={() => form.reset(values())} />}>
        <fieldset disabled={ro}>
          <div className="pb-3">
            <p className="text-sm font-medium text-ink">Weekly off days</p>
            <p className="mb-2 text-xs text-muted">Used when an employee&apos;s shift doesn&apos;t say otherwise.</p>
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAYS.map((w) => {
                const on = off.includes(w.n);
                return (
                  <button
                    key={w.n}
                    type="button"
                    aria-pressed={on}
                    disabled={ro}
                    onClick={() => form.setValue("weeklyOffDays", on ? off.filter((d) => d !== w.n) : [...off, w.n].sort(), { shouldDirty: true })}
                    className={cn("rounded-lg border px-3 py-1.5 text-xs font-medium disabled:opacity-60", on ? "border-accent-500 bg-accent-50 text-amber-900" : "border-line text-muted hover:text-ink")}
                  >
                    {w.short}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="divide-y divide-line border-y border-line">
            {rows.map((r) => (
              <NumberRow key={r.name} id={`att-${r.name}`} label={r.label} hint={r.hint} unit={r.unit} error={errOf(form, r.name)} input={<NumInput form={form} name={r.name} min={r.min} max={r.max} id={`att-${r.name}`} />} />
            ))}
          </div>
          <div className="divide-y divide-line">
            {(
              [
                ["overtimeEnabled", "Count overtime", "Track worked time beyond the overtime threshold."],
                ["requireLocation", "Require location at check-in", "The app must send a location fix to check in or out."],
                ["requireGeofence", "Require being inside a zone", "Refuse check-in outside the employee's assigned zones (within the check-in radius)."],
              ] as const
            ).filter(([name]) => name !== "requireGeofence" || zonesOn).map(([name, label, hint]) => (
              <Controller key={name} control={form.control} name={name} render={({ field }) => <SwitchRow id={`att-${name}`} label={label} hint={hint} checked={field.value} onCheckedChange={field.onChange} disabled={ro} />} />
            ))}
          </div>
        </fieldset>
      </Section>
    </form>
  );
}

/* ---------------- tracking ---------------- */
const trackingSchema = z.object({
  movingIntervalSec: int(10, 600),
  lowMovementIntervalSec: int(30, 1200),
  stationaryIntervalSec: int(60, 1800),
  distanceFilterMeters: int(0, 500),
  staleAfterMinutes: int(2, 120),
  trackDuringBreaks: z.boolean(),
  heartbeatIntervalSec: int(30, 900),
});
type TrackingValues = z.infer<typeof trackingSchema>;

export function TrackingRules({ data }: { data: SettingsResponse }) {
  const { can } = useAuth();
  const ro = !can("settings.manage");
  const save = useSaveSection("tracking", "Tracking settings saved — phones pick them up at their next heartbeat");
  const values = () => ({ ...data.settings.tracking }) as TrackingValues;
  const form = useForm<TrackingValues>({ resolver: zodResolver(trackingSchema), defaultValues: values() });
  useEffect(() => form.reset(values()), [data.settings.tracking]); // eslint-disable-line react-hooks/exhaustive-deps
  const rows: { name: keyof TrackingValues; label: string; hint: string; unit: string; min: number; max: number }[] = [
    { name: "movingIntervalSec", label: "Interval while moving", hint: "How often a moving phone records its position.", unit: "sec", min: 10, max: 600 },
    { name: "lowMovementIntervalSec", label: "Interval at low movement", hint: "Walking pace or slow traffic.", unit: "sec", min: 30, max: 1200 },
    { name: "stationaryIntervalSec", label: "Interval when stationary", hint: "Saves battery when the phone isn't moving.", unit: "sec", min: 60, max: 1800 },
    { name: "distanceFilterMeters", label: "Distance filter", hint: "Ignore movements smaller than this.", unit: "m", min: 0, max: 500 },
    { name: "heartbeatIntervalSec", label: "Heartbeat", hint: "How often the app reports its permissions, GPS and battery state.", unit: "sec", min: 30, max: 900 },
    { name: "staleAfterMinutes", label: "Stale after", hint: "No update for this long marks tracking as interrupted.", unit: "min", min: 2, max: 120 },
  ];
  return (
    <form onSubmit={form.handleSubmit((v) => save.mutate(v))} noValidate>
      <ReadOnlyNote />
      <Section
        title="Tracking intervals"
        description="Shorter intervals give smoother routes and use more battery. Tracking only ever runs between check-in and check-out."
        footer={<SaveBar dirty={form.formState.isDirty} saving={save.isPending} onReset={() => form.reset(values())} />}
      >
        <fieldset disabled={ro}>
          <div className="divide-y divide-line border-b border-line">
            {rows.map((r) => (
              <NumberRow key={r.name} id={`tr-${r.name}`} label={r.label} hint={r.hint} unit={r.unit} error={errOf(form, r.name)} input={<NumInput form={form} name={r.name} min={r.min} max={r.max} id={`tr-${r.name}`} />} />
            ))}
          </div>
          <Controller
            control={form.control}
            name="trackDuringBreaks"
            render={({ field }) => (
              <SwitchRow id="tr-breaks" label="Track during breaks" hint="When off, location is not recorded while someone is on a break." checked={field.value} onCheckedChange={field.onChange} disabled={ro} />
            )}
          />
        </fieldset>
      </Section>
    </form>
  );
}

/* ---------------- breaks ---------------- */
export function BreakRules({ data }: { data: SettingsResponse }) {
  const { can } = useAuth();
  const ro = !can("settings.manage");
  const save = useSaveSection("breaks", "Break settings saved");
  const b = data.settings.breaks;
  const [allowed, setAllowed] = useState(String(b.allowedMinutes));
  const [alert, setAlert] = useState(String(b.longBreakAlertMinutes));
  const [types, setTypes] = useState<string[]>(b.types);
  const [newType, setNewType] = useState("");
  const reset = () => {
    setAllowed(String(b.allowedMinutes));
    setAlert(String(b.longBreakAlertMinutes));
    setTypes(b.types);
  };
  useEffect(reset, [b]); // eslint-disable-line react-hooks/exhaustive-deps
  const a = Number(allowed);
  const l = Number(alert);
  const errA = !Number.isInteger(a) || a < 0 || a > 480 ? "0–480 minutes" : undefined;
  const errL = !Number.isInteger(l) || l < 1 || l > 480 ? "1–480 minutes" : undefined;
  const dirty = a !== b.allowedMinutes || l !== b.longBreakAlertMinutes || types.join("|") !== b.types.join("|");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (errA || errL || !types.length) return;
        save.mutate({ allowedMinutes: a, longBreakAlertMinutes: l, types });
      }}
    >
      <ReadOnlyNote />
      <Section title="Breaks" footer={<SaveBar dirty={dirty} saving={save.isPending} onReset={reset} />}>
        <fieldset disabled={ro}>
          <div className="divide-y divide-line border-b border-line">
            <NumberRow id="br-allowed" label="Daily break allowance" hint="Breaks beyond this are flagged as over the allowance." unit="min" error={errA} input={<Input id="br-allowed" type="number" className="w-28" value={allowed} onChange={(e) => setAllowed(e.target.value)} />} />
            <NumberRow id="br-alert" label="Long break alert" hint="Notify when a single break runs longer than this." unit="min" error={errL} input={<Input id="br-alert" type="number" className="w-28" value={alert} onChange={(e) => setAlert(e.target.value)} />} />
          </div>
          <div className="pt-4">
            <p className="text-sm font-medium text-ink">Break types</p>
            <p className="mb-2 text-xs text-muted">What employees choose from in the app (1–12).</p>
            <div className="flex flex-wrap gap-2">
              {types.map((t) => (
                <Badge key={t} tone="brand" className="py-1 pl-2.5 pr-1.5 text-sm">
                  {titleCase(t)}
                  {!ro && types.length > 1 && (
                    <button type="button" onClick={() => setTypes(types.filter((x) => x !== t))} aria-label={`Remove ${t}`} className="rounded p-0.5 hover:bg-brand-100">
                      <X className="size-3" />
                    </button>
                  )}
                </Badge>
              ))}
            </div>
            {!ro && types.length < 12 && (
              <div className="mt-3 flex max-w-sm gap-2">
                <Input value={newType} onChange={(e) => setNewType(e.target.value)} placeholder="e.g. prayer" maxLength={30} aria-label="New break type" />
                <Button
                  variant="outline"
                  onClick={() => {
                    const t = newType.trim().toLowerCase();
                    if (t && !types.includes(t)) setTypes([...types, t]);
                    setNewType("");
                  }}
                  disabled={!newType.trim()}
                >
                  <Plus /> Add
                </Button>
              </div>
            )}
          </div>
        </fieldset>
      </Section>
    </form>
  );
}

/* ---------------- leave quotas ---------------- */
export function LeaveQuotas({ data }: { data: SettingsResponse }) {
  const { can } = useAuth();
  const ro = !can("settings.manage");
  const save = useSaveSection("leave", "Leave quotas saved");
  const src = data.settings.leave.types;
  const [rows, setRows] = useState(src.map((t) => ({ type: t.type, annualQuota: String(t.annualQuota) })));
  useEffect(() => setRows(src.map((t) => ({ type: t.type, annualQuota: String(t.annualQuota) }))), [src]);
  const bad = rows.some((r) => !(Number(r.annualQuota) >= 0 && Number(r.annualQuota) <= 365) || r.annualQuota === "");
  const dirty = rows.some((r, i) => Number(r.annualQuota) !== src[i]?.annualQuota);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!bad) save.mutate({ types: rows.map((r) => ({ type: r.type, annualQuota: Number(r.annualQuota) })) });
      }}
    >
      <ReadOnlyNote />
      <Section
        title="Leave quotas"
        description="Days per calendar year. Approved and pending requests count against the balance; unpaid leave has no limit."
        footer={<SaveBar dirty={dirty} saving={save.isPending} onReset={() => setRows(src.map((t) => ({ type: t.type, annualQuota: String(t.annualQuota) })))} />}
      >
        <fieldset disabled={ro} className="divide-y divide-line border-y border-line">
          {rows.map((r, i) => (
            <NumberRow
              key={r.type}
              id={`lv-${r.type}`}
              label={`${titleCase(r.type)} leave`}
              unit="days"
              error={!(Number(r.annualQuota) >= 0 && Number(r.annualQuota) <= 365) || r.annualQuota === "" ? "0–365 days" : undefined}
              input={
                <Input
                  id={`lv-${r.type}`}
                  type="number"
                  min={0}
                  max={365}
                  step={0.5}
                  className="w-28"
                  value={r.annualQuota}
                  onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, annualQuota: e.target.value } : x)))}
                />
              }
            />
          ))}
        </fieldset>
      </Section>
    </form>
  );
}

/* ---------------- holidays ---------------- */
export function Holidays({ data }: { data: SettingsResponse }) {
  const { can, fmt } = useAuth();
  const ro = !can("settings.manage");
  const save = useSaveSection("holidays", "Holidays saved");
  const src = data.settings.holidays;
  const [list, setList] = useState(src);
  const [date, setDate] = useState("");
  const [name, setName] = useState("");
  useEffect(() => setList(src), [src]);
  const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date));
  const dirty = JSON.stringify([...src].sort((a, b) => a.date.localeCompare(b.date))) !== JSON.stringify(sorted);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate({ holidays: sorted });
      }}
    >
      <ReadOnlyNote />
      <Section title="Holidays" description="Nobody is marked absent on a holiday. Up to 100 dates." footer={<SaveBar dirty={dirty} saving={save.isPending} onReset={() => setList(src)} />}>
        {!ro && (
          <div className="mb-4 flex flex-col gap-2 sm:flex-row">
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Holiday date" className="sm:w-44" />
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Holiday name" aria-label="Holiday name" maxLength={80} />
            <Button
              variant="outline"
              disabled={!date || !name.trim() || list.some((h) => h.date === date) || list.length >= 100}
              onClick={() => {
                setList([...list, { date, name: name.trim() }]);
                setDate("");
                setName("");
              }}
            >
              <Plus /> Add
            </Button>
          </div>
        )}
        {sorted.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">No holidays added.</p>
        ) : (
          <ul className="divide-y divide-line rounded-lg border border-line">
            {sorted.map((h) => (
              <li key={h.date} className="flex items-center gap-3 px-3 py-2 text-sm">
                <span className="w-36 shrink-0 text-muted">{fmt.day(h.date, "EEE, d LLL yyyy")}</span>
                <span className="flex-1 text-ink">{h.name}</span>
                {!ro && (
                  <Button variant="ghost" size="icon-sm" aria-label={`Remove ${h.name}`} onClick={() => setList(list.filter((x) => x.date !== h.date))}>
                    <Trash2 />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>
    </form>
  );
}

/* ---------------- notification rules ---------------- */
export function NotificationRules({ data }: { data: SettingsResponse }) {
  const { can } = useAuth();
  const ro = !can("settings.manage");
  const save = useSaveSection("notifications", "Notification rules saved");
  const src = data.settings.notifications;
  const [m, setM] = useState<CompanySettings["notifications"]>(src);
  useEffect(() => setM(src), [src]);
  const dirty = JSON.stringify(m) !== JSON.stringify(src);
  const set = (rule: string, ch: "inApp" | "email", v: boolean) => setM({ ...m, [rule]: { ...(m[rule] ?? { inApp: false, email: false }), [ch]: v } });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const body: Record<string, { inApp: boolean; email: boolean }> = {};
        for (const r of notificationRules) body[r.key] = { inApp: !!m[r.key]?.inApp, email: !!m[r.key]?.email };
        save.mutate(body);
      }}
    >
      <ReadOnlyNote />
      <Section title="Notification rules" description="Who gets told what: owners, admins and the employee's supervisors receive these." footer={<SaveBar dirty={dirty} saving={save.isPending} onReset={() => setM(src)} />}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
                <th className="py-2 font-medium">Event</th>
                <th className="w-24 py-2 text-center font-medium">In app</th>
                <th className="w-24 py-2 text-center font-medium">E-mail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {notificationRules.map((r) => (
                <tr key={r.key}>
                  <td className="py-2.5">
                    <span className="block font-medium text-ink">{r.label}</span>
                    <span className="block text-xs text-muted">{r.hint}</span>
                  </td>
                  <td className="text-center">
                    <Switch checked={!!m[r.key]?.inApp} onCheckedChange={(v) => set(r.key, "inApp", v)} disabled={ro} aria-label={`${r.label} in app`} />
                  </td>
                  <td className="text-center">
                    <Switch checked={!!m[r.key]?.email} onCheckedChange={(v) => set(r.key, "email", v)} disabled={ro} aria-label={`${r.label} by e-mail`} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </form>
  );
}

/* ---------------- role permissions (owner only) ---------------- */
export function RolePermissions({ data }: { data: SettingsResponse }) {
  const { isRole } = useAuth();
  const owner = isRole("company_owner");
  const save = useSaveSection("permissions", "Permissions saved — they apply within a minute");
  const src = data.settings.permissions;
  const [p, setP] = useState(src);
  useEffect(() => setP(src), [src]);
  const dirty = JSON.stringify(p) !== JSON.stringify(src);
  const catalog = (data.permissionCatalog?.length ? data.permissionCatalog : PERMISSIONS) as Permission[];
  const groups = useMemo(() => [...new Set(catalog.map((k) => permissionLabel[k]?.group ?? "Other"))], [catalog]);
  type StaffRole = "company_admin" | "supervisor" | "accountant" | "manager";
  const ROLES: [StaffRole, string][] = [
    ["company_admin", "Admin"],
    ["supervisor", "Supervisor"],
    ["accountant", "Accountant"],
    ["manager", "Manager"],
  ];
  const list = (role: StaffRole) => p[role] ?? [];
  const toggle = (role: StaffRole, perm: Permission, on: boolean) => setP({ ...p, [role]: on ? [...new Set([...list(role), perm])] : list(role).filter((x) => x !== perm) });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(p);
      }}
    >
      <Section
        title="Role permissions"
        description="What each role may do. The owner always has every permission. Supervisors only ever see their own people and zones. Accountants and managers work in Quotation & Billing."
        footer={owner ? <SaveBar dirty={dirty} saving={save.isPending} onReset={() => setP(src)} /> : undefined}
      >
        {!owner && <p className="mb-4 rounded-lg border border-line bg-surface px-3 py-2 text-xs text-muted">Only the company owner can change permissions.</p>}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
                <th className="py-2 font-medium">Permission</th>
                <th className="w-24 py-2 text-center font-medium">Owner</th>
                {ROLES.map(([r, l]) => (
                  <th key={r} className="w-24 py-2 text-center font-medium">
                    {l}
                  </th>
                ))}
              </tr>
            </thead>
            {groups.map((g) => (
              <tbody key={g} className="divide-y divide-line">
                <tr>
                  <td colSpan={6} className="pb-1 pt-4 text-xs font-semibold uppercase tracking-wide text-muted">
                    {g}
                  </td>
                </tr>
                {catalog
                  .filter((k) => (permissionLabel[k]?.group ?? "Other") === g)
                  .map((k) => (
                    <tr key={k}>
                      <td className="py-2">
                        <span className="block text-ink">{permissionLabel[k]?.label ?? k}</span>
                        <span className="block font-mono text-[11px] text-muted">{k}</span>
                      </td>
                      <td className="text-center">
                        <Checkbox checked disabled className="mx-auto" aria-label={`Owner: ${k}`} />
                      </td>
                      {ROLES.map(([role, roleName]) => (
                        <td key={role} className="text-center">
                          <Checkbox
                            className="mx-auto"
                            checked={list(role).includes(k)}
                            onCheckedChange={(v) => toggle(role, k, v === true)}
                            disabled={!owner}
                            aria-label={`${roleName}: ${permissionLabel[k]?.label ?? k}`}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
              </tbody>
            ))}
          </table>
        </div>
      </Section>
    </form>
  );
}

/* ---------------- retention ---------------- */
export function Retention({ data }: { data: SettingsResponse }) {
  const { can } = useAuth();
  const ro = !can("settings.manage");
  const save = useSaveSection("retention", "Retention saved");
  const max = 3650;
  const src = data.settings.retention.locationDays;
  const [days, setDays] = useState(String(src));
  useEffect(() => setDays(String(src)), [src]);
  const n = Number(days);
  const err = !Number.isInteger(n) || n < 7 ? "At least 7 days" : n > max ? `At most ${max} days` : undefined;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!err) save.mutate({ locationDays: n });
      }}
    >
      <ReadOnlyNote />
      <Section
        title="Data retention"
        description="Raw location points older than this are deleted automatically. Attendance, breaks, leaves and zone events are kept."
        footer={<SaveBar dirty={n !== src} saving={save.isPending} onReset={() => setDays(String(src))} />}
      >
        <fieldset disabled={ro}>
          <NumberRow
            id="ret-days"
            label="Keep location history for"
            hint="Between 7 days and 10 years. Longer history costs nothing extra."
            unit="days"
            error={err}
            input={<Input id="ret-days" type="number" min={7} max={max} className="w-28" value={days} onChange={(e) => setDays(e.target.value)} />}
          />
        </fieldset>
      </Section>
    </form>
  );
}

/* ---------------- features ---------------- */
const featuresSchema = z
  .object({
    leaves: z.boolean(),
    breaks: z.boolean(),
    zones: z.boolean(),
    tasks: z.boolean(),
    attendance: z.boolean(),
    sops: z.boolean(),
    corrections: z.boolean(),
    recheckIn: z.boolean(),
    voiceAnnouncements: z.boolean(),
    missedCheckInAlarm: z.boolean(),
    missedCheckInAlarmMinutes: z.number(),
    customers: z.boolean(),
    billing: z.boolean(),
  })
  .superRefine((d, ctx) => {
    if (!d.missedCheckInAlarm) return;
    const r = int(0, 240).safeParse(d.missedCheckInAlarmMinutes);
    if (!r.success) ctx.addIssue({ code: z.ZodIssueCode.custom, message: r.error.issues[0]?.message ?? "Enter a number", path: ["missedCheckInAlarmMinutes"] });
  });
type FeaturesValues = z.infer<typeof featuresSchema>;

/** Fill keys an older company document may lack: a missing switch is on (Breaks, Zones, Tasks: off), missing minutes are 15. */
function featureValues(f: Partial<CompanyFeatures> | undefined): FeaturesValues {
  const on = (v: boolean | undefined) => v !== false;
  return {
    leaves: on(f?.leaves),
    breaks: f?.breaks === true, // opt-in: off until the owner turns it on
    zones: f?.zones === true, // opt-in: most owners do not use work zones
    tasks: f?.tasks === true, // opt-in: off until the owner turns it on
    attendance: on(f?.attendance),
    sops: on(f?.sops),
    corrections: on(f?.corrections),
    recheckIn: on(f?.recheckIn),
    voiceAnnouncements: on(f?.voiceAnnouncements),
    missedCheckInAlarm: on(f?.missedCheckInAlarm),
    missedCheckInAlarmMinutes: typeof f?.missedCheckInAlarmMinutes === "number" ? f.missedCheckInAlarmMinutes : 15,
    customers: f?.customers === true || f?.billing === true, // opt-in
    billing: f?.billing === true, // opt-in
  };
}

export function FeatureSwitches({ data }: { data: SettingsResponse }) {
  const { can } = useAuth();
  const ro = !can("settings.manage");
  const save = useSaveSection("features", "Features saved");
  const src = data.settings.features;
  const values = () => featureValues(src);
  const form = useForm<FeaturesValues>({ resolver: zodResolver(featuresSchema), defaultValues: values() });
  useEffect(() => form.reset(values()), [src]); // eslint-disable-line react-hooks/exhaustive-deps
  const alarmOn = form.watch("missedCheckInAlarm");
  const [askCharge, setAskCharge] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const billingWasOn = src?.billing === true;
  const billingPrice = data.billing?.addons?.billing?.price ?? BILLING_MODULE_PRICE_FALLBACK;
  const company = data.company.name || "your company";
  const appRows: [keyof FeaturesValues & ("attendance" | "zones" | "tasks" | "leaves" | "breaks" | "sops" | "corrections" | "recheckIn"), string, string][] = [
    ["attendance", "Attendance", "The day-by-day attendance page in this portal. Check-in, location sharing and reports keep working when it is off."],
    ["zones", "Work zones", "Mark work sites on the map. Shows whether people are inside a zone, alerts when they enter or leave, and lets you require check-in from inside a zone. Off: addresses only."],
    ["tasks", "Tasks", "Assign work with a deadline; employees submit photo proof from their phone. How tasks work is set under Settings → Tasks."],
    ["leaves", "Leave requests", "Employees can ask for leave from their phone. Off: the Leaves page is hidden too."],
    ["breaks", "Breaks", "Employees can start and end breaks from their phone. Off: the Breaks page is hidden too."],
    ["sops", "SOPs", "Employees can open and follow your SOPs on their phone. Off: the SOPs page is hidden too."],
    ["corrections", "Attendance corrections", "Employees can ask to fix a wrong check-in or check-out time."],
    ["recheckIn", "Check in again after check-out", "After checking out, an employee can check in again the same day by giving a reason. You are notified with the reason; the time in between is not counted as worked."],
  ];
  const submit = (v: FeaturesValues) => {
    // A hidden (alarm off) minutes box that holds junk is left as it was on the server.
    const body: Partial<FeaturesValues> = { ...v };
    if (!v.missedCheckInAlarm && !int(0, 240).safeParse(v.missedCheckInAlarmMinutes).success) delete body.missedCheckInAlarmMinutes;
    const send = v.billing && !billingWasOn ? { ...body, acceptCharges: accepted } : body;
    save.mutate(send, { onError: (e) => applyServerErrors(e, form.setError, Object.keys(body)) });
  };
  return (
    <form onSubmit={form.handleSubmit(submit)} noValidate>
      <ReadOnlyNote />
      <div className="space-y-6">
        <Section
          title="Business modules"
          description="Extra modules for running your service business. Turning one off only hides it: customers, quotations, invoices and payments you saved stay, and come back when you turn it on again."
        >
          <fieldset disabled={ro} className="divide-y divide-line">
            <Controller
              control={form.control}
              name="billing"
              render={({ field }) => (
                <SwitchRow
                  id="ft-billing"
                  label={`Quotation & Billing · ${inrShort(billingPrice)}/month`}
                  hint={`Quotations with customer approval, work orders, GST invoices, payments and receipts, credit notes, refunds, financial reports and your own PDF designs. A paid module: ${inrShort(billingPrice)} a month for the company, added to your monthly ChefoTrack invoice and charged by the day it is on. Turns Customers on too.`}
                  checked={field.value}
                  onCheckedChange={(v) => {
                    if (v && !billingWasOn && !accepted) return setAskCharge(true);
                    field.onChange(v);
                    if (v) form.setValue("customers", true, { shouldDirty: true });
                  }}
                  disabled={ro}
                />
              )}
            />
            <Controller
              control={form.control}
              name="customers"
              render={({ field }) => (
                <SwitchRow
                  id="ft-customers"
                  label="Customers"
                  hint="Your customers with their service locations, contacts and GSTIN. Quotation & Billing needs it, so turning this off turns that off too."
                  checked={field.value}
                  onCheckedChange={(v) => {
                    field.onChange(v);
                    if (!v) form.setValue("billing", false, { shouldDirty: true });
                  }}
                  disabled={ro}
                />
              )}
            />
          </fieldset>
          <ModuleChargeDialog
            open={askCharge}
            onOpenChange={setAskCharge}
            price={billingPrice}
            gstPercent={data.billing?.gstPercent}
            pricePerEmployee={data.billing?.pricePerEmployee}
            onConfirm={() => {
              setAccepted(true);
              setAskCharge(false);
              form.setValue("billing", true, { shouldDirty: true });
              form.setValue("customers", true, { shouldDirty: true });
            }}
          />
        </Section>
        <Section
          title="Employee app features"
          description="Turning one off hides it in the ChefoTrack Field app. Records already made stay in the portal, so you can still see them."
        >
          <fieldset disabled={ro} className="divide-y divide-line">
            {appRows.map(([name, label, hint]) => (
              <Controller key={name} control={form.control} name={name} render={({ field }) => <SwitchRow id={`ft-${name}`} label={label} hint={hint} checked={field.value} onCheckedChange={field.onChange} disabled={ro} />} />
            ))}
          </fieldset>
        </Section>
        <Section
          title="Phone alerts"
          description="What the employee's phone says or does at the start of the day."
          footer={<SaveBar dirty={form.formState.isDirty} saving={save.isPending} onReset={() => form.reset(values())} />}
        >
          <fieldset disabled={ro} className="divide-y divide-line">
            <Controller
              control={form.control}
              name="voiceAnnouncements"
              render={({ field }) => (
                <SwitchRow
                  id="ft-voice"
                  label="Voice on check-in and check-out"
                  hint={`The phone speaks a short message, for example: “Checked in. Your location is now being shared with ${company} until you check out.”`}
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={ro}
                />
              )}
            />
            <div>
              <Controller
                control={form.control}
                name="missedCheckInAlarm"
                render={({ field }) => (
                  <SwitchRow
                    id="ft-alarm"
                    label="Missed check-in alarm"
                    hint="Rings on the employee's phone with a spoken reminder if they have not checked in by then. It stays quiet on weekly offs, holidays and approved leave."
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={ro}
                  />
                )}
              />
              {alarmOn && (
                <NumberRow
                  id="ft-alarm-minutes"
                  label="Ring this long after shift start"
                  hint="0 rings right at shift start."
                  unit="min"
                  error={errOf(form, "missedCheckInAlarmMinutes")}
                  input={<NumInput form={form} name="missedCheckInAlarmMinutes" min={0} max={240} id="ft-alarm-minutes" />}
                />
              )}
            </div>
          </fieldset>
        </Section>
      </div>
    </form>
  );
}
