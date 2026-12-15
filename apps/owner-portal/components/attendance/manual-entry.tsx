"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { ATTENDANCE_STATUSES } from "@chefotrack/shared-types";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { attendanceStatus } from "@/lib/labels";
import { addDays } from "@/lib/format";
import { applyServerErrors, useEmployeeOptions } from "@/lib/queries";
import type { Attendance } from "@/lib/types";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { FormAlert } from "@/components/auth-ui";
import { toast } from "@/components/ui/toast";

const schema = z
  .object({
    employeeId: z.string().min(1, "Choose an employee"),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date"),
    checkIn: z.string(),
    checkOut: z.string(),
    checkOutNextDay: z.boolean(),
    status: z.string(),
    reason: z.string().trim().min(3, "Give a reason — it is kept in the audit log").max(300),
  })
  .refine((d) => d.checkIn || d.checkOut || d.status, { message: "Give a time or a status", path: ["checkIn"] });
type Values = z.infer<typeof schema>;

export interface ManualPreset {
  employeeId?: string;
  employeeName?: string;
  date?: string;
  attendance?: Attendance | null;
}

/** PUT /attendance/manual — times are typed in the company time zone. */
export function ManualEntryDialog({ open, onOpenChange, preset }: { open: boolean; onOpenChange: (o: boolean) => void; preset?: ManualPreset | null }) {
  const { fmt } = useAuth();
  const qc = useQueryClient();
  const emps = useEmployeeOptions(open && !preset?.employeeId);
  const [error, setError] = useState<string | null>(null);
  const values = (): Values => {
    const a = preset?.attendance;
    const date = preset?.date ?? fmt.today();
    const outDay = a?.checkOut?.at ? fmt.date(a.checkOut.at) !== fmt.date(a.checkIn?.at ?? a.checkOut.at) : false;
    return {
      employeeId: preset?.employeeId ?? "",
      date,
      checkIn: fmt.hhmm(a?.checkIn?.at),
      checkOut: fmt.hhmm(a?.checkOut?.at),
      checkOutNextDay: outDay,
      status: "",
      reason: "",
    };
  };
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: values() });
  useEffect(() => {
    if (open) {
      form.reset(values());
      setError(null);
    }
  }, [open, preset]); // eslint-disable-line react-hooks/exhaustive-deps
  const { register, watch, formState: { errors, isSubmitting } } = form;

  const onSubmit = form.handleSubmit(async (v) => {
    setError(null);
    const body: Record<string, unknown> = { employeeId: v.employeeId, date: v.date, reason: v.reason };
    if (v.checkIn) body.checkIn = fmt.instant(v.date, v.checkIn);
    if (v.checkOut) body.checkOut = fmt.instant(v.checkOutNextDay ? addDays(v.date, 1) : v.date, v.checkOut);
    if (v.status) body.status = v.status;
    try {
      await api.put("/attendance/manual", body);
      toast.success("Attendance saved");
      for (const k of ["attendance", "dashboard", "live", "activity"]) qc.invalidateQueries({ queryKey: [k] });
      onOpenChange(false);
    } catch (e) {
      if (!applyServerErrors(e, form.setError, ["employeeId", "date", "checkIn", "checkOut", "status", "reason"])) setError(errorMessage(e));
    }
  });

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={preset?.attendance ? "Edit attendance" : "Manual attendance entry"}
      description={`Times are in the company time zone (${fmt.tz}). Every manual change is recorded in the audit log with your reason.`}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="manual-form" loading={isSubmitting}>
            Save
          </Button>
        </>
      }
    >
      <form id="manual-form" onSubmit={onSubmit} noValidate className="space-y-4">
        {error && <FormAlert>{error}</FormAlert>}
        <div className="grid gap-4 sm:grid-cols-2">
          {preset?.employeeId ? (
            <Field label="Employee">
              <Input value={preset.employeeName ?? ""} readOnly />
            </Field>
          ) : (
            <Field label="Employee" htmlFor="man-emp" error={errors.employeeId?.message} required>
              <Select id="man-emp" aria-invalid={!!errors.employeeId} {...register("employeeId")}>
                <option value="">Choose…</option>
                {(emps.data ?? []).map((e) => (
                  <option key={e._id} value={e._id}>
                    {e.name} ({e.code})
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <Field label="Date" htmlFor="man-date" error={errors.date?.message} required>
            <Input id="man-date" type="date" max={fmt.today()} readOnly={!!preset?.date} {...register("date")} />
          </Field>
          <Field label="Check-in" htmlFor="man-in" error={errors.checkIn?.message}>
            <Input id="man-in" type="time" {...register("checkIn")} />
          </Field>
          <Field label="Check-out" htmlFor="man-out" error={errors.checkOut?.message}>
            <Input id="man-out" type="time" {...register("checkOut")} />
          </Field>
        </div>
        {watch("checkOut") && (
          <label className="flex items-center gap-2 text-sm text-ink">
            <input type="checkbox" className="size-4 accent-brand-500" {...register("checkOutNextDay")} /> Check-out is on the next day (overnight shift)
          </label>
        )}
        <Field label="Status override" htmlFor="man-status" hint="Leave empty to work it out from the times and shift." error={errors.status?.message}>
          <Select id="man-status" {...register("status")}>
            <option value="">Work it out automatically</option>
            {ATTENDANCE_STATUSES.filter((s) => s !== "pending").map((s) => (
              <option key={s} value={s}>
                {attendanceStatus[s]?.label ?? s}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Reason" htmlFor="man-reason" required error={errors.reason?.message}>
          <Textarea id="man-reason" rows={2} placeholder="e.g. Phone battery died; confirmed with supervisor" aria-invalid={!!errors.reason} {...register("reason")} />
        </Field>
      </form>
    </Dialog>
  );
}
