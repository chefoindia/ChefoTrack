"use client";

import { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Package, Pencil, Plus, X } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { applyServerErrors } from "@/lib/queries";
import type { Plan } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, PageHeader } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { SwitchRow } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { FormAlert } from "@/components/auth-ui";

const num = (min: number, max?: number) => {
  let s = z.number({ invalid_type_error: "Enter a number" }).int("Whole numbers").min(min, `At least ${min}`);
  if (max != null) s = s.max(max, `At most ${max}`);
  return s;
};
const schema = z.object({
  key: z.string().trim().toLowerCase().regex(/^[a-z0-9_-]{2,30}$/, "2–30 lowercase letters, digits, - or _"),
  name: z.string().trim().min(2, "Name the plan").max(60),
  description: z.string().max(300),
  price: z.string().refine((v) => v === "" || (Number(v) >= 0 && Number.isFinite(Number(v))), "Enter a price or leave empty"),
  currency: z.string().trim().length(3, "3-letter code, e.g. INR"),
  maxEmployees: num(1),
  maxSupervisors: num(0),
  maxZones: num(0),
  historyRetentionDays: num(7, 3650),
  reports: z.boolean(),
  advancedAnalytics: z.boolean(),
  exports: z.boolean(),
  active: z.boolean(),
  sort: z.number({ invalid_type_error: "Enter a number" }).int(),
});
type Values = z.infer<typeof schema>;

const money = (p: Plan) => (p.priceMonthly == null ? "Price on request" : new Intl.NumberFormat("en-IN", { style: "currency", currency: p.currency || "INR", maximumFractionDigits: 0 }).format(p.priceMonthly) + " / month");

