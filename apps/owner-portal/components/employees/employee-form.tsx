"use client";

import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { DateTime } from "luxon";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { applyServerErrors, useSettings, useStaffUsers, useZones, useZonesOn } from "@/lib/queries";
import { roleLabel } from "@/lib/labels";
import { optionalPhone } from "@/lib/validation";
import { refId, type Employee, type Invitation } from "@/lib/types";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { MultiSelect } from "@/components/ui/multi-select";
import { Checkbox } from "@/components/ui/switch";
import { FormAlert } from "@/components/auth-ui";
import { toast } from "@/components/ui/toast";
import { ManagedSelect } from "./managed-select";

const schema = z
  .object({
    name: z.string().trim().min(2, "Enter a name").max(80),
    code: z
      .string()
      .trim()
      .min(1, "Enter an employee ID")
      .max(30)
      .regex(/^[A-Za-z0-9_-]+$/, "Letters, numbers, - and _ only"),
    email: z.union([z.literal(""), z.string().trim().email("Enter a valid e-mail")]),
    phone: optionalPhone,
    departmentId: z.string(),
    designationId: z.string(),
    supervisorUserId: z.string(),
    shiftId: z.string(),
    zoneIds: z.array(z.string()),
    joiningDate: z.string(),
    sendInvite: z.boolean(),
  })
  .refine((d) => d.email || d.phone, { message: "Give an e-mail or a mobile number so they can sign in", path: ["email"] });
type Values = z.infer<typeof schema>;
const FIELDS = ["name", "code", "email", "phone", "departmentId", "designationId", "supervisorUserId", "shiftId", "zoneIds", "joiningDate"] as const;

