"use client";

import { useFeatureOn } from "@/lib/queries";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { useSettings } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";
import { CompanyProfile, OrgLists, Shifts } from "@/components/settings/company-sections";
import { AttendanceRules, BreakRules, FeatureSwitches, Holidays, LeaveQuotas, NotificationRules, Retention, RolePermissions, TrackingRules } from "@/components/settings/rules-sections";
import { AccountSecurity, DataAndCompany, Support } from "@/components/settings/account-sections";
import { TaskSettingsSection } from "@/components/settings/task-sections";
import type { SettingsResponse } from "@/lib/types";

type Tab = { key: string; label: string; group: string; ownerOnly?: boolean; feature?: "tracking" | "workforce"; needsSettings: boolean; render: (d: SettingsResponse) => React.ReactNode };

const TABS: Tab[] = [
  { key: "company", label: "Company profile", group: "Company", needsSettings: true, render: (d) => <CompanyProfile data={d} /> },
  { key: "shifts", label: "Shifts", group: "Company", needsSettings: true, feature: "workforce", render: (d) => <Shifts data={d} /> },
  { key: "org", label: "Departments & designations", group: "Company", needsSettings: true, render: (d) => <OrgLists data={d} /> },
  { key: "holidays", label: "Holidays", group: "Company", needsSettings: true, feature: "workforce", render: (d) => <Holidays data={d} /> },
  { key: "features", label: "Modules & features", group: "Rules", needsSettings: true, render: (d) => <FeatureSwitches data={d} /> },
  { key: "attendance", label: "Attendance rules", group: "Rules", needsSettings: true, feature: "workforce", render: (d) => <AttendanceRules data={d} /> },
  { key: "tracking", label: "Tracking", group: "Rules", needsSettings: true, feature: "tracking", render: (d) => <TrackingRules data={d} /> },
  { key: "tasks", label: "Tasks", group: "Rules", needsSettings: true, feature: "workforce", render: (d) => <TaskSettingsSection data={d} /> },
  { key: "breaks", label: "Breaks", group: "Rules", needsSettings: true, feature: "workforce", render: (d) => <BreakRules data={d} /> },
  { key: "leave", label: "Leave quotas", group: "Rules", needsSettings: true, feature: "workforce", render: (d) => <LeaveQuotas data={d} /> },
  { key: "notifications", label: "Notifications", group: "Rules", needsSettings: true, render: (d) => <NotificationRules data={d} /> },
  { key: "permissions", label: "Role permissions", group: "Rules", needsSettings: true, render: (d) => <RolePermissions data={d} /> },
  { key: "retention", label: "Data retention", group: "Data", needsSettings: true, render: (d) => <Retention data={d} /> },
  { key: "data", label: "Export & deactivate", group: "Data", ownerOnly: true, needsSettings: false, render: () => <DataAndCompany /> },
  { key: "account", label: "Account & security", group: "You", needsSettings: false, render: () => <AccountSecurity /> },
  { key: "support", label: "Support", group: "You", needsSettings: false, render: () => <Support /> },
];

export default function SettingsPage() {
  return (
    <Suspense>
      <Settings />
    </Suspense>
  );
}

function Settings() {
  const { isRole } = useAuth();
  const router = useRouter();
  const sp = useSearchParams();
  const settings = useSettings();
  const featureOn = useFeatureOn();
  const tabs = TABS.filter((t) => (!t.ownerOnly || isRole("company_owner")) && (!t.feature || featureOn(t.feature)));
  const active = tabs.find((t) => t.key === sp.get("tab")) ?? tabs[0];
  const go = (k: string) => router.replace(`/settings?tab=${k}`, { scroll: false });
  const groups = [...new Set(tabs.map((t) => t.group))];

  let body: React.ReactNode;
  if (!active.needsSettings) body = active.render(settings.data as SettingsResponse);
  else if (settings.isError) body = <ErrorState error={settings.error} onRetry={() => settings.refetch()} />;
  else if (!settings.data) body = <Skeleton className="h-96" />;
  else body = active.render(settings.data);

  return (
    <>
      <PageHeader title="Settings" description="Company rules, tracking behaviour and your own account." />
      <div className="mb-4 lg:hidden">
        <Select value={active.key} onChange={(e) => go(e.target.value)} aria-label="Settings section">
          {groups.map((g) => (
            <optgroup key={g} label={g}>
              {tabs
                .filter((t) => t.group === g)
                .map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
            </optgroup>
          ))}
        </Select>
      </div>
      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav className="hidden lg:block" aria-label="Settings sections">
          {groups.map((g) => (
            <div key={g} className="mb-5">
              <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">{g}</p>
              <ul className="space-y-0.5">
                {tabs
                  .filter((t) => t.group === g)
                  .map((t) => (
                    <li key={t.key}>
                      <button
                        type="button"
                        onClick={() => go(t.key)}
                        aria-current={t.key === active.key ? "page" : undefined}
                        className={cn(
                          "w-full rounded-lg px-3 py-1.5 text-left text-sm",
                          t.key === active.key ? "bg-brand-50 font-medium text-brand-700" : "text-muted hover:bg-surface hover:text-ink",
                        )}
                      >
                        {t.label}
                      </button>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="min-w-0">{body}</div>
      </div>
    </>
  );
}
