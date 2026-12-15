"use client";

import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Coffee } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { addDays, minutes } from "@/lib/format";
import { useEmployeeOptions, useSettings } from "@/lib/queries";
import { refName, type BreakRecord, type Paged } from "@/lib/types";
import { RequirePerm } from "@/components/shell/guard";
import { Badge } from "@/components/ui/badge";
import { Card, PageHeader } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { TableSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Pagination, Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Segmented } from "@/components/ui/tabs";

export default function BreaksPage() {
  return (
    <RequirePerm perm="breaks.view" what="breaks">
      <Breaks />
    </RequirePerm>
  );
}

function Breaks() {
  const { fmt } = useAuth();
  const [from, setFrom] = useState(fmt.today());
  const [to, setTo] = useState(fmt.today());
  const [employeeId, setEmployeeId] = useState("");
  const [open, setOpen] = useState<"" | "true">("");
  const [page, setPage] = useState(1);
  const emps = useEmployeeOptions();
  const settings = useSettings();
  const longAfter = settings.data?.settings.breaks.longBreakAlertMinutes ?? null;
  const params = { from: open ? undefined : from, to: open ? undefined : to, employeeId, open: open || undefined, page, limit: 25 };
  const q = useQuery({
    queryKey: ["breaks", params],
    queryFn: () => api.get<Paged<BreakRecord>>("/breaks", params),
    placeholderData: keepPreviousData,
    refetchInterval: open ? 30_000 : false,
  });
  const set = (fn: () => void) => (fn(), setPage(1));
  const now = Date.now();
  return (
    <>
      <PageHeader title="Breaks" description="Breaks taken from the field app. Ongoing breaks are counted until now." />
      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
          <Segmented
            value={open}
            onChange={(v) => set(() => setOpen(v))}
            options={[
              { value: "", label: "By date" },
              { value: "true", label: "On break now" },
            ]}
          />
          {!open && (
            <div className="flex items-center gap-2">
              <Input type="date" value={from} max={to} onChange={(e) => e.target.value && set(() => setFrom(e.target.value))} aria-label="From" className="w-40" />
              <span className="text-muted">–</span>
              <Input type="date" value={to} min={from} max={fmt.today()} onChange={(e) => e.target.value && set(() => setTo(e.target.value))} aria-label="To" className="w-40" />
              <button type="button" className="text-xs text-brand-600 hover:underline" onClick={() => set(() => (setFrom(addDays(fmt.today(), -6)), setTo(fmt.today())))}>
                Last 7 days
              </button>
            </div>
          )}
          <Select aria-label="Employee" value={employeeId} onChange={(e) => set(() => setEmployeeId(e.target.value))} className="lg:ml-auto lg:w-60">
            <option value="">All employees</option>
            {(emps.data ?? []).map((e) => (
              <option key={e._id} value={e._id}>
                {e.name}
              </option>
            ))}
          </Select>
        </div>
        {q.isError ? (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        ) : q.isLoading ? (
          <TableSkeleton />
        ) : !q.data?.items.length ? (
          <EmptyState icon={<Coffee />} title={open ? "Nobody is on a break" : "No breaks in this period"} />
        ) : (
          <>
            <Table>
              <THead>
                <tr>
                  <TH>Employee</TH>
                  <TH>Type</TH>
                  <TH>Started</TH>
                  <TH>Ended</TH>
                  <TH>Length</TH>
                </tr>
              </THead>
              <TBody>
                {q.data.items.map((b) => {
                  const len = b.endAt ? b.minutes : Math.round((now - Date.parse(b.startAt)) / 60000);
                  const long = longAfter != null && len > longAfter;
                  return (
                    <TR key={b._id}>
                      <TD>
                        <span className="block font-medium text-ink">{refName(b.employeeId)}</span>
                        <span className="block text-xs text-muted">{typeof b.employeeId === "object" ? b.employeeId.code : ""}</span>
                      </TD>
                      <TD className="capitalize">{b.type}</TD>
                      <TD className="whitespace-nowrap">{fmt.shortDateTime(b.startAt)}</TD>
                      <TD>{b.endAt ? fmt.time(b.endAt) : <Badge tone="accent" dot>Ongoing</Badge>}</TD>
                      <TD>
                        <span className={long ? "font-medium text-amber-700" : undefined}>{minutes(len)}</span>
                        {long && <span className="block text-xs text-amber-700">over {longAfter} min</span>}
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
            <Pagination page={q.data.page} limit={q.data.limit} total={q.data.total} onPage={setPage} />
          </>
        )}
      </Card>
    </>
  );
}
