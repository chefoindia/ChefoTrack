"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Ban, RotateCcw, Trash2, CheckCircle2, ClipboardList, FilePlus2, Paperclip, Pause, Pencil, Play, Plus, Ruler, Upload, XCircle, CalendarClock } from "lucide-react";
import { api, ApiError, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApiMutation, useEmployeeOptions, useFeatureOn } from "@/lib/queries";
import { API, approvalMethodLabel, inr, pct, rupeesInput, toPaise, type Line, invoiceStatus, methodLabel, paymentStatus, useBillingOn, useBizMeta, useCatalog, workOrderStatus, type Payment, type WorkOrder } from "@/lib/business";
import { ApprovalDialog, approvalBody, BizPage, HistoryList, KV, MoneyInput, Note, PartyBlock, PdfButtons, ReasonDialog, TotalsBox } from "@/components/business/bits";
import { LinesEditor, commercialPayload, emptyCommercial, validateCommercial, type CommercialDraft } from "@/components/business/lines-editor";
import { Avatar } from "@/components/ui/avatar";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { MultiSelect } from "@/components/ui/multi-select";
import { Checkbox } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

interface Resp {
  workOrder: WorkOrder;
  invoices: { _id: string; number: string | null; status: string; totals: { grandTotal: number }; balance: number; date: string }[];
  advances: Payment[];
  tasks: { _id: string; number: number; title: string; status: string; assigneeId?: { name: string } }[];
  pendingValue: number;
}

export default function WorkOrderPage() {
  return (
    <BizPage perm="workorders.view" what="work orders" section="workOrders">
      <Detail />
    </BizPage>
  );
}

type Dlg = "" | "edit" | "actuals" | "additional" | "approve" | "decline" | "complete" | "hold" | "cancel" | "tasks" | "schedule" | "line" | "remove";

