"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { DateTime } from "luxon";
import { ArrowLeft, CircleSlash, PlayCircle, ShieldAlert } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { companyStatus, subscriptionStatus } from "@/lib/labels";
import { km, makeFormatter } from "@/lib/format";
import { useApiMutation } from "@/lib/queries";
import type { Company, HistoryResponse, Plan } from "@/lib/types";
import { titleCase } from "@/lib/utils";
import { MapView, type MapMarker, type MapPolyline } from "@/components/map/map-view";
import { pinHtml } from "@/components/map/markers";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";
import { FormAlert } from "@/components/auth-ui";

interface SubscriptionDoc {
  _id: string;
  planKey: string;
  status: string;
  trialEndsAt?: string | null;
  currentPeriodEnd?: string | null;
  history?: { at: string; planKey: string; status: string; by?: string }[];
}
interface CompanyDetail {
  company: Company & { deactivatedAt?: string | null };
  owner: { _id: string; name: string; email?: string; phone?: string; lastLoginAt?: string | null } | null;
  subscription: SubscriptionDoc | null;
  usage: { employees: number; staff: number; zones: number; checkedInToday: number };
  lastActivityAt: string | null;
}

export default function CompanyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { fmt } = useAuth();
  const q = useQuery({ queryKey: ["admin", "company", id], queryFn: () => api.get<CompanyDetail>(`/admin/companies/${id}`) });
  const [statusOpen, setStatusOpen] = useState<"active" | "suspended" | null>(null);

  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data)
    return (
      <div className="space-y-4">
        <Skeleton className="h-28" />
        <Skeleton className="h-80" />
      </div>
    );
  const { company: c, owner, subscription, usage, lastActivityAt } = q.data;
  return (
    <>
      <Link href="/admin/companies" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Companies
      </Link>
      <Card className="mb-6">
        <CardBody className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight text-ink">{c.name}</h1>
              <StatusBadge map={companyStatus} value={c.status} dot />
            </div>
            <p className="mt-1 text-sm text-muted">
              <span className="font-mono">{c.code}</span> · {c.email} · {c.phone} · {c.timezone}
            </p>
            <p className="text-xs text-muted">
              Joined {fmt.date(c.createdAt)} · {c.emailVerifiedAt ? "e-mail verified" : "e-mail not verified"} · last activity {lastActivityAt ? fmt.ago(lastActivityAt) : "never"}
            </p>
          </div>
          {c.status === "active" ? (
            <Button variant="danger-outline" onClick={() => setStatusOpen("suspended")}>
              <CircleSlash /> Suspend
            </Button>
          ) : (
            <Button onClick={() => setStatusOpen("active")}>
              <PlayCircle /> Activate
            </Button>
          )}
        </CardBody>
      </Card>
      <div className="grid gap-6 xl:grid-cols-3">
        <Card>
          <CardHeader title="Usage" />
          <CardBody className="grid grid-cols-2 gap-4 text-sm">
            <UsageStat label="Employees" value={usage.employees} />
            <UsageStat label="Portal staff" value={usage.staff} />
            <UsageStat label="Zones" value={usage.zones} />
            <UsageStat label="Checked in today" value={usage.checkedInToday} />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Owner" />
          <CardBody className="space-y-1 text-sm">
            <p className="font-medium text-ink">{owner?.name ?? "—"}</p>
            <p className="text-muted">{owner?.email}</p>
            <p className="text-muted">{owner?.phone}</p>
            <p className="text-xs text-muted">Last sign-in {owner?.lastLoginAt ? fmt.ago(owner.lastLoginAt) : "never"}</p>
          </CardBody>
        </Card>
        <SubscriptionEditor companyId={id} sub={subscription} />
      </div>
      <HistoryAccess companyId={id} tz={c.timezone} />
      <StatusDialog companyId={id} name={c.name} to={statusOpen} onClose={() => setStatusOpen(null)} />
    </>
  );
}

function UsageStat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="text-xs text-muted">{label}</p>
      <p className="text-2xl font-semibold tabular-nums text-ink">{value}</p>
    </div>
  );
}

const toDateInput = (v?: string | null) => (v ? DateTime.fromISO(v).toISODate()! : "");

