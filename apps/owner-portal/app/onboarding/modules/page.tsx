"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, BookOpenCheck, Navigation, CalendarDays, ClipboardList, Coffee, FileSignature, MapPinned, Receipt, Users, type LucideIcon } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApiMutation, useSettings } from "@/lib/queries";
import { Logo } from "@/components/brand";
import { RequireArea } from "@/components/shell/guard";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/states";
import { cn } from "@/lib/utils";
import { inrShort } from "@/lib/billing";
import { BILLING_MODULE_PRICE_FALLBACK, ModuleChargeDialog, type PaidModule } from "@/components/billing/module-charge-dialog";

/* "Choose your modules": right after sign-up, and again from Settings → Modules & features.
   Switching a module off hides it; nothing is deleted, and switching it on brings everything back. */

type Key = "workforce" | "tracking" | "attendance" | "zones" | "tasks" | "leaves" | "breaks" | "sops" | "customers" | "billing";
const MODULES: { key: Key; title: string; text: string; icon: LucideIcon; group: string }[] = [
  { key: "workforce", title: "Employee tracking", text: "The whole module for your team: check-in and check-out, live location, attendance, zones, tasks, leaves, breaks and SOPs.", icon: Navigation, group: "Team" },
  { key: "tracking", title: "Live location tracking", text: "Location during duty: live map, routes, kilometres travelled and location history. Off: only check-in and check-out record a place.", icon: MapPinned, group: "Team" },
  { key: "attendance", title: "Attendance", text: "Check-in and check-out from the phone, with the server's clock and the place.", icon: CalendarDays, group: "Team" },
  { key: "zones", title: "Work zones", text: "Mark sites on a map and see who is inside them.", icon: MapPinned, group: "Team" },
  { key: "tasks", title: "Tasks", text: "Assign work with a deadline and get photo proof back.", icon: ClipboardList, group: "Team" },
  { key: "leaves", title: "Leave requests", text: "Employees ask for leave from the app; you approve.", icon: BookOpenCheck, group: "Team" },
  { key: "breaks", title: "Breaks", text: "Start and end breaks from the phone.", icon: Coffee, group: "Team" },
  { key: "sops", title: "SOPs", text: "Your procedures, open on every phone.", icon: BookOpenCheck, group: "Team" },
  { key: "billing", title: "Quotation & Billing", text: "Customers, quotations, work orders, GST invoices, payments, receipts and reports.", icon: Receipt, group: "Business" },
  { key: "customers", title: "Customer list only", text: "Free: your customers with service locations, without quotations or invoices.", icon: Users, group: "Business" },
];

export default function ChooseModulesPage() {
  return (
    <RequireArea area="company">
      <Choose />
    </RequireArea>
  );
}

