"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Ban, BellRing, Copy, FilePen, HandCoins, MoreHorizontal, Plus, ReceiptText, Send, Stamp, Trash2, Undo2 } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApiMutation } from "@/lib/queries";
import { API, inr, invoiceStatus, methodLabel, paymentKind, paymentStatus, pct, toPaise, useBillingOn, useBizMeta, type CreditNote, type Invoice, type Refund } from "@/lib/business";
import { BizPage, HistoryList, KV, MoneyInput, Note, PartyBlock, PdfButtons, ReasonDialog, TotalsBox } from "@/components/business/bits";
import { LinesTable } from "@/components/business/lines-editor";
import { SendDialog, recipientSummary } from "@/components/business/send-dialog";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";
import { toast } from "@/components/ui/toast";

interface PayRow {
  _id: string;
  number: string;
  receiptNumber: string | null;
  date: string;
  method: string;
  reference: string;
  status: string;
  kind: string;
  amount: number;
  applied: number;
}
interface Unapplied {
  _id: string;
  number: string;
  date: string;
  status: string;
  kind: string;
  method: string;
  amount: number;
  unallocated: number;
}
interface Resp {
  invoice: Invoice;
  payments: PayRow[];
  creditNotes: CreditNote[];
  refunds: Refund[];
  quotations: { _id: string; number: string; status: string }[];
  workOrders: { _id: string; number: string; status: string }[];
  unappliedPayments: Unapplied[];
  /** Draft only: what issuing it will apply. */
  advancesOnIssue?: Coming[];
}
type Coming = { _id: string; number: string; status: string; date: string; method: string; amount: number };

export default function InvoicePage() {
  return (
    <BizPage perm="invoices.view" what="invoices" section="invoices">
      <Detail />
    </BizPage>
  );
}

type Dlg = "" | "issue" | "send" | "remind" | "cancel" | "credit" | "apply";

