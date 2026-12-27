"use client";

import { useFeatureOn } from "@/lib/queries";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Check, ChevronLeft, ChevronRight, ClipboardList, History, MapPin, Pencil, Plus, Search, X } from "lucide-react";
import { ATTENDANCE_STATUSES } from "@chefotrack/shared-types";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { addDays, minutes } from "@/lib/format";

import { attendanceFlag, attendanceState, attendanceStatus, trackingState } from "@/lib/labels";
import { useApiMutation, useEmployeeOptions, useSettings, useZonesOn } from "@/lib/queries";
import { refName, type Attendance, type BreakRecord, type Correction, type Employee, type Paged, type Ref, type TrackingSession } from "@/lib/types";
import { cn, titleCase } from "@/lib/utils";
import type { ManualPreset } from "@/components/attendance/manual-entry";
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


const RECHECKIN_LABEL: Record<string, string> = {
  more_work: "More work to finish",
  called_back: "Called back to work",
  checked_out_by_mistake: "Checked out by mistake",
  travel_for_work: "Travel for work",
  other: "Other",
};

/* One day's attendance in a side sheet: used by the Attendance page and the employee profile calendar. */

export function Flags({ a }: { a: Attendance | null }) {
  const zonesOn = useZonesOn();
  if (!a) return <span className="text-muted">—</span>;
  const flags = a.flags.filter((f) => zonesOn || f !== "outside_zone");
  if (!flags.length && !a.manual) return <span className="text-muted">—</span>;
  return (
    <span className="flex flex-wrap gap-1">
      {flags.map((f) => (
        <Badge key={f} tone={attendanceFlag[f]?.tone ?? "neutral"} title={attendanceFlag[f]?.hint}>
          {attendanceFlag[f]?.label ?? titleCase(f)}
        </Badge>
      ))}
      {a.manual && <Badge tone="info">Manual</Badge>}
    </span>
  );
}

