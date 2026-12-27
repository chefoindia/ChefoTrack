"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip as ChartTooltip, XAxis, YAxis } from "recharts";
import { DateTime } from "luxon";
import {
  Activity,
  AlarmClock,
  CalendarX2,
  ChevronDown,
  Maximize2,
  Coffee,
  FilePenLine,
  LogIn,
  LogOut,
  MapPin,
  MapPinOff,
  Palmtree,
  Radio,
  Signal,
  SignalLow,
  UserX,
  Users,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ShareAppButton } from "@/components/share-app-dialog";
import type { DashboardResponse } from "@/lib/types";
import { cn, titleCase } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/card";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/stat-card";
import { Button } from "@/components/ui/button";
import { MapView, type MapCircle } from "@/components/map/map-view";
import { peopleOnMap } from "@/components/map/people";
import { freshness as freshnessMeta } from "@/lib/labels";
import { DEFAULT_FRESHNESS, effectiveFreshness, useNow } from "@/lib/live";
import { useSettings, useZones, useZonesOn, useFeatureOn } from "@/lib/queries";
import type { LiveResponse } from "@/lib/types";

const activityIcon: Record<string, { icon: typeof LogIn; cls: string }> = {
  check_in: { icon: LogIn, cls: "bg-emerald-50 text-emerald-600" },
  check_out: { icon: LogOut, cls: "bg-slate-100 text-slate-600" },
  zone_enter: { icon: MapPin, cls: "bg-brand-50 text-brand-600" },
  zone_exit: { icon: MapPinOff, cls: "bg-accent-50 text-accent-600" },
};

