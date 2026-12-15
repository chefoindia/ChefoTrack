"use client";

import { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { MousePointerClick } from "lucide-react";
import { ZONE_TYPES } from "@chefotrack/shared-types";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { zoneTypes } from "@/lib/labels";
import { applyServerErrors, useStaffUsers, useZones } from "@/lib/queries";
import { refId, type Zone } from "@/lib/types";
import { MapView, DEFAULT_CENTER } from "@/components/map/map-view";
import { pinHtml } from "@/components/map/markers";
import { Sheet } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { MultiSelect } from "@/components/ui/multi-select";
import { Switch } from "@/components/ui/switch";
import { FormAlert } from "@/components/auth-ui";
import { toast } from "@/components/ui/toast";

const MIN_R = 20;
const MAX_R = 50000;
// The slider is logarithmic so 20 m … 50 km are all reachable with useful precision.
const toSlider = (r: number) => Math.round((Math.log(r / MIN_R) / Math.log(MAX_R / MIN_R)) * 1000);
const fromSlider = (v: number) => {
  const r = MIN_R * Math.pow(MAX_R / MIN_R, v / 1000);
  return r < 200 ? Math.round(r / 5) * 5 : r < 2000 ? Math.round(r / 10) * 10 : Math.round(r / 100) * 100;
};

const schema = z
  .object({
    name: z.string().trim().min(2, "Enter a zone name").max(80),
    type: z.enum(ZONE_TYPES),
    lat: z.number({ invalid_type_error: "Click the map to place the zone" }).min(-90).max(90),
    lng: z.number({ invalid_type_error: "Click the map to place the zone" }).min(-180).max(180),
    radius: z.number({ invalid_type_error: "Enter a radius" }).int("Whole metres").min(MIN_R, `At least ${MIN_R} m`).max(MAX_R, `At most ${MAX_R} m`),
    address: z.string().trim().max(300),
    active: z.boolean(),
    whStart: z.string(),
    whEnd: z.string(),
    supervisorUserIds: z.array(z.string()),
  })
  .refine((d) => !d.whStart === !d.whEnd, { message: "Give both a start and an end, or neither", path: ["whEnd"] });
type Values = z.infer<typeof schema>;

export function ZoneEditor({ open, onOpenChange, zone }: { open: boolean; onOpenChange: (o: boolean) => void; zone?: Zone | null }) {
  const qc = useQueryClient();
  const { isRole } = useAuth();
  const staff = useStaffUsers(open);
  const others = useZones(true, open);
  const [error, setError] = useState<string | null>(null);
  const editing = !!zone;
  const defaults = (): Values => ({
    name: zone?.name ?? "",
    type: zone?.type ?? "office",
    lat: zone?.center.lat ?? (NaN as unknown as number),
    lng: zone?.center.lng ?? (NaN as unknown as number),
    radius: zone?.radius ?? 150,
    address: zone?.address ?? "",
    active: zone?.active ?? true,
    whStart: zone?.workingHours?.start ?? "",
    whEnd: zone?.workingHours?.end ?? "",
    supervisorUserIds: (zone?.supervisorUserIds ?? []).map((s) => refId(s)!).filter(Boolean),
  });
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: defaults() });
  const { register, watch, setValue, formState: { errors, isSubmitting } } = form;
  useEffect(() => {
    if (open) {
      form.reset(defaults());
      setError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, zone]);

  const lat = watch("lat");
  const lng = watch("lng");
  const radius = watch("radius");
  const hasCenter = Number.isFinite(lat) && Number.isFinite(lng);
  const center = hasCenter ? { lat, lng } : null;

  const fitPoints = useMemo(() => {
    if (zone) return [zone.center];
    return (others.data ?? []).map((z) => z.center);
  }, [zone, others.data]);

  const onSubmit = form.handleSubmit(async (v) => {
    setError(null);
    const body = {
      name: v.name,
      type: v.type,
      center: { lat: v.lat, lng: v.lng },
      radius: v.radius,
      address: v.address,
      active: v.active,
      workingHours: { start: v.whStart || null, end: v.whEnd || null },
      ...(isRole("company_owner", "company_admin") ? { supervisorUserIds: v.supervisorUserIds } : {}),
    };
    try {
      if (editing) await api.patch(`/zones/${zone!._id}`, body);
      else await api.post("/zones", body);
      toast.success(editing ? "Zone saved" : "Zone created");
      qc.invalidateQueries({ queryKey: ["zones"] });
      qc.invalidateQueries({ queryKey: ["zone"] });
      qc.invalidateQueries({ queryKey: ["live"] });
      onOpenChange(false);
    } catch (e) {
      if (!applyServerErrors(e, form.setError, ["name", "type", "radius", "address", "supervisorUserIds"])) setError(errorMessage(e));
    }
  });

  const supervisorOptions = (staff.data ?? [])
    .filter((u) => (u.role === "supervisor" || u.role === "company_admin") && u.status !== "inactive")
    .map((u) => ({ value: u._id, label: u.name, hint: u.role === "company_admin" ? "Admin" : "Supervisor" }));

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      className="max-w-3xl"
      title={editing ? `Edit ${zone?.name}` : "New zone"}
      description="Click the map to set the centre, then adjust the radius."
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="zone-form" loading={isSubmitting}>
            {editing ? "Save zone" : "Create zone"}
          </Button>
        </>
      }
    >
      <div className="relative h-80 border-b border-line">
        <MapView
          crosshair
          onMapClick={(p) => {
            setValue("lat", Number(p.lat.toFixed(6)), { shouldValidate: true });
            setValue("lng", Number(p.lng.toFixed(6)), { shouldValidate: true });
          }}
          circles={[
            ...(others.data ?? [])
              .filter((z) => z._id !== zone?._id)
              .map((z) => ({ id: z._id, center: z.center, radius: z.radius, color: "#8a94a6", fillOpacity: 0.05, dashed: true, label: z.name })),
            ...(center ? [{ id: "preview", center, radius: Number(radius) || MIN_R, color: "#1F5FAF", fillOpacity: 0.18, weight: 3 }] : []),
          ]}
          markers={center ? [{ id: "center", position: center, html: pinHtml("#1F5FAF") }] : []}
          fit={fitPoints.length ? { key: `zone-editor-${zone?._id ?? "new"}-${open}-${fitPoints.length > 0}`, points: fitPoints } : null}
          defaultCenter={zone?.center ?? DEFAULT_CENTER}
          defaultZoom={zone ? 15 : 12}
        />
        {!center && (
          <div className="pointer-events-none absolute inset-x-0 top-3 z-10 mx-auto flex w-fit items-center gap-2 rounded-full bg-ink/85 px-3 py-1.5 text-xs text-white">
            <MousePointerClick className="size-3.5" /> Click the map to place the zone
          </div>
        )}
      </div>
      <form id="zone-form" onSubmit={onSubmit} noValidate className="space-y-4 p-5">
        {error && <FormAlert>{error}</FormAlert>}
        {(errors.lat || errors.lng) && <FormAlert>{errors.lat?.message ?? errors.lng?.message}</FormAlert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" htmlFor="zone-name" required error={errors.name?.message}>
            <Input id="zone-name" placeholder="e.g. Head office" aria-invalid={!!errors.name} {...register("name")} />
          </Field>
          <Field label="Type" htmlFor="zone-type" error={errors.type?.message}>
            <Select id="zone-type" {...register("type")}>
              {ZONE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {zoneTypes[t]}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label={`Radius — ${Number(radius) >= 1000 ? `${(Number(radius) / 1000).toFixed(Number(radius) >= 10000 ? 0 : 1)} km` : `${radius} m`}`} htmlFor="zone-radius" error={errors.radius?.message} hint="20 m to 50 km. GPS is rarely better than 10–30 m, so very small zones can flicker.">
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={1000}
              value={toSlider(Math.min(MAX_R, Math.max(MIN_R, Number(radius) || MIN_R)))}
              onChange={(e) => setValue("radius", fromSlider(Number(e.target.value)), { shouldValidate: true })}
              className="h-2 flex-1 cursor-pointer accent-brand-500"
              aria-label="Radius slider"
            />
            <Input id="zone-radius" type="number" min={MIN_R} max={MAX_R} className="w-28" aria-invalid={!!errors.radius} {...register("radius", { valueAsNumber: true })} />
          </div>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Latitude" htmlFor="zone-lat">
            <Input id="zone-lat" type="number" step="any" {...register("lat", { valueAsNumber: true })} />
          </Field>
          <Field label="Longitude" htmlFor="zone-lng">
            <Input id="zone-lng" type="number" step="any" {...register("lng", { valueAsNumber: true })} />
          </Field>
        </div>
        <Field label="Address" htmlFor="zone-address" error={errors.address?.message}>
          <Input id="zone-address" placeholder="Optional" {...register("address")} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Working hours from" htmlFor="zone-wh-start" hint="Optional">
            <Input id="zone-wh-start" type="time" {...register("whStart")} />
          </Field>
          <Field label="Working hours to" htmlFor="zone-wh-end" error={errors.whEnd?.message}>
            <Input id="zone-wh-end" type="time" {...register("whEnd")} />
          </Field>
        </div>
        {isRole("company_owner", "company_admin") && (
          <Field label="Zone supervisors" htmlFor="zone-sups" hint="They see everyone assigned to this zone." error={errors.supervisorUserIds?.message}>
            <Controller
              control={form.control}
              name="supervisorUserIds"
              render={({ field }) => (
                <MultiSelect id="zone-sups" value={field.value} onChange={field.onChange} options={supervisorOptions} placeholder="No supervisors" emptyText="Invite supervisors under Team first." />
              )}
            />
          </Field>
        )}
        <Controller
          control={form.control}
          name="active"
          render={({ field }) => (
            <label className="flex items-center justify-between gap-4 rounded-lg border border-line p-3">
              <span>
                <span className="block text-sm font-medium text-ink">Active</span>
                <span className="block text-xs text-muted">Inactive zones are ignored for check-in and geofence alerts.</span>
              </span>
              <Switch checked={field.value} onCheckedChange={field.onChange} aria-label="Active" />
            </label>
          )}
        />
      </form>
    </Sheet>
  );
}
