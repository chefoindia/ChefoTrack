"use client";

import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { CalendarDays, Check, X } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { leaveStatus } from "@/lib/labels";
import { useApiMutation, useEmployeeOptions } from "@/lib/queries";
import { refId, refName, type LeaveBalance, type LeaveRequest, type Paged } from "@/lib/types";
import { titleCase } from "@/lib/utils";
import { RequirePerm } from "@/components/shell/guard";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, PageHeader } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field, Select, Textarea } from "@/components/ui/input";
import { Skeleton, TableSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Pagination, Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Segmented } from "@/components/ui/tabs";

export default function LeavesPage() {
  return (
    <RequirePerm perm="leaves.view" what="leave requests">
      <Leaves />
    </RequirePerm>
  );
}

type Status = "pending" | "approved" | "rejected" | "cancelled" | "";

function Leaves() {
  const { fmt, can } = useAuth();
  const [status, setStatus] = useState<Status>("pending");
  const [employeeId, setEmployeeId] = useState("");
  const [page, setPage] = useState(1);
  const [decide, setDecide] = useState<{ l: LeaveRequest; decision: "approve" | "reject" } | null>(null);
  const [note, setNote] = useState("");
  const emps = useEmployeeOptions();
  const params = { status, employeeId, page, limit: 25 };
  const q = useQuery({ queryKey: ["leaves", "list", params], queryFn: () => api.get<Paged<LeaveRequest>>("/leaves", params), placeholderData: keepPreviousData });
  const act = useApiMutation((v: { id: string; decision: string; note: string }) => api.post(`/leaves/${v.id}/${v.decision}`, { note: v.note }), {
    success: (_d, v) => (v.decision === "approve" ? "Leave approved" : "Leave rejected"),
    invalidate: [["leaves"], ["dashboard"], ["attendance"]],
    onSuccess: () => setDecide(null),
  });
  const decideEmpId = decide ? refId(decide.l.employeeId) : null;
  const bal = useQuery({
    queryKey: ["leaves", "balance", decideEmpId],
    queryFn: () => api.get<{ balances: LeaveBalance[] }>(`/leaves/balance/${decideEmpId}`),
    enabled: !!decideEmpId,
  });
  const set = (fn: () => void) => (fn(), setPage(1));

  return (
    <>
      <PageHeader title="Leaves" description="Leave requests from the field app." />
      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
          <Segmented
            value={status}
            onChange={(v) => set(() => setStatus(v))}
            options={[
              { value: "pending", label: "Pending" },
              { value: "approved", label: "Approved" },
              { value: "rejected", label: "Rejected" },
              { value: "cancelled", label: "Cancelled" },
              { value: "", label: "All" },
            ]}
          />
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
          <EmptyState icon={<CalendarDays />} title={status === "pending" ? "No pending requests" : "No leave requests"} description="Employees request leave from ChefoTrack Field." />
        ) : (
          <>
            <Table>
              <THead>
                <tr>
                  <TH>Employee</TH>
                  <TH>Type</TH>
                  <TH>Dates</TH>
                  <TH>Days</TH>
                  <TH>Reason</TH>
                  <TH>Status</TH>
                  <TH className="w-px" />
                </tr>
              </THead>
              <TBody>
                {q.data.items.map((l) => {
                  const e = typeof l.employeeId === "object" ? l.employeeId : null;
                  return (
                    <TR key={l._id}>
                      <TD>
                        <span className="flex items-center gap-3">
                          <Avatar name={e?.name ?? "?"} src={e?.photoUrl} size={30} />
                          <span>
                            <span className="block font-medium text-ink">{e?.name ?? "—"}</span>
                            <span className="block text-xs text-muted">requested {fmt.ago(l.createdAt)}</span>
                          </span>
                        </span>
                      </TD>
                      <TD>{titleCase(l.type)}</TD>
                      <TD className="whitespace-nowrap">
                        {l.from === l.to ? fmt.day(l.from, "EEE, d LLL") : `${fmt.day(l.from, "d LLL")} – ${fmt.day(l.to, "d LLL")}`}
                        {l.halfDay && <span className="block text-xs text-muted">Half day</span>}
                      </TD>
                      <TD>{l.days}</TD>
                      <TD className="max-w-xs">
                        <span className="line-clamp-2">{l.reason}</span>
                        {l.reviewNote && <span className="block text-xs text-muted">Note: {l.reviewNote}</span>}
                      </TD>
                      <TD>
                        <StatusBadge map={leaveStatus} value={l.status} />
                        {l.reviewedBy && <span className="block text-xs text-muted">by {refName(l.reviewedBy)}</span>}
                      </TD>
                      <TD>
                        {l.status === "pending" && can("leaves.approve") && (
                          <span className="flex gap-1">
                            <Button size="sm" variant="outline" onClick={() => (setNote(""), setDecide({ l, decision: "approve" }))}>
                              <Check /> Approve
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => (setNote(""), setDecide({ l, decision: "reject" }))}>
                              <X /> Reject
                            </Button>
                          </span>
                        )}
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
      {employeeId && <Balances employeeId={employeeId} />}
      <Dialog
        open={!!decide}
        onOpenChange={(o) => !o && setDecide(null)}
        title={`${decide?.decision === "approve" ? "Approve" : "Reject"} ${refName(decide?.l.employeeId)}'s leave?`}
        description={decide ? `${titleCase(decide.l.type)} leave · ${decide.l.days} day${decide.l.days === 1 ? "" : "s"} · ${fmt.day(decide.l.from, "d LLL")} – ${fmt.day(decide.l.to, "d LLL")}` : undefined}
        footer={
          <>
            <Button variant="outline" onClick={() => setDecide(null)}>
              Cancel
            </Button>
            <Button variant={decide?.decision === "approve" ? "primary" : "danger"} loading={act.isPending} onClick={() => decide && act.mutate({ id: decide.l._id, decision: decide.decision, note })}>
              {decide?.decision === "approve" ? "Approve" : "Reject"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-xs font-medium text-muted">Balance this year</p>
            {bal.isLoading ? (
              <Skeleton className="h-14" />
            ) : bal.isError ? (
              <p className="text-xs text-danger-600">Couldn&apos;t load the balance.</p>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {bal.data?.balances.map((b) => (
                  <div key={b.type} className={`rounded-lg border p-2 text-xs ${decide?.l.type === b.type ? "border-brand-500 bg-brand-50" : "border-line"}`}>
                    <p className="text-muted">{titleCase(b.type)}</p>
                    <p className="text-base font-semibold text-ink">{b.available ?? "∞"}</p>
                    <p className="text-muted">{b.pending} pending</p>
                  </div>
                ))}
              </div>
            )}
          </div>
          <p className="rounded-lg bg-surface px-3 py-2 text-sm text-ink">“{decide?.l.reason}”</p>
          <Field label="Note to the employee" htmlFor="leave-note" hint="Optional">
            <Textarea id="leave-note" rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </div>
      </Dialog>
    </>
  );
}

function Balances({ employeeId }: { employeeId: string }) {
  const q = useQuery({ queryKey: ["leaves", "balance", employeeId], queryFn: () => api.get<{ balances: LeaveBalance[] }>(`/leaves/balance/${employeeId}`) });
  return (
    <Card className="mt-6">
      <CardHeader title="Leave balance" description="Calendar year to date" />
      {q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <div className="grid grid-cols-2 gap-3 p-5 md:grid-cols-4">
          {q.isLoading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20" />)
            : q.data!.balances.map((b) => (
                <div key={b.type} className="rounded-xl border border-line p-3">
                  <p className="text-xs text-muted">{titleCase(b.type)}</p>
                  <p className="text-2xl font-semibold tabular-nums text-ink">{b.available ?? "∞"}</p>
                  <p className="text-xs text-muted">
                    {b.used} used · {b.pending} pending · quota {b.quota}
                  </p>
                </div>
              ))}
        </div>
      )}
    </Card>
  );
}
