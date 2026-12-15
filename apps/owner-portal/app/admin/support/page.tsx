"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { LifeBuoy } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApiMutation } from "@/lib/queries";
import { refName, type Paged, type SupportRequest } from "@/lib/types";
import { titleCase } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { Sheet } from "@/components/ui/dialog";
import { Field, Select, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Pagination } from "@/components/ui/table";
import { Segmented } from "@/components/ui/tabs";

type Status = SupportRequest["status"];
const tone = (s: Status) => (s === "resolved" ? "success" : s === "open" ? "warning" : "info");

export default function SupportInbox() {
  const { fmt } = useAuth();
  const [status, setStatus] = useState<Status | "">("open");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<SupportRequest | null>(null);
  const params = { status, page, limit: 25 };
  const q = useQuery({ queryKey: ["admin", "support", params], queryFn: () => api.get<Paged<SupportRequest>>("/admin/support", params), placeholderData: keepPreviousData });
  return (
    <>
      <PageHeader title="Support inbox" description="Messages sent from Settings → Support in the owner portal." />
      <Card>
        <div className="border-b border-line p-4">
          <Segmented
            value={status}
            onChange={(v) => (setStatus(v), setPage(1))}
            options={[
              { value: "open", label: "Open" },
              { value: "in_progress", label: "In progress" },
              { value: "resolved", label: "Resolved" },
              { value: "", label: "All" },
            ]}
          />
        </div>
        {q.isError ? (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        ) : q.isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16" />
            ))}
          </div>
        ) : !q.data?.items.length ? (
          <EmptyState icon={<LifeBuoy />} title="Inbox is empty" />
        ) : (
          <>
            <ul className="divide-y divide-line">
              {q.data.items.map((s) => (
                <li key={s._id}>
                  <button type="button" onClick={() => setOpen(s)} className="flex w-full items-start gap-3 px-5 py-3 text-left hover:bg-surface/60">
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-ink">{s.subject}</span>
                        <Badge tone={tone(s.status)}>{titleCase(s.status)}</Badge>
                      </span>
                      <span className="block truncate text-sm text-muted">{s.message}</span>
                      <span className="block text-xs text-muted">
                        {refName(s.companyId)} · {refName(s.userId)} · {fmt.ago(s.createdAt)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <Pagination page={q.data.page} limit={q.data.limit} total={q.data.total} onPage={setPage} />
          </>
        )}
      </Card>
      <SupportSheet req={open} onClose={() => setOpen(null)} />
    </>
  );
}

function SupportSheet({ req, onClose }: { req: SupportRequest | null; onClose: () => void }) {
  const { fmt } = useAuth();
  const [status, setStatus] = useState<Status>("open");
  const [reply, setReply] = useState("");
  useEffect(() => {
    setStatus(req?.status ?? "open");
    setReply(req?.reply ?? "");
  }, [req]);
  const save = useApiMutation(() => api.patch(`/admin/support/${req!._id}`, { status, reply }), { success: "Saved", invalidate: [["admin", "support"]], onSuccess: onClose });
  const co = req && typeof req.companyId === "object" ? req.companyId : null;
  const user = req && typeof req.userId === "object" ? req.userId : null;
  return (
    <Sheet
      open={!!req}
      onOpenChange={(o) => !o && onClose()}
      title={req?.subject ?? ""}
      description={req ? fmt.dateTime(req.createdAt) : undefined}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => save.mutate(undefined)} loading={save.isPending}>
            Save
          </Button>
        </>
      }
    >
      {req && (
        <div className="space-y-4 p-5 text-sm">
          <div className="rounded-lg border border-line p-3">
            <p className="font-medium text-ink">
              {co ? (
                <Link href={`/admin/companies/${co._id}`} className="text-brand-600 hover:underline">
                  {co.name}
                </Link>
              ) : (
                "—"
              )}{" "}
              {co && <span className="font-mono text-xs text-muted">{co.code}</span>}
            </p>
            <p className="text-muted">
              {user?.name} {user?.email ? `· ${user.email}` : ""}
            </p>
          </div>
          <p className="whitespace-pre-wrap rounded-lg bg-surface p-3 text-ink">{req.message}</p>
          <Field label="Status" htmlFor="sup-st">
            <Select id="sup-st" value={status} onChange={(e) => setStatus(e.target.value as Status)}>
              <option value="open">Open</option>
              <option value="in_progress">In progress</option>
              <option value="resolved">Resolved</option>
            </Select>
          </Field>
          <Field label="Reply" htmlFor="sup-reply" hint="Shown to the customer under Settings → Support.">
            <Textarea id="sup-reply" rows={5} maxLength={4000} value={reply} onChange={(e) => setReply(e.target.value)} />
          </Field>
        </div>
      )}
    </Sheet>
  );
}
