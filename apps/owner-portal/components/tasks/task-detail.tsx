"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { AlarmClock, Ban, Camera, Check, ChevronLeft, ChevronRight, Eye, ExternalLink, MapPin, Pencil, RotateCcw, Trash2, Undo2 } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApiMutation } from "@/lib/queries";
import { taskPriority, taskStatus } from "@/lib/labels";
import type { Task, TaskPhoto } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, Sheet } from "@/components/ui/dialog";
import { Field, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { answerText, FileChip } from "./task-fields";

export function useTask(id: string | null) {
  return useQuery({ queryKey: ["tasks", "detail", id], queryFn: () => api.get<{ task: Task }>(`/tasks/${id}`), enabled: !!id, select: (d) => d.task });
}

/** Deadline text with how long is left / how late it is. */
export function DeadlineText({ deadline, done, className }: { deadline: string | null; done?: boolean; className?: string }) {
  const { fmt } = useAuth();
  if (!deadline) return <span className={cn("text-muted", className)}>No deadline</span>;
  const mins = Math.round((new Date(deadline).getTime() - Date.now()) / 60_000);
  const left = Math.abs(mins) < 60 ? `${Math.abs(mins)} min` : Math.abs(mins) < 48 * 60 ? `${Math.round(Math.abs(mins) / 60)} h` : `${Math.round(Math.abs(mins) / 1440)} days`;
  return (
    <span className={className}>
      {fmt.shortDateTime(deadline)}
      {!done && <span className={cn("ml-1.5 text-xs", mins < 0 ? "font-medium text-danger-600" : mins < 180 ? "text-amber-700" : "text-muted")}>{mins < 0 ? `${left} late` : `in ${left}`}</span>}
    </span>
  );
}

export function TaskDetailSheet({ id, onClose, onEdit }: { id: string | null; onClose: () => void; onEdit: (t: Task) => void }) {
  const { fmt, isRole } = useAuth();
  const q = useTask(id);
  const t = q.data;
  const [review, setReview] = useState<"approved" | "rework" | null>(null);
  const [note, setNote] = useState("");
  const [cancelOpen, setCancelOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [viewer, setViewer] = useState<{ photos: TaskPhoto[]; i: number } | null>(null);
  const inv = [["tasks"]];

  const decide = useApiMutation((v: { decision: "approved" | "rework"; note: string }) => api.post(`/tasks/${id}/review`, v), {
    success: (_d, v) => (v.decision === "approved" ? "Task approved. The employee was told." : "Sent back to the employee with your note."),
    invalidate: inv,
    onSuccess: () => {
      setReview(null);
      setNote("");
    },
  });
  const cancel = useApiMutation(() => api.post(`/tasks/${id}/cancel`, { reason }), { success: "Task cancelled.", invalidate: inv, onSuccess: () => (setCancelOpen(false), setReason("")) });
  const reopen = useApiMutation(() => api.post(`/tasks/${id}/reopen`), { success: "Task reopened.", invalidate: inv });
  const del = useApiMutation(() => api.delete(`/tasks/${id}`), { success: "Task deleted.", invalidate: inv, onSuccess: () => (setDeleteOpen(false), onClose()) });

  const canDelete = isRole("company_owner", "company_admin") && t && (t.status === "cancelled" || t.submissions.length === 0);
  const footer = t && (
    <>
      {canDelete && (
        <Button variant="ghost" className="mr-auto text-danger-600" onClick={() => setDeleteOpen(true)}>
          <Trash2 /> Delete
        </Button>
      )}
      {(t.status === "open" || t.status === "rework") && (
        <>
          <Button variant="danger-outline" onClick={() => setCancelOpen(true)}>
            <Ban /> Cancel task
          </Button>
          <Button variant="outline" onClick={() => onEdit(t)}>
            <Pencil /> Edit
          </Button>
        </>
      )}
      {t.status === "submitted" && (
        <>
          <Button variant="outline" onClick={() => setReview("rework")}>
            <Undo2 /> Send back
          </Button>
          <Button onClick={() => setReview("approved")}>
            <Check /> Approve
          </Button>
        </>
      )}
      {(t.status === "approved" || t.status === "cancelled") && (
        <Button variant="outline" onClick={() => reopen.mutate(undefined as never)} loading={reopen.isPending}>
          <RotateCcw /> Reopen
        </Button>
      )}
    </>
  );

  const subs = t ? [...t.submissions].reverse() : [];
  return (
    <>
      <Sheet
        open={!!id}
        onOpenChange={(o) => !o && onClose()}
        className="max-w-2xl"
        title={t ? <span className="flex flex-wrap items-center gap-2">{t.ref} · {t.title}</span> : "Task"}
        description={t ? `Assigned by ${t.createdBy?.name ?? "—"} on ${fmt.shortDateTime(t.createdAt)}` : undefined}
        footer={footer}
      >
        {q.isError ? (
          <ErrorState error={q.error} onRetry={() => q.refetch()} className="m-5" />
        ) : !t ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-16" />
            <Skeleton className="h-32" />
            <Skeleton className="h-48" />
          </div>
        ) : (
          <div className="space-y-6 p-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge map={taskStatus} value={t.status} dot />
              {t.priority !== "normal" && <StatusBadge map={taskPriority} value={t.priority} />}
              {t.overdue && (
                <Badge tone="danger">
                  <AlarmClock className="size-3" /> Overdue
                </Badge>
              )}
              {t.status === "open" && (t.seenAt ? <Badge tone="neutral"><Eye className="size-3" /> Seen {fmt.ago(t.seenAt)}</Badge> : <Badge tone="neutral">Not opened yet</Badge>)}
            </div>

            <dl className="grid gap-x-6 gap-y-3 rounded-xl border border-line p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted">Assigned to</dt>
                <dd className="mt-1 flex items-center gap-2">
                  <Avatar name={t.assigneeId.name} src={t.assigneeId.photoUrl} size={28} />
                  <Link href={`/employees/${t.assigneeId._id}`} className="font-medium text-ink hover:underline">
                    {t.assigneeId.name}
                  </Link>
                  <span className="text-xs text-muted">{t.assigneeId.code}</span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Deadline</dt>
                <dd className="mt-1 font-medium text-ink">
                  <DeadlineText deadline={t.deadline} done={t.status === "approved" || t.status === "cancelled" || t.status === "submitted"} />
                </dd>
              </div>
              {t.submittedAt && (
                <div>
                  <dt className="text-xs text-muted">Last submitted</dt>
                  <dd className="mt-1 text-ink">{fmt.shortDateTime(t.submittedAt)}</dd>
                </div>
              )}
              {t.completedAt && t.status === "approved" && (
                <div>
                  <dt className="text-xs text-muted">Completed</dt>
                  <dd className="mt-1 text-ink">{fmt.shortDateTime(t.completedAt)}</dd>
                </div>
              )}
              {t.status === "cancelled" && (
                <div className="sm:col-span-2">
                  <dt className="text-xs text-muted">Cancelled {fmt.shortDateTime(t.cancelledAt)}</dt>
                  <dd className="mt-1 text-ink">{t.cancelReason || "No reason given."}</dd>
                </div>
              )}
            </dl>

            {t.description && (
              <section>
                <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">Description</h3>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">{t.description}</p>
              </section>
            )}
            {t.keyPoints.length > 0 && (
              <section>
                <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">Key points</h3>
                <ul className="space-y-1.5 text-sm text-ink">
                  {t.keyPoints.map((p, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-500" />
                      {p}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {t.details.length > 0 && (
              <section>
                <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">Details</h3>
                <dl className="grid gap-2 text-sm sm:grid-cols-2">
                  {t.details.map((a) => (
                    <div key={a.key}>
                      <dt className="text-xs text-muted">{a.label}</dt>
                      <dd className="whitespace-pre-wrap text-ink">{answerText(a)}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
            {t.attachments.length > 0 && (
              <section>
                <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">Files</h3>
                <div className="flex flex-wrap gap-2">
                  {t.attachments.map((f) => (
                    <FileChip key={f.url} file={f} />
                  ))}
                </div>
              </section>
            )}

            <section>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Proof {subs.length > 1 && `(${subs.length} submissions)`}</h3>
              {!subs.length ? (
                <p className="flex items-center gap-2 rounded-xl border border-dashed border-line px-4 py-6 text-sm text-muted">
                  <Camera className="size-4" /> Nothing submitted yet. The employee needs {t.proof.photosMin === t.proof.photosMax ? t.proof.photosMax : `${t.proof.photosMin}–${t.proof.photosMax}`} camera photo
                  {t.proof.photosMax === 1 ? "" : "s"}.
                </p>
              ) : (
                <div className="space-y-4">
                  {subs.map((s, idx) => (
                    <div key={s._id} className={cn("rounded-xl border p-4", idx === 0 ? "border-brand-100 bg-brand-50/30" : "border-line opacity-90")}>
                      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
                        <span className="font-medium text-ink">{fmt.shortDateTime(s.at)}</span>
                        {s.late && <Badge tone="danger">After deadline</Badge>}
                        {s.decision === "approved" && <Badge tone="success">Approved</Badge>}
                        {s.decision === "rework" && <Badge tone="warning">Sent back</Badge>}
                        {!s.decision && <Badge tone="accent">Waiting your review</Badge>}
                      </div>
                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                        {s.photos.map((p, i) => (
                          <button
                            key={p.url}
                            type="button"
                            onClick={() => setViewer({ photos: s.photos, i })}
                            className="group relative aspect-square overflow-hidden rounded-lg border border-line bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                            aria-label={`Open photo ${i + 1}`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={p.url} alt="" className="size-full object-cover transition-transform group-hover:scale-105" />
                            {p.source === "camera" && (
                              <span className="absolute bottom-1 left-1 inline-flex items-center gap-0.5 rounded bg-ink/70 px-1 py-0.5 text-[10px] text-white">
                                <Camera className="size-2.5" /> {fmt.time(p.capturedAt)}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                      {s.address && (
                        <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
                          <MapPin className="size-3.5" /> {s.address}
                        </p>
                      )}
                      {s.note && <p className="mt-3 whitespace-pre-wrap rounded-lg bg-white px-3 py-2 text-sm text-ink ring-1 ring-line">{s.note}</p>}
                      {s.answers.length > 0 && (
                        <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                          {s.answers.map((a) => (
                            <div key={a.key}>
                              <dt className="text-xs text-muted">{a.label}</dt>
                              <dd className="text-ink">{answerText(a)}</dd>
                            </div>
                          ))}
                        </dl>
                      )}
                      {s.decision && (s.reviewNote || s.decidedBy) && (
                        <p className={cn("mt-3 rounded-lg px-3 py-2 text-sm", s.decision === "rework" ? "bg-amber-50 text-amber-900" : "bg-emerald-50 text-emerald-900")}>
                          <span className="font-medium">{s.decidedBy?.name ?? "Reviewer"}</span>
                          {s.decidedAt ? ` · ${fmt.shortDateTime(s.decidedAt)}` : ""}
                          {s.reviewNote ? `: ${s.reviewNote}` : ""}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </Sheet>

      <Dialog
        open={!!review}
        onOpenChange={(o) => !o && setReview(null)}
        size="sm"
        title={review === "approved" ? "Approve this task?" : "Send it back?"}
        description={review === "approved" ? "The task is marked completed and the employee is told." : "The employee is asked to redo it and submit new proof."}
        footer={
          <>
            <Button variant="outline" onClick={() => setReview(null)}>
              Cancel
            </Button>
            <Button
              variant={review === "approved" ? "primary" : "accent"}
              loading={decide.isPending}
              disabled={review === "rework" && note.trim().length < 3}
              onClick={() => decide.mutate({ decision: review!, note: note.trim() })}
            >
              {review === "approved" ? "Approve" : "Send back"}
            </Button>
          </>
        }
      >
        <Field label={review === "approved" ? "Note to the employee (optional)" : "What should be fixed?"} htmlFor="rv-note" required={review === "rework"}>
          <Textarea id="rv-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} autoFocus placeholder={review === "rework" ? "e.g. The price tags are not readable; take the photo closer." : "e.g. Good work."} />
        </Field>
      </Dialog>

      <ConfirmDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title="Cancel this task?"
        description="The employee is told they no longer need to do it. You can reopen it later."
        confirmLabel="Cancel task"
        onConfirm={() => cancel.mutate(undefined as never)}
        loading={cancel.isPending}
      >
        <Field label="Reason (optional)" htmlFor="c-reason">
          <Textarea id="c-reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
        </Field>
      </ConfirmDialog>
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete this task?"
        description="It is removed for good, with its files list. This cannot be undone."
        confirmLabel="Delete"
        onConfirm={() => del.mutate(undefined as never)}
        loading={del.isPending}
      />

      <Dialog open={!!viewer} onOpenChange={(o) => !o && setViewer(null)} size="xl" title={viewer ? `Photo ${viewer.i + 1} of ${viewer.photos.length}` : "Photo"}>
        {viewer && <PhotoViewer photos={viewer.photos} i={viewer.i} onMove={(i) => setViewer({ ...viewer, i })} />}
      </Dialog>
    </>
  );
}

function PhotoViewer({ photos, i, onMove }: { photos: TaskPhoto[]; i: number; onMove: (i: number) => void }) {
  const { fmt } = useAuth();
  const p = photos[i];
  return (
    <div className="space-y-3">
      <div className="relative flex items-center justify-center rounded-xl bg-ink/90">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.url} alt={`Proof photo ${i + 1}`} className="max-h-[65dvh] w-auto rounded-xl object-contain" />
        {i > 0 && (
          <button type="button" onClick={() => onMove(i - 1)} className="absolute left-2 rounded-full bg-white/90 p-2 shadow hover:bg-white" aria-label="Previous photo">
            <ChevronLeft className="size-5" />
          </button>
        )}
        {i < photos.length - 1 && (
          <button type="button" onClick={() => onMove(i + 1)} className="absolute right-2 rounded-full bg-white/90 p-2 shadow hover:bg-white" aria-label="Next photo">
            <ChevronRight className="size-5" />
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
        <span className="inline-flex items-center gap-1.5">
          <Camera className="size-4" /> {p.source === "camera" ? "Taken with the camera" : "Photo"} · {fmt.dateTime(p.capturedAt)}
        </span>
        {p.lat != null && p.lng != null && (
          <a className="inline-flex items-center gap-1.5 text-brand-600 hover:underline" href={`https://www.google.com/maps?q=${p.lat},${p.lng}`} target="_blank" rel="noreferrer">
            <MapPin className="size-4" /> Where it was taken {p.accuracy ? `(±${Math.round(p.accuracy)} m)` : ""} <ExternalLink className="size-3" />
          </a>
        )}
        <a className="ml-auto inline-flex items-center gap-1 text-brand-600 hover:underline" href={p.url} target="_blank" rel="noreferrer">
          Full size <ExternalLink className="size-3" />
        </a>
      </div>
    </div>
  );
}
