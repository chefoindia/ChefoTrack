"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, ArrowLeft, CheckCircle2, Clock, FileText, Paperclip, Pencil, Send, Trash2, Upload, Users, X } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { sopStatus } from "@/lib/labels";
import { useApiMutation, useSettings } from "@/lib/queries";
import type { Sop, SopDetailResponse } from "@/lib/types";
import { RequirePerm } from "@/components/shell/guard";
import { SopEditor } from "@/components/sops/sop-editor";
import { AckProgress } from "@/components/sops/ack-progress";
import { Avatar } from "@/components/ui/avatar";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";
import { toast } from "@/components/ui/toast";

export default function SopDetailPage() {
  return (
    <RequirePerm roles={["company_owner", "company_admin", "supervisor"]} what="SOPs">
      <Detail />
    </RequirePerm>
  );
}

const MAX_UPLOAD = 10 * 1024 * 1024;
const ACCEPT = ".pdf,.jpg,.jpeg,.png,.docx,application/pdf,image/jpeg,image/png,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

type Pending = { kind: "publish" | "archive" | "delete" } | { kind: "remove"; index: number; name: string };

function Detail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const { fmt, isRole } = useAuth();
  const canWrite = isRole("company_owner", "company_admin");
  const settings = useSettings();
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState<Pending | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const q = useQuery({ queryKey: ["sops", "detail", id], queryFn: () => api.get<SopDetailResponse>(`/sops/${id}`) });
  const refresh = () => qc.invalidateQueries({ queryKey: ["sops"] });

  const action = useApiMutation(
    async (p: Pending) => {
      if (p.kind === "delete") return api.delete(`/sops/${id}`);
      if (p.kind === "remove") return api.delete(`/sops/${id}/attachments/${p.index}`);
      return api.post<{ sop: Sop }>(`/sops/${id}/${p.kind}`);
    },
    {
      success: (_d, p) =>
        p.kind === "publish" ? "SOP published — employees were notified" : p.kind === "archive" ? "SOP archived" : p.kind === "delete" ? "Draft deleted" : "Attachment removed",
      onSuccess: (_d, p) => {
        setConfirm(null);
        if (p.kind === "delete") {
          qc.removeQueries({ queryKey: ["sops", "detail", id] });
          qc.invalidateQueries({ queryKey: ["sops", "list"] });
          router.replace("/sops");
        } else refresh();
      },
      onError: (e) => {
        if (e instanceof ApiError && e.code === "SOP_NOT_DRAFT") {
          toast.error("Only drafts can be deleted", "Archive this SOP instead — that hides it from employees.");
          setConfirm(null);
          return true;
        }
      },
    },
  );

  const upload = useApiMutation((f: File) => api.upload<{ sop: Sop }>(`/sops/${id}/attachments`, "file", f), {
    success: "Attachment added",
    onSuccess: refresh,
    onError: (e) => {
      if (e instanceof ApiError && (e.code === "UPLOADS_DISABLED" || e.status === 503)) {
        toast.error("File uploads aren't set up yet", "This server has no file storage configured. Ask ChefoTech support to turn uploads on.");
        return true;
      }
    },
  });

  const onFile = (f: File | undefined) => {
    if (fileRef.current) fileRef.current.value = "";
    if (!f) return;
    if (f.size > MAX_UPLOAD) {
      toast.error("That file is too large", "Attachments can be up to 10 MB.");
      return;
    }
    if (!/\.(pdf|jpe?g|png|docx)$/i.test(f.name)) {
      toast.error("That file type isn't allowed", "Attach a PDF, JPG, PNG or Word (.docx) file.");
      return;
    }
    upload.mutate(f);
  };

  if (q.isError) {
    return (
      <>
        <BackLink />
        <Card>
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        </Card>
      </>
    );
  }
  if (!q.data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-24" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  const { sop, acknowledged, pending } = q.data;
  const deptNames = new Map((settings.data?.departments ?? []).map((d) => [d._id, d.name]));
  const audienceText = sop.audience.all
    ? "All employees"
    : sop.audience.departmentIds.length
      ? sop.audience.departmentIds.map((d) => deptNames.get(d) ?? "Unknown department").join(", ")
      : "No one yet";

  if (editing) {
    return (
      <div className="mx-auto max-w-4xl">
        <button type="button" onClick={() => setEditing(false)} className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
          <ArrowLeft className="size-4" /> Back to the SOP
        </button>
        <h1 className="mb-6 text-xl font-semibold tracking-tight text-ink sm:text-2xl">Edit SOP</h1>
        <SopEditor
          sop={sop}
          onCancel={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            refresh();
            window.scrollTo({ top: 0 });
          }}
        />
      </div>
    );
  }

  const total = acknowledged.length + pending.length;
  const confirmCopy =
    confirm?.kind === "publish"
      ? {
          title: sop.status === "archived" ? "Publish this SOP again?" : "Publish this SOP?",
          description: `It goes to ${sop.audience.all ? "every employee" : audienceText} in the app, with a notification.${sop.requireAck ? " They will be asked to acknowledge it." : ""}`,
          label: "Publish",
          tone: "primary" as const,
        }
      : confirm?.kind === "archive"
        ? {
            title: "Archive this SOP?",
            description: "Employees will no longer see it in the app. Acknowledgements are kept, and you can publish it again later.",
            label: "Archive",
            tone: "danger" as const,
          }
        : confirm?.kind === "delete"
          ? { title: "Delete this draft?", description: `"${sop.title}" will be deleted. This cannot be undone.`, label: "Delete draft", tone: "danger" as const }
          : confirm?.kind === "remove"
            ? { title: "Remove this attachment?", description: `"${confirm.name}" will be removed from the SOP.`, label: "Remove", tone: "danger" as const }
            : null;

  return (
    <>
      <BackLink />
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <StatusBadge map={sopStatus} value={sop.status} dot />
            <Badge tone="brand">{sop.category || "General"}</Badge>
            <Badge>v{sop.version}</Badge>
            {sop.requireAck && <Badge tone="info">Acknowledgement required</Badge>}
          </div>
          <h1 className="break-words text-xl font-semibold tracking-tight text-ink sm:text-2xl">{sop.title}</h1>
          {sop.status === "archived" && (
            <p className="mt-2 text-sm text-amber-800">Archived — hidden from employees.{canWrite ? " Publish it again to make changes." : ""}</p>
          )}
          <p className="mt-1 text-sm text-muted">
            {sop.publishedAt ? `Published ${fmt.dateTime(sop.publishedAt)}` : "Not published yet"} · Updated {fmt.ago(sop.updatedAt)}
          </p>
        </div>
        {canWrite && (
          <div className="flex flex-wrap gap-2">
            {sop.status !== "archived" && (
              <Button
                variant="outline"
                onClick={() => {
                  setEditing(true);
                  window.scrollTo({ top: 0 });
                }}
              >
                <Pencil /> Edit
              </Button>
            )}
            {sop.status !== "published" && (
              <Button onClick={() => setConfirm({ kind: "publish" })}>
                <Send /> Publish
              </Button>
            )}
            {sop.status === "published" && (
              <Button variant="outline" onClick={() => setConfirm({ kind: "archive" })}>
                <Archive /> Archive
              </Button>
            )}
            {sop.status === "draft" && (
              <Button variant="danger-outline" onClick={() => setConfirm({ kind: "delete" })}>
                <Trash2 /> Delete
              </Button>
            )}
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardBody>
              <div className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-ink">{sop.body}</div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Attachments"
              description="PDF, JPG, PNG or Word (.docx), up to 10 MB each."
              actions={
                canWrite && (
                  <>
                    <input ref={fileRef} type="file" accept={ACCEPT} className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => onFile(e.target.files?.[0])} />
                    <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()} loading={upload.isPending}>
                      <Upload /> Upload file
                    </Button>
                  </>
                )
              }
            />
            {sop.attachments.length === 0 ? (
              <p className="flex items-center gap-2 px-5 py-6 text-sm text-muted">
                <Paperclip className="size-4" /> No attachments.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {sop.attachments.map((a, i) => (
                  <li key={`${a.url}-${i}`} className="flex items-center gap-3 px-5 py-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                      <FileText className="size-4" />
                    </span>
                    <a href={a.url} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate text-sm font-medium text-brand-700 hover:underline">
                      {a.name || `Attachment ${i + 1}`}
                    </a>
                    {canWrite && (
                      <Button variant="ghost" size="icon-sm" aria-label={`Remove ${a.name}`} onClick={() => setConfirm({ kind: "remove", index: i, name: a.name || `Attachment ${i + 1}` })}>
                        <X />
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardBody className="space-y-3 text-sm">
              <p className="flex items-start gap-2">
                <Users className="mt-0.5 size-4 shrink-0 text-muted" />
                <span className="min-w-0">
                  <span className="block text-xs text-muted">Addressed to</span>
                  <span className="break-words text-ink">{audienceText}</span>
                </span>
              </p>
              {sop.requireAck && sop.status !== "draft" && (
                <div>
                  <p className="mb-1.5 text-xs text-muted">Acknowledged (version {sop.version})</p>
                  <AckProgress sop={{ requireAck: true, ackCount: acknowledged.length, audienceCount: total }} />
                </div>
              )}
              {!sop.requireAck && <p className="text-xs text-muted">This SOP does not ask employees to acknowledge it.</p>}
            </CardBody>
          </Card>

          <PeopleCard
            title="Acknowledged"
            icon={<CheckCircle2 className="size-4 text-emerald-600" />}
            empty={sop.status === "draft" ? "Publish the SOP to start collecting acknowledgements." : "No one has acknowledged this version yet."}
            rows={acknowledged.map((a) => ({ _id: a.employee._id, name: a.employee.name, code: a.employee.code, right: fmt.shortDateTime(a.at) }))}
          />
          <PeopleCard
            title="Pending"
            icon={<Clock className="size-4 text-amber-600" />}
            empty={
              sop.status === "draft"
                ? "Nobody yet — this is a draft."
                : total === 0
                  ? "No employees are in this SOP's audience yet."
                  : "Everyone has acknowledged it."
            }
            rows={pending.map((p) => ({ _id: p._id, name: p.name, code: p.code }))}
          />
        </div>
      </div>

      <ConfirmDialog
        open={!!confirm}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={confirmCopy?.title}
        description={confirmCopy?.description}
        confirmLabel={confirmCopy?.label}
        tone={confirmCopy?.tone}
        loading={action.isPending}
        onConfirm={() => {
          if (confirm) action.mutate(confirm);
        }}
      />
    </>
  );
}

function BackLink() {
  return (
    <Link href="/sops" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
      <ArrowLeft className="size-4" /> SOPs
    </Link>
  );
}

function PeopleCard({
  title,
  icon,
  rows,
  empty,
}: {
  title: string;
  icon: React.ReactNode;
  rows: { _id: string; name: string; code?: string; right?: string }[];
  empty: string;
}) {
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, 12);
  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            {icon} {title} <span className="rounded-full bg-slate-100 px-1.5 text-xs font-medium text-slate-700">{rows.length}</span>
          </span>
        }
      />
      {rows.length === 0 ? (
        <p className="px-5 py-5 text-sm text-muted">{empty}</p>
      ) : (
        <>
          <ul className="divide-y divide-line">
            {shown.map((r) => (
              <li key={r._id} className="flex items-center gap-3 px-5 py-2.5">
                <Avatar name={r.name} size={28} />
                <span className="min-w-0 flex-1">
                  <Link href={`/employees/${r._id}`} className="block truncate text-sm font-medium text-ink hover:text-brand-700">
                    {r.name}
                  </Link>
                  {r.code && <span className="block font-mono text-xs text-muted">{r.code}</span>}
                </span>
                {r.right && <span className="shrink-0 text-xs text-muted">{r.right}</span>}
              </li>
            ))}
          </ul>
          {rows.length > 12 && (
            <div className="border-t border-line p-2">
              <Button variant="ghost" size="sm" className="w-full" onClick={() => setAll((a) => !a)}>
                {all ? "Show fewer" : `Show all ${rows.length}`}
              </Button>
            </div>
          )}
        </>
      )}
    </Card>
  );
}