function Detail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { can, fmt } = useAuth();
  const on = useBillingOn("workOrders");
  const invoicesOn = useBillingOn("invoices");
  const featureOn = useFeatureOn();
  const [dlg, setDlg] = useState<Dlg>("");
  const [picked, setPicked] = useState<string[]>([]);
  const [lineId, setLineId] = useState("");
  const meta = useBizMeta();
  const needsApproval = !!meta.data?.defaults?.additionalWorkNeedsApproval;
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const key = ["biz", "work-order", id];
  const q = useQuery({ queryKey: key, queryFn: () => api.get<Resp>(`${API}/work-orders/${id}`) });
  const close = () => setDlg("");
  const act = useApiMutation((v: { path: string; body?: unknown }) =>
    // Saving the work order itself (details, schedule, actual quantities) is a PATCH; every action under it is a POST.
    v.path ? api.post<{ workOrder: WorkOrder; created?: number }>(`${API}/work-orders/${id}${v.path}`, v.body ?? {}) : api.patch<{ workOrder: WorkOrder; created?: number }>(`${API}/work-orders/${id}`, v.body ?? {}), { invalidate: [key, ["biz", "work-orders"]], onSuccess: () => close() });
  const patchLine = useApiMutation((v: { itemId: string; body: unknown }) => api.patch<{ workOrder: WorkOrder; changed: boolean }>(`${API}/work-orders/${id}/items/${v.itemId}`, v.body), { invalidate: [key, ["biz", "work-orders"]], onSuccess: () => close() });
  const run = (path: string, body: unknown, ok: string) => act.mutate({ path, body }, { onSuccess: () => toast.success(ok) });
  const status = (s: string, extra: Record<string, unknown> = {}, ok = "Status updated") => run("/status", { status: s, ...extra }, ok);

  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data) return <Skeleton className="h-[70vh]" />;
  const { workOrder: w, invoices, advances, tasks, pendingValue } = q.data;
  const manage = on && can("workorders.manage");
  const live = !["cancelled"].includes(w.status) && !invoices.some((i) => i.status !== "cancelled" && i.status !== "draft");
  const invoiced = invoices.some((i) => i.status !== "cancelled");
  const pending = w.items.filter((l) => l.approvalStatus === "pending" && !l.removed);
  const line = w.items.find((l) => l._id === lineId);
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
            {on && invoicesOn && w.status === "completed" && can("invoices.manage") && !invoiced && (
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
              description="Change it to match the work actually done: edit a line, remove what was not used, add extra work. Every change is kept in the history."
              actions={
                manage &&
                live && (
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => setDlg("actuals")}>
                      <Ruler /> Actual quantities
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => setDlg("additional")}>
                      <Plus /> Add work
                    </Button>
                  </div>
                )
              }
            />
            <WorkLines
              w={w}
              editable={!!(manage && live)}
              picked={picked}
              setPicked={setPicked}
              onEdit={(id) => (setLineId(id), setDlg("line"))}
              onRemove={(id) => (setLineId(id), setDlg("remove"))}
              onRestore={(id) => act.mutate({ path: `/items/${id}/restore` }, { onSuccess: () => toast.success("Line put back") })}
            />
            {pending.length > 0 && on && manage && live && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-amber-50/50 px-4 py-3">
                <p className="text-sm text-amber-800">
                  {pending.length} extra line(s) not billed yet. Tick them, then {needsApproval ? "record the customer's answer" : "add them to the bill"}.
                </p>
                <div className="flex gap-2">
                  {needsApproval ? (
                    can("quotations.approve") && (
                      <Button size="sm" disabled={!picked.length} onClick={() => setDlg("approve")}>
                        <CheckCircle2 /> Customer approved
                      </Button>
                    )
                  ) : (
                    <Button size="sm" disabled={!picked.length} loading={act.isPending} onClick={() => act.mutate({ path: "/additional/decide", body: { itemIds: picked, decision: "approve" } }, { onSuccess: () => (setPicked([]), toast.success("Added to the bill")) })}>
                      <CheckCircle2 /> Add to bill
                    </Button>
                  )}
                  <Button size="sm" variant="outline" disabled={!picked.length} onClick={() => setDlg("decline")}>
                    <XCircle /> {needsApproval ? "Declined" : "Don't bill"}
                  </Button>
                </div>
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
      <AdditionalDialog open={dlg === "additional"} onOpenChange={(o) => !o && close()} needsApproval={needsApproval} loading={act.isPending} onSave={(body) => run("/additional", body, needsApproval ? "Added. It waits for the customer's approval." : "Added to the bill")} />
      <LineDialog open={dlg === "line"} onOpenChange={(o) => !o && close()} line={line} loading={patchLine.isPending} onSave={(body) => patchLine.mutate({ itemId: lineId, body }, { onSuccess: (d) => toast.success(d.changed ? "Line updated" : "Nothing changed") })} />
      <ReasonDialog
        open={dlg === "remove"}
        onOpenChange={(o) => !o && close()}
        title={`Remove ${line?.name ?? "this line"}?`}
        description="It stays on the work order, struck through, and is not billed. You can put it back until the invoice is issued."
        label="Why? (optional)"
        required={false}
        confirmLabel="Remove line"
        loading={act.isPending}
        onSubmit={(note) => act.mutate({ path: `/items/${lineId}/remove`, body: { note } }, { onSuccess: () => toast.success("Line removed") })}
      />
      <ApprovalDialog
        open={dlg === "approve"}
        onOpenChange={(o) => !o && close()}
        title="Customer approved the additional work"
        description={`${picked.length} line(s). Approved work is billed on the invoice.`}
        defaultName={w.customer?.contactPerson || w.customer?.name}
        loading={act.isPending}
        onSubmit={(v) => act.mutate({ path: "/additional/decide", body: { itemIds: picked, decision: "approve", approval: approvalBody(v) } }, { onSuccess: () => (setPicked([]), toast.success("Approval recorded")) })}
      />
      <ReasonDialog open={dlg === "decline"} onOpenChange={(o) => !o && close()} title={needsApproval ? "Customer declined the extra work" : "Don't bill these lines"} label="Reason (optional)" required={false} confirmLabel="Mark declined" loading={act.isPending} onSubmit={(reason) => act.mutate({ path: "/additional/decide", body: { itemIds: picked, decision: "reject", reason } }, { onSuccess: () => (setPicked([]), toast.success("Marked declined")) })} />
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
  const lines = w.items.filter((l) => l.approvalStatus !== "rejected" && !l.removed);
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

function AdditionalDialog({ open, onOpenChange, onSave, loading, needsApproval }: { open: boolean; onOpenChange: (o: boolean) => void; onSave: (b: unknown) => void; loading: boolean; needsApproval: boolean }) {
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
      title="Add work"
      description={needsApproval ? "Extra work found on site. It is billed once the customer approves it (Billing settings)." : "Extra work found on site. It is added to the bill straight away."}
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
            {needsApproval ? "Add for approval" : "Add to work order"}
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

/* ---------------- the work lines ---------------- */

function WorkLines({
  w,
  editable,
  picked,
  setPicked,
  onEdit,
  onRemove,
  onRestore,
}: {
  w: WorkOrder;
  editable: boolean;
  picked: string[];
  setPicked: (f: (p: string[]) => string[]) => void;
  onEdit: (id: string) => void;
  onRemove: (id: string) => void;
  onRestore: (id: string) => void;
}) {
  const { fmt } = useAuth();
  const gst = w.taxMode !== "none";
  const order = [...w.items.filter((l) => l.source !== "additional"), ...w.items.filter((l) => l.source === "additional")];
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[680px] text-sm">
        <thead className="bg-surface/70 text-left text-xs text-muted">
          <tr>
            <th className="px-3 py-2 font-medium">Service</th>
            <th className="px-3 py-2 text-right font-medium">Qty</th>
            <th className="px-3 py-2 text-right font-medium">Rate</th>
            {gst && <th className="px-3 py-2 text-right font-medium">GST</th>}
            <th className="px-3 py-2 text-right font-medium">Amount</th>
            {editable && <th className="w-20 px-3 py-2" aria-label="Actions" />}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {order.map((l) => {
            const off = l.removed || l.approvalStatus === "rejected";
            const qty = l.actualQuantity ?? l.quantity;
            const waiting = l.approvalStatus === "pending" && !l.removed;
            return (
              <tr key={l._id} className={cn(waiting && "bg-amber-50/60", off && "text-muted")}>
                <td className="px-3 py-2.5">
                  <div className="flex items-start gap-2.5">
                    {waiting && editable && (
                      <Checkbox checked={picked.includes(l._id!)} onCheckedChange={(v) => setPicked((p) => (v ? [...p, l._id!] : p.filter((x) => x !== l._id)))} aria-label={`Select ${l.name}`} className="mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className={cn("font-medium", off ? "line-through" : "text-ink")}>{l.name}</p>
                      {l.description && <p className="whitespace-pre-line text-xs text-muted">{l.description}</p>}
                      {l.hsnSac && <p className="text-[11px] text-muted">HSN/SAC {l.hsnSac}</p>}
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        {l.source === "additional" && <Badge tone="info">Added on site</Badge>}
                        {waiting && <Badge tone="warning">Not billed yet</Badge>}
                        {l.approvalStatus === "rejected" && <Badge tone="neutral">Not billed</Badge>}
                        {l.removed && <Badge tone="neutral">Removed{l.removedNote ? ` · ${l.removedNote}` : ""}</Badge>}
                        {l.approval && (
                          <span className="text-xs text-emerald-700">
                            Approved by {l.approval.approverName} via {approvalMethodLabel(l.approval.method)}, {fmt.dateTime(l.approval.at)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </td>
                <td className={cn("px-3 py-2.5 text-right tabular-nums", off && "line-through")}>
                  {qty} {l.unit}
                  {l.actualQuantity != null && l.actualQuantity !== l.quantity && <span className="block text-[11px] text-amber-700 no-underline">quoted {l.quantity}</span>}
                </td>
                <td className={cn("px-3 py-2.5 text-right tabular-nums", off && "line-through")}>{inr(l.rate)}</td>
                {gst && <td className={cn("px-3 py-2.5 text-right tabular-nums text-muted", off && "line-through")}>{pct(l.taxRateBp ?? 0)}</td>}
                <td className={cn("px-3 py-2.5 text-right tabular-nums", off && "line-through")}>{inr(l.taxable ?? 0)}</td>
                {editable && (
                  <td className="px-2 py-2 text-right">
                    {l.removed ? (
                      <Button size="sm" variant="ghost" onClick={() => onRestore(l._id!)} aria-label={`Put back ${l.name}`}>
                        <RotateCcw /> Put back
                      </Button>
                    ) : l.approvalStatus === "rejected" ? null : (
                      <span className="inline-flex gap-0.5">
                        <Button size="icon-sm" variant="ghost" onClick={() => onEdit(l._id!)} aria-label={`Edit ${l.name}`} title="Edit">
                          <Pencil />
                        </Button>
                        <Button size="icon-sm" variant="ghost" className="text-danger-600 hover:text-danger-700" onClick={() => onRemove(l._id!)} aria-label={`Remove ${l.name}`} title="Remove">
                          <Trash2 />
                        </Button>
                      </span>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Change one line: quantity, rate, GST, name, unit, HSN/SAC, description. Only what changed is sent. */
function LineDialog({ open, onOpenChange, line, onSave, loading }: { open: boolean; onOpenChange: (o: boolean) => void; line?: Line; onSave: (b: Record<string, unknown>) => void; loading: boolean }) {
  const meta = useBizMeta();
  const rates = meta.data?.tax.rates ?? [0, 500, 1200, 1800, 2800];
  const gst = meta.data?.tax.regime !== "none";
  const init = () => ({
    name: line?.name ?? "",
    quantity: String(line ? (line.actualQuantity ?? line.quantity) : ""),
    unit: line?.unit ?? "nos",
    rate: rupeesInput(line?.rate ?? 0),
    taxRateBp: line?.taxRateBp ?? 0,
    hsnSac: line?.hsnSac ?? "",
    description: line?.description ?? "",
    note: "",
  });
  const [v, setV] = useState(init);
  const [err, setErr] = useState<Record<string, string>>({});
  const [last, setLast] = useState(open);
  if (open !== last) {
    setLast(open);
    if (open) {
      setV(init());
      setErr({});
    }
  }
  if (!line) return null;
  const submit = () => {
    const e: Record<string, string> = {};
    const qty = Number(v.quantity);
    if (!(qty > 0)) e.quantity = "More than 0";
    const rate = toPaise(v.rate || "0");
    if (rate === null) e.rate = "Enter an amount";
    if (!v.name.trim()) e.name = "Required";
    setErr(e);
    if (Object.keys(e).length) return;
    const b: Record<string, unknown> = {};
    if (v.name.trim() !== line.name) b.name = v.name.trim();
    if (qty !== (line.actualQuantity ?? line.quantity)) b.quantity = qty;
    if (v.unit.trim() !== (line.unit ?? "nos")) b.unit = v.unit.trim();
    if (rate !== line.rate) b.rate = rate;
    if (v.taxRateBp !== (line.taxRateBp ?? 0)) b.taxRateBp = v.taxRateBp;
    if (v.hsnSac.trim() !== (line.hsnSac ?? "")) b.hsnSac = v.hsnSac.trim();
    if (v.description.trim() !== (line.description ?? "")) b.description = v.description.trim();
    if (!Object.keys(b).length) return onOpenChange(false);
    if (v.note.trim()) b.note = v.note.trim();
    onSave(b);
  };
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Edit ${line.name}`}
      description={line.source === "quotation" ? `Quoted: ${line.quantity} ${line.unit} × ${inr(line.rate)}. The quote stays as it was; the work order and its invoice use what you set here.` : "Change it to match the work actually done."}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button loading={loading} onClick={submit}>
            Save
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Service" htmlFor="ln-name" error={err.name} className="sm:col-span-2">
          <Input id="ln-name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
        </Field>
        <Field label="Quantity" htmlFor="ln-qty" error={err.quantity}>
          <div className="flex gap-2">
            <Input id="ln-qty" inputMode="decimal" value={v.quantity} onChange={(e) => setV({ ...v, quantity: e.target.value })} className="flex-1" />
            <Input aria-label="Unit" value={v.unit} onChange={(e) => setV({ ...v, unit: e.target.value })} className="w-24" />
          </div>
        </Field>
        <Field label="Rate" htmlFor="ln-rate" error={err.rate}>
          <MoneyInput id="ln-rate" value={v.rate} onChange={(x) => setV({ ...v, rate: x })} />
        </Field>
        {gst && (
          <Field label="GST" htmlFor="ln-gst">
            <Select id="ln-gst" value={String(v.taxRateBp)} onChange={(e) => setV({ ...v, taxRateBp: Number(e.target.value) })}>
              {[...new Set([...rates, line.taxRateBp ?? 0])].sort((a, b) => a - b).map((bp) => (
                <option key={bp} value={bp}>
                  {pct(bp)}
                </option>
              ))}
            </Select>
          </Field>
        )}
        <Field label="HSN/SAC" htmlFor="ln-hsn">
          <Input id="ln-hsn" value={v.hsnSac} onChange={(e) => setV({ ...v, hsnSac: e.target.value })} />
        </Field>
        <Field label="Description" htmlFor="ln-desc" className="sm:col-span-2">
          <Textarea id="ln-desc" rows={2} value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} />
        </Field>
        <Field label="Why? (optional)" htmlFor="ln-note" hint="Saved in the history with the change." className="sm:col-span-2">
          <Input id="ln-note" value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} placeholder="Customer asked for only one unit" />
        </Field>
      </div>
    </Dialog>
  );
}
