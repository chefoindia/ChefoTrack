"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Ban, CheckCircle2, Copy, FilePen, FilePlus2, GitBranch, Hammer, HandCoins, Link2, MessageCircle, MoreHorizontal, Send, Timer, XCircle } from "lucide-react";
import { api, ApiError, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApiMutation, useEmployeeOptions } from "@/lib/queries";
import { API, approvalMethodLabel, inr, methodLabel, paymentStatus, quotationStatus, refName, useBillingOn, type Payment, type Quotation } from "@/lib/business";
import { ApprovalDialog, approvalBody, BizPage, HistoryList, KV, Note, PartyBlock, PdfButtons, ReasonDialog, TotalsBox } from "@/components/business/bits";
import { LinesTable } from "@/components/business/lines-editor";
import { SendDialog, recipientSummary } from "@/components/business/send-dialog";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { copyText } from "@/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Field, Input, Textarea } from "@/components/ui/input";
import { MultiSelect } from "@/components/ui/multi-select";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";
import { toast } from "@/components/ui/toast";

interface Resp {
  quotation: Quotation;
  revisions: { _id: string; number: string; revision: number; status: string; date: string; totals: { grandTotal: number }; changeNote: string; isLatest: boolean }[];
  advances: Payment[];
  workOrder: { _id: string; number: string; status: string } | null;
  shareUrl: string | null;
}

export default function QuotationPage() {
  return (
    <BizPage perm="quotations.view" what="quotations" section="quotations">
      <Detail />
    </BizPage>
  );
}

type DialogKind = "" | "send" | "approve" | "reject" | "expire" | "cancel" | "convert" | "markSent";