export default function PlansPage() {
  const q = useQuery({ queryKey: ["admin", "plans"], queryFn: () => api.get<{ items: Plan[] }>("/admin/plans") });
  const [edit, setEdit] = useState<Plan | "new" | null>(null);
  return (
    <>
      <PageHeader
        title="Plans"
        description="Plan limits and prices live here, not in code. Changes apply to companies on the plan immediately."
        actions={
          <Button onClick={() => setEdit("new")}>
            <Plus /> New plan
          </Button>
        }
      />
      {q.isError ? (
        <Card>
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        </Card>
      ) : q.isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-64" />
          ))}
        </div>
      ) : !q.data!.items.length ? (
        <Card>
          <EmptyState icon={<Package />} title="No plans" />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {q.data!.items.map((p) => (
            <Card key={p._id} className={p.active ? "" : "opacity-70"}>
              <CardBody>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="flex items-center gap-2 text-lg font-semibold text-ink">
                      {p.name} {!p.active && <Badge>Inactive</Badge>}
                    </p>
                    <p className="font-mono text-xs text-muted">{p.key}</p>
                  </div>
                  <Button variant="ghost" size="icon-sm" onClick={() => setEdit(p)} aria-label={`Edit ${p.name}`}>
                    <Pencil />
                  </Button>
                </div>
                <p className="mt-3 text-xl font-semibold text-brand-700">{money(p)}</p>
                {p.description && <p className="mt-1 text-sm text-muted">{p.description}</p>}
                <ul className="mt-4 space-y-1.5 text-sm">
                  <li>Up to {p.limits.maxEmployees.toLocaleString("en-IN")} employees</li>
                  <li>{p.limits.maxSupervisors} supervisors · {p.limits.maxZones} zones</li>
                  <li>{p.limits.historyRetentionDays} days of location history</li>
                  {(["reports", "exports", "advancedAnalytics"] as const).map((k) => (
                    <li key={k} className="flex items-center gap-1.5">
                      {p.limits[k] ? <Check className="size-4 text-emerald-600" /> : <X className="size-4 text-muted" />}
                      {k === "advancedAnalytics" ? "Advanced analytics" : k === "reports" ? "Reports" : "Exports"}
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
      <PlanDialog plan={edit} onClose={() => setEdit(null)} />
    </>
  );
}

function PlanDialog({ plan, onClose }: { plan: Plan | "new" | null; onClose: () => void }) {
  const qc = useQueryClient();
  const p = plan && plan !== "new" ? plan : null;
  const [error, setError] = useState<string | null>(null);
  const values = (): Values => ({
    key: p?.key ?? "",
    name: p?.name ?? "",
    description: p?.description ?? "",
    price: p?.priceMonthly != null ? String(p.priceMonthly) : "",
    currency: p?.currency ?? "INR",
    maxEmployees: p?.limits.maxEmployees ?? 25,
    maxSupervisors: p?.limits.maxSupervisors ?? 2,
    maxZones: p?.limits.maxZones ?? 5,
    historyRetentionDays: p?.limits.historyRetentionDays ?? 90,
    reports: p?.limits.reports ?? true,
    advancedAnalytics: p?.limits.advancedAnalytics ?? false,
    exports: p?.limits.exports ?? true,
    active: p?.active ?? true,
    sort: p?.sort ?? 0,
  });
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: values() });
  useEffect(() => {
    if (plan) {
      form.reset(values());
      setError(null);
    }
  }, [plan]); // eslint-disable-line react-hooks/exhaustive-deps
  const { register, formState: { errors, isSubmitting } } = form;
  const onSubmit = form.handleSubmit(async (v) => {
    setError(null);
    const body = {
      name: v.name,
      description: v.description,
      priceMonthly: v.price === "" ? null : Number(v.price),
      currency: v.currency.toUpperCase(),
      limits: {
        maxEmployees: v.maxEmployees,
        maxSupervisors: v.maxSupervisors,
        maxZones: v.maxZones,
        historyRetentionDays: v.historyRetentionDays,
        reports: v.reports,
        advancedAnalytics: v.advancedAnalytics,
        exports: v.exports,
      },
      active: v.active,
      sort: v.sort,
    };
    try {
      if (p) await api.patch(`/admin/plans/${p.key}`, body);
      else await api.post("/admin/plans", { key: v.key, ...body });
      toast.success(p ? "Plan saved" : "Plan created");
      qc.invalidateQueries({ queryKey: ["admin"] });
      onClose();
    } catch (e) {
      if (!applyServerErrors(e, form.setError, ["key", "name", "description", "currency", "sort"])) setError(errorMessage(e));
    }
  });
  const n = (name: "maxEmployees" | "maxSupervisors" | "maxZones" | "historyRetentionDays" | "sort", label: string) => (
    <Field label={label} htmlFor={`pl-${name}`} error={errors[name]?.message}>
      <Input id={`pl-${name}`} type="number" aria-invalid={!!errors[name]} {...register(name, { valueAsNumber: true })} />
    </Field>
  );
  return (
    <Dialog
      open={!!plan}
      onOpenChange={(o) => !o && onClose()}
      size="lg"
      title={p ? `Edit ${p.name}` : "New plan"}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="plan-form" loading={isSubmitting}>
            Save plan
          </Button>
        </>
      }
    >
      <form id="plan-form" onSubmit={onSubmit} noValidate className="space-y-4">
        {error && <FormAlert>{error}</FormAlert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Key" htmlFor="pl-key" error={errors.key?.message} hint={p ? "Keys can't change." : "Used in code and data, e.g. growth"}>
            <Input id="pl-key" className="font-mono" readOnly={!!p} {...register("key")} />
          </Field>
          <Field label="Name" htmlFor="pl-name" error={errors.name?.message}>
            <Input id="pl-name" {...register("name")} />
          </Field>
          <Field label="Monthly price" htmlFor="pl-price" error={errors.price?.message} hint="Leave empty for “price on request”.">
            <Input id="pl-price" type="number" min={0} step="any" {...register("price")} />
          </Field>
          <Field label="Currency" htmlFor="pl-cur" error={errors.currency?.message}>
            <Input id="pl-cur" className="uppercase" maxLength={3} {...register("currency")} />
          </Field>
        </div>
        <Field label="Description" htmlFor="pl-desc" error={errors.description?.message}>
          <Textarea id="pl-desc" rows={2} maxLength={300} {...register("description")} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          {n("maxEmployees", "Max employees")}
          {n("maxSupervisors", "Max supervisors")}
          {n("maxZones", "Max zones")}
          {n("historyRetentionDays", "History (days)")}
          {n("sort", "Sort order")}
        </div>
        <div className="divide-y divide-line rounded-lg border border-line px-3">
          {(
            [
              ["reports", "Reports"],
              ["exports", "CSV / Excel / PDF exports"],
              ["advancedAnalytics", "Advanced analytics"],
              ["active", "Plan is available"],
            ] as const
          ).map(([k, label]) => (
            <Controller key={k} control={form.control} name={k} render={({ field }) => <SwitchRow id={`pl-${k}`} label={label} checked={field.value} onCheckedChange={field.onChange} />} />
          ))}
        </div>
      </form>
    </Dialog>
  );
}
