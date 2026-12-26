"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Ban, CheckCircle2, ClipboardList, FilePlus2, Paperclip, Pause, Pencil, Play, Plus, Ruler, Upload, XCircle, CalendarClock } from "lucide-react";
import { api, ApiError, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApiMutation, useEmployeeOptions, useFeatureOn } from "@/lib/queries";
import { API, approvalMethodLabel, inr, invoiceStatus, methodLabel, paymentStatus, useBillingOn, useBizMeta, useCatalog, workOrderStatus, type Payment, type WorkOrder } from "@/lib/business";
import { ApprovalDialog, approvalBody, BizPage, HistoryList, KV, Note, PartyBlock, PdfButtons, ReasonDialog, TotalsBox } from "@/components/business/bits";
import { LinesEditor, LinesTable, commercialPayload, emptyCommercial, validateCommercial, type CommercialDraft } from "@/components/business/lines-editor";
import { Avatar } from "@/components/ui/avatar";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/input";
import { MultiSelect } from "@/components/ui/multi-select";
import { Checkbox } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";
import { toast } from "@/components/ui/toast";

interface Resp {
  workOrder: WorkOrder;
  invoices: { _id: string; number: string | null; status: string; totals: { grandTotal: number }; balance: number; date: string }[];
  advances: Payment[];
  tasks: { _id: string; number: number; title: string; status: string; assigneeId?: { name: string } }[];
  pendingValue: number;
}

export default function WorkOrderPage() {
  return (
    <BizPage perm="workorders.view" what="work orders">
      <Detail />
    </BizPage>
  );
}

type Dlg = "" | "edit" | "actuals" | "additional" | "approve" | "decline" | "complete" | "hold" | "cancel" | "tasks" | "schedule";

