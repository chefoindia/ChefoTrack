"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { DateTime } from "luxon";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Printer, Undo2 } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApiMutation } from "@/lib/queries";
import { inr, paymentMethod, type Invoice, type PaymentRow } from "@/lib/billing";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { ErrorState, Spinner } from "@/components/ui/states";
import { InvoiceDocument } from "@/components/billing/invoice-document";

interface Resp {
  invoice: Invoice;
  payments: PaymentRow[];
  paidAmount: number;
  balance: number;
}

export default function AdminInvoicePage() {
  const { id } = useParams<{ id: string }>();
  const q = useQuery({ queryKey: ["admin", "billing", "invoice", id], queryFn: () => api.get<Resp>(`/admin/billing/invoices/${id}`) });
  const [voidOpen, setVoidOpen] = useState(false);
  const d = q.data;
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Button asChild variant="ghost" size="sm">
          <Link href="/admin/billing">
            <ArrowLeft /> All bills
          </Link>
        </Button>
        {d && (
          <div className="flex gap-2">
            {d.invoice.companyId && (
              <Button asChild variant="outline">
                <Link href={`/admin/companies/${d.invoice.companyId}`}>Company</Link>
              </Button>
            )}
            <Button variant="outline" onClick={() => window.print()}>
              <Printer /> Print
            </Button>
            {d.invoice.status === "unpaid" && d.paidAmount === 0 && (
              <Button variant="danger-outline" onClick={() => setVoidOpen(true)}>
                Cancel bill
              </Button>
            )}
          </div>
        )}
      </div>
      {q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !d ? (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
          <InvoiceDocument data={d} />
          <div className="space-y-6 print:hidden">
            {d.invoice.status === "unpaid" && <RecordPayment id={id} balance={d.balance} />}
            <PaymentsList payments={d.payments} />
          </div>
        </div>
      )}
      <VoidDialog id={id} open={voidOpen} onOpenChange={setVoidOpen} />
    </>
  );
}

function RecordPayment({ id, balance }: { id: string; balance: number }) {
  const today = DateTime.now().setZone("Asia/Kolkata").toISODate()!;
  const [amount, setAmount] = useState(balance.toFixed(2));
  const [method, setMethod] = useState("upi");
  const [reference, setReference] = useState("");
  const [paidOn, setPaidOn] = useState(today);
  const [note, setNote] = useState("");
  useEffect(() => setAmount(balance.toFixed(2)), [balance]);
  const n = Number(amount);
  const err = !(n > 0) ? "Enter the amount received" : n > balance + 0.009 ? `Only ${inr(balance)} is due` : null;
  const save = useApiMutation(
    () =>
      api.post(`/admin/billing/invoices/${id}/payments`, {
        amount: n,
        method,
        reference,
        note,
        paidAt: DateTime.fromISO(`${paidOn}T12:00`, { zone: "Asia/Kolkata" }).toUTC().toISO(),
      }),
    {
      success: (_d) => (Math.abs(n - balance) < 0.01 ? "Payment recorded — bill marked paid" : "Part payment recorded"),
      invalidate: [["admin"]],
      onSuccess: () => {
        setReference("");
        setNote("");
      },
    },
  );
  return (
    <Card>
      <CardHeader title="Record a payment" description={`Balance due ${inr(balance)}`} />
      <CardBody>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!err) save.mutate(undefined);
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <Field label="Amount (₹)" htmlFor="pay-amt" error={amount ? err : null}>
              <Input id="pay-amt" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </Field>
            <Field label="Paid on" htmlFor="pay-on">
              <Input id="pay-on" type="date" max={today} value={paidOn} onChange={(e) => setPaidOn(e.target.value)} />
            </Field>
          </div>
          <Field label="Method" htmlFor="pay-method">
            <Select id="pay-method" value={method} onChange={(e) => setMethod(e.target.value)}>
              {["upi", "bank_transfer", "cash", "cheque", "other"].map((m) => (
                <option key={m} value={m}>
                  {paymentMethod[m]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Reference" htmlFor="pay-ref" hint="UPI transaction ID, UTR or cheque number.">
            <Input id="pay-ref" maxLength={120} value={reference} onChange={(e) => setReference(e.target.value)} />
          </Field>
          <Field label="Note (optional)" htmlFor="pay-note">
            <Input id="pay-note" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <Button type="submit" className="w-full" loading={save.isPending} disabled={!!err}>
            Record {n > 0 ? inr(n) : "payment"}
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}

function PaymentsList({ payments }: { payments: PaymentRow[] }) {
  const { fmt } = useAuth();
  const [reverse, setReverse] = useState<PaymentRow | null>(null);
  const [reason, setReason] = useState("");
  const undo = useApiMutation(() => api.post(`/admin/billing/payments/${reverse!._id}/reverse`, { reason }), {
    success: "Payment reversed — bill is unpaid again",
    invalidate: [["admin"]],
    onSuccess: () => {
      setReverse(null);
      setReason("");
    },
  });
  return (
    <Card>
      <CardHeader title="Payments" />
      {!payments.length ? (
        <CardBody className="text-sm text-muted">Nothing received yet.</CardBody>
      ) : (
        <ul className="divide-y divide-line">
          {payments.map((p) => (
            <li key={p._id} className="flex items-start gap-3 px-5 py-3 text-sm">
              <div className="min-w-0 flex-1">
                <p className="font-medium text-ink">
                  {inr(p.amount)} · {paymentMethod[p.method] ?? p.method} {p.status !== "succeeded" && <Badge tone="neutral">Reversed</Badge>}
                </p>
                <p className="text-xs text-muted">
                  {fmt.date(p.paidAt)}
                  {p.reference && ` · ${p.reference}`}
                  {p.recordedBy && ` · by ${p.recordedBy}`}
                </p>
                {p.note && <p className="text-xs text-muted">{p.note}</p>}
              </div>
              {p.status === "succeeded" && (
                <Button variant="ghost" size="icon-sm" aria-label="Reverse this payment" onClick={() => setReverse(p)}>
                  <Undo2 />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      <Dialog
        open={!!reverse}
        onOpenChange={(o) => !o && setReverse(null)}
        title="Reverse this payment?"
        description={reverse ? `${inr(reverse.amount)} on ${fmt.date(reverse.paidAt)}. The bill goes back to unpaid.` : undefined}
        footer={
          <>
            <Button variant="outline" onClick={() => setReverse(null)}>
              Keep it
            </Button>
            <Button variant="danger" loading={undo.isPending} disabled={reason.trim().length < 3} onClick={() => undo.mutate(undefined)}>
              Reverse payment
            </Button>
          </>
        }
      >
        <Field label="Why?" htmlFor="rev-reason">
          <Textarea id="rev-reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Recorded on the wrong bill" />
        </Field>
      </Dialog>
    </Card>
  );
}

function VoidDialog({ id, open, onOpenChange }: { id: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [reason, setReason] = useState("");
  const save = useApiMutation(() => api.post(`/admin/billing/invoices/${id}/void`, { reason }), {
    success: "Bill cancelled",
    invalidate: [["admin"]],
    onSuccess: () => onOpenChange(false),
  });
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Cancel this bill?"
      description="The company will no longer see it. Use this only for a bill made by mistake."
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Keep bill
          </Button>
          <Button variant="danger" loading={save.isPending} disabled={reason.trim().length < 3} onClick={() => save.mutate(undefined)}>
            Cancel bill
          </Button>
        </>
      }
    >
      <Field label="Reason" htmlFor="void-reason">
        <Textarea id="void-reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Field>
    </Dialog>
  );
}
