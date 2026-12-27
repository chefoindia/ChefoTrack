"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { API, inr, requestId, rupeesInput, toPaise, useBizMeta, type Invoice, type Paged, type Payment } from "@/lib/business";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { CustomerPicker, MoneyInput, Note } from "./bits";

export interface PaymentPreset {
  customerId?: string;
  quotationId?: string;
  workOrderId?: string;
  invoiceId?: string;
  amount?: number;
}

/** Record money received. It is "pending" until someone confirms it reached the account. */
export function PaymentFormDialog({ open, onOpenChange, preset, onSaved }: { open: boolean; onOpenChange: (o: boolean) => void; preset?: PaymentPreset; onSaved?: (p: Payment) => void }) {
  const qc = useQueryClient();
  const { can } = useAuth();
  const meta = useBizMeta(open);
  const rid = useRef(requestId());
  const [customerId, setCustomerId] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");
  const [method, setMethod] = useState("");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [confirmed, setConfirmed] = useState(can("payments.confirm"));
  const [alloc, setAlloc] = useState<Record<string, string>>({});
  const [err, setErr] = useState<Record<string, string>>({});
  const [dup, setDup] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    rid.current = requestId();
    setCustomerId(preset?.customerId ?? "");
    setAmount(preset?.amount ? rupeesInput(preset.amount) : "");
    setDate(meta.data?.today ?? "");
    setMethod("");
    setReference("");
    setNotes("");
    setConfirmed(can("payments.confirm")); // ticked by default: most money is recorded once it has arrived
    setAlloc(preset?.invoiceId && preset.amount ? { [preset.invoiceId]: rupeesInput(preset.amount) } : {});
    setErr({});
    setDup(null);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (open && !date && meta.data) setDate(meta.data.today);
    if (open && !method && meta.data?.paymentMethods.length) setMethod(meta.data.paymentMethods[0].key);
  }, [open, meta.data, date, method]);

  const advance = !!(preset?.quotationId || preset?.workOrderId);
  const invs = useQuery({
    queryKey: ["biz", "invoices", "open", customerId],
    queryFn: () => api.get<Paged<Invoice>>(`${API}/invoices`, { customerId, status: "unpaid", limit: 100 }),
    enabled: open && !!customerId && !advance,
    select: (d) => d.items,
  });
  const amt = toPaise(amount || "") ?? 0;
  const allocTotal = useMemo(() => Object.values(alloc).reduce((a, v) => a + (toPaise(v || "0") ?? 0), 0), [alloc]);
  const autofill = () => {
    let left = amt;
    const next: Record<string, string> = {};
    for (const i of [...(invs.data ?? [])].sort((a, b) => a.dueDate.localeCompare(b.dueDate))) {
      const take = Math.min(left, i.balance);
      if (take > 0) next[i._id] = rupeesInput(take);
      left -= take;
    }
    setAlloc(next);
  };

  const save = async (allowDuplicate = false) => {
    const e: Record<string, string> = {};
    if (!customerId) e.customerId = "Choose the customer";
    if (!(amt > 0)) e.amount = "Enter the amount received";
    if (!method) e.method = "Choose how it was paid";
    if (date && meta.data && date > meta.data.today) e.date = "Cannot be in the future";
    if (allocTotal > amt) e.alloc = `You are applying ${inr(allocTotal)} but the payment is ${inr(amt)}.`;
    for (const i of invs.data ?? []) if ((toPaise(alloc[i._id] || "0") ?? 0) > i.balance) e.alloc = `${i.number} needs only ${inr(i.balance)}.`;
    setErr(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      const r = await api.post<{ payment: Payment; repeated?: boolean }>(`${API}/payments`, {
        requestId: rid.current,
        customerId,
        amount: amt,
        date: date || undefined,
        method,
        reference: reference.trim(),
        notes: notes.trim(),
        status: confirmed ? "confirmed" : "pending",
        quotationId: preset?.quotationId ?? null,
        workOrderId: preset?.workOrderId ?? null,
        allocations: Object.entries(alloc)
          .map(([invoiceId, v]) => ({ invoiceId, amount: toPaise(v || "0") ?? 0 }))
          .filter((a) => a.amount > 0),
        allowDuplicate,
      });
      qc.invalidateQueries({ queryKey: ["biz"] });
      toast.success(r.payment.status === "confirmed" ? `Payment ${r.payment.number} recorded and confirmed (receipt ${r.payment.receiptNumber})` : `Payment ${r.payment.number} recorded. It counts once confirmed.`);
      onOpenChange(false);
      onSaved?.(r.payment);
    } catch (x) {
      if (x instanceof ApiError && x.code === "DUPLICATE_PAYMENT") setDup(x.message);
      else {
        if (x instanceof ApiError && x.fieldIssues.length) setErr(Object.fromEntries(x.fieldIssues.map((f) => [f.path, f.message])));
        toast.error(errorMessage(x));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={advance ? "Record advance payment" : "Record payment"}
      description="Only confirmed money counts as received. Record it as pending if you still have to check the bank or the cheque."
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={() => save(false)} loading={saving}>
            {confirmed ? "Record as received" : "Record as pending"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {dup && (
          <Note tone="warning">
            <p>{dup}</p>
            <Button size="sm" variant="outline" className="mt-2" onClick={() => save(true)} loading={saving}>
              It is a second payment: record it
            </Button>
          </Note>
        )}
        <Field label="Customer" htmlFor="py-customer" required error={err.customerId}>
          <CustomerPicker id="py-customer" value={customerId} disabled={!!preset?.customerId} onChange={(id) => (setCustomerId(id), setAlloc({}))} invalid={!!err.customerId} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Amount" htmlFor="py-amount" required error={err.amount}>
            <MoneyInput id="py-amount" value={amount} onChange={setAmount} invalid={!!err.amount} autoFocus={!!preset?.customerId} />
          </Field>
          <Field label="Date received" htmlFor="py-date" error={err.date}>
            <Input id="py-date" type="date" value={date} max={meta.data?.today} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Method" htmlFor="py-method" required error={err.method}>
            <Select id="py-method" value={method} onChange={(e) => setMethod(e.target.value)}>
              {(meta.data?.paymentMethods ?? []).map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Reference" htmlFor="py-ref" error={err.reference} hint={method === "cheque" ? "Cheque number and bank" : method === "cash" ? "Optional for cash" : "UTR or transaction ID: it lets the payment be checked, and catches the same payment entered twice."}>
          <Input id="py-ref" value={reference} onChange={(e) => setReference(e.target.value)} />
        </Field>
        {!advance && customerId && (invs.data?.length ?? 0) > 0 && (
          <div className="rounded-xl border border-line p-3">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-medium text-ink">Apply to invoices</p>
              <Button size="sm" variant="ghost" onClick={autofill} disabled={!amt}>
                Oldest first
              </Button>
            </div>
            <div className="space-y-2">
              {invs.data!.map((i) => (
                <div key={i._id} className="flex items-center gap-3 text-sm">
                  <span className="min-w-0 flex-1">
                    {i.number} <span className="text-muted">· due {i.dueDate} · balance {inr(i.balance)}</span>
                  </span>
                  <MoneyInput className="w-36" value={alloc[i._id] ?? ""} onChange={(v) => setAlloc({ ...alloc, [i._id]: v })} />
                </div>
              ))}
            </div>
            {err.alloc && <p className="mt-2 text-xs text-danger-600">{err.alloc}</p>}
            {amt > allocTotal && allocTotal > 0 && <p className="mt-2 text-xs text-muted">{inr(amt - allocTotal)} stays with the customer as credit, to apply later or refund.</p>}
          </div>
        )}
        {advance && <Note>This is an advance against the quotation or work order. It is applied to the invoice automatically when the invoice is issued.</Note>}
        <Field label="Notes" htmlFor="py-notes">
          <Textarea id="py-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        {can("payments.confirm") ? (
          <label className="flex items-start gap-2 rounded-xl border border-line p-3 text-sm">
            <input type="checkbox" className="mt-1" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
            <span>
              The money is in our account (or cash is in hand)
              <span className="block text-xs text-muted">Confirms it now and gives a receipt number. Untick it if you still have to check the bank or the cheque.</span>
            </span>
          </label>
        ) : (
          <p className="text-xs text-muted">It is recorded as pending. Someone with the “Confirm payments” permission confirms it.</p>
        )}
      </div>
    </Dialog>
  );
}
