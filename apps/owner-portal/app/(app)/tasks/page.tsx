"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { AlarmClock, CalendarClock, CheckCircle2, ClipboardCheck, Hourglass, ListTodo, Paperclip, Plus, Search, Settings2 } from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useEmployeeOptions, useSettings } from "@/lib/queries";
import { taskPriority, taskStatus } from "@/lib/labels";
import type { Paged, Task, TaskListItem, TaskSummary } from "@/lib/types";
import { useDebounced } from "@/hooks/use-debounce";
import { cn } from "@/lib/utils";
import { RequirePerm } from "@/components/shell/guard";
import { StatCard } from "@/components/stat-card";
import { Avatar } from "@/components/ui/avatar";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { TableSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Pagination, Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Segmented } from "@/components/ui/tabs";
import { TaskFormDialog } from "@/components/tasks/task-form";
import { DeadlineText, TaskDetailSheet } from "@/components/tasks/task-detail";

export default function TasksPage() {
  return (
    <RequirePerm roles={["company_owner", "company_admin", "supervisor"]} what="tasks">
      <Suspense>
        <Tasks />
      </Suspense>
    </RequirePerm>
  );
}

const FILTERS = ["active", "submitted", "rework", "open", "overdue", "due_today", "approved", "cancelled", ""] as const;
type Filter = (typeof FILTERS)[number];

/** ?status= from a link: a known filter, "all" for every task, anything else falls back to In progress. */
function filterFrom(v: string | null): Filter {
  if (v === "all") return "";
  return v !== null && (FILTERS as readonly string[]).includes(v) ? (v as Filter) : "active";
}

