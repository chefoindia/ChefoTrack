"use client";

import { useFeatureOn } from "@/lib/queries";
import { Suspense, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { DateTime } from "luxon";
import {
  ArrowLeft,
  Camera,
  CircleSlash,
  History,
  KeyRound,
  MailPlus,
  MoreHorizontal,
  Pencil,
  PlayCircle,
  Smartphone,
  UserX,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ManualEntryDialog, type ManualPreset } from "@/components/attendance/manual-entry";
import { DetailSheet } from "@/components/attendance/day-detail-sheet";
import { attendanceFlag, attendanceStatus, employmentStatus, leaveStatus, trackingState } from "@/lib/labels";
import { minutes, monthEnd, monthStart } from "@/lib/format";
import { useApiMutation, useZonesOn } from "@/lib/queries";
import { refName, type ActivityEvent, type Attendance, type EmployeeProfile, type Invitation, type LeaveBalance, type LeaveRequest, type Paged } from "@/lib/types";
import { cn, titleCase } from "@/lib/utils";
import { RequirePerm } from "@/components/shell/guard";
import { EmployeeFormDialog } from "@/components/employees/employee-form";
import { InvitationDialog } from "@/components/invitation-dialog";
import { MapView } from "@/components/map/map-view";
import { employeeMarkerHtml } from "@/components/map/markers";
import { Avatar } from "@/components/ui/avatar";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Skeleton, TableSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function EmployeeProfilePage() {
  return (
    <RequirePerm perm="employees.view" what="employee profiles">
      <Suspense>
        <Profile />
      </Suspense>
    </RequirePerm>
  );
}

type StatusAction = { status: "active" | "suspended" | "inactive"; title: string; description: string; label: string };

function Profile() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const sp = useSearchParams();
  const qc = useQueryClient();
  const { can, fmt } = useAuth();
  const trackingOn = useFeatureOn()("tracking");
  const zonesOn = useZonesOn();
  const [editing, setEditing] = useState(false);
  const [statusAction, setStatusAction] = useState<StatusAction | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [invite, setInvite] = useState<Invitation | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const q = useQuery({ queryKey: ["employee", id], queryFn: () => api.get<EmployeeProfile>(`/employees/${id}`) });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["employee", id] });
    qc.invalidateQueries({ queryKey: ["employees"] });
  };

  const setStatus = useApiMutation((s: string) => api.patch(`/employees/${id}/status`, { status: s }), {
    success: (_d, s) => (s === "active" ? "Employee activated" : s === "suspended" ? "Employee suspended — signed out of the app" : "Employee deactivated"),
    onSuccess: () => {
      setStatusAction(null);
      refresh();
      qc.invalidateQueries({ queryKey: ["live"] });
    },
  });
  const resend = useApiMutation(() => api.post<{ invitation: Invitation }>("/employees/invite", { employeeId: id }), {
    onSuccess: (r) => setInvite(r.invitation),
  });
  const resetPw = useApiMutation(() => api.post<{ invitation: Invitation }>(`/employees/${id}/reset-password`), {
    success: "Old password disabled. Share the new link.",
    onSuccess: (r) => {
      setResetOpen(false);
      setInvite(r.invitation);
      refresh();
    },
  });
  const upload = useApiMutation((f: File) => api.upload(`/employees/${id}/photo`, "photo", f), { success: "Photo updated", onSuccess: refresh });

  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data)
    return (
      <div className="space-y-4">
        <Skeleton className="h-24" />
        <Skeleton className="h-96" />
      </div>
    );
  const { employee: e, account, devices, trackingSession: ts, lastLocation: last } = q.data;
  const manage = can("employees.manage");
  const tab = sp.get("tab") ?? "overview";

  return (
    <>
      <Link href="/employees" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Employees
      </Link>
      <Card className="mb-6">
        <CardBody className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="relative w-fit">
            <Avatar name={e.name} src={e.photoUrl} size={72} />
            {manage && (
              <>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="absolute -bottom-1 -right-1 flex size-7 items-center justify-center rounded-full border border-line bg-white text-muted shadow-sm hover:text-ink"
                  aria-label="Upload photo"
                  disabled={upload.isPending}
                >
                  <Camera className="size-3.5" />
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(ev) => {
                    const f = ev.target.files?.[0];
                    if (f) upload.mutate(f);
                    ev.target.value = "";
                  }}
                />
              </>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight text-ink">{e.name}</h1>
              <StatusBadge map={employmentStatus} value={e.status} dot />
              {ts && <StatusBadge map={trackingState} value={ts.state} />}
            </div>
            <p className="mt-1 text-sm text-muted">
              <span className="font-mono">{e.code}</span>
              {e.designationId ? ` · ${refName(e.designationId)}` : ""}
              {e.departmentId ? ` · ${refName(e.departmentId)}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {can("history.view") && trackingOn && (
              <Button asChild variant="outline">
                <Link href={`/history?employeeId=${e._id}&date=${fmt.today()}`}>
                  <History /> Location history
                </Link>
              </Button>
            )}
            {manage && (
              <>
                <Button variant="outline" onClick={() => setEditing(true)}>
                  <Pencil /> Edit
                </Button>
                {account?.status === "active" && (
                  <Button variant="outline" onClick={() => setResetOpen(true)}>
                    <KeyRound /> Reset password
                  </Button>
                )}
                {account?.status === "invited" && (
                  <Button variant="outline" onClick={() => resend.mutate(undefined)} loading={resend.isPending}>
                    <MailPlus /> {e.status === "invited" ? "Resend invitation" : "Send new password link"}
                  </Button>
                )}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="icon" aria-label="More actions">
                      <MoreHorizontal />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem onSelect={() => fileRef.current?.click()}>
                      <Camera /> Upload photo
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    {e.status !== "active" && e.status !== "invited" && (
                      <DropdownMenuItem
                        onSelect={() => setStatusAction({ status: "active", title: `Activate ${e.name}?`, description: "They can sign in to ChefoTrack Field again.", label: "Activate" })}
                      >
                        <PlayCircle /> Activate
                      </DropdownMenuItem>
                    )}
                    {e.status !== "suspended" && e.status !== "inactive" && (
                      <DropdownMenuItem
                        onSelect={() =>
                          setStatusAction({
                            status: "suspended",
                            title: `Suspend ${e.name}?`,
                            description: "They are signed out of the app immediately and cannot check in until you activate them again. History is kept.",
                            label: "Suspend",
                          })
                        }
                      >
                        <CircleSlash /> Suspend
                      </DropdownMenuItem>
                    )}
                    {e.status !== "inactive" && (
                      <DropdownMenuItem
                        danger
                        onSelect={() =>
                          setStatusAction({
                            status: "inactive",
                            title: `Deactivate ${e.name}?`,
                            description: "Use this when someone leaves. They are signed out, stop counting towards your plan, and their history is kept.",
                            label: "Deactivate",
                          })
                        }
                      >
                        <UserX /> Deactivate
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            )}
          </div>
        </CardBody>
      </Card>

      <Tabs value={tab} onValueChange={(v) => router.replace(`/employees/${id}?tab=${v}`, { scroll: false })}>
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          {can("attendance.view") && <TabsTrigger value="attendance">Attendance</TabsTrigger>}
          {can("attendance.view") && <TabsTrigger value="activity">Activity</TabsTrigger>}
          {can("leaves.view") && <TabsTrigger value="leaves">Leaves</TabsTrigger>}
        </TabsList>
        <TabsContent value="overview">
          <div className="grid gap-6 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader title="Details" />
              <CardBody>
                <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                  <Detail label="E-mail" value={e.email} />
                  <Detail label="Mobile" value={e.phone} />
                  <Detail label="Department" value={refName(e.departmentId, "")} />
                  <Detail label="Designation" value={refName(e.designationId, "")} />
                  <Detail label="Supervisor" value={refName(e.supervisorUserId, "")} />
                  <Detail label="Shift" value={e.shiftId && typeof e.shiftId === "object" ? `${e.shiftId.name} (${e.shiftId.start}–${e.shiftId.end})` : "Company default"} />
                  {zonesOn && (
                  <Detail
                    label="Zones"
                    value={
                      (e.zoneIds ?? []).length ? (
                        <span className="flex flex-wrap gap-1">
                          {(e.zoneIds as { _id: string; name: string }[]).map((z) => (
                            <Badge key={z._id} tone="brand">
                              {z.name}
                            </Badge>
                          ))}
                        </span>
                      ) : null
                    }
                  />
                  )}
                  <Detail label="Joining date" value={e.joiningDate ? DateTime.fromISO(e.joiningDate, { zone: "utc" }).toFormat("d LLL yyyy") : null} />
                  <Detail label="Tracking consent" value={e.trackingConsentAt ? `Accepted ${fmt.dateTime(e.trackingConsentAt)}` : "Not yet accepted in the app"} />
                  <Detail label="Account" value={account ? `${titleCase(account.status)}${account.lastLoginAt ? ` · last sign-in ${fmt.ago(account.lastLoginAt)}` : ""}` : "No account"} />
                </dl>
              </CardBody>
            </Card>
            <Card>
              <CardHeader title="Devices" description="Phones signed in to ChefoTrack Field" />
              {devices.length === 0 ? (
                <EmptyState icon={<Smartphone />} title="No devices yet" description="A phone appears here after the first sign-in." className="py-8" />
              ) : (
                <ul className="divide-y divide-line">
                  {devices.map((d) => (
                    <li key={d._id} className="flex items-center gap-3 px-5 py-3">
                      <Smartphone className="size-5 text-muted" />
                      <div className="min-w-0 text-sm">
                        <p className="font-medium text-ink">{[d.manufacturer, d.model].filter(Boolean).join(" ") || d.deviceId}</p>
                        <p className="text-xs text-muted">
                          {d.osVersion && `Android ${d.osVersion} · `}
                          {d.appVersion && `App ${d.appVersion} · `}seen {fmt.ago(d.lastSeenAt)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card className="xl:col-span-2">
              <CardHeader title="Last location" description={last ? `Recorded ${fmt.dateTime(last.deviceTime)} (${fmt.ago(last.deviceTime)}) — not necessarily live` : undefined} />
              {last ? (
                <div className="h-72 overflow-hidden rounded-b-xl">
                  <MapView
                    markers={[{ id: "last", position: { lat: last.lat, lng: last.lng }, html: employeeMarkerHtml({ initials: e.name.slice(0, 2).toUpperCase(), color: "#8a94a6", label: fmt.ago(last.deviceTime) }) }]}
                    fit={{ key: "last", points: [{ lat: last.lat, lng: last.lng }] }}
                    defaultZoom={15}
                  />
                </div>
              ) : (
                <EmptyState title="No location yet" description="Locations are recorded only while this person is checked in." className="py-10" />
              )}
            </Card>
            <Card>
              <CardHeader title="Tracking session" />
              <CardBody className="space-y-3 text-sm">
                {ts ? (
                  <>
                    <p className="flex items-center justify-between">
                      <span className="text-muted">State</span> <StatusBadge map={trackingState} value={ts.state} />
                    </p>
                    {ts.state !== "active" && <p className="rounded-lg bg-danger-50 px-3 py-2 text-xs text-danger-600">{trackingState[ts.state]?.reason}</p>}
                    <p className="flex justify-between">
                      <span className="text-muted">Started</span> {fmt.shortDateTime(ts.startedAt)}
                    </p>
                    <p className="flex justify-between">
                      <span className="text-muted">Last heartbeat</span> {fmt.ago(ts.lastHeartbeatAt)}
                    </p>
                    <p className="flex justify-between">
                      <span className="text-muted">Last location</span> {fmt.ago(ts.lastLocationAt)}
                    </p>
                    {ts.diagnostics && (
                      <div className="grid grid-cols-2 gap-2 border-t border-line pt-3 text-xs">
                        <Diag label="Location permission" value={ts.diagnostics.locationPermission} />
                        <Diag label="Background" value={yn(ts.diagnostics.backgroundPermission)} />
                        <Diag label="GPS" value={ts.diagnostics.gpsEnabled == null ? undefined : ts.diagnostics.gpsEnabled ? "On" : "Off"} />
                        <Diag label="Battery saver" value={ts.diagnostics.batteryOptimized == null ? undefined : ts.diagnostics.batteryOptimized ? "Restricting" : "Off"} />
                        <Diag label="Battery" value={ts.diagnostics.battery != null ? `${ts.diagnostics.battery}%` : undefined} />
                        <Diag label="Pending uploads" value={ts.diagnostics.pendingUploads?.toString()} />
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-muted">Not tracking now. Tracking runs only between check-in and check-out.</p>
                )}
              </CardBody>
            </Card>
          </div>
        </TabsContent>
        <TabsContent value="attendance">
          <AttendanceMonth employeeId={id} />
        </TabsContent>
        <TabsContent value="activity">
          <ActivityTimeline employeeId={id} />
        </TabsContent>
        <TabsContent value="leaves">
          <EmployeeLeaves employeeId={id} />
        </TabsContent>
      </Tabs>

      <EmployeeFormDialog open={editing} onOpenChange={setEditing} employee={e} />
      <ConfirmDialog
        open={!!statusAction}
        onOpenChange={(o) => !o && setStatusAction(null)}
        title={statusAction?.title ?? ""}
        description={statusAction?.description}
        confirmLabel={statusAction?.label}
        tone={statusAction?.status === "active" ? "primary" : "danger"}
        loading={setStatus.isPending}
        onConfirm={() => {
          if (statusAction) setStatus.mutate(statusAction.status);
        }}
      />
      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title={`Reset ${e.name}'s password?`}
        description="Their current password stops working now and they are signed out of the app. You get a link to send them on WhatsApp or SMS (and it is e-mailed if they have an e-mail): they tap it and choose a new password."
        confirmLabel="Reset password"
        loading={resetPw.isPending}
        onConfirm={() => resetPw.mutate(undefined)}
      />
      <InvitationDialog
        open={!!invite}
        onOpenChange={(o) => !o && setInvite(null)}
        invitation={invite}
        name={e.name}
        kind="employee"
        reset={e.status !== "invited"}
        title={e.status !== "invited" ? "Password reset — send them the link" : undefined}
      />
    </>
  );
}

const yn = (v?: boolean) => (v == null ? undefined : v ? "Allowed" : "Denied");

function Detail({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium text-muted">{label}</dt>
      <dd className="mt-0.5 text-sm text-ink">{value || <span className="text-muted">—</span>}</dd>
    </div>
  );
}
function Diag({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <p className="text-muted">{label}</p>
      <p className="font-medium text-ink">{value ?? "—"}</p>
    </div>
  );
}

const STATUS_COLOR: Record<string, string> = {
  present: "bg-emerald-500",
  late: "bg-accent-500",
  half_day: "bg-brand-300",
  absent: "bg-danger-500",
  on_leave: "bg-sky-400",
  holiday: "bg-slate-300",
  weekly_off: "bg-slate-200",
  pending: "bg-slate-200",
  incomplete: "bg-danger-300",
};

function AttendanceMonth({ employeeId }: { employeeId: string }) {
  const { fmt } = useAuth();
  const [month, setMonth] = useState(fmt.today().slice(0, 7));
  const from = monthStart(`${month}-01`);
  const to = monthEnd(`${month}-01`);
  const q = useQuery({
    queryKey: ["attendance", "employee", employeeId, month],
    queryFn: () => api.get<Paged<Attendance>>("/attendance", { employeeId, from, to, limit: 62 }),
  });
  const byDate = new Map((q.data?.items ?? []).map((a) => [a.date, a]));
  const start = DateTime.fromISO(from);
  const days = Array.from({ length: start.daysInMonth! }, (_, i) => start.plus({ days: i }));
  const lead = start.weekday - 1;
  const worked = (q.data?.items ?? []).reduce((s, a) => s + (a.workedMinutes ?? 0), 0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [manual, setManual] = useState<ManualPreset | null | undefined>(undefined);
  const today = fmt.today();
  return (
    <div className="space-y-6">
      <DetailSheet id={openId} onClose={() => setOpenId(null)} onEdit={(p) => setManual(p)} />
      <ManualEntryDialog open={manual !== undefined} onOpenChange={(o) => !o && setManual(undefined)} preset={manual} />
      <Card>
        <CardHeader
          title={start.toFormat("LLLL yyyy")}
          description={q.data ? `${q.data.items.length} records · ${minutes(worked)} worked` : undefined}
          actions={<Input type="month" value={month} max={fmt.today().slice(0, 7)} onChange={(e) => e.target.value && setMonth(e.target.value)} aria-label="Month" className="w-40" />}
        />
        <CardBody>
          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-muted">
            {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
              <span key={i}>{d}</span>
            ))}
            {Array.from({ length: lead }).map((_, i) => (
              <span key={`l${i}`} />
            ))}
            {days.map((d) => {
              const iso = d.toISODate()!;
              const a = byDate.get(iso);
              const st = a ? attendanceStatus[a.status] : null;
              const future = iso > today;
              const body = (
                <>
                  <span className="flex items-center justify-between">
                    <span className={cn("text-sm font-semibold", future ? "text-muted/60" : "text-ink")}>{d.day}</span>
                    {a && <span className={cn("size-2 rounded-full", STATUS_COLOR[a.status] ?? "bg-slate-300")} />}
                  </span>
                  {a?.checkIn?.at ? (
                    <span className="mt-auto block text-left leading-tight">
                      <span className="flex flex-wrap gap-x-1 text-[11px] font-medium text-ink">
                        <span className="whitespace-nowrap">{fmt.time(a.checkIn.at)}</span>
                        <span className="whitespace-nowrap">→ {a.checkOut?.at ? fmt.time(a.checkOut.at) : "…"}</span>
                      </span>
                      <span className="block text-[10px] text-muted">{minutes(a.workedMinutes)}</span>
                    </span>
                  ) : a ? (
                    <span className="mt-auto block text-left text-[11px] text-muted">{st?.label ?? a.status}</span>
                  ) : null}
                </>
              );
              const cls = cn(
                "flex min-h-20 flex-col rounded-lg border p-1.5 text-left sm:min-h-24 sm:p-2",
                a ? "border-transparent bg-surface" : "border-line/60",
                iso === today && "ring-2 ring-brand-500",
              );
              return a ? (
                <button
                  key={d.day}
                  type="button"
                  onClick={() => setOpenId(a._id)}
                  title={`${d.toFormat("d LLL")}: ${st?.label ?? a.status} — open details`}
                  className={cn(cls, "transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500")}
                >
                  {body}
                </button>
              ) : (
                <div key={d.day} className={cls}>
                  {body}
                </div>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted">
            {["present", "late", "half_day", "on_leave", "absent", "incomplete"].map((s) => (
              <span key={s} className="flex items-center gap-1">
                <span className={cn("size-2 rounded-full", STATUS_COLOR[s])} /> {attendanceStatus[s].label}
              </span>
            ))}
          </div>
        </CardBody>
      </Card>
      <Card>
        {q.isError ? (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        ) : q.isLoading ? (
          <TableSkeleton rows={5} />
        ) : !q.data?.items.length ? (
          <EmptyState title="No attendance this month" />
        ) : (
          <Table>
            <THead>
              <tr>
                <TH>Date</TH>
                <TH>Status</TH>
                <TH>Check-in</TH>
                <TH>Check-out</TH>
                <TH>Worked</TH>
                <TH>Flags</TH>
              </tr>
            </THead>
            <TBody>
              {q.data.items.map((a) => (
                <TR key={a._id} className="cursor-pointer" onClick={() => setOpenId(a._id)}>
                  <TD className="whitespace-nowrap">{fmt.day(a.date, "EEE, d LLL")}</TD>
                  <TD>
                    <StatusBadge map={attendanceStatus} value={a.status} />
                  </TD>
                  <TD>{fmt.time(a.checkIn?.at)}</TD>
                  <TD>{fmt.time(a.checkOut?.at)}</TD>
                  <TD>{minutes(a.workedMinutes)}</TD>
                  <TD>
                    <span className="flex flex-wrap gap-1">
                      {a.flags.map((f) => (
                        <Badge key={f} tone={attendanceFlag[f]?.tone ?? "neutral"}>
                          {attendanceFlag[f]?.label ?? f}
                        </Badge>
                      ))}
                      {a.manual && <Badge tone="info">Manual</Badge>}
                    </span>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>
    </div>
  );
}

const EVENT_DOT: Record<string, string> = {
  check_in: "bg-emerald-500",
  check_out: "bg-slate-500",
  break_start: "bg-accent-500",
  break_end: "bg-accent-500",
  zone_enter: "bg-brand-500",
  zone_exit: "bg-brand-300",
  tracking_start: "bg-emerald-400",
  tracking_stop: "bg-slate-400",
  tracking_interrupted: "bg-danger-500",
  tracking_resumed: "bg-emerald-400",
};

function ActivityTimeline({ employeeId }: { employeeId: string }) {
  const { fmt, can } = useAuth();
  const trackingOn = useFeatureOn()("tracking");
  const [date, setDate] = useState(fmt.today());
  const q = useQuery({
    queryKey: ["activity", employeeId, date],
    queryFn: () => api.get<{ date: string; events: ActivityEvent[]; leaves: LeaveRequest[] }>("/activity", { employeeId, date }),
  });
  return (
    <Card>
      <CardHeader
        title="Activity timeline"
        description={fmt.day(date, "EEEE, d LLLL yyyy")}
        actions={
          <>
            <Input type="date" value={date} max={fmt.today()} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="Date" className="w-44" />
            {can("history.view") && trackingOn && (
              <Button asChild variant="outline" size="md">
                <Link href={`/history?employeeId=${employeeId}&date=${date}`}>
                  <History /> Route
                </Link>
              </Button>
            )}
          </>
        }
      />
      <CardBody>
        {q.isError ? (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        ) : q.isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-10" />
            ))}
          </div>
        ) : (
          <>
            {q.data!.leaves.length > 0 && (
              <div className="mb-4 rounded-lg bg-sky-50 px-3 py-2 text-sm text-sky-800">
                {q.data!.leaves.map((l) => `${titleCase(l.type)} leave (${l.status})`).join(", ")}
              </div>
            )}
            {q.data!.events.length === 0 ? (
              <EmptyState title="Nothing recorded this day" description="Check-ins, breaks, zone visits and tracking changes appear here." />
            ) : (
              <ol className="relative ml-2 border-l border-line">
                {q.data!.events.map((ev, i) => (
                  <li key={i} className="mb-5 ml-5 last:mb-0">
                    <span className={cn("absolute -left-[5px] mt-1.5 size-2.5 rounded-full ring-4 ring-white", EVENT_DOT[ev.type] ?? "bg-slate-400")} />
                    <p className="text-xs text-muted">{fmt.timeSec(ev.at)}</p>
                    <p className="text-sm font-medium text-ink">{ev.title}</p>
                    {ev.detail && <p className="text-xs text-muted">{ev.detail.replace(/_/g, " ")}</p>}
                  </li>
                ))}
              </ol>
            )}
          </>
        )}
      </CardBody>
    </Card>
  );
}

function EmployeeLeaves({ employeeId }: { employeeId: string }) {
  const { fmt } = useAuth();
  const list = useQuery({ queryKey: ["leaves", "employee", employeeId], queryFn: () => api.get<Paged<LeaveRequest>>("/leaves", { employeeId, limit: 50 }) });
  const bal = useQuery({ queryKey: ["leaves", "balance", employeeId], queryFn: () => api.get<{ balances: LeaveBalance[] }>(`/leaves/balance/${employeeId}`) });
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {bal.isLoading && Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
        {bal.isError && (
          <Card className="col-span-full">
            <ErrorState error={bal.error} onRetry={() => bal.refetch()} />
          </Card>
        )}
        {bal.data?.balances.map((b) => (
          <Card key={b.type} className="p-4">
            <p className="text-xs font-medium text-muted">{titleCase(b.type)} leave</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-ink">{b.available ?? "∞"}</p>
            <p className="text-xs text-muted">
              available · {b.used} used{b.pending ? ` · ${b.pending} pending` : ""} of {b.quota}
            </p>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader title="Leave requests" />
        {list.isError ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} />
        ) : list.isLoading ? (
          <TableSkeleton rows={3} />
        ) : !list.data?.items.length ? (
          <EmptyState title="No leave requests" description="Requests made in ChefoTrack Field appear here." />
        ) : (
          <Table>
            <THead>
              <tr>
                <TH>Type</TH>
                <TH>Dates</TH>
                <TH>Days</TH>
                <TH>Reason</TH>
                <TH>Status</TH>
              </tr>
            </THead>
            <TBody>
              {list.data.items.map((l) => (
                <TR key={l._id}>
                  <TD>{titleCase(l.type)}</TD>
                  <TD className="whitespace-nowrap">
                    {fmt.day(l.from, "d LLL")} – {fmt.day(l.to, "d LLL yyyy")}
                  </TD>
                  <TD>{l.days}</TD>
                  <TD className="max-w-xs truncate">{l.reason}</TD>
                  <TD>
                    <StatusBadge map={leaveStatus} value={l.status} />
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>
    </div>
  );
}