function Detail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { can, fmt } = useAuth();
  const on = useBillingOn();
  const featureOn = useFeatureOn();
  const [dlg, setDlg] = useState<Dlg>("");
  const [picked, setPicked] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const key = ["biz", "work-order", id];
  const q = useQuery({ queryKey: key, queryFn: () => api.get<Resp>(`${API}/work-orders/${id}`) });
  const close = () => setDlg("");
  const act = useApiMutation((v: { path: string; body?: unknown }) => api.post<{ workOrder: WorkOrder; created?: number }>(`${API}/work-orders/${id}${v.path}`, v.body ?? {}), { invalidate: [key, ["biz", "work-orders"]], onSuccess: () => close() });
  const run = (path: string, body: unknown, ok: string) => act.mutate({ path, body }, { onSuccess: () => toast.success(ok) });
  const status = (s: string, extra: Record<string, unknown> = {}, ok = "Status updated") => run("/status", { status: s, ...extra }, ok);

  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data) return <Skeleton className="h-[70vh]" />;
  const { workOrder: w, invoices, advances, tasks, pendingValue } = q.data;
  const manage = on && can("workorders.manage");
  const live = !["cancelled"].includes(w.status) && !invoices.some((i) => i.status !== "cancelled" && i.status !== "draft");
  const invoiced = invoices.some((i) => i.status !== "cancelled");
  const pending = w.items.filter((l) => l.approvalStatus === "pending");
  const hasActual = w.items.some((l) => l.actualQuantity != null);
  const received = advances.filter((p) => p.status === "confirmed").reduce((a, p) => a + p.amount - (p.refundedAmount ?? 0), 0);
  const changed = w.quotationId && w.quotedTotal !== w.totals.grandTotal;

  const upload = async (f: File) => {
    setUploading(true);
    try {
      await api.upload(`${API}/work-orders/${id}/attachments`, "file", f);
      toast.success("File attached");
      q.refetch();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <>
      <Link href="/business/work-orders" className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Work orders
      </Link>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            {w.number} <StatusBadge map={workOrderStatus} value={w.status} />
          </span>
        }
        description={[w.customer?.name, w.title].filter(Boolean).join(" · ")}
        actions={
          <>
            <PdfButtons path={`${API}/work-orders/${w._id}/pdf`} filename={`Work order ${w.number}`} />
            {manage && live && (
              <Button variant="outline" onClick={() => setDlg("edit")}>
                <Pencil /> Edit
              </Button>
            )}
            {manage && live && ["pending", "on_hold"].includes(w.status) && !w.scheduledDate && (
              <Button variant="outline" onClick={() => setDlg("schedule")}>
                <CalendarClock /> Schedule
              </Button>
            )}
            {manage && live && ["pending", "scheduled", "on_hold"].includes(w.status) && (
              <Button onClick={() => status("in_progress", {}, "Work started")} loading={act.isPending}>
                <Play /> Start work
              </Button>
            )}
            {manage && live && w.status === "in_progress" && (
              <Button onClick={() => setDlg("complete")}>
                <CheckCircle2 /> Complete
              </Button>
            )}
            {on && w.status === "completed" && can("invoices.manage") && !invoiced && (
              <Button asChild>
                <Link href={`/business/invoices/new?workOrderIds=${w._id}`}>
                  <FilePlus2 /> Make invoice
                </Link>
              </Button>
            )}
          </>
        }
      />

      <div className="mb-4 space-y-3">
        {pending.length > 0 && (
          <Note tone="warning">
            <b>{pending.length}</b> additional line{pending.length === 1 ? "" : "s"} worth {inr(pendingValue)} wait for the customer&apos;s approval. They are not billed until approved.
          </Note>
        )}
        {w.status === "completed" && !invoiced && <Note tone="success">The work is complete. Make the invoice: it bills the approved work at the quantities actually done, and applies the advance.</Note>}
        {invoiced && (
          <Note>
            Invoiced:{" "}
            {invoices
              .filter((i) => i.status !== "cancelled")
              .map((i) => (
                <Link key={i._id} className="mr-2 font-medium underline" href={`/business/invoices/${i._id}`}>
                  {i.number ?? "Draft invoice"}
                </Link>
              ))}
            {invoices.some((i) => i.status !== "draft" && i.status !== "cancelled") && "This work order can no longer change."}
          </Note>
        )}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardBody className="space-y-5">
              <PartyBlock title="Customer" party={w.customer} location={w.serviceLocation} />
              <dl className="grid gap-4 sm:grid-cols-4">
                <KV label="Quotation">
                  {w.quotationId ? (
                    <Link className="text-brand-700 hover:underline" href={`/business/quotations/${w.quotationId}`}>
                      {w.quotationNumber}
                    </Link>
                  ) : (
                    "Made directly"
                  )}
                </KV>
                <KV label="Scheduled">{w.scheduledDate ? fmt.day(w.scheduledDate, "EEE, d LLL yyyy") : ""}</KV>
                <KV label="Done on">{w.actualDate ? fmt.day(w.actualDate, "d LLL yyyy") : ""}</KV>
                <KV label="Team">
                  {w.assignedEmployeeIds.length ? (
                    <span className="flex flex-wrap gap-2">
                      {w.assignedEmployeeIds.map((e) => (
                        <span key={e._id} className="inline-flex items-center gap-1.5">
                          <Avatar name={e.name} src={e.photoUrl} size={20} /> {e.name}
                        </span>
                      ))}
                    </span>
                  ) : (
                    ""
                  )}
                </KV>
                {w.description && (
                  <KV label="Work" className="sm:col-span-4">
                    <span className="whitespace-pre-line">{w.description}</span>
                  </KV>
                )}
                {w.completionNotes && (
                  <KV label="Completion notes" className="sm:col-span-4">
                    <span className="whitespace-pre-line">{w.completionNotes}</span>
                  </KV>
                )}
              </dl>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Work"
              description={hasActual ? "Where the done quantity differs from the quote, the done quantity is billed." : "Record the quantities actually done if they differ from the quote."}
              actions={
                manage &&
                live && (
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => setDlg("actuals")}>
                      <Ruler /> Actual quantities
                    </Button>
                    {w.status !== "completed" && (
                      <Button size="sm" variant="secondary" onClick={() => setDlg("additional")}>
                        <Plus /> Additional work
                      </Button>
                    )}
                  </div>
                )
              }
            />
            <LinesTable items={w.items.filter((l) => l.source !== "additional")} taxMode={w.taxMode} showActual />
            {w.items.some((l) => l.source === "additional") && (
              <div className="border-t border-line">
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 pb-1 pt-4">
                  <p className="text-sm font-semibold text-ink">Additional work</p>
                  {pending.length > 0 && on && (
                    <div className="flex gap-2">
                      {can("quotations.approve") && (
                        <Button size="sm" disabled={!picked.length} onClick={() => setDlg("approve")}>
                          <CheckCircle2 /> Customer approved
                        </Button>
                      )}
                      <Button size="sm" variant="outline" disabled={!picked.length} onClick={() => setDlg("decline")}>
                        <XCircle /> Declined
                      </Button>
                    </div>
                  )}
                </div>
                <ul className="divide-y divide-line">
                  {w.items
                    .filter((l) => l.source === "additional")
                    .map((l) => (
                      <li key={l._id} className="flex items-start gap-3 px-4 py-3 text-sm">
                        {l.approvalStatus === "pending" ? (
                          <Checkbox checked={picked.includes(l._id!)} onCheckedChange={(v) => setPicked((p) => (v ? [...p, l._id!] : p.filter((x) => x !== l._id)))} aria-label={`Select ${l.name}`} className="mt-0.5" />
                        ) : (
                          <span className="size-4" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-ink">
                            {l.name} <span className="font-normal text-muted">· {l.quantity} {l.unit} × {inr(l.rate)}</span>
                          </p>
                          {l.description && <p className="text-xs text-muted">{l.description}</p>}
                          {l.approval && (
                            <p className="text-xs text-emerald-700">
                              Approved by {l.approval.approverName} via {approvalMethodLabel(l.approval.method)}, {fmt.dateTime(l.approval.at)}
                            </p>
                          )}
                        </div>
                        <span className="text-right">
                          <span className="block tabular-nums">{inr(l.taxable ?? 0)}</span>
                          <Badge tone={l.approvalStatus === "approved" ? "success" : l.approvalStatus === "rejected" ? "neutral" : "warning"}>{l.approvalStatus === "pending" ? "Waiting approval" : l.approvalStatus === "approved" ? "Approved" : "Declined"}</Badge>
                        </span>
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Photos and files"
              description="Site photos, signed approvals, measurement sheets."
              actions={
                manage &&
                w.status !== "cancelled" && (
                  <>
                    <input ref={fileRef} type="file" className="hidden" accept="image/*,application/pdf" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
                    <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()} loading={uploading}>
                      <Upload /> Attach
                    </Button>
                  </>
                )
              }
            />
            <CardBody>
              {!w.attachments.length ? (
                <p className="text-sm text-muted">Nothing attached.</p>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {w.attachments.map((a, i) => (
                    <a key={i} href={a.url} target="_blank" rel="noreferrer" className="group block overflow-hidden rounded-lg border border-line">
                      {a.kind === "photo" ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={a.url} alt={a.name} className="aspect-square w-full object-cover" />
                      ) : (
                        <span className="flex aspect-square items-center justify-center bg-surface text-muted">
                          <Paperclip />
                        </span>
                      )}
                      <span className="block truncate px-2 py-1 text-xs text-muted group-hover:text-ink">{a.name}</span>
                    </a>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </div>

        <aside className="space-y-4">
          <Card>
            <CardHeader title="Value" />
            <CardBody>
              <TotalsBox
                totals={w.totals}
                taxMode={w.taxMode}
                extra={[...(changed ? [{ label: "Quoted", value: w.quotedTotal }] : []), ...(received ? [{ label: "Advance received", value: received, tone: "success" as const }] : [])]}
              />
              {changed && <p className="mt-2 text-xs text-muted">The total differs from the quotation because of actual quantities or approved extra work.</p>}
            </CardBody>
          </Card>
          {featureOn("tasks") && (
            <Card>
              <CardHeader
                title="Team tasks"
                description="Send the job to each person's phone, with photo proof."
                actions={
                  manage &&
                  live &&
                  w.assignedEmployeeIds.length > 0 && (
                    <Button size="sm" variant="outline" onClick={() => setDlg("tasks")}>
                      <ClipboardList /> Send
                    </Button>
                  )
                }
              />
              <CardBody className="space-y-2">
                {!tasks.length && <p className="text-sm text-muted">{w.assignedEmployeeIds.length ? "No tasks sent yet." : "Add people to the team first."}</p>}
                {tasks.map((t) => (
                  <Link key={t._id} href={`/tasks?id=${t._id}`} className="flex items-center justify-between rounded-lg p-1 text-sm hover:bg-surface">
                    <span className="truncate">
                      T-{t.number} · {t.assigneeId?.name}
                    </span>
                    <Badge>{t.status.replace(/_/g, " ")}</Badge>
                  </Link>
                ))}
              </CardBody>
            </Card>
          )}
          {(advances.length > 0 || invoices.length > 0) && (
            <Card>
              <CardHeader title="Money" />
              <CardBody className="space-y-2 text-sm">
                {advances.map((p) => (
                  <Link key={p._id} href={`/business/payments/${p._id}`} className="flex justify-between gap-2 rounded-lg p-1 hover:bg-surface">
                    <span>
                      {p.number} · {methodLabel(p.method)}
                    </span>
                    <span className="flex items-center gap-2">
                      {inr(p.amount)} <StatusBadge map={paymentStatus} value={p.status} />
                    </span>
                  </Link>
                ))}
                {invoices.map((i) => (
                  <Link key={i._id} href={`/business/invoices/${i._id}`} className="flex justify-between gap-2 rounded-lg p-1 hover:bg-surface">
                    <span>{i.number ?? "Draft invoice"}</span>
                    <span className="flex items-center gap-2">
                      {inr(i.totals?.grandTotal)} <StatusBadge map={invoiceStatus} value={i.status} />
                    </span>
                  </Link>
                ))}
              </CardBody>
            </Card>
          )}
          {manage && live && w.status !== "completed" && (
            <div className="flex flex-wrap gap-2">
              {["pending", "scheduled", "in_progress"].includes(w.status) && (
                <Button variant="outline" size="sm" onClick={() => setDlg("hold")}>
                  <Pause /> Put on hold
                </Button>
              )}
              <Button variant="danger-outline" size="sm" onClick={() => setDlg("cancel")}>
                <Ban /> Cancel work order
              </Button>
            </div>
          )}
          {manage && w.status === "completed" && !invoiced && (
            <Button variant="outline" size="sm" onClick={() => status("in_progress", {}, "Reopened")}>
              <Play /> Reopen
            </Button>
          )}
          <Card>
            <CardHeader title="History" />
            <CardBody>
              <HistoryList history={w.history} fmt={fmt} />
            </CardBody>
          </Card>
        </aside>
      </div>

      <EditDialog open={dlg === "edit" || dlg === "schedule"} onOpenChange={(o) => !o && close()} w={w} onSave={(b) => act.mutate({ path: "", body: b }, { onSuccess: () => toast.success("Saved") })} loading={act.isPending} />
      <ActualsDialog open={dlg === "actuals"} onOpenChange={(o) => !o && close()} w={w} loading={act.isPending} onSave={(actuals) => act.mutate({ path: "", body: { actuals } }, { onSuccess: () => toast.success("Actual quantities saved") })} />
      <AdditionalDialog open={dlg === "additional"} onOpenChange={(o) => !o && close()} loading={act.isPending} onSave={(body) => run("/additional", body, "Added. It waits for the customer's approval.")} />
      <ApprovalDialog
        open={dlg === "approve"}
        onOpenChange={(o) => !o && close()}
        title="Customer approved the additional work"
        description={`${picked.length} line(s). Approved work is billed on the invoice.`}
        defaultName={w.customer?.contactPerson || w.customer?.name}
        loading={act.isPending}
        onSubmit={(v) => act.mutate({ path: "/additional/decide", body: { itemIds: picked, decision: "approve", approval: approvalBody(v) } }, { onSuccess: () => (setPicked([]), toast.success("Approval recorded")) })}
      />
      <ReasonDialog open={dlg === "decline"} onOpenChange={(o) => !o && close()} title="Customer declined the additional work" label="Reason (optional)" required={false} confirmLabel="Mark declined" loading={act.isPending} onSubmit={(reason) => act.mutate({ path: "/additional/decide", body: { itemIds: picked, decision: "reject", reason } }, { onSuccess: () => (setPicked([]), toast.success("Marked declined")) })} />
      <CompleteDialog open={dlg === "complete"} onOpenChange={(o) => !o && close()} pending={pending.length} today={fmt.today()} loading={act.isPending} onSave={(b) => status("completed", b, "Work order completed")} />
      <ReasonDialog open={dlg === "hold"} onOpenChange={(o) => !o && close()} title="Put on hold" label="Why?" required={false} tone="primary" confirmLabel="Put on hold" loading={act.isPending} onSubmit={(note) => status("on_hold", { note }, "On hold")} />
      <ReasonDialog open={dlg === "cancel"} onOpenChange={(o) => !o && close()} title={`Cancel ${w.number}?`} description="It stays on record as cancelled; its number is not reused." label="Reason" confirmLabel="Cancel work order" loading={act.isPending} onSubmit={(note) => status("cancelled", { note }, "Work order cancelled")} />
      <TasksDialog open={dlg === "tasks"} onOpenChange={(o) => !o && close()} loading={act.isPending} onSave={(b) => act.mutate({ path: "/tasks", body: b }, { onSuccess: (d) => toast.success(d.created ? `${d.created} task(s) sent` : "Everyone already has a task") })} />
    </>
  );
}

function EditDialog({ open, onOpenChange, w, onSave, loading }: { open: boolean; onOpenChange: (o: boolean) => void; w: WorkOrder; onSave: (b: unknown) => void; loading: boolean }) {
  const emps = useEmployeeOptions(open);
  const [v, setV] = useState({ title: w.title, description: w.description, scheduledDate: w.scheduledDate ?? "", team: w.assignedEmployeeIds.map((e) => e._id), completionNotes: w.completionNotes });
  const [last, setLast] = useState(open);
  if (open !== last) {
    setLast(open);
    if (open) setV({ title: w.title, description: w.description, scheduledDate: w.scheduledDate ?? "", team: w.assignedEmployeeIds.map((e) => e._id), completionNotes: w.completionNotes });
  }
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Edit ${w.number}`}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button loading={loading} onClick={() => onSave({ title: v.title, description: v.description, scheduledDate: v.scheduledDate || null, assignedEmployeeIds: v.team, completionNotes: v.completionNotes })}>
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Title" htmlFor="we-title">
          <Input id="we-title" value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} />
        </Field>
        <Field label="Scheduled for" htmlFor="we-date">
          <Input id="we-date" type="date" value={v.scheduledDate} onChange={(e) => setV({ ...v, scheduledDate: e.target.value })} />
        </Field>
        {emps.data && (
          <Field label="Team" htmlFor="we-team">
            <MultiSelect id="we-team" options={emps.data.map((e) => ({ value: e._id, label: e.name, hint: e.code }))} value={v.team} onChange={(team) => setV({ ...v, team })} />
          </Field>
        )}
        <Field label="Work description" htmlFor="we-desc">
          <Textarea id="we-desc" rows={3} value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} />
        </Field>
        <Field label="Completion notes" htmlFor="we-notes">
          <Textarea id="we-notes" rows={2} value={v.completionNotes} onChange={(e) => setV({ ...v, completionNotes: e.target.value })} />
        </Field>
      </div>
    </Dialog>
  );
}

function ActualsDialog({ open, onOpenChange, w, onSave, loading }: { open: boolean; onOpenChange: (o: boolean) => void; w: WorkOrder; onSave: (a: { itemId: string; actualQuantity: number | null }[]) => void; loading: boolean }) {
  const lines = w.items.filter((l) => l.approvalStatus !== "rejected");
  const init = () => Object.fromEntries(lines.map((l) => [l._id!, l.actualQuantity == null ? "" : String(l.actualQuantity)]));
  const [v, setV] = useState<Record<string, string>>(init);
  const [last, setLast] = useState(open);
  if (open !== last) {
    setLast(open);
    if (open) setV(init());
  }
  const bad = Object.values(v).some((x) => x !== "" && !(Number(x) >= 0));
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title="Quantities actually done"
      description="Leave a box empty when the work was done as quoted. The invoice bills these quantities."
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button disabled={bad} loading={loading} onClick={() => onSave(lines.map((l) => ({ itemId: l._id!, actualQuantity: v[l._id!] === "" ? null : Number(v[l._id!]) })))}>
            Save
          </Button>
        </>
      }
    >
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-muted">
          <tr>
            <th className="py-2 font-medium">Service</th>
            <th className="w-24 py-2 text-right font-medium">Quoted</th>
            <th className="w-32 py-2 text-right font-medium">Done</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {lines.map((l) => (
            <tr key={l._id}>
              <td className="py-2">
                {l.name}
                {l.source === "additional" && <span className="ml-1 text-xs text-muted">(additional)</span>}
              </td>
              <td className="py-2 text-right tabular-nums">
                {l.quantity} {l.unit}
              </td>
              <td className="py-2">
                <Input inputMode="decimal" className="text-right" placeholder={String(l.quantity)} value={v[l._id!] ?? ""} onChange={(e) => setV({ ...v, [l._id!]: e.target.value.replace(/[^\d.]/g, "") })} aria-label={`Done quantity for ${l.name}`} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Dialog>
  );
}

function AdditionalDialog({ open, onOpenChange, onSave, loading }: { open: boolean; onOpenChange: (o: boolean) => void; onSave: (b: unknown) => void; loading: boolean }) {
  const meta = useBizMeta();
  const catalog = useCatalog(open);
  const [d, setD] = useState<CommercialDraft>(() => emptyCommercial(meta.data));
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [last, setLast] = useState(open);
  if (open !== last) {
    setLast(open);
    if (open) {
      setD(emptyCommercial(meta.data));
      setNote("");
      setErrors({});
    }
  }
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="xl"
      title="Additional work"
      description="Extra work found on site. It is not billed until the customer approves it."
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button
            loading={loading}
            onClick={() => {
              const e = validateCommercial(d);
              setErrors(e);
              if (Object.keys(e).length) return;
              onSave({ items: commercialPayload(d).items, note });
            }}
          >
            Add for approval
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <LinesEditor draft={d} setDraft={setD} meta={meta.data} catalog={catalog.data} errors={errors} showTaxControls={false} />
        <Field label="Note" htmlFor="ad-note">
          <Input id="ad-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Found two more leaking joints" />
        </Field>
      </div>
    </Dialog>
  );
}

function CompleteDialog({ open, onOpenChange, pending, today, onSave, loading }: { open: boolean; onOpenChange: (o: boolean) => void; pending: number; today: string; onSave: (b: { note: string; actualDate: string }) => void; loading: boolean }) {
  const [note, setNote] = useState("");
  const [date, setDate] = useState(today);
  const [err, setErr] = useState("");
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Complete the work order"
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button
            loading={loading}
            onClick={() => {
              if (pending && note.trim().length < 3) return setErr("Some extra work still waits for approval: add a note to complete anyway.");
              onSave({ note: note.trim(), actualDate: date });
            }}
          >
            <CheckCircle2 /> Complete
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {pending > 0 && <Note tone="warning">{pending} additional line(s) still wait for the customer&apos;s approval. They will not be invoiced.</Note>}
        <Field label="Done on" htmlFor="cp-date">
          <Input id="cp-date" type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Completion notes" htmlFor="cp-note" error={err} required={pending > 0}>
          <Textarea id="cp-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="All points tested and handed over." />
        </Field>
      </div>
    </Dialog>
  );
}

function TasksDialog({ open, onOpenChange, onSave, loading }: { open: boolean; onOpenChange: (o: boolean) => void; onSave: (b: unknown) => void; loading: boolean }) {
  const [deadline, setDeadline] = useState("");
  const [note, setNote] = useState("");
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Send to the team's phones"
      description="One task per person in the team, with the services as key points. They submit photo proof."
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button loading={loading} onClick={() => onSave({ deadline: deadline ? new Date(deadline).toISOString() : null, note })}>
            <ClipboardList /> Send tasks
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Deadline" htmlFor="tk-deadline">
          <Input id="tk-deadline" type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
        </Field>
        <Field label="Note to the team" htmlFor="tk-note">
          <Textarea id="tk-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
      </div>
    </Dialog>
  );
}