function Tasks() {
  const { isRole } = useAuth();
  const router = useRouter();
  const sp = useSearchParams();
  const settings = useSettings();
  const tasksOff = settings.data ? settings.data.settings.features?.tasks !== true : false; // opt-in
  const [filter, setFilter] = useState<Filter>(filterFrom(sp.get("status")));
  const [who, setWho] = useState(sp.get("employee") ?? "");
  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim(), 300);
  const [page, setPage] = useState(1);
  const [form, setForm] = useState<{ open: boolean; task: Task | null }>({ open: sp.get("new") === "1", task: null });
  const openId = sp.get("id");
  const setOpenId = (id: string | null) => {
    const p = new URLSearchParams(sp.toString());
    if (id) p.set("id", id);
    else p.delete("id");
    p.delete("new");
    router.replace(`/tasks${p.toString() ? `?${p}` : ""}`, { scroll: false });
  };

  const emps = useEmployeeOptions();
  const summary = useQuery({ queryKey: ["tasks", "summary"], queryFn: () => api.get<TaskSummary>("/tasks/summary"), refetchInterval: 60_000 });
  const params = { status: filter || undefined, assigneeId: who || undefined, q: q || undefined, page, limit: 25 };
  const list = useQuery({
    queryKey: ["tasks", "list", params],
    queryFn: () => api.get<Paged<TaskListItem>>("/tasks", params),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });
  const pick = (f: Filter) => (setFilter(f), setPage(1));
  const s = summary.data;

  return (
    <>
      <PageHeader
        title="Tasks"
        description="Give work to your team with a deadline. They submit photo proof from the phone; you approve it or send it back."
        actions={
          <>
            {isRole("company_owner", "company_admin") && (
              <Button variant="outline" asChild>
                <Link href="/settings?tab=tasks">
                  <Settings2 /> Task settings
                </Link>
              </Button>
            )}
            <Button onClick={() => setForm({ open: true, task: null })} disabled={tasksOff}>
              <Plus /> Assign task
            </Button>
          </>
        }
      />
      {tasksOff && (
        <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Tasks are turned off, so employees do not see them in the app.{" "}
          <Link className="font-medium underline" href="/settings?tab=features">
            Turn them on in Settings → Features
          </Link>
        </p>
      )}

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <button type="button" className="text-left" onClick={() => pick("active")}>
          <StatCard label="In progress" value={s?.active ?? 0} icon={<ListTodo />} tone="brand" loading={!s} hint="To do, sent back or waiting review" />
        </button>
        <button type="button" className="text-left" onClick={() => pick("submitted")}>
          <StatCard label="Waiting your review" value={s?.submitted ?? 0} icon={<Hourglass />} tone="accent" loading={!s} />
        </button>
        <button type="button" className="text-left" onClick={() => pick("overdue")}>
          <StatCard label="Overdue" value={s?.overdue ?? 0} icon={<AlarmClock />} tone={s?.overdue ? "danger" : "neutral"} loading={!s} />
        </button>
        <button type="button" className="text-left" onClick={() => pick("due_today")}>
          <StatCard label="Due today" value={s?.dueToday ?? 0} icon={<CalendarClock />} tone="warning" loading={!s} />
        </button>
        <button type="button" className="text-left" onClick={() => pick("approved")}>
          <StatCard label="Completed" value={s?.approved ?? 0} icon={<CheckCircle2 />} tone="success" loading={!s} />
        </button>
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 xl:flex-row xl:items-center">
          <Segmented
            value={filter}
            onChange={pick}
            options={[
              { value: "active" as const, label: "In progress", count: s?.active },
              { value: "submitted" as const, label: "Review", count: s?.submitted },
              { value: "rework" as const, label: "Sent back", count: s?.rework },
              { value: "overdue" as const, label: "Overdue", count: s?.overdue },
              { value: "approved" as const, label: "Completed" },
              { value: "cancelled" as const, label: "Cancelled" },
              { value: "" as const, label: "All" },
            ]}
          />
          <div className="flex flex-col gap-2 sm:flex-row xl:ml-auto">
            <Select value={who} onChange={(e) => (setWho(e.target.value), setPage(1))} aria-label="Employee" className="sm:w-52">
              <option value="">All employees</option>
              {(emps.data ?? []).map((e) => (
                <option key={e._id} value={e._id}>
                  {e.name}
                </option>
              ))}
            </Select>
            <Input icon={<Search />} placeholder="Search tasks or T-number" value={search} onChange={(e) => (setSearch(e.target.value), setPage(1))} className="sm:w-60" aria-label="Search tasks" />
          </div>
        </div>
        {list.isError ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} />
        ) : !list.data ? (
          <TableSkeleton rows={6} />
        ) : !list.data.items.length ? (
          <EmptyState
            icon={<ClipboardCheck />}
            title={filter === "active" && !q && !who ? "No tasks in progress" : "No tasks match"}
            description={filter === "active" && !q && !who ? "Assign a task and the employee gets it on their phone right away." : "Try another filter."}
            action={
              filter === "active" && !q && !who && !tasksOff ? (
                <Button onClick={() => setForm({ open: true, task: null })}>
                  <Plus /> Assign task
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <Table>
              <THead>
                <tr>
                  <TH>Task</TH>
                  <TH>Assigned to</TH>
                  <TH>Deadline</TH>
                  <TH>Status</TH>
                  <TH>Proof</TH>
                </tr>
              </THead>
              <TBody>
                {list.data.items.map((t) => (
                  <TR key={t._id} className={cn("cursor-pointer", t.status === "submitted" && "bg-accent-50/40")} onClick={() => setOpenId(t._id)}>
                    <TD className="max-w-md">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-muted">{t.ref}</span>
                        {t.priority !== "normal" && <StatusBadge map={taskPriority} value={t.priority} />}
                      </div>
                      <p className="mt-0.5 truncate font-medium text-ink">{t.title}</p>
                      {(t.attachments.length > 0 || t.keyPoints.length > 0) && (
                        <p className="mt-0.5 flex gap-3 text-xs text-muted">
                          {t.attachments.length > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <Paperclip className="size-3" /> {t.attachments.length}
                            </span>
                          )}
                          {t.keyPoints.length > 0 && <span>{t.keyPoints.length} key point{t.keyPoints.length === 1 ? "" : "s"}</span>}
                        </p>
                      )}
                    </TD>
                    <TD>
                      <span className="flex items-center gap-2">
                        <Avatar name={t.assigneeId?.name} src={t.assigneeId?.photoUrl} size={28} />
                        <span className="min-w-0">
                          <span className="block truncate text-ink">{t.assigneeId?.name}</span>
                          <span className="block text-xs text-muted">{t.status === "open" ? (t.seenAt ? "Opened" : "Not opened yet") : t.assigneeId?.code}</span>
                        </span>
                      </span>
                    </TD>
                    <TD className="whitespace-nowrap">
                      <DeadlineText deadline={t.deadline} done={!["open", "rework"].includes(t.status)} className="text-sm" />
                    </TD>
                    <TD>
                      <span className="flex flex-col items-start gap-1">
                        <StatusBadge map={taskStatus} value={t.status} dot />
                        {t.overdue && <Badge tone="danger">Overdue</Badge>}
                      </span>
                    </TD>
                    <TD>
                      {t.lastPhotos.length ? (
                        <span className="flex -space-x-2">
                          {t.lastPhotos.map((u) => (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img key={u} src={u} alt="" className="size-9 rounded-lg border-2 border-white object-cover shadow-xs" />
                          ))}
                        </span>
                      ) : (
                        <span className="text-xs text-muted">—</span>
                      )}
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
            <Pagination page={list.data.page} limit={list.data.limit} total={list.data.total} onPage={setPage} />
          </>
        )}
      </Card>

      <TaskDetailSheet id={openId} onClose={() => setOpenId(null)} onEdit={(t) => setForm({ open: true, task: t })} />
      <TaskFormDialog open={form.open} task={form.task} presetEmployeeId={sp.get("employee") ?? undefined} onOpenChange={(o) => setForm((f) => ({ ...f, open: o }))} onSaved={(id) => setOpenId(id)} />
    </>
  );
}