function Choose() {
  const router = useRouter();
  const qc = useQueryClient();
  const { isRole, role } = useAuth();
  const settings = useSettings();
  const [v, setV] = useState<Record<Key, boolean> | null>(null);
  const [askCharge, setAskCharge] = useState<PaidModule | null>(null);
  const [accepted, setAccepted] = useState<Record<PaidModule, boolean>>({ billing: false, workforce: false });
  const pricing = settings.data?.billing;
  const billingPrice = pricing?.addons?.billing?.price ?? BILLING_MODULE_PRICE_FALLBACK;
  const wasOn: Record<PaidModule, boolean> = { billing: settings.data?.settings.features?.billing === true, workforce: settings.data?.settings.features?.workforce !== false };
  useEffect(() => {
    if (!isRole("company_owner")) router.replace("/");
  }, [isRole, router]);
  useEffect(() => {
    const f = settings.data?.settings.features;
    if (f && !v) setV(Object.fromEntries(MODULES.map((m) => [m.key, m.key === "attendance" || m.key === "tracking" || m.key === "workforce" ? f[m.key] !== false : !!f[m.key]])) as Record<Key, boolean>);
  }, [settings.data, v]);
  const save = useApiMutation((b: Record<Key, boolean>) => {
    const turningOn = (["billing", "workforce"] as const).filter((m) => b[m] && !wasOn[m]);
    return api.post("/settings/onboarding/modules", turningOn.length ? { ...b, acceptCharges: turningOn.every((m) => accepted[m]) } : b);
  }, {
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["settings"] });
      router.replace(v?.billing && (!v.workforce || !v.attendance) ? "/business" : "/dashboard");
    },
  });
  const flip = (k: Key) => {
    // A paid module: show the price and get agreement before it is switched on.
    if ((k === "billing" || k === "workforce") && v && !v[k] && !wasOn[k] && !accepted[k]) return setAskCharge(k);
    setV((x) => {
      if (!x) return x;
      const n = { ...x, [k]: !x[k] };
      if (k === "billing" && n.billing) n.customers = true;
      if (k === "customers" && !n.customers) n.billing = false;
      return n;
    });
  };
  if (!isRole("company_owner") || !role) return null;
  return (
    <div className="min-h-dvh bg-surface px-5 py-8 sm:px-10">
      <div className="mx-auto max-w-4xl">
        <Logo />
        <h1 className="mt-10 text-2xl font-semibold tracking-tight text-ink">What will you use ChefoTrack for?</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">Pick what your company needs. You can change this any time under Settings → Modules & features. Switching a module off only hides it: nothing is deleted.</p>
        {!v ? (
          <div className="py-20">
            <Spinner label="Loading" />
          </div>
        ) : (
          <>
            {["Team", "Business"].map((g) => (
              <section key={g} className="mt-8">
                <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">{g === "Team" ? "Module 1 · Your team in the field" : "Module 2 · Customers and money"}</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {MODULES.filter((m) => m.group === g)
                    // The team's parts show while Employee tracking is on; "customer list only" while Quotation & Billing is off.
                    .filter((m) => (g !== "Team" || m.key === "workforce" || v.workforce) && !(m.key === "customers" && v.billing))
                    .map((m) => {
                    const on = v[m.key];
                    const Icon = m.icon;
                    return (
                      <button
                        key={m.key}
                        type="button"
                        role="switch"
                        aria-checked={on}
                        onClick={() => flip(m.key)}
                        className={cn(
                          "flex items-start gap-3 rounded-2xl border bg-white p-4 text-left shadow-xs transition",
                          (m.key === "workforce" || m.key === "billing") && "sm:col-span-2",
                          on ? "border-brand-400 ring-2 ring-brand-100" : "border-line hover:border-brand-200",
                        )}
                      >
                        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", on ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-500")}>
                          <Icon className="size-5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="font-medium text-ink">{m.title}</span>
                            <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", on ? "bg-brand-50 text-brand-700" : "bg-slate-100 text-slate-500")}>{on ? "On" : "Off"}</span>
                          </span>
                          <span className="mt-1 block text-sm text-muted">{m.text}</span>
                          {m.key === "workforce" && (
                            <span className="mt-2 block text-xs text-muted">
                              <span className="mr-1.5 rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">Paid · {inrShort(pricing?.pricePerEmployee ?? 99)} per employee / month</span>
                              Off: employees are not charged and the employee pages are hidden.
                            </span>
                          )}
                          {m.key === "billing" && (
                            <span className="mt-2 block text-xs text-muted">
                              <span className="mr-1.5 rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">Paid · {inrShort(billingPrice)}/month</span>
                              Turns Customers on as well.
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
            <ModuleChargeDialog
              open={!!askCharge}
              module={askCharge ?? "billing"}
              onOpenChange={(o) => !o && setAskCharge(null)}
              price={billingPrice}
              gstPercent={pricing?.gstPercent}
              pricePerEmployee={pricing?.pricePerEmployee}
              onConfirm={() => {
                const m = askCharge;
                if (!m) return;
                setAccepted((a) => ({ ...a, [m]: true }));
                setAskCharge(null);
                setV((x) => (x ? { ...x, [m]: true, ...(m === "billing" ? { customers: true } : {}) } : x));
              }}
            />
            <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
              <p className="flex items-center gap-2 text-sm text-muted">
                <FileSignature className="size-4" /> {[v.workforce && "Employee tracking", v.billing && "Quotation & Billing"].filter(Boolean).join(" + ") || "No paid module"} selected
              </p>
              <div className="flex gap-2">
                <Button variant="ghost" onClick={() => router.replace("/dashboard")}>
                  Decide later
                </Button>
                <Button size="lg" loading={save.isPending} onClick={() => save.mutate(v)}>
                  Continue <ArrowRight />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