export default function DashboardPage() {
  const { fmt, me, can } = useAuth();
  const q = useQuery({ queryKey: ["dashboard"], queryFn: () => api.get<DashboardResponse>("/dashboard"), refetchInterval: 60_000 });
  const d = q.data;
  const c = d?.counts;
  const bill = d?.billing;
  const [more, setMore] = useState(false);
  const zonesOn = useZonesOn();
  const featureOn = useFeatureOn();
  const trackingOn = featureOn("tracking");
  // This dashboard is the Employee tracking module's. Without it, the company's home is Business.
  const router = useRouter();
  const settingsLoaded = !!useSettings().data;
  const workforceOn = featureOn("workforce");
  useEffect(() => {
    if (settingsLoaded && !workforceOn) router.replace(featureOn("billing") ? "/business" : "/settings?tab=features");
  }, [settingsLoaded, workforceOn]); // eslint-disable-line react-hooks/exhaustive-deps
  const seesBilling = me?.user.role === "company_owner" || me?.user.role === "company_admin";

  return (
    <>
      <PageHeader
        title={`Good ${greeting(fmt.tz)}, ${me?.user.name.split(" ")[0] ?? ""}`}
        description={d ? `${fmt.day(d.date, "EEEE, d LLLL yyyy")} · ${d.timezone}` : "Today at a glance"}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {can("employees.manage") && <ShareAppButton />}
            {bill && seesBilling && (
                <Link
                  href="/billing"
                  className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 text-xs transition-colors hover:border-brand-200 hover:bg-brand-50/40"
                >
                  <span className="text-muted">Billing</span>
                  <span className="font-semibold tabular-nums text-ink">
                    {bill.activeEmployees} active × ₹{bill.pricePerEmployee} ≈ ₹{bill.monthlyEstimate.toLocaleString("en-IN")}/month
                  </span>
                  {bill.trialEndsAt && <Badge tone="info">Free trial till {fmt.date(bill.trialEndsAt)}</Badge>}
                </Link>
            )}
          </div>
        }
      />
      {q.isError ? (
        <Card>
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        </Card>
      ) : (
        <div className="space-y-6">
          <section aria-label="Today at a glance" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            <StatCard loading={!d} label="Employees" value={c?.total} icon={<Users />} tone="brand" href={can("employees.view") ? "/employees" : undefined} />
            <StatCard loading={!d} label="Checked in" value={c?.checkedIn} icon={<LogIn />} tone="success" href={can("attendance.view") ? "/attendance" : undefined} />
            <StatCard loading={!d} label="Not checked in" value={c?.notCheckedIn} icon={<UserX />} tone="neutral" href={can("attendance.view") ? "/attendance" : undefined} />
            {trackingOn && <StatCard loading={!d} label="Tracking live" value={d?.tracking.live} icon={<Radio />} tone="success" href={can("tracking.view") ? "/live" : undefined} />}
            <StatCard
              loading={!d}
              label="Needs your attention"
              value={d ? d.pending.leaves + d.pending.corrections + (trackingOn ? d.tracking.interrupted : 0) : undefined}
              icon={<FilePenLine />}
              tone="warning"
              hint={trackingOn ? "Leave requests, corrections, tracking problems" : "Leave requests and corrections"}
              href={can("leaves.view") ? "/leaves" : undefined}
            />
          </section>

          <div>
            <Button variant="ghost" size="sm" onClick={() => setMore((m) => !m)} aria-expanded={more} aria-controls="more-stats">
              {more ? "Show less" : "View more"} <ChevronDown className={cn("transition-transform", more && "rotate-180")} />
            </Button>
            {more && (
              <div id="more-stats" className="mt-3 space-y-3">
                <section aria-label="Attendance today" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
                  <StatCard loading={!d} label="On break" value={c?.onBreak} icon={<Coffee />} tone="accent" href={can("breaks.view") ? "/breaks" : undefined} />
                  <StatCard loading={!d} label="Checked out" value={c?.checkedOut} icon={<LogOut />} tone="neutral" />
                  <StatCard loading={!d} label="Late" value={c?.late} icon={<AlarmClock />} tone="warning" />
                  <StatCard loading={!d} label="On leave" value={c?.onLeave} icon={<Palmtree />} tone="info" href={can("leaves.view") ? "/leaves" : undefined} />
                  <StatCard loading={!d} label="Absent" value={c?.absent} icon={<CalendarX2 />} tone="danger" />
                </section>
                <section aria-label="Tracking and pending work" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
                  {trackingOn && <StatCard loading={!d} label="Delayed" value={d?.tracking.delayed} icon={<SignalLow />} tone="warning" hint="Older than live" />}
                  {trackingOn && <StatCard loading={!d} label="Interrupted" value={d?.tracking.interrupted} icon={<Signal />} tone="danger" hint="Permission / GPS / app" />}
                  {zonesOn && <StatCard loading={!d} label="Inside zone" value={d?.tracking.insideZone} icon={<MapPin />} tone="brand" />}
                  {zonesOn && <StatCard loading={!d} label="Outside zone" value={d?.tracking.outsideZone} icon={<MapPinOff />} tone="accent" />}
                  <StatCard loading={!d} label="Pending leaves" value={d?.pending.leaves} icon={<Palmtree />} tone="info" href={can("leaves.view") ? "/leaves" : undefined} />
                  <StatCard loading={!d} label="Pending corrections" value={d?.pending.corrections} icon={<FilePenLine />} tone="info" href={can("attendance.view") ? "/attendance?tab=corrections" : undefined} />
                </section>
              </div>
            )}
          </div>

          <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            {can("tracking.view") && trackingOn ? (
              <LiveMapCard />
            ) : (
              <Card>
                <CardHeader title="Attendance — last 14 days" description="Records per day by status" />
                <CardBody className="h-80">{!d ? <Skeleton className="size-full" /> : <TrendChart data={d.trend} />}</CardBody>
              </Card>
            )}
            <Card className="flex flex-col">
              <CardHeader
                title="Recent activity"
                description="Today"
                actions={
                  can("attendance.view") && (
                    <Button asChild variant="ghost" size="sm">
                      <Link href="/attendance">Attendance</Link>
                    </Button>
                  )
                }
              />
              <div className="max-h-[26rem] flex-1 overflow-y-auto">
                {!d ? (
                  <div className="space-y-3 p-5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Skeleton key={i} className="h-9" />
                    ))}
                  </div>
                ) : d.activity.length === 0 ? (
                  <EmptyState icon={<Activity />} title="Nothing yet today" description="Check-ins, check-outs and zone visits appear here as they happen." />
                ) : (
                  <ul className="divide-y divide-line">
                    {d.activity.map((a, i) => {
                      const m = activityIcon[a.type] ?? { icon: Activity, cls: "bg-slate-100 text-slate-600" };
                      return (
                        <li key={i} className="flex items-center gap-3 px-5 py-3">
                          <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", m.cls)}>
                            <m.icon className="size-4" />
                          </span>
                          <span className="min-w-0 flex-1 text-sm text-ink">
                            {a.text}
                            {a.late && (
                              <Badge tone="warning" className="ml-2">
                                Late
                              </Badge>
                            )}
                          </span>
                          <span className="shrink-0 text-xs text-muted">{fmt.time(a.at)}</span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}

function LiveMapCard() {
  const now = useNow(15_000);
  const live = useQuery({ queryKey: ["live"], queryFn: () => api.get<LiveResponse>("/tracking/live"), refetchInterval: 60_000 });
  const settings = useSettings();
  const zonesOn = useZonesOn();
  const zones = useZones(false, zonesOn);
  const cfg = settings.data?.settings.tracking ?? DEFAULT_FRESHNESS;
  const rows = useMemo(() => (live.data?.items ?? []).map((r) => ({ ...r, eff: effectiveFreshness(r, now, cfg) })), [live.data, now, cfg]);
  const people = peopleOnMap(rows, now);
  const circles: MapCircle[] = [...(zonesOn ? zones.data ?? [] : []).map((z) => ({ id: z._id, center: z.center, radius: z.radius, color: "#1F5FAF", label: z.name, fillOpacity: 0.06 })), ...people.circles];
  const located = rows.filter((r) => r.location && r.eff !== "none");
  const liveN = rows.filter((r) => r.eff === "live").length;
  const points = located.length ? located.map((r) => ({ lat: r.location!.lat, lng: r.location!.lng })) : (zonesOn ? zones.data ?? [] : []).map((z) => z.center);
  const fitKey = live.isSuccess ? `dash-${located.length}` : "";
  return (
    <Card className="flex flex-col overflow-hidden">
      <CardHeader
        title="Live map"
        description={live.data ? `${liveN} live now · ${located.length} on the map` : "Where your team is right now"}
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href="/live">
              <Maximize2 /> Full view
            </Link>
          </Button>
        }
      />
      <div className="relative h-[26rem]">
        {live.isError ? (
          <ErrorState error={live.error} onRetry={() => live.refetch()} />
        ) : !live.data ? (
          <Skeleton className="size-full rounded-none" />
        ) : (
          <>
            <MapView markers={people.markers} circles={circles} fit={fitKey ? { key: fitKey, points } : null} defaultZoom={14} />
            <div className="pointer-events-none absolute bottom-3 left-3 z-10 flex gap-3 rounded-lg bg-white/95 px-2.5 py-1.5 text-[11px] text-muted shadow-sm">
              {(["live", "delayed", "last_known"] as const).map((f) => (
                <span key={f} className="flex items-center gap-1">
                  <span className="size-2 rounded-full" style={{ background: freshnessMeta[f].color }} /> {freshnessMeta[f].label}
                </span>
              ))}
            </div>
            {located.length === 0 && (
              <div className="pointer-events-none absolute inset-x-0 top-4 z-10 mx-auto w-fit rounded-full bg-white/95 px-4 py-2 text-xs text-muted shadow">
                Nobody is sharing a location yet today.
              </div>
            )}
          </>
        )}
      </div>
    </Card>
  );
}

function greeting(tz: string) {
  const h = DateTime.now().setZone(tz).hour;
  return h < 4 ? "evening" : h < 12 ? "morning" : h < 17 ? "afternoon" : "evening";
}

const SERIES = [
  { key: "present", label: "Present", color: "#1F5FAF" },
  { key: "late", label: "Late", color: "#F2B705" },
  { key: "halfDay", label: "Half day", color: "#84ABE2" },
  { key: "onLeave", label: "On leave", color: "#38BDF8" },
  { key: "absent", label: "Absent", color: "#D7263D" },
] as const;

function TrendChart({ data }: { data: DashboardResponse["trend"] }) {
  const rows = data.map((r) => ({ ...r, label: DateTime.fromISO(r.date).toFormat("d LLL") }));
  const empty = rows.every((r) => SERIES.every((s) => !r[s.key]));
  if (empty) return <EmptyState icon={<Activity />} title="No attendance recorded yet" description="The chart fills in as your team checks in." className="h-full" />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={rows} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E3E8F1" />
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#6B778C" }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#6B778C" }} tickLine={false} axisLine={false} />
        <ChartTooltip
          cursor={{ fill: "rgba(31,95,175,0.06)" }}
          contentStyle={{ borderRadius: 12, border: "1px solid #E3E8F1", fontSize: 12, boxShadow: "0 8px 24px rgba(15,27,51,.08)" }}
        />
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
        {SERIES.map((s, i) => (
          <Bar key={s.key} dataKey={s.key} name={s.label} stackId="a" fill={s.color} radius={i === SERIES.length - 1 ? [4, 4, 0, 0] : 0} maxBarSize={28} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}
