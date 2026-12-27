"use client";

import { useMutation, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { api, ApiError, errorMessage } from "./api";
import { useAuth } from "./auth";
import { toast } from "@/components/ui/toast";
import type { Employee, Paged, SettingsResponse, StaffUser, Zone } from "./types";

/* Shared lookups used by many pages (pickers, filters). */

export function useSettings(enabled = true) {
  const { isRole } = useAuth();
  return useQuery({
    queryKey: ["settings"],
    queryFn: () => api.get<SettingsResponse>("/settings"),
    enabled: enabled && isRole("company_owner", "company_admin", "supervisor", "accountant", "manager"),
    staleTime: 60_000,
  });
}

/** Work zones are an opt-in feature (Settings → Features). Off, or still loading: zone parts stay hidden. */
/**
 * Whether a company feature is on. Breaks, Zones and Tasks are opt-in (off until the owner turns them
 * on); the rest are on unless turned off, which also covers companies saved before a switch existed.
 */
export type SidebarFeature = "zones" | "tasks" | "breaks" | "leaves" | "sops" | "attendance" | "customers" | "billing" | "tracking" | "workforce" | "quotations" | "workOrders" | "invoices" | "payments" | "creditNotes" | "financeReports";
const OPT_IN: SidebarFeature[] = ["zones", "tasks", "breaks", "customers", "billing"];
/** Parts of the Employee tracking module: all off while the module is off. */
const WORKFORCE: SidebarFeature[] = ["workforce", "zones", "tasks", "breaks", "leaves", "sops", "attendance", "tracking"];
const BIZ: SidebarFeature[] = ["quotations", "workOrders", "invoices", "payments", "creditNotes", "financeReports"];
export function useFeatureOn(): (f: SidebarFeature) => boolean {
  const f = useSettings().data?.settings.features as Partial<Record<SidebarFeature, boolean>> | undefined;
  return (k) => {
    if (WORKFORCE.includes(k) && f?.workforce === false) return false;
    // Billing needs the customer list, so it brings Customers with it.
    if (k === "customers") return f?.customers === true || f?.billing === true;
    // The sections of Quotation & Billing: only while billing is on; credit notes need invoices.
    if (BIZ.includes(k)) return f?.billing === true && f?.[k] !== false && !(k === "creditNotes" && f?.invoices === false);
    return OPT_IN.includes(k) ? f?.[k] === true : f?.[k] !== false;
  };
}

export function useZonesOn() {
  const s = useSettings();
  return s.data?.settings.features?.zones === true;
}

/** Up to 200 employees for pickers (the API's page limit). */
export function useEmployeeOptions(enabled = true) {
  const { can } = useAuth();
  return useQuery({
    queryKey: ["employees", "options"],
    queryFn: () => api.get<Paged<Employee>>("/employees", { limit: 200 }),
    enabled: enabled && can("employees.view"),
    staleTime: 60_000,
    select: (d) => d.items,
  });
}

export function useZones(includeInactive = true, enabled = true) {
  const { can } = useAuth();
  return useQuery({
    queryKey: ["zones", { includeInactive }],
    queryFn: () => api.get<{ items: Zone[] }>("/zones", { includeInactive: includeInactive ? "true" : undefined }),
    enabled: enabled && can("zones.view"),
    staleTime: 30_000,
    select: (d) => d.items,
  });
}

export function useStaffUsers(enabled = true) {
  const { isRole } = useAuth();
  return useQuery({
    queryKey: ["users"],
    queryFn: () => api.get<{ items: StaffUser[] }>("/users"),
    enabled: enabled && isRole("company_owner", "company_admin"),
    staleTime: 30_000,
    select: (d) => d.items,
  });
}

/** Copy server-side field errors (`VALIDATION` details[].path) onto a react-hook-form form. Returns true if any matched. */
export function applyServerErrors<T extends FieldValues>(err: unknown, setError: UseFormSetError<T>, fields: readonly string[]): boolean {
  if (!(err instanceof ApiError)) return false;
  let hit = false;
  for (const issue of err.fieldIssues) {
    const top = issue.path.split(".")[0];
    const key = fields.includes(issue.path) ? issue.path : fields.includes(top) ? top : null;
    if (key) {
      setError(key as Path<T>, { type: "server", message: issue.message });
      hit = true;
    }
  }
  return hit;
}

/** A mutation that toasts its outcome and invalidates the given query keys. */
export function useApiMutation<TVars, TData = unknown>(
  fn: (v: TVars) => Promise<TData>,
  opts: { success?: string | ((d: TData, v: TVars) => string | null); invalidate?: QueryKey[]; onSuccess?: (d: TData, v: TVars) => void; onError?: (e: unknown, v: TVars) => boolean | void; toastErrors?: boolean } = {},
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (d, v) => {
      for (const k of opts.invalidate ?? []) qc.invalidateQueries({ queryKey: k });
      const msg = typeof opts.success === "function" ? opts.success(d, v) : opts.success;
      if (msg) toast.success(msg);
      opts.onSuccess?.(d, v);
    },
    onError: (e, v) => {
      if (opts.onError?.(e, v) === true || opts.toastErrors === false) return;
      toast.error(errorMessage(e));
    },
  });
}
