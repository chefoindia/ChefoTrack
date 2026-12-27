"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, MinusCircle, ReceiptText, RotateCcw, Undo2, XCircle } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApiMutation } from "@/lib/queries";
import { API, inr, methodLabel, paymentKind, paymentStatus, rupeesInput, toPaise, useBillingOn, useBizMeta, type Payment, type Refund } from "@/lib/business";
import { BizPage, HistoryList, KV, MoneyInput, Note, PdfButtons, ReasonDialog } from "@/components/business/bits";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";
import { toast } from "@/components/ui/toast";

interface Resp {
  payment: Payment;
  refunds: Refund[];
  invoices: { _id: string; number: string; status: string; balance: number; totals: { grandTotal: number } }[];
  quotation: { _id: string; number: string } | null;
  workOrder: { _id: string; number: string } | null;
  openInvoices: { _id: string; number: string; date: string; dueDate: string; balance: number; totals: { grandTotal: number } }[];
}

export default function PaymentPage() {
  return (
    <BizPage perm="payments.view" what="payments" section="payments">
      <Detail />
    </BizPage>
  );
}

type Dlg = "" | "confirm" | "fail" | "reverse" | "allocate" | "refund" | { unallocate: string };

function Detail() {
  const { id } = useParams<{ id: string }>();
  const { can, fmt } = useAuth();
  const on = useBillingOn();
  const refundsOn = useBillingOn("creditNotes");
  const meta = useBizMeta();
  const [dlg, setDlg] = useState<Dlg>("");
  const key = ["biz", "payment", id];
  const q = useQuery({ queryKey: key, queryFn: () => api.get<Resp>(`${API}/payments/${id}`) });
  const close = () => setDlg("");
  const act = useApiMutation((v: { path: string; body?: unknown }) => api.post<{ payment?: Payment; refund?: Refund }>(`${API}/payments/${id}/${v.path}`, v.body ?? {}), { invalidate: [["biz"]], onSuccess: () => close() });
  const run = (path: string, body: unknown, ok: string) => act.mutate({ path, body }, { onSuccess: () => toast.success(ok) });

  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data) return <Skeleton className="h-[70vh]" />;
  const { payment: p, refunds, invoices, quotation, workOrder, openInvoices } = q.data;
  const free = p.unallocated ?? 0;
  const live = p.allocations.filter((a) => a.amount - (a.releasedAmount ?? 0) > 0);

  return (
    <>
      <Link href="/business/payments" className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Payments
      </Link>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            {p.number} <StatusBadge map={paymentStatus} value={p.status} />
          </span>
        }
        description={`${inr(p.amount)} from ${p.customerName} · ${methodLabel(p.method, meta.data)}`}
        actions={
          <>
            {p.receiptNumber && <PdfButtons path={`${API}/payments/${p._id}/receipt`} filename={`Receipt ${p.receiptNumber}`} />}
            {on && p.status === "pending" && can("payments.confirm") && (
              <>
                <Button variant="outline" onClick={() => setDlg("fail")}>
                  <XCircle /> Failed
                </Button>
                <Button onClick={() => setDlg("confirm")}>
                  <CheckCircle2 /> Confirm received
                </Button>
              </>
            )}
            {on && ["pending", "confirmed"].includes(p.status) && free > 0 && openInvoices.length > 0 && can("payments.record") && (
              <Button variant="outline" onClick={() => setDlg("allocate")}>
                <ReceiptText /> Apply to invoice
              </Button>
            )}
            {refundsOn && p.status === "confirmed" && free > 0 && can("refunds.manage") && (
              <Button variant="outline" onClick={() => setDlg("refund")}>
                <Undo2 /> Refund
              </Button>
            )}
            {on && p.status === "confirmed" && !p.refundedAmount && can("payments.confirm") && (
              <Button variant="danger-outline" onClick={() => setDlg("reverse")}>
                <RotateCcw /> Reverse
              </Button>
            )}
          </>
        }
      />

      <div className="mb-4 space-y-3">
        {p.status === "pending" && <Note tone="warning">Not confirmed yet, so it is not counted as received and does not reduce any invoice balance. Confirm it once the money is in the account.</Note>}
        {p.status === "failed" && <Note tone="danger">Marked as failed. It is kept on record and never counted.</Note>}
        {p.status === "reversed" && (
          <Note tone="danger">
            Reversed{p.reversal?.byName ? ` by ${p.reversal.byName}` : ""}: {p.reversal?.reason}. The invoices it paid are open again.
          </Note>
        )}
        {p.status === "confirmed" && free > 0 && <Note>{inr(free)} of this payment is not applied to any invoice yet. Apply it to an invoice, or refund it.</Note>}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardBody>
              <dl className="grid gap-4 sm:grid-cols-3">
                <KV label="Amount">
                  <span className="text-lg font-semibold">{inr(p.amount)}</span>
                </KV>
                <KV label="Date received">{fmt.day(p.date, "d LLL yyyy")}</KV>
                <KV label="Customer">
                  <Link className="text-brand-700 hover:underline" href={`/business/customers/${p.customerId}`}>
                    {p.customerName}
                  </Link>
                </KV>
                <KV label="Method">{methodLabel(p.method, meta.data)}</KV>
                <KV label="Reference">{p.reference}</KV>
                <KV label="Type">{paymentKind[p.kind]}</KV>
                <KV label="Receipt">{p.receiptNumber}</KV>
                <KV label="For">
                  {quotation && (
                    <Link className="mr-2 text-brand-700 hover:underline" href={`/business/quotations/${quotation._id}`}>
                      {quotation.number}
                    </Link>
                  )}
                  {workOrder && (
                    <Link className="text-brand-700 hover:underline" href={`/business/work-orders/${workOrder._id}`}>
                      {workOrder.number}
                    </Link>
                  )}
                </KV>
                <KV label="Recorded by">{p.recordedByName}</KV>
                {p.notes && (
                  <KV label="Notes" className="sm:col-span-3">
                    <span className="whitespace-pre-line">{p.notes}</span>
                  </KV>
                )}
              </dl>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Applied to" />
            {!p.allocations.length ? (
              <CardBody>
                <p className="text-sm text-muted">Not applied to an invoice.</p>
              </CardBody>
            ) : (
              <ul className="divide-y divide-line text-sm">
                {p.allocations.map((a) => {
                  const inv = invoices.find((i) => i._id === a.invoiceId);
                  const left = a.amount - (a.releasedAmount ?? 0);
                  return (
                    <li key={a._id} className="flex items-center justify-between gap-3 px-4 py-3">
                      <span>
                        <Link className="font-medium text-brand-700 hover:underline" href={`/business/invoices/${a.invoiceId}`}>
                          {a.invoiceNumber || inv?.number || "Draft invoice"}
                        </Link>
                        <span className="block text-xs text-muted">
                          {fmt.dateTime(a.at)}
                          {a.releasedAmount ? ` · ${inr(a.releasedAmount)} freed: ${a.releasedNote}` : ""}
                        </span>
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="tabular-nums">{inr(left)}</span>
                        {/* Server: POST /payments/:id/unallocate needs payments.confirm (it can reopen a paid invoice). */}
                        {on && left > 0 && ["pending", "confirmed"].includes(p.status) && can("payments.confirm") && (
                          <Button size="icon-sm" variant="ghost" onClick={() => setDlg({ unallocate: a._id })} aria-label="Take off this invoice" title="Take off this invoice">
                            <MinusCircle />
                          </Button>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
          {refunds.length > 0 && (
            <Card>
              <CardHeader title="Refunds" />
              <ul className="divide-y divide-line text-sm">
                {refunds.map((r) => (
                  <li key={r._id} className="flex justify-between gap-3 px-4 py-3">
                    <span>
                      <span className="font-medium">{r.number}</span> · {methodLabel(r.method, meta.data)}
                      <span className="block text-xs text-muted">
                        {fmt.day(r.date, "d LLL yyyy")} · {r.reason}
                        {r.approvedByName ? ` · by ${r.approvedByName}` : ""}
                      </span>
                    </span>
                    <span className="tabular-nums">{inr(r.amount)}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
        <aside className="space-y-4">
          <Card>
            <CardBody className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-muted">Amount</span>
                <span className="tabular-nums">{inr(p.amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Applied to invoices</span>
                <span className="tabular-nums">{inr(live.reduce((a, x) => a + x.amount - (x.releasedAmount ?? 0), 0))}</span>
              </div>
              {p.refundedAmount > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted">Refunded</span>
                  <span className="tabular-nums">{inr(p.refundedAmount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-line pt-2 font-semibold">
                <span>Not applied</span>
                <span className="tabular-nums">{inr(Math.max(0, free))}</span>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="History" />
            <CardBody>
              <HistoryList history={p.history} fmt={fmt} />
            </CardBody>
          </Card>
        </aside>
      </div>

      <ConfirmDialog open={dlg === "confirm"} onOpenChange={(o) => !o && close()} payment={p} loading={act.isPending} onSave={(b) => run("confirm", b, "Confirmed. A receipt number was given.")} />
      <ReasonDialog open={dlg === "fail"} onOpenChange={(o) => !o && close()} title="Payment failed" description="It is kept on record, never counted, and anything it was applied to is freed." label="What happened" confirmLabel="Mark failed" loading={act.isPending} onSubmit={(reason) => run("fail", { reason }, "Marked failed")} />
      <ReasonDialog open={dlg === "reverse"} onOpenChange={(o) => !o && close()} title="Reverse this payment" description="For a cheque that bounced or money taken back by the bank. The invoices it paid open again." label="Reason" confirmLabel="Reverse payment" loading={act.isPending} onSubmit={(reason) => run("reverse", { reason }, "Payment reversed")} />
      <ReasonDialog open={typeof dlg === "object"} onOpenChange={(o) => !o && close()} title="Take the money off this invoice" description="The amount becomes free on this payment, to apply elsewhere or refund." label="Reason" tone="primary" confirmLabel="Take off" loading={act.isPending} onSubmit={(reason) => typeof dlg === "object" && run("unallocate", { allocationId: dlg.unallocate, reason }, "Taken off the invoice")} />
      <AllocateDialog open={dlg === "allocate"} onOpenChange={(o) => !o && close()} free={free} invoices={openInvoices} loading={act.isPending} onSave={(allocations) => run("allocate", { allocations }, "Applied")} />
      <RefundDialog open={dlg === "refund"} onOpenChange={(o) => !o && close()} free={free} today={meta.data?.today ?? fmt.today()} methods={meta.data?.paymentMethods ?? []} defaultMethod={p.method} loading={act.isPending} onSave={(b) => run("refund", b, "Refund recorded")} />
    </>
  );
}

function ConfirmDialog({ open, onOpenChange, payment, onSave, loading }: { open: boolean; onOpenChange: (o: boolean) => void; payment: Payment; onSave: (b: unknown) => void; loading: boolean }) {
  const [ref, setRef] = useState(payment.reference);
  const [note, setNote] = useState("");
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Confirm the money was received"
      description={`${inr(payment.amount)} from ${payment.customerName}. It then counts as received, gets a receipt number, and reduces the invoices it is applied to.`}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button loading={loading} onClick={() => onSave({ reference: ref.trim(), note: note.trim() })}>
            <CheckCircle2 /> Confirm
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Reference" htmlFor="cf-ref" hint="UTR, cheque or transaction number as seen in the bank.">
          <Input id="cf-ref" value={ref} onChange={(e) => setRef(e.target.value)} />
        </Field>
        <Field label="Note" htmlFor="cf-note">
          <Input id="cf-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Seen in the bank statement" />
        </Field>
      </div>
    </Dialog>
  );
}

function AllocateDialog({ open, onOpenChange, free, invoices, onSave, loading }: { open: boolean; onOpenChange: (o: boolean) => void; free: number; invoices: Resp["openInvoices"]; onSave: (a: { invoiceId: string; amount: number }[]) => void; loading: boolean }) {
  const [v, setV] = useState<Record<string, string>>({});
  const total = Object.values(v).reduce((a, x) => a + (toPaise(x || "0") ?? 0), 0);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (!open) return;
    let left = free;
    setV(
      Object.fromEntries(
        invoices.map((i) => {
          const t = Math.max(0, Math.min(left, i.balance));
          left -= t;
          return [i._id, t ? rupeesInput(t) : ""];
        }),
      ),
    );
    setErr("");
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title="Apply to invoices"
      description={`${inr(free)} is free on this payment. Oldest invoices are filled first; change the amounts if needed.`}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button
            loading={loading}
            onClick={() => {
              const list = Object.entries(v)
                .map(([invoiceId, x]) => ({ invoiceId, amount: toPaise(x || "0") ?? 0 }))
                .filter((a) => a.amount > 0);
              if (!list.length) return setErr("Enter an amount.");
              if (total > free) return setErr(`Only ${inr(free)} is free.`);
              const over = list.find((a) => a.amount > (invoices.find((i) => i._id === a.invoiceId)?.balance ?? 0));
              if (over) return setErr("An amount is more than that invoice's balance.");
              onSave(list);
            }}
          >
            Apply {inr(total)}
          </Button>
        </>
      }
    >
      <div className="space-y-2">
        {invoices.map((i) => (
          <div key={i._id} className="flex items-center gap-3 text-sm">
            <span className="min-w-0 flex-1">
              {i.number} <span className="text-muted">· due {i.dueDate} · balance {inr(i.balance)}</span>
            </span>
            <MoneyInput className="w-36" value={v[i._id] ?? ""} onChange={(x) => setV({ ...v, [i._id]: x })} />
          </div>
        ))}
        {err && <p className="text-xs text-danger-600">{err}</p>}
      </div>
    </Dialog>
  );
}

function RefundDialog({ open, onOpenChange, free, today, methods, defaultMethod, onSave, loading }: { open: boolean; onOpenChange: (o: boolean) => void; free: number; today: string; methods: { key: string; label: string }[]; defaultMethod: string; onSave: (b: unknown) => void; loading: boolean }) {
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today);
  const [method, setMethod] = useState(defaultMethod);
  const [reference, setReference] = useState("");
  const [reason, setReason] = useState("");
  const [err, setErr] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!open) return;
    setAmount(rupeesInput(free));
    setDate(today);
    setMethod(defaultMethod);
    setReason("");
    setReference("");
    setErr({});
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Refund money"
      description={`Up to ${inr(free)} (the part of this payment not applied to an invoice). To refund billed money, issue a credit note on the invoice first.`}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button
            loading={loading}
            onClick={() => {
              const a = toPaise(amount || "") ?? 0;
              const e: Record<string, string> = {};
              if (!(a > 0)) e.amount = "Enter the amount";
              else if (a > free) e.amount = `At most ${inr(free)}`;
              if (reason.trim().length < 3) e.reason = "Say why the money is returned";
              setErr(e);
              if (Object.keys(e).length) return;
              onSave({ amount: a, date, method, reference: reference.trim(), reason: reason.trim() });
            }}
          >
            <Undo2 /> Record refund
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Amount" htmlFor="rf-amt" required error={err.amount}>
          <MoneyInput id="rf-amt" value={amount} onChange={setAmount} invalid={!!err.amount} />
        </Field>
        <Field label="Date" htmlFor="rf-date">
          <Input id="rf-date" type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Paid back by" htmlFor="rf-method">
          <Select id="rf-method" value={method} onChange={(e) => setMethod(e.target.value)}>
            {methods.map((m) => (
              <option key={m.key} value={m.key}>
                {m.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Reference" htmlFor="rf-ref">
          <Input id="rf-ref" value={reference} onChange={(e) => setReference(e.target.value)} />
        </Field>
        <Field label="Reason" htmlFor="rf-reason" required error={err.reason} className="sm:col-span-2">
          <Textarea id="rf-reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
      </div>
    </Dialog>
  );
}