function Detail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const { can, fmt } = useAuth();
  const on = useBillingOn("invoices");
  const creditOn = useBillingOn("creditNotes");
  const [dlg, setDlg] = useState<Dlg>("");
  const key = ["biz", "invoice", id];
  const q = useQuery({ queryKey: key, queryFn: () => api.get<Resp>(`${API}/invoices/${id}`) });
  const close = () => setDlg("");
  const act = useApiMutation((v: { path: string; body?: unknown }) => api.post<{ invoice?: Invoice; delivered?: boolean; applied?: unknown[]; creditNote?: CreditNote }>(`${API}/invoices/${id}/${v.path}`, v.body ?? {}), {
    invalidate: [["biz"]],
    onSuccess: () => close(),
  });
  const run = (path: string, body: unknown, ok: string | ((d: Awaited<ReturnType<typeof act.mutateAsync>>) => string), after?: (d: Awaited<ReturnType<typeof act.mutateAsync>>) => void) =>
    act.mutate({ path, body }, { onSuccess: (d) => (toast.success(typeof ok === "string" ? ok : ok(d)), after?.(d)) });

  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data) return <Skeleton className="h-[70vh]" />;
  const { invoice: i, payments, creditNotes, refunds, quotations, workOrders, unappliedPayments } = q.data;
  const coming = q.data.advancesOnIssue ?? [];
  const comingConfirmed = coming.filter((p) => p.status === "confirmed").reduce((a, p) => a + p.amount, 0);
  const comingPending = coming.filter((p) => p.status !== "confirmed").reduce((a, p) => a + p.amount, 0);
  const st = i.displayStatus ?? i.status;
  const open = ["issued", "partially_paid"].includes(i.status);
  const pendingPays = payments.filter((p) => p.status === "pending");
  const pendingApplied = pendingPays.reduce((a, p) => a + p.applied, 0);
  const confirmedFree = unappliedPayments.filter((p) => p.status === "confirmed");

  return (
    <>
      <Link href="/business/invoices" className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Invoices
      </Link>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            {i.number ?? "Draft invoice"} <StatusBadge map={invoiceStatus} value={st} />
          </span>
        }
        description={[i.customer?.name, i.title].filter(Boolean).join(" · ")}
        actions={
          <>
            <PdfButtons path={`${API}/invoices/${i._id}/pdf`} filename={`Invoice ${i.number ?? "draft"}`} />
            {on && i.status === "draft" && can("invoices.manage") && (
              <Button variant="outline" asChild>
                <Link href={`/business/invoices/new?id=${i._id}`}>
                  <FilePen /> Edit
                </Link>
              </Button>
            )}
            {on && i.status === "draft" && can("invoices.issue") && (
              <Button onClick={() => setDlg("issue")}>
                <Stamp /> Issue invoice
              </Button>
            )}
            {on && open && can("payments.record") && (
              <Button asChild>
                <Link href={`/business/payments?new=1&customerId=${i.customerId}&invoiceId=${i._id}&amount=${Math.max(0, i.balance - pendingApplied)}`}>
                  <HandCoins /> Record payment
                </Link>
              </Button>
            )}
            {on && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="icon" aria-label="More actions">
                    <MoreHorizontal />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  {i.status !== "draft" && i.status !== "cancelled" && can("invoices.manage") && (
                    <DropdownMenuItem onSelect={() => setDlg("send")}>
                      <Send /> E-mail invoice
                    </DropdownMenuItem>
                  )}
                  {open && can("invoices.manage") && (
                    <DropdownMenuItem onSelect={() => setDlg("remind")}>
                      <BellRing /> Send payment reminder
                    </DropdownMenuItem>
                  )}
                  {open && unappliedPayments.length > 0 && can("payments.record") && (
                    <DropdownMenuItem onSelect={() => setDlg("apply")}>
                      <ReceiptText /> Apply received money
                    </DropdownMenuItem>
                  )}
                  {can("invoices.manage") && (
                    <DropdownMenuItem onSelect={() => run("duplicate", {}, "Copied as a new draft", (d) => d.invoice && router.push(`/business/invoices/new?id=${d.invoice._id}`))}>
                      <Copy /> Duplicate
                    </DropdownMenuItem>
                  )}
                  {creditOn && ["issued", "partially_paid", "paid"].includes(i.status) && can("invoices.issue") && (
                    <DropdownMenuItem onSelect={() => setDlg("credit")}>
                      <Undo2 /> Credit note
                    </DropdownMenuItem>
                  )}
                  {i.status !== "cancelled" && can("invoices.issue") && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem danger onSelect={() => setDlg("cancel")}>
                        <Ban /> Cancel invoice
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </>
        }
      />

      <div className="mb-4 space-y-3">
        {i.status === "draft" && <Note>This is a draft. It gets its number when you issue it; until then it can be edited and is not counted anywhere.</Note>}
        {i.status === "draft" && coming.length > 0 && (
          <Note tone="success">
            The customer has already paid an advance of <b>{inr(comingConfirmed + comingPending)}</b> ({coming.map((p) => p.number).join(", ")}). It is taken off this invoice when you issue it, so the customer will owe{" "}
            <b>{inr(i.totals.grandTotal - comingConfirmed)}</b>, not the full {inr(i.totals.grandTotal)}.
            {comingPending > 0 && ` ${inr(comingPending)} of it is not confirmed yet; it counts once you confirm it.`}
          </Note>
        )}
        {st === "overdue" && <Note tone="danger">Overdue since {fmt.day(i.dueDate, "d LLL yyyy")}. {inr(i.balance)} is still to be paid.</Note>}
        {pendingPays.length > 0 && <Note tone="warning">{inr(pendingApplied)} is recorded against this invoice but not confirmed yet, so it is not counted as paid.</Note>}
        {open && confirmedFree.length > 0 && (
          <Note>
            This customer has {inr(confirmedFree.reduce((a, p) => a + p.unallocated, 0))} received and not yet applied to an invoice.{" "}
            <button type="button" className="font-medium underline" onClick={() => setDlg("apply")}>
              Apply it here
            </button>
          </Note>
        )}
        {i.status === "cancelled" && <Note tone="danger">Cancelled: {i.cancelReason}. Its number stays used and is never given again.</Note>}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardBody className="space-y-5">
              <PartyBlock title="Bill to" party={i.customer} location={i.serviceLocation} />
              <dl className="grid gap-4 sm:grid-cols-4">
                <KV label="Invoice date">{fmt.day(i.date, "d LLL yyyy")}</KV>
                <KV label="Due date">{fmt.day(i.dueDate, "d LLL yyyy")}</KV>
                <KV label="Reference">{i.reference}</KV>
                <KV label="From">
                  {[...workOrders.map((w) => (
                    <Link key={w._id} className="mr-2 text-brand-700 hover:underline" href={`/business/work-orders/${w._id}`}>
                      {w.number}
                    </Link>
                  )), ...quotations.map((x) => (
                    <Link key={x._id} className="mr-2 text-brand-700 hover:underline" href={`/business/quotations/${x._id}`}>
                      {x.number}
                    </Link>
                  ))]}
                </KV>
                {i.taxMode !== "none" && (
                  <KV label="Place of supply">
                    {i.placeOfSupply} {i.reverseCharge ? "· Reverse charge" : ""}
                  </KV>
                )}
              </dl>
            </CardBody>
            <LinesTable items={i.items} taxMode={i.taxMode} />
            {i.charges.length > 0 && (
              <div className="border-t border-line px-4 py-3 text-sm">
                {i.charges.map((c, k) => (
                  <div key={k} className="flex justify-between">
                    <span className="text-muted">{c.label}</span>
                    <span className="tabular-nums">{inr(c.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <CardHeader title="Payments" description="Only confirmed money counts towards the balance." />
            {!payments.length ? (
              <CardBody>
                {i.status === "draft" && coming.length > 0 ? (
                  <ul className="space-y-2 text-sm">
                    {coming.map((p) => (
                      <li key={p._id} className="flex flex-wrap items-center justify-between gap-2">
                        <span>
                          <span className="font-medium text-ink">{p.number}</span> · {methodLabel(p.method)} · advance <StatusBadge map={paymentStatus} value={p.status} />
                        </span>
                        <span className="tabular-nums">
                          {inr(p.amount)} <span className="text-xs text-muted">applied on issue</span>
                        </span>
                      </li>
                    ))}
                    <li className="flex justify-between border-t border-line pt-2 font-semibold">
                      <span>Balance after issue</span>
                      <span className="tabular-nums">{inr(i.totals.grandTotal - comingConfirmed)}</span>
                    </li>
                  </ul>
                ) : (
                  <p className="text-sm text-muted">No payment applied yet.</p>
                )}
              </CardBody>
            ) : (
              <ul className="divide-y divide-line">
                {payments.map((p) => (
                  <li key={p._id}>
                    <Link href={`/business/payments/${p._id}`} className="flex items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-surface/60">
                      <span>
                        <span className="font-medium text-ink">{p.receiptNumber ?? p.number}</span> · {methodLabel(p.method)} · {paymentKind[p.kind]}
                        <span className="block text-xs text-muted">
                          {fmt.day(p.date, "d LLL yyyy")}
                          {p.reference ? ` · Ref ${p.reference}` : ""}
                        </span>
                      </span>
                      <span className="text-right">
                        <span className="block font-medium tabular-nums">{inr(p.applied)}</span>
                        <StatusBadge map={paymentStatus} value={p.status} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {(creditNotes.length > 0 || refunds.length > 0) && (
            <Card>
              <CardHeader title="Credit notes and refunds" />
              <ul className="divide-y divide-line text-sm">
                {creditNotes.map((c) => (
                  <li key={c._id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <span>
                      <span className="font-medium text-ink">{c.number}</span> · {c.kind === "full" ? "Full" : "Partial"} credit
                      <span className="block text-xs text-muted">
                        {fmt.day(c.date, "d LLL yyyy")} · {c.reason}
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="tabular-nums">{inr(c.amount)}</span>
                      <PdfButtons size="sm" path={`${API}/credit-notes/${c._id}/pdf`} filename={`Credit note ${c.number}`} />
                    </span>
                  </li>
                ))}
                {refunds.map((r) => (
                  <li key={r._id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <span>
                      <span className="font-medium text-ink">{r.number}</span> · Refund by {methodLabel(r.method)}
                      <span className="block text-xs text-muted">
                        {fmt.day(r.date, "d LLL yyyy")} · {r.reason}
                      </span>
                    </span>
                    <span className="tabular-nums">{inr(r.amount)}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {(i.paymentTerms || i.notes || i.terms) && (
            <Card>
              <CardBody className="grid gap-4 sm:grid-cols-2">
                {i.paymentTerms && (
                  <KV label="Payment terms" className="sm:col-span-2">
                    {i.paymentTerms}
                  </KV>
                )}
                <KV label="Notes">
                  <span className="whitespace-pre-line">{i.notes}</span>
                </KV>
                <KV label="Terms">
                  <span className="whitespace-pre-line">{i.terms}</span>
                </KV>
              </CardBody>
            </Card>
          )}
        </div>
        <aside className="space-y-4">
          <Card>
            <CardHeader title="Amount" />
            <CardBody>
              <TotalsBox
                totals={i.totals}
                taxMode={i.taxMode}
                extra={
                  i.status === "draft" || i.status === "cancelled"
                    ? []
                    : [
                        { label: "Paid", value: i.amountPaid, tone: "success" as const },
                        ...(i.creditedAmount ? [{ label: "Credited", value: i.creditedAmount }] : []),
                        { label: "Balance", value: i.balance, strong: true, tone: i.balance > 0 && st === "overdue" ? ("danger" as const) : undefined },
                      ]
                }
              />
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="History" />
            <CardBody>
              <HistoryList history={i.history} fmt={fmt} />
            </CardBody>
          </Card>
        </aside>
      </div>

      <IssueDialog open={dlg === "issue"} onOpenChange={(o) => !o && close()} invoice={i} coming={coming} loading={act.isPending} onIssue={(b) => run("issue", b, (d) => `Issued as ${d.invoice?.number}${(d.applied?.length ?? 0) ? "; advance applied" : ""}`)} />
      <SendDialog open={dlg === "send"} onOpenChange={(o) => !o && close()} title={`E-mail ${i.number}`} defaultTo={i.customer?.email} loading={act.isPending} onSend={(v) => run("send", v, (d) => (d.delivered ? `Sent to ${recipientSummary(v)}` : "E-mail is not set up on the server; nothing was delivered."))} />
      <SendDialog
        open={dlg === "remind"}
        onOpenChange={(o) => !o && close()}
        title={`Payment reminder for ${i.number}`}
        note={`Reminds the customer that ${inr(i.balance)} is due${i.lastReminderAt ? `. Last reminder: ${fmt.dateTime(i.lastReminderAt)}` : ""}.`}
        defaultTo={i.customer?.email}
        loading={act.isPending}
        onSend={(v) => run("send", { ...v, reminder: true }, (d) => (d.delivered ? "Reminder sent" : "E-mail is not set up on the server; nothing was delivered."))}
      />
      <ReasonDialog open={dlg === "cancel"} onOpenChange={(o) => !o && close()} title={`Cancel ${i.number ?? "this draft"}?`} description={i.number ? "A cancelled invoice stays on record and its number is never reused. If money was received, use a credit note instead." : "The draft is kept as cancelled."} label="Reason" confirmLabel="Cancel invoice" loading={act.isPending} onSubmit={(reason) => run("cancel", { reason }, "Invoice cancelled")} />
      <CreditDialog open={dlg === "credit"} onOpenChange={(o) => !o && close()} invoice={i} loading={act.isPending} onSave={(b) => run("credit-notes", b, (d) => `Credit note ${d.creditNote?.number} issued`)} />
      <ApplyDialog
        open={dlg === "apply"}
        onOpenChange={(o) => !o && close()}
        invoice={i}
        payments={unappliedPayments}
        onDone={() => {
          close();
          qc.invalidateQueries({ queryKey: ["biz"] });
        }}
      />
    </>
  );
}

function IssueDialog({ open, onOpenChange, invoice, coming, onIssue, loading }: { open: boolean; onOpenChange: (o: boolean) => void; invoice: Invoice; coming: Coming[]; onIssue: (b: unknown) => void; loading: boolean }) {
  const comingConfirmed = coming.filter((p) => p.status === "confirmed").reduce((a, p) => a + p.amount, 0);
  const meta = useBizMeta(open);
  const [date, setDate] = useState(invoice.date);
  const [advances, setAdvances] = useState(true);
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Issue the invoice"
      description="It gets the next invoice number and can no longer be edited. Corrections after this are made with a credit note."
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button loading={loading} onClick={() => onIssue({ date, applyAdvances: advances })}>
            <Stamp /> Issue {meta.data ? meta.data.nextNumbers.invoice : ""}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-sm">
          Total <b>{inr(invoice.totals.grandTotal)}</b> for <b>{invoice.customer?.name}</b>.
        </p>
        <Field label="Invoice date" htmlFor="is-date">
          <Input id="is-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <label className="flex items-start gap-2 text-sm">
          <Checkbox checked={advances} onCheckedChange={(v) => setAdvances(v === true)} className="mt-0.5" />
          <span>
            {coming.length ? `Apply the advance: ${coming.map((p) => `${p.number} ${inr(p.amount)}`).join(", ")}` : "Apply advances taken on the linked quotation or work order"}
            <span className="block text-xs text-muted">
              {coming.length && advances ? `Balance after issue: ${inr(invoice.totals.grandTotal - comingConfirmed)}. ` : ""}Confirmed advances reduce the balance at once; pending ones count when they are confirmed.
            </span>
          </span>
        </label>
        {meta.data?.company.registered && !meta.data.company.gstin && invoice.taxMode !== "none" && <Note tone="danger">Add your GSTIN under Billing settings first: a tax invoice needs it.</Note>}
      </div>
    </Dialog>
  );
}

function CreditDialog({ open, onOpenChange, invoice, onSave, loading }: { open: boolean; onOpenChange: (o: boolean) => void; invoice: Invoice; onSave: (b: unknown) => void; loading: boolean }) {
  const meta = useBizMeta(open);
  const [kind, setKind] = useState<"full" | "partial">("partial");
  const [reason, setReason] = useState("");
  const [lines, setLines] = useState([{ description: "", taxable: "", taxRateBp: invoice.items[0]?.taxRateBp ?? 1800 }]);
  const [err, setErr] = useState("");
  const remaining = invoice.totals.grandTotal - invoice.creditedAmount;
  const preview = lines.reduce((a, l) => {
    const t = toPaise(l.taxable || "0") ?? 0;
    return a + t + (invoice.taxMode === "none" ? 0 : Math.round((t * l.taxRateBp) / 10000));
  }, 0);
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={`Credit note on ${invoice.number}`}
      description="Reduces what the customer owes, without changing the invoice. Money already paid beyond the new total becomes free to refund or apply elsewhere."
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button
            loading={loading}
            onClick={() => {
              if (reason.trim().length < 3) return setErr("Say why the credit is given.");
              if (kind === "partial") {
                const ls = lines.filter((l) => l.description.trim() || l.taxable).map((l) => ({ description: l.description.trim() || "Credit", taxable: toPaise(l.taxable || "0") ?? 0, taxRateBp: invoice.taxMode === "none" ? 0 : l.taxRateBp }));
                if (!ls.length || ls.some((l) => l.taxable <= 0)) return setErr("Enter the amount (before GST) of each line.");
                if (preview > remaining) return setErr(`At most ${inr(remaining)} can still be credited.`);
                onSave({ kind, reason: reason.trim(), lines: ls });
              } else onSave({ kind, reason: reason.trim() });
            }}
          >
            <Undo2 /> Issue credit note
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Credit" htmlFor="cn-kind">
          <Select id="cn-kind" value={kind} onChange={(e) => setKind(e.target.value as "full" | "partial")}>
            <option value="partial">Part of the invoice</option>
            <option value="full">The whole invoice ({inr(remaining)})</option>
          </Select>
        </Field>
        {kind === "partial" && (
          <div className="space-y-2">
            {lines.map((l, k) => (
              <div key={k} className="flex flex-wrap items-center gap-2">
                <Input className="min-w-40 flex-1" placeholder="What is credited" value={l.description} onChange={(e) => setLines(lines.map((x, j) => (j === k ? { ...x, description: e.target.value } : x)))} aria-label="Description" />
                <MoneyInput className="w-36" placeholder="Before GST" value={l.taxable} onChange={(v) => setLines(lines.map((x, j) => (j === k ? { ...x, taxable: v } : x)))} />
                {invoice.taxMode !== "none" && (
                  <Select className="w-24" value={String(l.taxRateBp)} onChange={(e) => setLines(lines.map((x, j) => (j === k ? { ...x, taxRateBp: Number(e.target.value) } : x)))} aria-label="GST rate">
                    {(meta.data?.tax.rates ?? [0, 500, 1200, 1800, 2800]).map((bp) => (
                      <option key={bp} value={bp}>
                        {pct(bp)}
                      </option>
                    ))}
                  </Select>
                )}
                <Button variant="ghost" size="icon" disabled={lines.length === 1} onClick={() => setLines(lines.filter((_, j) => j !== k))} aria-label="Remove line">
                  <Trash2 />
                </Button>
              </div>
            ))}
            <Button variant="ghost" size="sm" onClick={() => setLines([...lines, { description: "", taxable: "", taxRateBp: lines[0]?.taxRateBp ?? 1800 }])}>
              <Plus /> Add line
            </Button>
            <p className="text-sm text-muted">About {inr(preview)} with GST (the server works out the exact figure).</p>
          </div>
        )}
        <Field label="Reason" htmlFor="cn-reason" required error={err}>
          <Textarea id="cn-reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="One unit was not installed" />
        </Field>
      </div>
    </Dialog>
  );
}

function ApplyDialog({ open, onOpenChange, invoice, payments, onDone }: { open: boolean; onOpenChange: (o: boolean) => void; invoice: Invoice; payments: Unapplied[]; onDone: () => void }) {
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const total = Object.values(amounts).reduce((a, v) => a + (toPaise(v || "0") ?? 0), 0);
  const apply = async () => {
    const list = payments.map((p) => ({ p, amt: toPaise(amounts[p._id] || "0") ?? 0 })).filter((x) => x.amt > 0);
    if (!list.length) return toast.error("Enter an amount to apply.");
    if (list.some((x) => x.amt > x.p.unallocated)) return toast.error("An amount is more than what is free on that payment.");
    if (total > invoice.balance) return toast.error(`The invoice needs only ${inr(invoice.balance)}.`);
    setBusy(true);
    try {
      for (const x of list) await api.post(`${API}/payments/${x.p._id}/allocate`, { allocations: [{ invoiceId: invoice._id, amount: x.amt }] });
      toast.success(`${inr(total)} applied`);
      onDone();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  let left = invoice.balance;
  const suggest = Object.fromEntries(
    payments.map((p) => {
      const take = Math.max(0, Math.min(p.unallocated, left));
      left -= take;
      return [p._id, take ? (take / 100).toFixed(2) : ""];
    }),
  );
  // Fill in the suggestion each time the dialog opens (onOpenChange does not fire when the page opens it).
  useEffect(() => {
    if (open) setAmounts(suggest);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title="Apply received money"
      description={`Balance ${inr(invoice.balance)}. Pending payments count only once they are confirmed.`}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button loading={busy} onClick={apply}>
            Apply {inr(total)}
          </Button>
        </>
      }
    >
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-muted">
          <tr>
            <th className="py-2 font-medium">Payment</th>
            <th className="py-2 text-right font-medium">Free</th>
            <th className="w-40 py-2 text-right font-medium">Apply</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {payments.map((p) => (
            <tr key={p._id}>
              <td className="py-2">
                {p.number} · {methodLabel(p.method)} <StatusBadge map={paymentStatus} value={p.status} />
                <span className="block text-xs text-muted">
                  {paymentKind[p.kind]} · {p.date}
                </span>
              </td>
              <td className="py-2 text-right tabular-nums">{inr(p.unallocated)}</td>
              <td className="py-2">
                <MoneyInput value={amounts[p._id] ?? ""} onChange={(v) => setAmounts({ ...amounts, [p._id]: v })} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Dialog>
  );
}
