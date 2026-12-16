"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Check, ChevronLeft, ChevronRight, ClipboardList, History, MapPin, Pencil, Plus, Search, X } from "lucide-react";
import { ATTENDANCE_STATUSES } from "@chefotrack/shared-types";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { addDays, minutes } from "@/lib/format";

const RECHECKIN_LABEL: Record<string, string> = {
  more_work: "More work to finish",
  called_back: "Called back to work",
  checked_out_by_mistake: "Checked out by mistake",
  travel_for_work: "Travel for work",
  other: "Other",
};
import { attendanceFlag, attendanceState, attendanceStatus, trackingState } from "@/lib/labels";
import { useApiMutation, useEmployeeOptions, useSettings, useZonesOn } from "@/lib/queries";
import { refName, type Attendance, type BreakRecord, type Correction, type Employee, type Paged, type Ref, type TrackingSession } from "@/lib/types";
import { cn, titleCase } from "@/lib/utils";
import { RequirePerm } from "@/components/shell/guard";
import { ManualEntryDialog, type ManualPreset } from "@/components/attendance/manual-entry";
import { DetailSheet, Flags } from "@/components/attendance/day-detail-sheet";
import { Avatar } from "@/components/ui/avatar";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { Dialog, Sheet } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Skeleton, TableSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Pagination, Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Segmented, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function AttendancePage() {
  return (
    <RequirePerm perm="attendance.view" what="attendance">
      <Suspense>
        <AttendanceInner />
      </Suspense>
    </RequirePerm>
  );
}

function AttendanceInner() {
  const { can } = useAuth();
  const router = useRouter();
  const sp = useSearchParams();
  const tab = sp.get("tab") ?? "daily";
  const [detail, setDetail] = useState<string | null>(null);
  const [manual, setManual] = useState<ManualPreset | null | undefined>(undefined);
  return (
    <>
      <PageHeader
        title="Attendance"
        description="Check-ins and check-outs recorded by the field app, in the company time zone."
        actions={
          can("attendance.manage") && (
            <Button onClick={() => setManual(null)}>
              <Plus /> Manual entry
            </Button>
          )
        }
      />
      <Tabs value={tab} onValueChange={(v) => router.replace(`/attendance?tab=${v}`, { scroll: false })}>
        <TabsList>
          <TabsTrigger value="daily">Daily register</TabsTrigger>
          <TabsTrigger value="records">Records</TabsTrigger>
          <TabsTrigger value="corrections">Correction requests</TabsTrigger>
        </TabsList>
        <TabsContent value="daily">
          <DailyRegister onOpen={setDetail} onManual={setManual} />
        </TabsContent>
        <TabsContent value="records">
          <Records onOpen={setDetail} />
        </TabsContent>
        <TabsContent value="corrections">
          <Corrections />
        </TabsContent>
      </Tabs>
      <DetailSheet id={detail} onClose={() => setDetail(null)} onEdit={(p) => setManual(p)} />
      <ManualEntryDialog open={manual !== undefined} onOpenChange={(o) => !o && setManual(undefined)} preset={manual} />
    </>
  );
}

type DailyRow = { employee: Employee & { departmentId?: Ref | null }; attendance: Attendance | null; status: string };

