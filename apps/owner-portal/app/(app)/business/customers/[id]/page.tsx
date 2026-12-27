"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Download, FilePlus2, FileSignature, HandCoins, MapPin, Pencil } from "lucide-react";
import { api, downloadFile, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { addDays } from "@/lib/format";
import { API, addressText, customerType, inr, invoiceStatus, methodLabel, paymentStatus, quotationStatus, useBillingOn, useBizMeta, workOrderStatus, type Customer, type Invoice, type Payment, type Quotation, type WorkOrder } from "@/lib/business";
import { BizPage, KV, PdfButtons } from "@/components/business/bits";
import { CustomerFormDialog } from "@/components/business/customer-form";
import { StatCard } from "@/components/stat-card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";

interface Resp {
  customer: Customer;
  stats: { quotations: number; approvedQuotations: number; invoiced: number; credited: number; received: number; outstanding: number; overdue: number; pendingPayments: number; unappliedCredit: number; totalBusinessValue: number };
  quotations: Quotation[];
  workOrders: WorkOrder[];
  invoices: Invoice[];
  payments: Payment[];
}

export default function CustomerPage() {
  return (
    <BizPage perm={["customers.view", "quotations.view", "invoices.view"]} what="customers">
      <Detail />
    </BizPage>
  );
}

function Detail() {
  const { id } = useParams<{ id: string }>();
  const { can, fmt } = useAuth();
  const billing = useBillingOn();
  const quotationsOn = useBillingOn("quotations");
  const invoicesOn = useBillingOn("invoices");
  const [edit, setEdit] = useState(false);
  const q = useQuery({ queryKey: ["biz", "customer", id], queryFn: () => api.get<Resp>(`${API}/customers/${id}`) });
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data) return <Skeleton className="h-96" />;
  const { customer: c, stats: s } = q.data;

  return (
    <>
      <Link href="/business/customers" className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Customers
      </Link>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            {c.name} {c.status === "inactive" && <Badge>Inactive</Badge>}
          </span>
        }
        description={[customerType[c.type], c.contactPerson, c.phone, c.email].filter(Boolean).join(" · ")}
        actions={
          <>
            {can("customers.manage") && (
              <Button variant="outline" onClick={() => setEdit(true)}>
                <Pencil /> Edit
              </Button>
            )}
            {quotationsOn && can("quotations.manage") && (
              <Button variant="outline" asChild>
                <Link href={`/business/quotations/new?customerId=${c._id}`}>
                  <FileSignature /> Quotation
                </Link>
              </Button>
            )}
            {invoicesOn && can("invoices.manage") && (
              <Button variant="outline" asChild>
                <Link href={`/business/invoices/new?customerId=${c._id}`}>
                  <FilePlus2 /> Invoice
                </Link>
              </Button>
            )}
            {billing && can("payments.record") && (
              <Button asChild>
                <Link href={`/business/payments?new=1&customerId=${c._id}`}>
                  <HandCoins /> Record payment
                </Link>
              </Button>
            )}
          </>
        }
      />

      {billing && (
        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Business value" value={inr(s.totalBusinessValue)} hint={`${s.approvedQuotations} of ${s.quotations} quotations approved`} tone="brand" />
          <StatCard label="Received" value={inr(s.received)} tone="success" hint={s.pendingPayments ? `${inr(s.pendingPayments)} waiting to be confirmed` : "Confirmed payments"} />
          <StatCard label="Outstanding" value={inr(s.outstanding)} tone={s.outstanding ? "warning" : "neutral"} hint={s.overdue ? `${inr(s.overdue)} overdue` : "Nothing overdue"} />
          <StatCard label="Advance / credit" value={inr(s.unappliedCredit)} tone="info" hint="Received, not yet applied to an invoice" />
        </div>
      )}

      <Tabs defaultValue="details">
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          {can("quotations.view") && <TabsTrigger value="quotations">Quotations ({q.data.quotations.length})</TabsTrigger>}
          {can("workorders.view") && <TabsTrigger value="workorders">Work orders ({q.data.workOrders.length})</TabsTrigger>}
          {can("invoices.view") && <TabsTrigger value="invoices">Invoices ({q.data.invoices.length})</TabsTrigger>}
          {can("payments.view") && <TabsTrigger value="payments">Payments ({q.data.payments.length})</TabsTrigger>}
          {/* Same rule as the server (GET /customers/:id/statement): the statement only lists this customer's
              invoices, credit notes, payments and refunds, so seeing invoices or payments is enough. */}
          {(can("invoices.view") || can("payments.view")) && <TabsTrigger value="statement">Statement</TabsTrigger>}
        </TabsList>

        <TabsContent value="details">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader title="Billing" />
              <CardBody>
                <dl className="grid gap-4 sm:grid-cols-2">
                  <KV label="Address" className="sm:col-span-2">
                    {addressText(c.billingAddress)}
                  </KV>
                  <KV label="State">{c.billingAddress?.state ? `${c.billingAddress.state} (${c.billingAddress.stateCode})` : ""}</KV>
                  <KV label="GSTIN">{c.gstin && <span className="font-mono">{c.gstin}</span>}</KV>
                  <KV label="Notes" className="sm:col-span-2">
                    {c.notes && <span className="whitespace-pre-line">{c.notes}</span>}
                  </KV>
                </dl>
              </CardBody>
            </Card>
            <Card>
              <CardHeader title="Service locations" description={c.locations.length ? undefined : "None yet. Work happens at the billing address."} />
              <CardBody className="space-y-3">
                {c.locations.map((l) => (
                  <div key={l._id} className="flex gap-3">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-brand-500" />
                    <div className="min-w-0 text-sm">
                      <p className="font-medium text-ink">{l.label}</p>
                      <p className="text-muted">{addressText(l)}</p>
                      {(l.contactPerson || l.phone) && <p className="text-xs text-muted">{[l.contactPerson, l.phone].filter(Boolean).join(" · ")}</p>}
                    </div>
                  </div>
                ))}
              </CardBody>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="quotations">
          <Card>
            {!q.data.quotations.length ? (
              <EmptyState title="No quotations" />
            ) : (
              <Table>
                <THead>
                  <tr>
                    <TH>Number</TH>
                    <TH>Date</TH>
                    <TH>Status</TH>
                    <TH className="text-right">Total</TH>
                  </tr>
                </THead>
                <TBody>
                  {q.data.quotations.map((x) => (
                    <TR key={x._id}>
                      <TD>
                        <Link className="font-medium text-brand-700 hover:underline" href={`/business/quotations/${x._id}`}>
                          {x.number}
                        </Link>
                        {x.title && <span className="block text-xs text-muted">{x.title}</span>}
                      </TD>
                      <TD>{fmt.day(x.date, "d LLL yyyy")}</TD>
                      <TD>
                        <StatusBadge map={quotationStatus} value={x.status} />
                      </TD>
                      <TD className="text-right tabular-nums">{inr(x.totals?.grandTotal)}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="workorders">
          <Card>
            {!q.data.workOrders.length ? (
              <EmptyState title="No work orders" />
            ) : (
              <Table>
                <THead>
                  <tr>
                    <TH>Number</TH>
                    <TH>Scheduled</TH>
                    <TH>Status</TH>
                    <TH className="text-right">Value</TH>
                  </tr>
                </THead>
                <TBody>
                  {q.data.workOrders.map((x) => (
                    <TR key={x._id}>
                      <TD>
                        <Link className="font-medium text-brand-700 hover:underline" href={`/business/work-orders/${x._id}`}>
                          {x.number}
                        </Link>
                        {x.title && <span className="block text-xs text-muted">{x.title}</span>}
                      </TD>
                      <TD>{x.scheduledDate ? fmt.day(x.scheduledDate, "d LLL yyyy") : "—"}</TD>
                      <TD>
                        <StatusBadge map={workOrderStatus} value={x.status} />
                      </TD>
                      <TD className="text-right tabular-nums">{inr(x.totals?.grandTotal)}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="invoices">
          <Card>
            {!q.data.invoices.length ? (
              <EmptyState title="No invoices" />
            ) : (
              <Table>
                <THead>
                  <tr>
                    <TH>Number</TH>
                    <TH>Date</TH>
                    <TH>Due</TH>
                    <TH>Status</TH>
                    <TH className="text-right">Total</TH>
                    <TH className="text-right">Balance</TH>
                  </tr>
                </THead>
                <TBody>
                  {q.data.invoices.map((x) => (
                    <TR key={x._id}>
                      <TD>
                        <Link className="font-medium text-brand-700 hover:underline" href={`/business/invoices/${x._id}`}>
                          {x.number ?? "Draft"}
                        </Link>
                      </TD>
                      <TD>{fmt.day(x.date, "d LLL yyyy")}</TD>
                      <TD>{fmt.day(x.dueDate, "d LLL yyyy")}</TD>
                      <TD>
                        <StatusBadge map={invoiceStatus} value={x.displayStatus ?? x.status} />
                      </TD>
                      <TD className="text-right tabular-nums">{inr(x.totals?.grandTotal)}</TD>
                      <TD className="text-right tabular-nums">{["draft", "cancelled"].includes(x.status) ? "—" : inr(x.balance)}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="payments">
          <Card>
            {!q.data.payments.length ? (
              <EmptyState title="No payments" />
            ) : (
              <Table>
                <THead>
                  <tr>
                    <TH>Number</TH>
                    <TH>Date</TH>
                    <TH>Method</TH>
                    <TH>Status</TH>
                    <TH className="text-right">Amount</TH>
                  </tr>
                </THead>
                <TBody>
                  {q.data.payments.map((x) => (
                    <TR key={x._id}>
                      <TD>
                        <Link className="font-medium text-brand-700 hover:underline" href={`/business/payments/${x._id}`}>
                          {x.number}
                        </Link>
                        {x.receiptNumber && <span className="block text-xs text-muted">Receipt {x.receiptNumber}</span>}
                      </TD>
                      <TD>{fmt.day(x.date, "d LLL yyyy")}</TD>
                      <TD>{methodLabel(x.method)}</TD>
                      <TD>
                        <StatusBadge map={paymentStatus} value={x.status} />
                      </TD>
                      <TD className="text-right tabular-nums">{inr(x.amount)}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="statement">
          <Statement customer={c} />
        </TabsContent>
      </Tabs>

      <CustomerFormDialog open={edit} onOpenChange={setEdit} customer={c} />
    </>
  );
}

interface StatementResp {
  opening: number;
  closing: number;
  totals: { debit: number; credit: number };
  rows: { date: string; doc: string; text: string; debit: number; credit: number; balance: number }[];
}

function Statement({ customer }: { customer: Customer }) {
  const { fmt } = useAuth();
  const meta = useBizMeta();
  const today = meta.data?.today ?? fmt.today();
  const [from, setFrom] = useState(addDays(today, -90));
  const [to, setTo] = useState(today);
  const path = `${API}/customers/${customer._id}/statement`;
  const st = useQuery({ queryKey: ["biz", "statement", customer._id, from, to], queryFn: () => api.get<StatementResp>(path, { from, to }) });
  const bal = (b: number) => `${inr(Math.abs(b))} ${b > 0 ? "Dr" : b < 0 ? "Cr" : ""}`;
  const dl = async (format: "csv" | "xlsx") => {
    try {
      await downloadFile(path, { from, to, format }, `Statement ${customer.name} ${from} to ${to}.${format}`);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  return (
    <Card>
      <div className="flex flex-wrap items-end gap-2 border-b border-line p-4">
        <label className="text-xs text-muted">
          From
          <Input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className="mt-1" />
        </label>
        <label className="text-xs text-muted">
          To
          <Input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className="mt-1" />
        </label>
        <div className="ml-auto flex flex-wrap gap-2">
          <PdfButtons path={path} filename={`Statement ${customer.name}`} query={{ from, to, format: "pdf" }} />
          <Button variant="outline" onClick={() => dl("xlsx")}>
            <Download /> Excel
          </Button>
          <Button variant="outline" onClick={() => dl("csv")}>
            <Download /> CSV
          </Button>
        </div>
      </div>
      {st.isError ? (
        <ErrorState error={st.error} onRetry={() => st.refetch()} />
      ) : !st.data ? (
        <Skeleton className="m-4 h-40" />
      ) : (
        <Table>
          <THead>
            <tr>
              <TH>Date</TH>
              <TH>Document</TH>
              <TH>Details</TH>
              <TH className="text-right">Debit</TH>
              <TH className="text-right">Credit</TH>
              <TH className="text-right">Balance</TH>
            </tr>
          </THead>
          <TBody>
            <TR className="bg-surface/50 font-medium">
              <TD>{fmt.day(from, "d LLL yyyy")}</TD>
              <TD />
              <TD>Opening balance</TD>
              <TD />
              <TD />
              <TD className="text-right tabular-nums">{bal(st.data.opening)}</TD>
            </TR>
            {st.data.rows.map((r, i) => (
              <TR key={i}>
                <TD className="whitespace-nowrap">{fmt.day(r.date, "d LLL yyyy")}</TD>
                <TD className="font-mono text-xs">{r.doc}</TD>
                <TD>{r.text}</TD>
                <TD className="text-right tabular-nums">{r.debit ? inr(r.debit) : ""}</TD>
                <TD className="text-right tabular-nums">{r.credit ? inr(r.credit) : ""}</TD>
                <TD className="text-right tabular-nums">{bal(r.balance)}</TD>
              </TR>
            ))}
            <TR className="bg-surface/50 font-semibold">
              <TD>{fmt.day(to, "d LLL yyyy")}</TD>
              <TD />
              <TD>Closing balance</TD>
              <TD className="text-right tabular-nums">{inr(st.data.totals.debit)}</TD>
              <TD className="text-right tabular-nums">{inr(st.data.totals.credit)}</TD>
              <TD className="text-right tabular-nums">{bal(st.data.closing)}</TD>
            </TR>
          </TBody>
        </Table>
      )}
    </Card>
  );
}