export function EmployeeFormDialog({
  open,
  onOpenChange,
  employee,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  employee?: Employee | null;
  onCreated?: (r: { employee: Employee; invitation: Invitation | null }) => void;
}) {
  const qc = useQueryClient();
  const { isRole, fmt } = useAuth();
  const settings = useSettings(open);
  const zonesOn = useZonesOn();
  const zones = useZones(true, open && zonesOn);
  const staff = useStaffUsers(open);
  const [error, setError] = useState<string | null>(null);
  const editing = !!employee;

  const toValues = (e?: Employee | null): Values => ({
    name: e?.name ?? "",
    code: e?.code ?? "",
    email: e?.email ?? "",
    phone: e?.phone ?? "",
    departmentId: refId(e?.departmentId) ?? "",
    designationId: refId(e?.designationId) ?? "",
    supervisorUserId: refId(e?.supervisorUserId) ?? "",
    shiftId: refId(e?.shiftId) ?? "",
    zoneIds: ((e?.zoneIds ?? []) as unknown[]).map((z) => refId(z)!).filter(Boolean),
    joiningDate: e?.joiningDate ? DateTime.fromISO(e.joiningDate, { zone: "utc" }).toISODate()! : "",
    sendInvite: true,
  });
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: toValues(employee) });
  const { register, formState: { errors, isSubmitting } } = form;

  useEffect(() => {
    if (open) {
      form.reset(toValues(employee));
      setError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, employee]);

  const onSubmit = form.handleSubmit(async (v) => {
    setError(null);
    const nul = (s: string) => (s ? s : null);
    const body: Record<string, unknown> = {
      name: v.name,
      code: v.code,
      email: nul(v.email),
      phone: nul(v.phone.replace(/[\s-]/g, "")),
      departmentId: nul(v.departmentId),
      designationId: nul(v.designationId),
      shiftId: nul(v.shiftId),
      zoneIds: v.zoneIds,
      joiningDate: v.joiningDate ? `${v.joiningDate}T00:00:00.000Z` : null,
    };
    // Only owners/admins can list staff, so only they can set a supervisor here.
    if (isRole("company_owner", "company_admin")) body.supervisorUserId = nul(v.supervisorUserId);
    try {
      if (editing) {
        await api.patch(`/employees/${employee!._id}`, body);
        toast.success("Employee updated");
        onOpenChange(false);
      } else {
        const r = await api.post<{ employee: Employee; invitation: Invitation | null }>("/employees", { ...body, sendInvite: v.sendInvite });
        toast.success(`${r.employee.name} added`);
        onOpenChange(false);
        onCreated?.(r);
      }
      qc.invalidateQueries({ queryKey: ["employees"] });
      qc.invalidateQueries({ queryKey: ["employee"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["live"] });
    } catch (e) {
      const codes: Record<string, (typeof FIELDS)[number]> = { CODE_IN_USE: "code", EMAIL_IN_USE: "email", PHONE_IN_USE: "phone" };
      const code = (e as { code?: string }).code;
      if (code && codes[code]) form.setError(codes[code], { type: "server", message: errorMessage(e) });
      else if (!applyServerErrors(e, form.setError, FIELDS)) setError(errorMessage(e));
    }
  });

  const s = settings.data;
  // Only roles that can supervise people: the server refuses accountants and managers here.
  const supervisors = (staff.data ?? []).filter((u) => u.status !== "inactive" && ["supervisor", "company_admin", "company_owner"].includes(u.role));
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={editing ? `Edit ${employee?.name}` : "Add employee"}
      description={editing ? "Changes apply immediately." : "They get an invitation link to set their own password — no password is created here."}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="employee-form" loading={isSubmitting}>
            {editing ? "Save changes" : "Add employee"}
          </Button>
        </>
      }
    >
      <form id="employee-form" onSubmit={onSubmit} noValidate className="space-y-4">
        {error && <FormAlert>{error}</FormAlert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="emp-name" required error={errors.name?.message}>
            <Input id="emp-name" autoFocus aria-invalid={!!errors.name} {...register("name")} />
          </Field>
          <Field label="Employee ID" htmlFor="emp-code" required error={errors.code?.message} hint="Used to sign in with the company code.">
            <Input id="emp-code" className="uppercase" aria-invalid={!!errors.code} {...register("code")} />
          </Field>
          <Field label="E-mail" htmlFor="emp-email" error={errors.email?.message}>
            <Input id="emp-email" type="email" aria-invalid={!!errors.email} {...register("email")} />
          </Field>
          <Field label="Mobile" htmlFor="emp-phone" error={errors.phone?.message} hint="E-mail or mobile is required.">
            <Input id="emp-phone" type="tel" aria-invalid={!!errors.phone} {...register("phone")} />
          </Field>
          <Controller
            control={form.control}
            name="departmentId"
            render={({ field }) => (
              <ManagedSelect kind="departments" id="emp-dept" items={s?.departments ?? []} value={field.value} onChange={field.onChange} error={errors.departmentId?.message} />
            )}
          />
          <Controller
            control={form.control}
            name="designationId"
            render={({ field }) => (
              <ManagedSelect kind="designations" id="emp-desig" items={s?.designations ?? []} value={field.value} onChange={field.onChange} error={errors.designationId?.message} />
            )}
          />
          {isRole("company_owner", "company_admin") && (
            <Field label="Supervisor" htmlFor="emp-sup" error={errors.supervisorUserId?.message}>
              <Select id="emp-sup" {...register("supervisorUserId")}>
                <option value="">— None —</option>
                {supervisors.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name} ({roleLabel[u.role]})
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <Field label="Shift" htmlFor="emp-shift" error={errors.shiftId?.message} hint="Empty = the company's default shift.">
            <Select id="emp-shift" {...register("shiftId")}>
              <option value="">Default shift</option>
              {s?.shifts.map((sh) => (
                <option key={sh._id} value={sh._id}>
                  {sh.name} ({sh.start}–{sh.end})
                </option>
              ))}
            </Select>
          </Field>
          {zonesOn && (
          <Field label="Zones" htmlFor="emp-zones" error={errors.zoneIds?.message} className="sm:col-span-2" hint="Where this person is expected to work.">
            <Controller
              control={form.control}
              name="zoneIds"
              render={({ field }) => (
                <MultiSelect
                  id="emp-zones"
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="No zones"
                  emptyText="No zones yet — create one under Zones."
                  options={(zones.data ?? []).map((z) => ({ value: z._id, label: z.name, hint: z.active ? undefined : "inactive" }))}
                />
              )}
            />
          </Field>
          )}
          <Field label="Joining date" htmlFor="emp-join" error={errors.joiningDate?.message}>
            <Input id="emp-join" type="date" max={fmt.today()} {...register("joiningDate")} />
          </Field>
        </div>
        {!editing && (
          <Controller
            control={form.control}
            name="sendInvite"
            render={({ field }) => (
              <label className="flex items-start gap-2.5 rounded-lg border border-line p-3 text-sm">
                <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} className="mt-0.5" />
                <span>
                  <span className="font-medium text-ink">Create an invitation link now</span>
                  <span className="block text-xs text-muted">E-mailed when they have an e-mail address; you can also share it on WhatsApp.</span>
                </span>
              </label>
            )}
          />
        )}
      </form>
    </Dialog>
  );
}
