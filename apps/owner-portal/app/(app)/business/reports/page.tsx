"use client";

import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Download, FileSpreadsheet, PieChart } from "lucide-react";
import { api, downloadFile, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { addDays, monthStart } from "@/lib/format";
import { API, useBizMeta } from "@/lib/business";
import { BizPage, CustomerPicker, PdfButtons } from "@/components/business/bits";
import { Button } from "@/components/ui/button";
import { Card, CardBody, PageHeader } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/input";
import { TableSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";

interface Report {
  title: string;
  columns: { key: string; label: string }[];
  rows: Record<string, string | number | null>[];
  summary: { label: string; value: string; strong?: boolean }[];
  money: string[];
}

export default function ReportsPage() {
  return (
    <BizPage perm="finance.reports" what="financial reports" section="financeReports">
      <Reports />
    </BizPage>
  );
}

const RANGES = [
  { key: "month", label: "This month" },
  { key: "last_month", label: "Last month" },
  { key: "quarter", label: "Last 3 months" },
  { key: "fy", label: "This financial year" },
  { key: "custom", label: "Custom" },
] as const;

function Reports() {
  const { fmt } = useAuth();
  const meta = useBizMeta();
  const today = meta.data?.today ?? fmt.today();
  const types = useQuery({ queryKey: ["biz", "report-types"], queryFn: () => api.get<{ types: { key: string; label: string }[] }>(`${API}/reports`) });
  const [type, setType] = useState("invoices");
  const [range, setRange] = useState<(typeof RANGES)[number]["key"]>("month");
  const [from, setFrom] = useState(monthStart(today));
  const [to, setTo] = useState(today);
  const [customerId, setCustomerId] = useState("");
  const pickRange = (k: (typeof RANGES)[number]["key"]) => {
    setRange(k);
    const y = Number(today.slice(0, 4));
    const m = Number(today.slice(5, 7));
    if (k === "month") (setFrom(monthStart(today)), setTo(today));
    if (k === "last_month") {
      const end = addDays(monthStart(today), -1);
      setFrom(monthStart(end));
      setTo(end);
    }
    if (k === "quarter") (setFrom(addDays(today, -90)), setTo(today));
    if (k === "fy") {
      // From the "Financial year starts" month in Billing settings (1 April when not set).
      const fm = meta.data?.fyStartMonth ?? 4;
      setFrom(meta.data?.fyStart ?? `${m >= fm ? y : y - 1}-${String(fm).padStart(2, "0")}-01`);
      setTo(today);
    }
  };
  const query = { from, to, customerId: customerId || undefined };
  const r = useQuery({ queryKey: ["biz", "report", type, query], queryFn: () => api.get<Report>(`${API}/reports/${type}`, { ...query, format: "json" }), placeholderData: keepPreviousData, enabled: from <= to });
  const label = types.data?.types.find((t) => t.key === type)?.label ?? "Report";
  const dl = async (format: "csv" | "xlsx") => {
    try {
      await downloadFile(`${API}/reports/${type}`, { ...query, format }, `${label} ${from} to ${to}.${format}`);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <>
      <PageHeader title="Financial reports" description="Only confirmed payments count as received. Cancelled invoices and drafts are left out of sales." />
      <Card className="mb-4">
        <CardBody className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Field label="Report" htmlFor="rp-type">
            <Select id="rp-type" value={type} onChange={(e) => setType(e.target.value)}>
              {(types.data?.types ?? []).map((t) => (
                <option key={t.key} value={t.key}>
                  {t.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Period" htmlFor="rp-range">
            <Select id="rp-range" value={range} onChange={(e) => pickRange(e.target.value as typeof range)}>
              {RANGES.map((x) => (
                <option key={x.key} value={x.key}>
                  {x.label}
                </option>
              ))}
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="From" htmlFor="rp-from">
              <Input id="rp-from" type="date" value={from} max={to} onChange={(e) => (setFrom(e.target.value), setRange("custom"))} />
            </Field>
            <Field label="To" htmlFor="rp-to">
              <Input id="rp-to" type="date" value={to} min={from} onChange={(e) => (setTo(e.target.value), setRange("custom"))} />
            </Field>
          </div>
          <Field label="Customer" htmlFor="rp-cust">
            <div className="flex gap-1">
              <CustomerPicker id="rp-cust" value={customerId} onChange={(id) => setCustomerId(id)} />
              {customerId && (
                <Button variant="ghost" onClick={() => setCustomerId("")}>
                  All
                </Button>
              )}
            </div>
          </Field>
        </CardBody>
        <div className="flex flex-wrap justify-end gap-2 border-t border-line px-4 py-3">
          <PdfButtons path={`${API}/reports/${type}`} filename={`${label} ${from} to ${to}`} query={{ from, to, ...(customerId ? { customerId } : {}), format: "pdf" }} />
          <Button variant="outline" onClick={() => dl("xlsx")}>
            <FileSpreadsheet /> Excel
          </Button>
          <Button variant="outline" onClick={() => dl("csv")}>
            <Download /> CSV
          </Button>
        </div>
      </Card>

      {r.isError ? (
        <ErrorState error={r.error} onRetry={() => r.refetch()} />
      ) : !r.data ? (
        <TableSkeleton rows={8} />
      ) : (
        <>
          {r.data.summary.length > 0 && (
            <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
              {r.data.summary.map((s) => (
                <div key={s.label} className={`rounded-xl border border-line bg-white p-3 shadow-xs ${s.strong ? "ring-1 ring-brand-200" : ""}`}>
                  <p className="text-xs text-muted">{s.label}</p>
                  <p className="mt-0.5 font-semibold tabular-nums text-ink">{s.value.replace(/Rs\.\s?/g, "₹")}</p>
                </div>
              ))}
            </div>
          )}
          <Card>
            <div className="border-b border-line px-4 py-3 text-sm font-medium text-ink">{r.data.title}</div>
            {!r.data.rows.length ? (
              <EmptyState icon={<PieChart />} title="Nothing in this period" description="Try a longer period." />
            ) : (
              <Table>
                <THead>
                  <tr>
                    {r.data.columns.map((c) => (
                      <TH key={c.key} className={r.data!.money.includes(c.key) ? "text-right" : ""}>
                        {c.label}
                      </TH>
                    ))}
                  </tr>
                </THead>
                <TBody>
                  {r.data.rows.slice(0, 500).map((row, i) => (
                    <TR key={i}>
                      {r.data!.columns.map((c) => (
                        <TD key={c.key} className={r.data!.money.includes(c.key) ? "text-right tabular-nums" : ""}>
                          {r.data!.money.includes(c.key) && typeof row[c.key] === "number" ? Number(row[c.key]).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : String(row[c.key] ?? "")}
                        </TD>
                      ))}
                    </TR>
                  ))}
                </TBody>
              </Table>
            )}
            {r.data.rows.length > 500 && <p className="border-t border-line px-4 py-2 text-xs text-muted">Showing 500 of {r.data.rows.length} rows. Download the file for all of them.</p>}
          </Card>
        </>
      )}
    </>
  );
}