function Detail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { can, fmt } = useAuth();
  const on = useBillingOn("quotations");
  const workOrdersOn = useBillingOn("workOrders");
  const invoicesOn = useBillingOn("invoices");
  const [dlg, setDlg] = useState<DialogKind>("");
  const [link, setLink] = useState<string | null>(null);
  const key = ["biz", "quotation", id];
  const q = useQuery({ queryKey: key, queryFn: () => api.get<Resp>(`${API}/quotations/${id}`) });
  const inv = [key, ["biz", "quotations"]];
  const close = () => setDlg("");
  const act = useApiMutation((v: { path: string; body?: unknown }) => api.post<{ quotation?: Quotation; delivered?: boolean; shareUrl?: string; url?: string; workOrder?: { _id: string } }>(`${API}/quotations/${id}/${v.path}`, v.body ?? {}), {
    invalidate: inv,
    onSuccess: () => close(),
    onError: (e) => {
      if (e instanceof ApiError && e.code === "EXPIRED") {
        toast.error(e.message);
        return true;
      }
    },
  });
  const run = (path: string, body: unknown, ok: string, after?: (d: Awaited<ReturnType<typeof act.mutateAsync>>) => void) =>
    act.mutate({ path, body }, { onSuccess: (d) => (toast.success(ok), after?.(d)) });

  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data) return <Skeleton className="h-[70vh]" />;
  const { quotation: x, revisions, advances, workOrder } = q.data;
  const shareUrl = link ?? q.data.shareUrl;
  /** The customer link, made on first use; then `use` it (copy or WhatsApp). */
  const withLink = (use: (u: string) => unknown) => {
    if (shareUrl) return void use(shareUrl);
    run("share-link", {}, "Link ready", (d) => {
      if (!d.url) return;
      setLink(d.url);
      use(d.url);
    });
  };
  const manage = on && can("quotations.manage");
  // Recording the customer's rejection needs the same permission as recording their approval (server: /reject).
  const recordAnswer = on && can("quotations.approve");
  const st = x.status;
  const open = ["sent", "viewed"].includes(st);
  const latest = x.isLatest;
  const newer = revisions.find((r) => r.isLatest && r._id !== x._id);
  const confirmedAdvance = advances.filter((p) => p.status === "confirmed").reduce((a, p) => a + p.amount - (p.refundedAmount ?? 0), 0);
  const pendingAdvance = advances.filter((p) => p.status === "pending").reduce((a, p) => a + p.amount, 0);

  return (
    <>
      <Link href="/business/quotations" className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Quotations
      </Link>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            {x.number} <StatusBadge map={quotationStatus} value={st} />
            {x.revision > 1 && <Badge tone="brand">Revision {x.revision}</Badge>}
          </span>
        }
        description={[x.customer?.name, x.title].filter(Boolean).join(" · ")}
        actions={
          <>
            <PdfButtons path={`${API}/quotations/${x._id}/pdf`} filename={`Quotation ${x.number}`} />
            {manage && st === "draft" && (
              <Button variant="outline" asChild>
                <Link href={`/business/quotations/new?id=${x._id}`}>
                  <FilePen /> Edit
                </Link>
              </Button>
            )}
            {manage && latest && ["draft", "sent", "viewed"].includes(st) && (
              <Button onClick={() => setDlg("send")}>
                <Send /> {st === "draft" ? "Send" : "Send again"}
              </Button>
            )}
            {on && can("quotations.approve") && latest && (open || st === "expired" || st === "draft") && (
              <Button variant={st === "draft" ? "outline" : "primary"} onClick={() => setDlg("approve")}>
                <CheckCircle2 /> Record approval
              </Button>
            )}
            {on && workOrdersOn && st === "approved" && !workOrder && can("workorders.manage") && (
              <Button onClick={() => setDlg("convert")}>
                <Hammer /> Make work order
              </Button>
            )}
            {/* Without work orders, an approved quotation is invoiced straight away. */}
            {on && !workOrdersOn && invoicesOn && st === "approved" && !workOrder && can("invoices.manage") && (
              <Button asChild>
                <Link href={`/business/invoices/new?quotationId=${x._id}`}>
                  <FilePlus2 /> Make invoice
                </Link>
              </Button>
            )}
            {(manage || (recordAnswer && open)) && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="icon" aria-label="More actions">
                    <MoreHorizontal />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  {manage && (
                    <>
                      {st === "draft" && (
                        <DropdownMenuItem onSelect={() => setDlg("markSent")}>
                          <Send /> Mark as sent (shared another way)
                        </DropdownMenuItem>
                      )}
                      {latest && ["sent", "viewed", "rejected", "expired", "approved"].includes(st) && !workOrder && (
                        <DropdownMenuItem onSelect={() => router.push(`/business/quotations/new?revise=${x._id}`)}>
                          <GitBranch /> Make a revision
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem onSelect={() => run("duplicate", {}, "Copied as a new draft", (d) => d.quotation && router.push(`/business/quotations/new?id=${d.quotation._id}`))}>
                        <Copy /> Duplicate
                      </DropdownMenuItem>
                      {st !== "draft" && (
                        <>
                          <DropdownMenuItem onSelect={() => withLink((u) => copyText(u).then((ok) => (ok ? toast.success("Customer link copied", "They can open it to see the quotation and accept or reject it, without signing in.") : toast.info(u))))}>
                            <Link2 /> Copy customer link
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => withLink((u) => window.open(`https://wa.me/?text=${encodeURIComponent(`Quotation ${x.number} from us: ${u}`)}`, "_blank", "noopener"))}>
                            <MessageCircle /> Share link on WhatsApp
                          </DropdownMenuItem>
                        </>
                      )}
                      {can("payments.record") && ["sent", "viewed", "approved"].includes(st) && (
                        <DropdownMenuItem onSelect={() => router.push(`/business/payments?new=1&customerId=${x.customerId}&quotationId=${x._id}${x.advance?.amount ? `&amount=${x.advance.amount}` : ""}`)}>
                          <HandCoins /> Record advance payment
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                    </>
                  )}
                  {open && recordAnswer && (
                    <DropdownMenuItem onSelect={() => setDlg("reject")}>
                      <XCircle /> Customer rejected
                    </DropdownMenuItem>
                  )}
                  {manage && open && (
                    <DropdownMenuItem onSelect={() => setDlg("expire")}>
                      <Timer /> Mark expired
                    </DropdownMenuItem>
                  )}
                  {manage && ["draft", "sent", "viewed", "expired", "rejected"].includes(st) && (
                    <DropdownMenuItem danger onSelect={() => setDlg("cancel")}>
                      <Ban /> Cancel quotation
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </>
        }
      />

      <div className="mb-4 space-y-3">
        {newer && (
          <Note tone="warning">
            This is an older version. The current one is{" "}
            <Link className="font-medium underline" href={`/business/quotations/${newer._id}`}>
              {newer.number}
            </Link>
            .
          </Note>
        )}
        {st === "draft" && <Note>This is a draft: the customer has not seen it. Send it by e-mail, or share it another way and mark it as sent.</Note>}
        {st === "expired" && latest && <Note tone="warning">The validity date has passed. If the customer still accepts these prices, record the approval anyway; otherwise make a revision with new dates.</Note>}
        {st === "approved" && x.approval && (
          <Note tone="success">
            Approved by <b>{x.approval.approverName}</b> on {fmt.dateTime(x.approval.at)} via {approvalMethodLabel(x.approval.method)}
            {x.approval.note ? ` — ${x.approval.note}` : ""}. Recorded by {x.approval.recordedByName || "the customer"}.
            {workOrder && (
              <>
                {" "}
                Work order{" "}
                <Link className="font-medium underline" href={`/business/work-orders/${workOrder._id}`}>
                  {workOrder.number}
                </Link>
                .
              </>
            )}
          </Note>
        )}
        {st === "rejected" && <Note tone="danger">Rejected{x.rejection?.by ? ` by ${x.rejection.by}` : ""}{x.rejection?.reason ? `: ${x.rejection.reason}` : "."}</Note>}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardBody className="space-y-5">
              <PartyBlock title="Quotation for" party={x.customer} location={x.serviceLocation} />
              <dl className="grid gap-4 sm:grid-cols-4">
                <KV label="Date">{fmt.day(x.date, "d LLL yyyy")}</KV>
                <KV label="Valid until">{fmt.day(x.validUntil, "d LLL yyyy")}</KV>
                <KV label="Reference">{x.reference}</KV>
                <KV label="Assigned to">{refName(x.assignedEmployeeId)}</KV>
              </dl>
            </CardBody>
            <LinesTable items={x.items} taxMode={x.taxMode} />
            {x.charges.length > 0 && (
              <div className="border-t border-line px-4 py-3 text-sm">
                {x.charges.map((c, i) => (
                  <div key={i} className="flex justify-between">
                    <span className="text-muted">{c.label}</span>
                    <span className="tabular-nums">{inr(c.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
          {(x.paymentTerms || x.notes || x.terms) && (
            <Card>
              <CardBody className="grid gap-4 sm:grid-cols-2">
                {x.paymentTerms && (
                  <KV label="Payment terms" className="sm:col-span-2">
                    {x.paymentTerms}
                  </KV>
                )}
                <KV label="Notes">
                  <span className="whitespace-pre-line">{x.notes}</span>
                </KV>
                <KV label="Terms">
                  <span className="whitespace-pre-line">{x.terms}</span>
                </KV>
              </CardBody>
            </Card>
          )}
        </div>
        <aside className="space-y-4">
          <Card>
            <CardHeader title="Total" />
            <CardBody>
              <TotalsBox
                totals={x.totals}
                taxMode={x.taxMode}
                extra={[
                  ...(x.advance?.amount ? [{ label: "Advance asked", value: x.advance.amount }] : []),
                  ...(confirmedAdvance ? [{ label: "Advance received", value: confirmedAdvance, tone: "success" as const }] : []),
                  ...(pendingAdvance ? [{ label: "Advance waiting to be confirmed", value: pendingAdvance }] : []),
                ]}
              />
              {/* A gentle nudge: the advance asked for is not all recorded yet. The same action stays in the ⋯ menu. */}
              {(x.advance?.amount ?? 0) > confirmedAdvance + pendingAdvance && can("payments.record") && ["sent", "viewed", "approved"].includes(st) && (
                <Link
                  href={`/business/payments?new=1&customerId=${x.customerId}&quotationId=${x._id}&amount=${(x.advance?.amount ?? 0) - confirmedAdvance - pendingAdvance}`}
                  className="mt-3 flex items-center gap-2 rounded-lg border border-dashed border-brand-200 bg-brand-50/50 px-3 py-2 text-sm text-brand-700 hover:bg-brand-50"
                >
                  <HandCoins className="size-4 shrink-0" />
                  <span className="flex-1">{confirmedAdvance + pendingAdvance > 0 ? "Got the rest of the advance?" : "Got the advance?"}</span>
                  <span className="font-semibold">Record it →</span>
                </Link>
              )}
            </CardBody>
          </Card>
          {advances.length > 0 && (
            <Card>
              <CardHeader title="Advance payments" />
              <CardBody className="space-y-2">
                {advances.map((p) => (
                  <Link key={p._id} href={`/business/payments/${p._id}`} className="flex items-center justify-between gap-2 rounded-lg p-1 text-sm hover:bg-surface">
                    <span>
                      {p.number} · {methodLabel(p.method)}
                      <span className="block text-xs text-muted">{fmt.day(p.date, "d LLL yyyy")}</span>
                    </span>
                    <span className="text-right">
                      <span className="block tabular-nums">{inr(p.amount)}</span>
                      <StatusBadge map={paymentStatus} value={p.status} />
                    </span>
                  </Link>
                ))}
              </CardBody>
            </Card>
          )}
          {revisions.length > 1 && (
            <Card>
              <CardHeader title="Versions" />
              <CardBody className="space-y-2">
                {revisions.map((r) => (
                  <Link key={r._id} href={`/business/quotations/${r._id}`} className={`block rounded-lg p-2 text-sm hover:bg-surface ${r._id === x._id ? "bg-brand-50" : ""}`}>
                    <span className="flex justify-between gap-2">
                      <span className="font-medium text-ink">{r.number}</span>
                      <span className="tabular-nums">{inr(r.totals?.grandTotal)}</span>
                    </span>
                    <span className="flex items-center justify-between gap-2 text-xs text-muted">
                      <span className="truncate">{r.changeNote || (r.revision === 1 ? "First version" : "")}</span>
                      <StatusBadge map={quotationStatus} value={r.status} />
                    </span>
                  </Link>
                ))}
              </CardBody>
            </Card>
          )}
          <Card>
            <CardHeader title="History" />
            <CardBody>
              <HistoryList history={x.history} fmt={fmt} />
            </CardBody>
          </Card>
        </aside>
      </div>

      <SendDialog
        open={dlg === "send"}
        onOpenChange={(o) => !o && close()}
        title={`Send ${x.number}`}
        defaultTo={x.customer?.email}
        loading={act.isPending}
        onSend={(v) =>
          act.mutate(
            { path: "send", body: v },
            {
              onSuccess: (d) => {
                if (d.shareUrl) setLink(d.shareUrl);
                if (d.delivered) toast.success(`Sent to ${recipientSummary(v)}`);
                else toast.error("E-mail is not set up on the server, so nothing was delivered. Share the link below instead.");
              },
            },
          )
        }
      />
      <ReasonDialog open={dlg === "markSent"} onOpenChange={(o) => !o && close()} title="Mark as sent" description="For a quotation you shared on WhatsApp, printed or handed over." label="How was it shared?" required={false} placeholder="WhatsApp" tone="primary" confirmLabel="Mark as sent" loading={act.isPending} onSubmit={(via) => run("mark-sent", { via }, "Marked as sent")} />
      <ApprovalDialog
        open={dlg === "approve"}
        onOpenChange={(o) => !o && close()}
        title={`Customer approved ${x.number}`}
        description={`For ${inr(x.totals.grandTotal)}. Once approved, this version can no longer change.`}
        defaultName={x.customer?.contactPerson || x.customer?.name}
        loading={act.isPending}
        extra={st === "expired" ? <Note tone="warning">This quotation has expired. Recording the approval confirms the customer accepted these prices anyway.</Note> : undefined}
        onSubmit={(v) => run("approve", { ...approvalBody(v), acceptExpired: st === "expired" }, "Approval recorded")}
      />
      <ReasonDialog open={dlg === "reject"} onOpenChange={(o) => !o && close()} title="Customer rejected the quotation" label="Reason (optional)" required={false} confirmLabel="Mark rejected" loading={act.isPending} onSubmit={(reason) => run("reject", { reason }, "Marked rejected")} />
      <ReasonDialog open={dlg === "expire"} onOpenChange={(o) => !o && close()} title="Mark as expired" label="Note (optional)" required={false} confirmLabel="Mark expired" loading={act.isPending} onSubmit={(reason) => run("expire", { reason }, "Marked expired")} />
      <ReasonDialog open={dlg === "cancel"} onOpenChange={(o) => !o && close()} title={`Cancel ${x.number}?`} description="It stays in the list as cancelled. Its number is never reused." label="Reason (optional)" required={false} confirmLabel="Cancel quotation" loading={act.isPending} onSubmit={(reason) => run("cancel", { reason }, "Quotation cancelled")} />
      <ConvertDialog open={dlg === "convert"} onOpenChange={(o) => !o && close()} quotation={x} />
    </>
  );
}

function ConvertDialog({ open, onOpenChange, quotation }: { open: boolean; onOpenChange: (o: boolean) => void; quotation: Quotation }) {
  const router = useRouter();
  const emps = useEmployeeOptions(open);
  const assigned = typeof quotation.assignedEmployeeId === "object" && quotation.assignedEmployeeId ? [quotation.assignedEmployeeId._id] : [];
  const [date, setDate] = useState("");
  const [team, setTeam] = useState<string[]>(assigned);
  const [desc, setDesc] = useState(quotation.title);
  const m = useApiMutation((b: unknown) => api.post<{ workOrder: { _id: string; number: string } }>(`${API}/quotations/${quotation._id}/convert`, b), {
    invalidate: [["biz"]],
    success: (d) => `Work order ${d.workOrder.number} created`,
    onSuccess: (d) => router.push(`/business/work-orders/${d.workOrder._id}`),
    onError: (e) => {
      if (e instanceof ApiError && e.code === "ALREADY_CONVERTED") {
        const wid = (e.details as { workOrderId?: string } | undefined)?.workOrderId;
        if (wid) router.push(`/business/work-orders/${wid}`);
      }
    },
  });
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Make a work order"
      description="The approved lines and prices are copied. Advances already taken move with the job."
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={m.isPending}>
            Cancel
          </Button>
          <Button loading={m.isPending} onClick={() => m.mutate({ scheduledDate: date || null, assignedEmployeeIds: team, description: desc })}>
            <Hammer /> Create work order
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Scheduled for" htmlFor="cv-date" hint="Leave empty if the date is not fixed yet.">
          <Input id="cv-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        {emps.data && (
          <Field label="Team" htmlFor="cv-team">
            <MultiSelect id="cv-team" options={emps.data.map((e) => ({ value: e._id, label: e.name, hint: e.code }))} value={team} onChange={setTeam} placeholder="Choose employees" />
          </Field>
        )}
        <Field label="Work description" htmlFor="cv-desc">
          <Textarea id="cv-desc" rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} />
        </Field>
        {m.error ? <p className="text-sm text-danger-600">{errorMessage(m.error)}</p> : null}
      </div>
    </Dialog>
  );
}