export function DetailSheet({ id, onClose, onEdit }: { id: string | null; onClose: () => void; onEdit: (p: ManualPreset) => void }) {
  const { fmt, can } = useAuth();
  const trackingOn = useFeatureOn()("tracking");
  const q = useQuery({
    queryKey: ["attendance", "detail", id],
    queryFn: () => api.get<{ attendance: Attendance; breaks: BreakRecord[]; trackingSession: TrackingSession | null; corrections: Correction[] }>(`/attendance/${id}`),
    enabled: !!id,
  });
  const d = q.data;
  const emp = d && typeof d.attendance.employeeId === "object" ? d.attendance.employeeId : null;
  return (
    <Sheet
      open={!!id}
      onOpenChange={(o) => !o && onClose()}
      title={emp ? emp.name : "Attendance"}
      description={d ? fmt.day(d.attendance.date, "EEEE, d LLLL yyyy") : undefined}
      footer={
        d && (
          <>
            {can("history.view") && trackingOn && emp && (
              <Button asChild variant="outline">
                <Link href={`/history?employeeId=${emp._id}&date=${d.attendance.date}`}>
                  <History /> Route
                </Link>
              </Button>
            )}
            {can("attendance.manage") && emp && (
              <Button onClick={() => (onClose(), onEdit({ employeeId: emp._id, employeeName: emp.name, date: d.attendance.date, attendance: d.attendance }))}>
                <Pencil /> Edit
              </Button>
            )}
          </>
        )
      }
    >
      <div className="space-y-5 p-5">
        {q.isError && <ErrorState error={q.error} onRetry={() => q.refetch()} />}
        {q.isLoading && <Skeleton className="h-64" />}
        {d && (
          <>
            <div className="flex flex-wrap gap-2">
              <StatusBadge map={attendanceStatus} value={d.attendance.status} />
              <StatusBadge map={attendanceState} value={d.attendance.state} />
              {(d.attendance.flags.length > 0 || d.attendance.manual) && <Flags a={d.attendance} />}
            </div>
            <StatusReason a={d.attendance} />
            <div className="grid grid-cols-2 gap-3">
              <FixCard title="Check-in" fix={d.attendance.checkIn} extra={d.attendance.late ? `${minutes(d.attendance.lateMinutes)} late` : undefined} />
              <FixCard title="Check-out" fix={d.attendance.checkOut} extra={d.attendance.earlyDeparture ? `${minutes(d.attendance.earlyMinutes)} early` : undefined} />
            </div>
            {!!d.attendance.resumes?.length && (
              <div className="rounded-xl border border-line p-3 text-sm">
                <div className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">Checked in again</div>
                <ul className="space-y-2">
                  {d.attendance.resumes.map((r, i) => (
                    <li key={i}>
                      <span className="font-medium">
                        {fmt.time(r.checkedOutAt)} → {fmt.time(r.at)}
                      </span>{" "}
                      · {RECHECKIN_LABEL[r.reason] ?? r.reason}
                      {r.note && <span className="block text-muted">“{r.note}”</span>}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-muted">
                  Off duty in between: {minutes(d.attendance.offDutyMinutes ?? 0)} (not counted as worked).
                </p>
              </div>
            )}
            <dl className="grid grid-cols-3 gap-3 rounded-xl border border-line p-3 text-sm">
              <div>
                <dt className="text-xs text-muted">Worked</dt>
                <dd className="font-medium">{minutes(d.attendance.workedMinutes)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Breaks</dt>
                <dd className="font-medium">{minutes(d.attendance.breakMinutes)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Overtime</dt>
                <dd className="font-medium">{minutes(d.attendance.overtimeMinutes)}</dd>
              </div>
            </dl>
            {d.attendance.shift?.name && (
              <p className="text-sm text-muted">
                Shift: <span className="text-ink">{d.attendance.shift.name}</span> ({d.attendance.shift.start}–{d.attendance.shift.end})
              </p>
            )}
            {d.attendance.note && <p className="rounded-lg bg-sky-50 px-3 py-2 text-sm text-sky-900">Note: {d.attendance.note}</p>}
            <div>
              <p className="mb-2 text-sm font-medium text-ink">Breaks</p>
              {d.breaks.length ? (
                <ul className="divide-y divide-line rounded-lg border border-line text-sm">
                  {d.breaks.map((b) => (
                    <li key={b._id} className="flex justify-between px-3 py-2">
                      <span className="capitalize">{b.type}</span>
                      <span className="text-muted">
                        {fmt.time(b.startAt)} – {b.endAt ? fmt.time(b.endAt) : "ongoing"} · {b.minutes} min
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">No breaks.</p>
              )}
            </div>
            <div>
              <p className="mb-2 text-sm font-medium text-ink">Tracking</p>
              {d.trackingSession ? (
                <div className="space-y-1 rounded-lg border border-line p-3 text-sm">
                  <p className="flex justify-between">
                    <span className="text-muted">State</span> <StatusBadge map={trackingState} value={d.trackingSession.state} />
                  </p>
                  <p className="flex justify-between">
                    <span className="text-muted">Points</span> {d.trackingSession.pointCount ?? 0}
                  </p>
                  <p className="flex justify-between">
                    <span className="text-muted">Interruptions</span> {d.trackingSession.interruptions?.length ?? 0}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-muted">No tracking session.</p>
              )}
            </div>
            {d.corrections.length > 0 && (
              <div>
                <p className="mb-2 text-sm font-medium text-ink">Correction requests</p>
                <ul className="space-y-2">
                  {d.corrections.map((c) => (
                    <li key={c._id} className="rounded-lg border border-line p-3 text-sm">
                      <p className="flex justify-between">
                        <span>{c.reason}</span> <Badge tone={c.status === "approved" ? "success" : c.status === "rejected" ? "danger" : "warning"}>{titleCase(c.status)}</Badge>
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </Sheet>
  );
}

function distanceLabel(m: number) {
  return m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(m < 10_000 ? 1 : 0)} km`;
}

function FixCard({ title, fix, extra }: { title: string; fix?: Attendance["checkIn"]; extra?: string }) {
  const { fmt } = useAuth();
  const zonesOn = useZonesOn();
  return (
    <div className="rounded-xl border border-line p-3 text-sm">
      <p className="text-xs text-muted">{title}</p>
      <p className="text-lg font-semibold text-ink">{fmt.time(fix?.at)}</p>
      {extra && <p className="text-xs text-amber-700">{extra}</p>}
      {fix?.at && (
        <div className="mt-1 space-y-0.5 text-xs text-muted">
          {fix.address && (
            <p className="flex items-start gap-1 text-ink">
              <MapPin className="mt-0.5 size-3.5 shrink-0 text-muted" />
              {fix.address}
            </p>
          )}
          {zonesOn && fix.zoneName && (
            <p>
              {fix.insideZone
                ? `Inside ${fix.zoneName}`
                : fix.zoneDistance != null
                  ? `${distanceLabel(fix.zoneDistance)} from ${fix.zoneName}`
                  : `Outside ${fix.zoneName}`}
            </p>
          )}
          {fix.accuracy != null && <p>Accuracy ±{Math.round(fix.accuracy)} m</p>}
          {fix.source && fix.source !== "app" && <p>Source: {fix.source}</p>}
          {fix.lat != null && fix.lng != null && (
            <a className="text-brand-600 hover:underline" href={`https://www.google.com/maps/search/?api=1&query=${fix.lat},${fix.lng}`} target="_blank" rel="noreferrer">
              View on map
            </a>
          )}
        </div>
      )}
    </div>
  );
}

/** Why a day that has worked time still shows Absent or Half day: the company's minimum-hours rules. */
function StatusReason({ a }: { a: Attendance }) {
  const settings = useSettings();
  const r = settings.data?.settings.attendance;
  if (!r || !a.checkOut?.at || a.state !== "closed") return null;
  const worked = a.workedMinutes ?? 0;
  let text: string | null = null;
  if (a.status === "absent" && worked > 0) {
    const need = Math.min(r.minWorkingMinutes, r.halfDayMinutes, r.fullDayMinutes);
    text = `Marked absent: worked ${minutes(worked)}, less than the ${minutes(need)} needed to count as a half day.`;
  } else if (a.status === "half_day") {
    text = `Half day: worked ${minutes(worked)}, less than the ${minutes(r.fullDayMinutes)} needed for a full day.`;
  }
  if (!text) return null;
  return (
    <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-muted">
      {text}{" "}
      <Link className="text-brand-600 hover:underline" href="/settings?tab=attendance">
        Attendance rules
      </Link>
    </p>
  );
}
