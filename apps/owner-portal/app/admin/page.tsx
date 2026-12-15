"use client";

import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as ChartTooltip, XAxis, YAxis } from "recharts";
import { DateTime } from "luxon";
import { Building2, CircleSlash, UserCheck, Users, UsersRound } from "lucide-react";
import { api } from "@/lib/api";
import { subscriptionStatus } from "@/lib/labels";
import { titleCase } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { StatCard } from "@/components/stat-card";

interface AdminStats {
  companies: number;
  active: number;
  suspended: number;
  employees: number;
  users: number;
  checkedInToday: number;
  points24h: number;
  subscriptions: { _id: { plan: string; status: string }; n: number }[];
  growth: { _id: string; n: number }[];
}

export default function AdminHome() {
  const q = useQuery({ queryKey: ["admin", "stats"], queryFn: () => api.get<AdminStats>("/admin/stats"), refetchInterval: 60_000 });
  const s = q.data;
  const growth = (s?.growth ?? []).map((g) => ({ month: DateTime.fromISO(`${g._id}-01`).toFormat("LLL yy"), companies: g.n }));
  return (
    <>
      <PageHeader title="Platform overview" description="Every company on ChefoTrack." />
      {q.isError ? (
        <Card>
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        </Card>
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
            <StatCard label="Companies" value={s?.companies} icon={<Building2 />} loading={!s} href="/admin/companies" />
            <StatCard label="Active" value={s?.active} icon={<Building2 />} tone="success" loading={!s} />
            <StatCard label="Suspended" value={s?.suspended} icon={<CircleSlash />} tone="danger" loading={!s} />
            <StatCard label="Employees" value={s?.employees} icon={<Users />} loading={!s} />
            <StatCard label="Portal users" value={s?.users} icon={<UsersRound />} loading={!s} />
            <StatCard label="Checked in today" value={s?.checkedInToday} icon={<UserCheck />} tone="success" loading={!s} hint={s ? `${s.points24h.toLocaleString("en-IN")} location points in 24 h` : undefined} />
          </div>
          <div className="grid gap-6 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader title="New companies by month" />
              <CardBody className="h-72">
                {!s ? (
                  <Skeleton className="size-full" />
                ) : growth.length === 0 ? (
                  <EmptyState title="No sign-ups yet" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={growth} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                      <CartesianGrid vertical={false} stroke="#e6e9f0" />
                      <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} />
                      <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
                      <ChartTooltip cursor={{ fill: "#f4f6fb" }} />
                      <Bar dataKey="companies" name="New companies" fill="#1F5FAF" radius={[4, 4, 0, 0]} maxBarSize={40} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardBody>
            </Card>
            <Card>
              <CardHeader title="Subscriptions" description="By plan and status" />
              <CardBody>
                {!s ? (
                  <Skeleton className="h-40" />
                ) : !s.subscriptions.length ? (
                  <p className="text-sm text-muted">No subscriptions.</p>
                ) : (
                  <ul className="divide-y divide-line">
                    {s.subscriptions
                      .slice()
                      .sort((a, b) => b.n - a.n)
                      .map((x) => (
                        <li key={`${x._id.plan}-${x._id.status}`} className="flex items-center justify-between py-2 text-sm">
                          <span className="flex items-center gap-2">
                            {titleCase(x._id.plan)}
                            <Badge tone={subscriptionStatus[x._id.status]?.tone ?? "neutral"}>{subscriptionStatus[x._id.status]?.label ?? x._id.status}</Badge>
                          </span>
                          <span className="font-semibold tabular-nums">{x.n}</span>
                        </li>
                      ))}
                  </ul>
                )}
              </CardBody>
            </Card>
          </div>
        </>
      )}
    </>
  );
}
