"use client";

import { DateTime } from "luxon";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { dayRange, inr, inrShort, type DailyUsage, type MonthUsage } from "@/lib/billing";
import { Badge } from "@/components/ui/badge";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Tooltip } from "@/components/ui/tooltip";

/** Active employees on each day of the month, as bars. Free (trial) days are lighter. */
export function DailyChart({ month, daily }: { month: MonthUsage; daily: DailyUsage[] }) {
  const byDay = new Map(daily.map((d) => [d.day, d]));
  const days: { day: string; count: number | null; free: boolean; future: boolean; estimated: boolean }[] = [];
  for (let d = DateTime.fromISO(month.periodStart); d.toISODate()! <= month.periodEnd; d = d.plus({ days: 1 })) {
    const k = d.toISODate()!;
    const x = byDay.get(k);
    days.push({
      day: k,
      count: x ? x.count : null,
      free: !!month.trialEndsOn && k <= month.trialEndsOn,
      future: k > month.countedUpTo,
      estimated: !!x?.estimated,
    });
  }
  const max = Math.max(1, ...days.map((d) => d.count ?? 0));
  return (
    <div>
      <div className="flex h-36 items-end gap-[3px]" role="img" aria-label={`Active employees per day in ${DateTime.fromISO(month.periodStart).toFormat("LLLL")}`}>
        {days.map((d) => {
          const h = d.count == null ? 0 : Math.max(4, (d.count / max) * 100);
          const label = `${DateTime.fromISO(d.day).toFormat("d LLL")}: ${d.future ? "not yet" : `${d.count ?? 0} active`}${d.free ? " · free trial" : ""}`;
          return (
            <Tooltip key={d.day} content={label}>
              <div className="flex h-full flex-1 flex-col justify-end" aria-label={label}>
                {d.future ? (
                  <div className="h-1 rounded-sm bg-slate-200" />
                ) : (
                  <div
                    className={cn("rounded-t-sm transition-colors", d.free ? "bg-sky-200 hover:bg-sky-300" : "bg-brand-500 hover:bg-brand-600")}
                    style={{ height: `${h}%` }}
                  />
                )}
              </div>
            </Tooltip>
          );
        })}
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-muted">
        <span>{DateTime.fromISO(month.periodStart).toFormat("d LLL")}</span>
        <span>{DateTime.fromISO(month.periodEnd).toFormat("d LLL")}</span>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-brand-500" /> Charged
        </span>
        {month.trialEndsOn && month.trialEndsOn >= month.periodStart && (
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-sky-200" /> Free trial
          </span>
        )}
        {month.running && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1 w-2.5 rounded-sm bg-slate-200" /> Days still to come
          </span>
        )}
      </div>
    </div>
  );
}

