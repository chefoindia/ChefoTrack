"use client";

import { usePathname } from "next/navigation";
import { CircleHelp } from "lucide-react";
import { Button } from "@/components/ui/button";

/* Contextual help: the top bar's "Help" opens the documentation for the page you are on.
   Longest matching prefix wins; anything unmatched opens the docs home. */
const HELP: [string, string][] = [
  ["/dashboard", "getting-started/dashboard"],
  ["/live", "location/live-tracking"],
  ["/history", "location/location-history"],
  ["/zones", "zones/create-work-zone"],
  ["/tasks", "tasks/create-and-assign-tasks"],
  ["/sops", "sops/create-sops"],
  ["/employees", "employees/add-and-invite-employees"],
  ["/attendance", "attendance/check-in-check-out"],
  ["/breaks", "attendance/breaks"],
  ["/leaves", "leaves/approve-leave"],
  ["/reports", "reports/overview"],
  ["/users", "users-roles"],
  ["/audit", "settings"],
  ["/billing", "subscription"],
  ["/settings", "settings"],
  ["/notifications", "settings"],
  ["/business/customers", "customers/create-customers"],
  ["/business/quotations", "quotations/create-quotation"],
  ["/business/work-orders", "work-orders/convert-quotation-to-work-order"],
  ["/business/invoices", "invoices/create-invoice"],
  ["/business/payments", "payments/record-payment"],
  ["/business/credit-notes", "invoices/credit-notes"],
  ["/business/reports", "payments"],
  ["/business/templates", "pdf-templates/customize-template"],
  ["/business/settings", "settings/billing-settings"],
  ["/business", "quotations"],
  ["/admin", ""],
];

export function helpFor(path: string) {
  let best: [string, string] | null = null;
  for (const h of HELP) if ((path === h[0] || path.startsWith(`${h[0]}/`)) && (!best || h[0].length > best[0].length)) best = h;
  return `/docs${best?.[1] ? `/${best[1]}` : ""}`;
}

export function HelpLink() {
  const path = usePathname();
  return (
    <Button asChild variant="ghost" size="sm" className="text-muted hover:text-ink">
      <a href={helpFor(path)} target="_blank" rel="noopener" title="Help for this page">
        <CircleHelp className="size-4" />
        <span className="hidden sm:inline">Help</span>
      </a>
    </Button>
  );
}
