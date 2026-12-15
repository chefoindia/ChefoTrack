"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FileDown, FileSpreadsheet, FileText, Lock } from "lucide-react";
import { api, ApiError, downloadFile, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { addDays, monthStart } from "@/lib/format";
import { useEmployeeOptions, useSettings } from "@/lib/queries";
import type { ReportTable } from "@/lib/types";
import { cn } from "@/lib/utils";
import { RequirePerm } from "@/components/shell/guard";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, PageHeader } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { Skeleton, TableSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";

export default function ReportsPage() {
  return (
    <RequirePerm perm="reports.view" what="reports">
      <Reports />
    </RequirePerm>
  );
}

const PRESETS = [
  { key: "today", label: "Today" },
  { key: "7", label: "Last 7 days" },
  { key: "30", label: "Last 30 days" },
  { key: "month", label: "This month" },
] as const;

const PREVIEW_ROWS = 100;
const MAX_DAYS = 93;

function Reports() {
  const { fmt, can } = useAuth();
  const today = fmt.today();
  const [type, setType] = useState("attendance");
  const [from, setFrom] = useState(addDays(today, -6));
  const [to, setTo] = useState(today);
  const [employeeId, setEmployeeId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const emps = useEmployeeOptions();
  const settings = useSettings();
  const types = useQuery({ queryKey: ["reports", "types"], queryFn: () => api.get<{ types: { key: string; label: string }[] }>("/reports"), staleTime: Infinity });

  const span = (Date.parse(to) - Date.parse(from)) / 86_400_000 + 1;
  const rangeError = from > to ? "Start date is after the end date." : span > MAX_DAYS ? `Choose ${MAX_DAYS} days or fewer.` : null;
  const params = { from, to, employeeId, departmentId, format: "json" };
  const preview = useQuery({
    queryKey: ["reports", type, params],
    queryFn: () => api.get<ReportTable>(`/reports/${type}`, params),
    enabled: !rangeError,
  });

  const preset = (k: (typeof PRESETS)[number]["key"]) => {
    setTo(today);
    setFrom(k === "today" ? today : k === "month" ? monthStart(today) : addDays(today, -(Number(k) - 1)));
  };
  const download = async (format: "csv" | "xlsx" | "pdf") => {
    setBusy(format);
    try {
      await downloadFile(`/reports/${type}`, { ...params, format }, `chefotrack-${type}-${from}-${to}.${format}`);
      toast.success(`${format.toUpperCase()} downloaded`);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };
  const planLocked = preview.error instanceof ApiError && preview.error.code === "PLAN_FEATURE";
  const t = preview.data;

  return (
    <>
      <PageHeader
        title="Reports"
        description="Preview any report, then download it as CSV, Excel or PDF."
        actions={
          can("reports.export") && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => download("csv")} loading={busy === "csv"} disabled={!!rangeError || !!busy || planLocked}>
                <FileDown /> CSV
              </Button>
              <Button variant="outline" onClick={() => download("xlsx")} loading={busy === "xlsx"} disabled={!!rangeError || !!busy || planLocked}>
                <FileSpreadsheet /> Excel
              </Button>
              <Button variant="outline" onClick={() => download("pdf")} loading={busy === "pdf"} disabled={!!rangeError || !!busy || planLocked}>
                <FileText /> PDF
              </Button>
            </div>
          )
        }
      />
      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <Card className="h-fit">
          <CardHeader title="Report" />
          {types.isLoading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-8" />
              ))}
            </div>
          ) : types.isError ? (
            <ErrorState error={types.error} onRetry={() => types.refetch()} />
          ) : (
            <ul className="p-2">
              {types.data!.types.map((r) => (
                <li key={r.key}>
                  <button
                    type="button"
                    onClick={() => setType(r.key)}
                    aria-current={type === r.key ? "true" : undefined}
                    className={cn("w-full rounded-lg px-3 py-2 text-left text-sm", type === r.key ? "bg-brand-50 font-medium text-brand-700" : "text-muted hover:bg-surface hover:text-ink")}
                  >
                    {r.label}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <div className="min-w-0 space-y-4">
          <Card>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
              <div className="flex items-center gap-2">
                <Input type="date" value={from} max={today} onChange={(e) => e.target.value && setFrom(e.target.value)} aria-label="From" className="w-40" />
                <span className="text-muted">–</span>
                <Input type="date" value={to} max={today} onChange={(e) => e.target.value && setTo(e.target.value)} aria-label="To" className="w-40" />
              </div>
              <div className="flex flex-wrap gap-1">
                {PRESETS.map((p) => (
                  <button key={p.key} type="button" onClick={() => preset(p.key)} className="rounded-md px-2 py-1 text-xs text-brand-600 hover:bg-brand-50">
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="grid w-full grid-cols-2 gap-2 sm:w-96 2xl:ml-auto">
                <Select aria-label="Department" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
                  <option value="">All departments</option>
                  {settings.data?.departments.map((d) => (
                    <option key={d._id} value={d._id}>
                      {d.name}
                    </option>
                  ))}
                </Select>
                <Select aria-label="Employee" value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
                  <option value="">All employees</option>
                  {(emps.data ?? []).map((e) => (
                    <option key={e._id} value={e._id}>
                      {e.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            {rangeError && <p className="border-t border-line px-4 py-2 text-sm text-danger-600">{rangeError}</p>}
          </Card>
          <Card>
            <CardHeader
              title={t?.title ?? types.data?.types.find((x) => x.key === type)?.label ?? "Report"}
              description={t ? `${fmt.day(from, "d LLL yyyy")} – ${fmt.day(to, "d LLL yyyy")} · ${t.rows.length} row${t.rows.length === 1 ? "" : "s"}${t.rows.length > PREVIEW_ROWS ? ` (showing the first ${PREVIEW_ROWS})` : ""}` : undefined}
            />
            {rangeError ? (
              <EmptyState title="Fix the date range to see the report" />
            ) : planLocked ? (
              <EmptyState icon={<Lock />} title="Not included in your plan" description={errorMessage(preview.error)} />
            ) : preview.isError ? (
              <ErrorState error={preview.error} onRetry={() => preview.refetch()} />
            ) : preview.isLoading ? (
              <TableSkeleton />
            ) : !t?.rows.length ? (
              <EmptyState title="No data for this period" description="Try a wider range or different filters." />
            ) : (
              <Table>
                <THead>
                  <tr>
                    {t.columns.map((c) => (
                      <TH key={c.key}>{c.label}</TH>
                    ))}
                  </tr>
                </THead>
                <TBody>
                  {t.rows.slice(0, PREVIEW_ROWS).map((row, i) => (
                    <TR key={i}>
                      {t.columns.map((c) => (
                        <TD key={c.key} className="whitespace-nowrap">
                          {row[c.key] ?? "—"}
                        </TD>
                      ))}
                    </TR>
                  ))}
                </TBody>
              </Table>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