/** Employee-wise breakdown of a month. For the running month it also shows the estimate to month-end. */
export function UsageTable({ month }: { month: MonthUsage }) {
  const showFree = month.lines.some((l) => l.freeDays > 0);
  const est = month.running;
  const addons = month.addons ?? [];
  const cols = 3 + (showFree ? 1 : 0);
  const empSoFar = month.lines.reduce((s, l) => s + l.amount, 0);
  const empEst = month.lines.reduce((s, l) => s + (l.projectedAmount ?? l.amount), 0);
  return (
    <div className="overflow-x-auto">
      <Table>
        <THead>
          <tr>
            <TH>Employee</TH>
            <TH>Active dates</TH>
            <TH className="text-right">Days charged</TH>
            {showFree && <TH className="text-right">Free days</TH>}
            <TH className="text-right">{est ? "So far" : "Amount"}</TH>
            {est && (
              <TH className="text-right">
                <span className="inline-flex items-center gap-1">
                  Estimate for month
                  <Tooltip content="If they stay active until the month ends.">
                    <Info className="size-3.5 text-muted" />
                  </Tooltip>
                </span>
              </TH>
            )}
          </tr>
        </THead>
        <TBody>
          {month.lines.length === 0 ? (
            <TR>
              <TD colSpan={6} className="py-8 text-center text-sm text-muted">
                No active employees in this month — nothing to pay.
              </TD>
            </TR>
          ) : (
            month.lines.map((l) => (
              <TR key={l.employeeId}>
                <TD>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{l.name}</span>
                    {l.code && <span className="text-xs text-muted">{l.code}</span>}
                    {l.status && l.status !== "active" && <Badge tone="neutral">{l.status === "removed" ? "Removed" : l.status === "inactive" ? "Deactivated" : l.status[0].toUpperCase() + l.status.slice(1)}</Badge>}
                  </div>
                </TD>
                <TD className="whitespace-nowrap text-muted">{dayRange(l.firstDay, l.lastDay)}</TD>
                <TD className="text-right tabular-nums">
                  {l.days} <span className="text-muted">/ {month.daysInMonth}</span>
                </TD>
                {showFree && <TD className="text-right tabular-nums text-sky-700">{l.freeDays || "—"}</TD>}
                <TD className="text-right font-medium tabular-nums">{inr(l.amount)}</TD>
                {est && <TD className="text-right tabular-nums text-muted">{inr(l.projectedAmount ?? l.amount)}</TD>}
              </TR>
            ))
          )}
        </TBody>
        {(month.lines.length > 0 || addons.length > 0) && (
          <tfoot className="border-t-2 border-line bg-surface/60 text-sm font-semibold">
            {month.lines.length > 0 && (
              <tr>
                <td className="px-4 py-3" colSpan={2}>
                  {month.lines.length} employee{month.lines.length === 1 ? "" : "s"}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{month.employeeDays}</td>
                {showFree && <td className="px-4 py-3 text-right tabular-nums text-sky-700">{month.freeEmployeeDays}</td>}
                <td className="px-4 py-3 text-right tabular-nums">{inr(addons.length ? empSoFar : month.total)}</td>
                {est && <td className="px-4 py-3 text-right tabular-nums">{inr(addons.length ? empEst : month.projectedTotal)}</td>}
              </tr>
            )}
            {addons.map((a) => (
              <tr key={a.key} className="font-normal">
                <td className="px-4 py-3" colSpan={2}>
                  <span className="font-medium">{a.name}</span>
                  <span className="ml-2 text-xs text-muted">
                    {inrShort(a.price)} / month{a.on === false ? " · switched off" : ""}
                  </span>
                </td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {a.days} <span className="text-muted">/ {month.daysInMonth}</span>
                </td>
                {showFree && <td className="px-4 py-3 text-right tabular-nums text-sky-700">{a.freeDays || "—"}</td>}
                <td className="px-4 py-3 text-right font-medium tabular-nums">{inr(a.amount)}</td>
                {est && <td className="px-4 py-3 text-right tabular-nums text-muted">{inr(a.projectedAmount ?? a.amount)}</td>}
              </tr>
            ))}
            {addons.length > 0 && (
              <tr>
                <td className="px-4 py-3" colSpan={cols}>
                  Total{month.gstPercent > 0 ? ` with ${month.gstPercent}% GST` : ""}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{inr(month.total)}</td>
                {est && <td className="px-4 py-3 text-right tabular-nums">{inr(month.projectedTotal)}</td>}
              </tr>
            )}
          </tfoot>
        )}
      </Table>
      <p className="mt-3 text-xs text-muted">
        Each employee costs <b className="text-ink">{inrShort(month.pricePerEmployee)} × days active ÷ {month.daysInMonth} days</b>. A full month is{" "}
        {inrShort(month.pricePerEmployee)}; someone active for 10 days costs {inr((month.pricePerEmployee * 10) / month.daysInMonth)}.
        {addons.length > 0 && <> Paid modules are a flat price per company, charged the same way for the days they were switched on.</>}
      </p>
    </div>
  );
}
