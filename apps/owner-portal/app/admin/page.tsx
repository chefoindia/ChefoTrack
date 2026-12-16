"use client";

import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as ChartTooltip, XAxis, YAxis } from "recharts";
import { DateTime } from "luxon";
import { Building2, CircleSlash, UserCheck, Users, UsersRound } from "lucide-react";
import { api } from "@/lib/api";
import Link from "next/link";
import { inr, invoiceStatus } from "@/lib/billing";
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
  invoices: { _id: string; n: number; total: number }[];
  billableEmployees: number;
  pricing: { pricePerEmployee: number };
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
              <CardHeader title="Billing" description="₹ per active employee per month" actions={<Link href="/admin/billing" className="text-sm font-medium text-brand-600 hover:underline">All bills</Link>} />
              <CardBody>
                {!s ? (
                  <Skeleton className="h-40" />
                ) : (
                  <dl className="divide-y divide-line text-sm">
                    <div className="flex justify-between py-2">
                      <dt className="text-muted">Active (billable) employees</dt>
                      <dd className="font-semibold tabular-nums">{s.billableEmployees}</dd>
                    </div>
                    <div className="flex justify-between py-2">
                      <dt className="text-muted">Monthly at today&apos;s size</dt>
                      <dd className="font-semibold tabular-nums">{inr(s.billableEmployees * s.pricing.pricePerEmployee)}</dd>
                    </div>
                    {(["unpaid", "paid"] as const).map((k) => {
                      const x = s.invoices.find((i) => i._id === k);
                      return (
                        <div key={k} className="flex items-center justify-between py-2">
                          <dt className="flex items-center gap-2 text-muted">
                            <Badge tone={invoiceStatus[k].tone}>{invoiceStatus[k].label}</Badge> bills
                          </dt>
                          <dd className="font-semibold tabular-nums">
                            {x?.n ?? 0} · {inr(x?.total ?? 0)}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                )}
              </CardBody>
            </Card>
          </div>
        </>
      )}
    </>
  );
}