function SubscriptionEditor({ companyId, sub }: { companyId: string; sub: SubscriptionDoc | null }) {
  const { fmt } = useAuth();
  const plans = useQuery({ queryKey: ["admin", "plans"], queryFn: () => api.get<{ items: Plan[] }>("/admin/plans") });
  const [planKey, setPlanKey] = useState(sub?.planKey ?? "");
  const [status, setStatus] = useState(sub?.status ?? "trial");
  const [trialEndsAt, setTrial] = useState(toDateInput(sub?.trialEndsAt));
  const [periodEnd, setPeriod] = useState(toDateInput(sub?.currentPeriodEnd));
  useEffect(() => {
    setPlanKey(sub?.planKey ?? "");
    setStatus(sub?.status ?? "trial");
    setTrial(toDateInput(sub?.trialEndsAt));
    setPeriod(toDateInput(sub?.currentPeriodEnd));
  }, [sub]);
  const save = useApiMutation(
    () =>
      api.put(`/admin/companies/${companyId}/subscription`, {
        planKey,
        status,
        trialEndsAt: trialEndsAt ? `${trialEndsAt}T23:59:59.000Z` : null,
        currentPeriodEnd: periodEnd ? `${periodEnd}T23:59:59.000Z` : null,
      }),
    { success: "Subscription saved", invalidate: [["admin"]] },
  );
  const dirty = planKey !== (sub?.planKey ?? "") || status !== (sub?.status ?? "trial") || trialEndsAt !== toDateInput(sub?.trialEndsAt) || periodEnd !== toDateInput(sub?.currentPeriodEnd);
  return (
    <Card>
      <CardHeader title="Subscription" />
      <CardBody className="space-y-3">
        {plans.isError && <ErrorState error={plans.error} onRetry={() => plans.refetch()} />}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Plan" htmlFor="sub-plan">
            <Select id="sub-plan" value={planKey} onChange={(e) => setPlanKey(e.target.value)}>
              {!planKey && <option value="">Choose…</option>}
              {(plans.data?.items ?? []).map((p) => (
                <option key={p.key} value={p.key}>
                  {p.name}
                  {p.active ? "" : " (inactive)"}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Status" htmlFor="sub-status">
            <Select id="sub-status" value={status} onChange={(e) => setStatus(e.target.value)}>
              {Object.entries(subscriptionStatus).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Trial ends" htmlFor="sub-trial">
            <Input id="sub-trial" type="date" value={trialEndsAt} onChange={(e) => setTrial(e.target.value)} />
          </Field>
          <Field label="Period ends" htmlFor="sub-period">
            <Input id="sub-period" type="date" value={periodEnd} onChange={(e) => setPeriod(e.target.value)} />
          </Field>
        </div>
        <Button onClick={() => save.mutate(undefined)} loading={save.isPending} disabled={!dirty || !planKey}>
          Save subscription
        </Button>
        {!!sub?.history?.length && (
          <details className="text-xs text-muted">
            <summary className="cursor-pointer">History ({sub.history.length})</summary>
            <ul className="mt-2 space-y-1">
              {sub.history
                .slice()
                .reverse()
                .map((h, i) => (
                  <li key={i}>
                    {fmt.shortDateTime(h.at)} — {titleCase(h.planKey)} / {subscriptionStatus[h.status]?.label ?? h.status}
                    {h.by ? ` by ${h.by}` : ""}
                  </li>
                ))}
            </ul>
          </details>
        )}
      </CardBody>
    </Card>
  );
}

function StatusDialog({ companyId, name, to, onClose }: { companyId: string; name: string; to: "active" | "suspended" | null; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    setReason("");
    setErr(null);
  }, [to]);
  const qc = useQueryClient();
  const save = useApiMutation(() => api.patch(`/admin/companies/${companyId}/status`, { status: to, reason }), {
    success: to === "suspended" ? `${name} suspended — everyone signed out` : `${name} activated`,
    toastErrors: false,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin"] });
      onClose();
    },
    onError: (e) => setErr(errorMessage(e)),
  });
  return (
    <Dialog
      open={!!to}
      onOpenChange={(o) => !o && onClose()}
      title={to === "suspended" ? `Suspend ${name}?` : `Activate ${name}?`}
      description={to === "suspended" ? "Every user and employee is signed out and cannot sign in until the company is activated again." : "Users can sign in again."}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={to === "suspended" ? "danger" : "primary"} disabled={reason.trim().length < 3} loading={save.isPending} onClick={() => save.mutate(undefined)}>
            {to === "suspended" ? "Suspend" : "Activate"}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        {err && <FormAlert>{err}</FormAlert>}
        <Field label="Reason" htmlFor="st-reason" hint="Recorded in the audit log (at least 3 characters).">
          <Textarea id="st-reason" rows={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
      </div>
    </Dialog>
  );
}

function HistoryAccess({ companyId, tz }: { companyId: string; tz: string }) {
  const f = useMemo(() => makeFormatter(tz), [tz]);
  const [employeeId, setEmployeeId] = useState("");
  const [date, setDate] = useState(f.today());
  const [reason, setReason] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [result, setResult] = useState<HistoryResponse | null>(null);
  const [search, setSearch] = useState("");
  const idOk = /^[a-f\d]{24}$/i.test(employeeId.trim());
  const people = useQuery({
    queryKey: ["admin", "company-employees", companyId, search],
    queryFn: () => api.get<{ items: { _id: string; name: string; code: string; status: string }[] }>(`/admin/companies/${companyId}/employees${search.trim() ? `?q=${encodeURIComponent(search.trim())}` : ""}`),
  });
  const run = useApiMutation(
    () => api.post<HistoryResponse>(`/admin/companies/${companyId}/history-access`, { employeeId: employeeId.trim(), date, reason: reason.trim() }),
    {
      toastErrors: false,
      onSuccess: (r) => {
        setErr(null);
        setResult(r);
      },
      onError: (e) => {
        setResult(null);
        setErr(errorMessage(e));
      },
    },
  );
  const { polylines, markers, points } = useMemo(() => {
    const polylines: MapPolyline[] = [];
    const markers: MapMarker[] = [];
    if (!result) return { polylines, markers, points: [] };
    result.segments.forEach((s, i) => s.length > 1 && polylines.push({ id: `s${i}`, path: s.map(([lat, lng]) => ({ lat, lng })), color: "#1F5FAF", weight: 4 }));
    if (result.start) markers.push({ id: "a", position: result.start, html: pinHtml("#16a34a", "A"), title: `Start ${f.time(result.start.t)}` });
    if (result.end && result.points.length > 1) markers.push({ id: "b", position: result.end, html: pinHtml("#D7263D", "B"), title: `End ${f.time(result.end.t)}` });
    return { polylines, markers, points: result.points.map((p) => ({ lat: p.lat, lng: p.lng })) };
  }, [result, f]);
  return (
    <Card className="mt-6">
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <ShieldAlert className="size-4 text-amber-600" /> Location history access
          </span>
        }
        description="For support or legal requests only. Every access is recorded in the company's audit log together with your reason."
      />
      <CardBody className="space-y-4">
        {err && <FormAlert>{err}</FormAlert>}
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px]">
          <Field label="Employee" htmlFor="ha-emp" hint="Search by name or employee ID. Only names and IDs are listed here.">
            <div className="flex gap-2">
              <Input aria-label="Search employees" placeholder="Search…" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-[45%]" />
              <Select id="ha-emp" value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
                <option value="">{people.isLoading ? "Loading…" : people.data?.items.length ? "Choose an employee" : "No employees found"}</option>
                {people.data?.items.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} · {p.code}
                    {p.status !== "active" ? ` (${p.status})` : ""}
                  </option>
                ))}
              </Select>
            </div>
          </Field>
          <Field label="Day" htmlFor="ha-date">
            <Input id="ha-date" type="date" max={f.today()} value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
        </div>
        <Field label="Reason" htmlFor="ha-reason" hint={`${reason.trim().length}/10 characters minimum`}>
          <Textarea id="ha-reason" rows={2} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Ticket #123: owner reports missing route for this day" />
        </Field>
        <Button onClick={() => run.mutate(undefined)} loading={run.isPending} disabled={!idOk || reason.trim().length < 10 || !date}>
          View route
        </Button>
        {result && (
          <div className="space-y-3">
            <p className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-medium text-ink">{result.employee.name}</span>
              <span className="text-muted">{result.employee.code}</span>
              <Badge>{result.pointCount} points</Badge>
              <Badge>{km(result.distanceMeters)}</Badge>
              {result.gaps.length > 0 && <Badge tone="warning">{result.gaps.length} gaps</Badge>}
            </p>
            <div className="h-80 overflow-hidden rounded-xl border border-line">
              <MapView polylines={polylines} markers={markers} fit={points.length ? { key: `${result.employee._id}-${result.date}`, points } : null} />
            </div>
            {!result.points.length && <p className="text-sm text-muted">No locations recorded that day.</p>}
          </div>
        )}
      </CardBody>
    </Card>
  );
}