function DailyRegister({ onOpen, onManual }: { onOpen: (id: string) => void; onManual: (p: ManualPreset) => void }) {
  const { fmt, can } = useAuth();
  const [date, setDate] = useState(fmt.today());
  const [dept, setDept] = useState("");
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const settings = useSettings();
  const query = useQuery({
    queryKey: ["attendance", "daily", date, dept],
    queryFn: () => api.get<{ date: string; counts: Record<string, number>; rows: DailyRow[] }>("/attendance/daily", { date, departmentId: dept }),
    placeholderData: keepPreviousData,
    refetchInterval: date === fmt.today() ? 60_000 : false,
  });
  const rows = (query.data?.rows ?? []).filter(
    (r) => (!status || r.status === status) && (!q || `${r.employee.name} ${r.employee.code}`.toLowerCase().includes(q.toLowerCase())),
  );
  const counts = query.data?.counts ?? {};
  const order = ["present", "late", "half_day", "pending", "absent", "on_leave", "incomplete", "weekly_off", "holiday"];
  return (
    <Card>
      <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" aria-label="Previous day" onClick={() => setDate(addDays(date, -1))}>
            <ChevronLeft />
          </Button>
          <Input type="date" value={date} max={fmt.today()} onChange={(e) => e.target.value && setDate(e.target.value)} className="w-44" aria-label="Date" />
          <Button variant="outline" size="icon" aria-label="Next day" disabled={date >= fmt.today()} onClick={() => setDate(addDays(date, 1))}>
            <ChevronRight />
          </Button>
        </div>
        <div className="lg:w-60">
          <Input icon={<Search />} placeholder="Search employee" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search employee" />
        </div>
        <Select aria-label="Department" value={dept} onChange={(e) => setDept(e.target.value)} className="lg:ml-auto lg:w-52">
          <option value="">All departments</option>
          {settings.data?.departments.map((d) => (
            <option key={d._id} value={d._id}>
              {d.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex flex-wrap gap-2 border-b border-line px-4 py-3">
        <button type="button" onClick={() => setStatus("")} className={chip(status === "")}>
          All <span className="tabular-nums">{query.data?.rows.length ?? 0}</span>
        </button>
        {order
          .filter((s) => counts[s])
          .map((s) => (
            <button key={s} type="button" onClick={() => setStatus(status === s ? "" : s)} className={chip(status === s)}>
              {attendanceStatus[s]?.label ?? s} <span className="tabular-nums">{counts[s]}</span>
            </button>
          ))}
      </div>
      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : query.isLoading ? (
        <TableSkeleton />
      ) : rows.length === 0 ? (
        <EmptyState icon={<ClipboardList />} title={query.data?.rows.length ? "Nobody matches" : "No employees yet"} description={query.data?.rows.length ? "Change the filter." : "Active employees appear here every day."} />
      ) : (
        <Table>
          <THead>
            <tr>
              <TH>Employee</TH>
              <TH>Status</TH>
              <TH>Check-in</TH>
              <TH>Check-out</TH>
              <TH>Worked</TH>
              <TH>Break</TH>
              <TH>Flags</TH>
              <TH className="w-px" />
            </tr>
          </THead>
          <TBody>
            {rows.map((r) => {
              const a = r.attendance;
              return (
                <TR key={r.employee._id} className={cn(a && "cursor-pointer")} onClick={() => a && onOpen(a._id)}>
                  <TD>
                    <span className="flex items-center gap-3">
                      <Avatar name={r.employee.name} src={r.employee.photoUrl} size={30} />
                      <span>
                        <span className="block font-medium text-ink">{r.employee.name}</span>
                        <span className="block text-xs text-muted">
                          {r.employee.code}
                          {r.employee.departmentId ? ` · ${refName(r.employee.departmentId)}` : ""}
                        </span>
                      </span>
                    </span>
                  </TD>
                  <TD>
                    <span className="flex flex-wrap items-center gap-1">
                      <StatusBadge map={attendanceStatus} value={r.status} />
                      {a && a.state !== "closed" && <StatusBadge map={attendanceState} value={a.state} />}
                    </span>
                  </TD>
                  <TD className="whitespace-nowrap">
                    {fmt.time(a?.checkIn?.at)}
                    {a?.late && <span className="block text-xs text-amber-700">{minutes(a.lateMinutes)} late</span>}
                    {!!a?.resumes?.length && (
                      <span className="block text-xs text-blue-700">
                        Checked in again{a.resumes.length > 1 ? ` ×${a.resumes.length}` : ""}
                      </span>
                    )}
                  </TD>
                  <TD className="whitespace-nowrap">
                    {fmt.time(a?.checkOut?.at)}
                    {a?.earlyDeparture && <span className="block text-xs text-amber-700">{minutes(a.earlyMinutes)} early</span>}
                  </TD>
                  <TD>{a ? minutes(a.workedMinutes) : "—"}</TD>
                  <TD>{a ? minutes(a.breakMinutes) : "—"}</TD>
                  <TD>
                    <Flags a={a} />
                  </TD>
                  <TD onClick={(e) => e.stopPropagation()}>
                    {can("attendance.manage") && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Edit attendance for ${r.employee.name}`}
                        onClick={() => onManual({ employeeId: r.employee._id, employeeName: r.employee.name, date, attendance: a })}
                      >
                        <Pencil />
                      </Button>
                    )}
                  </TD>
                </TR>
              );
            })}
          </TBody>
        </Table>
      )}
    </Card>
  );
}

const chip = (on: boolean) =>
  cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium", on ? "border-brand-500 bg-brand-50 text-brand-700" : "border-line text-muted hover:text-ink");

function Records({ onOpen }: { onOpen: (id: string) => void }) {
  const { fmt } = useAuth();
  const [from, setFrom] = useState(addDays(fmt.today(), -6));
  const [to, setTo] = useState(fmt.today());
  const [employeeId, setEmployeeId] = useState("");
  const [status, setStatus] = useState("");
  const [flag, setFlag] = useState("");
  const [page, setPage] = useState(1);
  const emps = useEmployeeOptions();
  const params = { from, to, employeeId, status, flag, page, limit: 25 };
  const q = useQuery({ queryKey: ["attendance", "list", params], queryFn: () => api.get<Paged<Attendance>>("/attendance", params), placeholderData: keepPreviousData });
  const set = (fn: () => void) => (fn(), setPage(1));
  return (
    <Card>
      <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-2 lg:grid-cols-5">
        <Input type="date" value={from} max={to} onChange={(e) => e.target.value && set(() => setFrom(e.target.value))} aria-label="From" />
        <Input type="date" value={to} min={from} max={fmt.today()} onChange={(e) => e.target.value && set(() => setTo(e.target.value))} aria-label="To" />
        <Select aria-label="Employee" value={employeeId} onChange={(e) => set(() => setEmployeeId(e.target.value))}>
          <option value="">All employees</option>
          {(emps.data ?? []).map((e) => (
            <option key={e._id} value={e._id}>
              {e.name}
            </option>
          ))}
        </Select>
        <Select aria-label="Status" value={status} onChange={(e) => set(() => setStatus(e.target.value))}>
          <option value="">Any status</option>
          {ATTENDANCE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {attendanceStatus[s]?.label ?? s}
            </option>
          ))}
        </Select>
        <Select aria-label="Flag" value={flag} onChange={(e) => set(() => setFlag(e.target.value))}>
          <option value="">Any flag</option>
          {Object.entries(attendanceFlag).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </Select>
      </div>
      {q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.isLoading ? (
        <TableSkeleton />
      ) : !q.data?.items.length ? (
        <EmptyState icon={<ClipboardList />} title="No attendance records" description="Try a wider date range or fewer filters." />
      ) : (
        <>
          <Table>
            <THead>
              <tr>
                <TH>Date</TH>
                <TH>Employee</TH>
                <TH>Status</TH>
                <TH>Check-in</TH>
                <TH>Check-out</TH>
                <TH>Worked</TH>
                <TH>Overtime</TH>
                <TH>Flags</TH>
              </tr>
            </THead>
            <TBody>
              {q.data.items.map((a) => (
                <TR key={a._id} className="cursor-pointer" onClick={() => onOpen(a._id)}>
                  <TD className="whitespace-nowrap">{fmt.day(a.date, "EEE, d LLL")}</TD>
                  <TD>
                    <span className="block font-medium text-ink">{refName(a.employeeId)}</span>
                    <span className="block text-xs text-muted">{typeof a.employeeId === "object" ? a.employeeId.code : ""}</span>
                  </TD>
                  <TD>
                    <StatusBadge map={attendanceStatus} value={a.status} />
                  </TD>
                  <TD>{fmt.time(a.checkIn?.at)}</TD>
                  <TD>{fmt.time(a.checkOut?.at)}</TD>
                  <TD>{minutes(a.workedMinutes)}</TD>
                  <TD>{a.overtimeMinutes ? minutes(a.overtimeMinutes) : "—"}</TD>
                  <TD>
                    <Flags a={a} />
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
          <Pagination page={q.data.page} limit={q.data.limit} total={q.data.total} onPage={setPage} />
        </>
      )}
    </Card>
  );
}

function Corrections() {
  const { fmt, can } = useAuth();
  const [status, setStatus] = useState<"pending" | "approved" | "rejected" | "">("pending");
  const [page, setPage] = useState(1);
  const [decide, setDecide] = useState<{ c: Correction; decision: "approve" | "reject" } | null>(null);
  const [note, setNote] = useState("");
  const params = { status, page, limit: 25 };
  const q = useQuery({ queryKey: ["attendance", "corrections", params], queryFn: () => api.get<Paged<Correction>>("/attendance/corrections/list", params), placeholderData: keepPreviousData });
  const act = useApiMutation((v: { id: string; decision: string; note: string }) => api.post(`/attendance/corrections/${v.id}/${v.decision}`, { note: v.note }), {
    success: (_d, v) => (v.decision === "approve" ? "Correction approved — attendance updated" : "Correction rejected"),
    invalidate: [["attendance"], ["dashboard"]],
    onSuccess: () => setDecide(null),
  });
  return (
    <Card>
      <div className="border-b border-line p-4">
        <Segmented
          value={status}
          onChange={(v) => (setStatus(v), setPage(1))}
          options={[
            { value: "pending", label: "Pending" },
            { value: "approved", label: "Approved" },
            { value: "rejected", label: "Rejected" },
            { value: "", label: "All" },
          ]}
        />
      </div>
      {q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : q.isLoading ? (
        <TableSkeleton />
      ) : !q.data?.items.length ? (
        <EmptyState icon={<Check />} title={status === "pending" ? "No pending corrections" : "Nothing here"} description="Employees request corrections from the field app when a check-in or check-out was missed or wrong." />
      ) : (
        <>
          <Table>
            <THead>
              <tr>
                <TH>Employee</TH>
                <TH>Day</TH>
                <TH>Requested</TH>
                <TH>Reason</TH>
                <TH>Status</TH>
                <TH className="w-px" />
              </tr>
            </THead>
            <TBody>
              {q.data.items.map((c) => (
                <TR key={c._id}>
                  <TD>
                    <span className="block font-medium text-ink">{refName(c.employeeId)}</span>
                    <span className="block text-xs text-muted">requested {fmt.ago(c.createdAt)}</span>
                  </TD>
                  <TD className="whitespace-nowrap">{fmt.day(c.date, "EEE, d LLL")}</TD>
                  <TD className="whitespace-nowrap text-sm">
                    {c.requestedCheckIn && <span className="block">In {fmt.time(c.requestedCheckIn)}</span>}
                    {c.requestedCheckOut && <span className="block">Out {fmt.shortDateTime(c.requestedCheckOut)}</span>}
                  </TD>
                  <TD className="max-w-xs">
                    <span className="line-clamp-2">{c.reason}</span>
                    {c.reviewNote && <span className="block text-xs text-muted">Note: {c.reviewNote}</span>}
                  </TD>
                  <TD>
                    <Badge tone={c.status === "approved" ? "success" : c.status === "rejected" ? "danger" : "warning"}>{titleCase(c.status)}</Badge>
                  </TD>
                  <TD>
                    {c.status === "pending" && can("corrections.approve") && (
                      <span className="flex gap-1">
                        <Button size="sm" variant="outline" onClick={() => (setNote(""), setDecide({ c, decision: "approve" }))}>
                          <Check /> Approve
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => (setNote(""), setDecide({ c, decision: "reject" }))}>
                          <X /> Reject
                        </Button>
                      </span>
                    )}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
          <Pagination page={q.data.page} limit={q.data.limit} total={q.data.total} onPage={setPage} />
        </>
      )}
      <Dialog
        open={!!decide}
        onOpenChange={(o) => !o && setDecide(null)}
        size="sm"
        title={decide?.decision === "approve" ? "Approve correction?" : "Reject correction?"}
        description={decide?.decision === "approve" ? "The attendance record is updated with the requested times." : "The employee is told it was rejected."}
        footer={
          <>
            <Button variant="outline" onClick={() => setDecide(null)}>
              Cancel
            </Button>
            <Button
              variant={decide?.decision === "approve" ? "primary" : "danger"}
              loading={act.isPending}
              onClick={() => decide && act.mutate({ id: decide.c._id, decision: decide.decision, note })}
            >
              {decide?.decision === "approve" ? "Approve" : "Reject"}
            </Button>
          </>
        }
      >
        <Field label="Note to the employee" htmlFor="corr-note" hint="Optional">
          <Textarea id="corr-note" rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
      </Dialog>
    </Card>
  );
}

