"use client";

import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { MessageCircle, Phone, Search, UserPlus } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApiMutation } from "@/lib/queries";
import type { Paged } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { Sheet } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Pagination } from "@/components/ui/table";
import { Segmented } from "@/components/ui/tabs";

type Status = "new" | "contacted" | "demo" | "won" | "lost";
interface Lead {
  _id: string;
  name: string;
  phone: string;
  company: string;
  city: string;
  teamSize: string;
  interest: string[];
  message: string;
  language: string;
  source: string;
  status: Status;
  notes: string;
  createdAt: string;
}

const STATUS_LABEL: Record<Status, string> = { new: "New", contacted: "Contacted", demo: "Demo given", won: "Customer", lost: "Not interested" };
const tone = (s: Status) => (s === "new" ? "warning" : s === "won" ? "success" : s === "lost" ? "neutral" : "info");
const LANG: Record<string, string> = { en: "English", hi: "Hindi", or: "Odia" };
const INTEREST: Record<string, string> = {
  live_tracking: "Live tracking",
  tasks: "Tasks",
  attendance: "Attendance",
  zones: "Zones",
  leaves: "Leaves",
  breaks: "Breaks",
  reports: "Reports",
  sops: "SOPs",
  alerts: "Alerts",
};

export default function LeadsInbox() {
  const { fmt } = useAuth();
  const [status, setStatus] = useState<Status | "">("new");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<Lead | null>(null);
  const params = { status, q: search || undefined, page, limit: 25 };
  const q = useQuery({
    queryKey: ["admin", "leads", params],
    queryFn: () => api.get<Paged<Lead> & { counts: Partial<Record<Status, number>> }>("/admin/leads", params),
    placeholderData: keepPreviousData,
  });
  const c = q.data?.counts ?? {};
  return (
    <>
      <PageHeader title="Website leads" description="People who asked for a quotation or a call back on the website. Call new leads first." />
      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
          <Segmented
            value={status}
            onChange={(v) => (setStatus(v as Status | ""), setPage(1))}
            options={[
              { value: "new", label: `New${c.new ? ` (${c.new})` : ""}` },
              { value: "contacted", label: "Contacted" },
              { value: "demo", label: "Demo given" },
              { value: "won", label: "Customer" },
              { value: "lost", label: "Not interested" },
              { value: "", label: "All" },
            ]}
          />
          <div className="relative ml-auto w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input className="pl-9" placeholder="Name, phone, company, city" value={search} onChange={(e) => (setSearch(e.target.value), setPage(1))} />
          </div>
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
          <EmptyState icon={<UserPlus />} title="No leads here yet" description="When someone fills the form on the website, they appear here." />
        ) : (
          <>
            <ul className="divide-y divide-line">
              {q.data.items.map((l) => (
                <li key={l._id} className="flex items-start gap-3 px-5 py-3 hover:bg-surface/60">
                  <button type="button" onClick={() => setOpen(l)} className="min-w-0 flex-1 text-left">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-ink">{l.name}</span>
                      {l.company && <span className="text-sm text-muted">· {l.company}</span>}
                      <Badge tone={tone(l.status)}>{STATUS_LABEL[l.status]}</Badge>
                    </span>
                    <span className="block text-sm text-muted">
                      {[l.city, l.teamSize && `${l.teamSize} staff`, LANG[l.language]].filter(Boolean).join(" · ")}
                    </span>
                    <span className="block text-xs text-muted">{fmt.ago(l.createdAt)}</span>
                  </button>
                  <Button asChild size="sm" variant="outline">
                    <a href={`tel:+91${l.phone}`}>
                      <Phone /> +91 {l.phone}
                    </a>
                  </Button>
                </li>
              ))}
            </ul>
            <Pagination page={q.data.page} limit={q.data.limit} total={q.data.total} onPage={setPage} />
          </>
        )}
      </Card>
      <LeadSheet lead={open} onClose={() => setOpen(null)} />
    </>
  );
}

function LeadSheet({ lead, onClose }: { lead: Lead | null; onClose: () => void }) {
  const { fmt } = useAuth();
  const [status, setStatus] = useState<Status>("new");
  const [notes, setNotes] = useState("");
  useEffect(() => {
    setStatus(lead?.status ?? "new");
    setNotes(lead?.notes ?? "");
  }, [lead]);
  const save = useApiMutation(() => api.patch(`/admin/leads/${lead!._id}`, { status, notes }), { success: "Saved", invalidate: [["admin", "leads"]], onSuccess: onClose });
  return (
    <Sheet
      open={!!lead}
      onOpenChange={(o) => !o && onClose()}
      title={lead?.name ?? ""}
      description={lead ? `${fmt.dateTime(lead.createdAt)} · from the ${lead.source}` : undefined}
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
      {lead && (
        <div className="space-y-4 p-5 text-sm">
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <a href={`tel:+91${lead.phone}`}>
                <Phone /> Call +91 {lead.phone}
              </a>
            </Button>
            <Button asChild variant="outline">
              <a href={`https://wa.me/91${lead.phone}`} target="_blank" rel="noreferrer">
                <MessageCircle /> WhatsApp
              </a>
            </Button>
          </div>
          <dl className="grid grid-cols-2 gap-3 rounded-lg border border-line p-3">
            <Info label="Company" value={lead.company} />
            <Info label="City" value={lead.city} />
            <Info label="Team size" value={lead.teamSize} />
            <Info label="Language" value={LANG[lead.language] ?? lead.language} />
          </dl>
          {lead.interest.length > 0 && (
            <div>
              <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted">Interested in</p>
              <div className="flex flex-wrap gap-1.5">
                {lead.interest.map((i) => (
                  <Badge key={i} tone="info">
                    {INTEREST[i] ?? i}
                  </Badge>
                ))}
              </div>
            </div>
          )}
          {lead.message && <p className="whitespace-pre-wrap rounded-lg bg-surface p-3 text-ink">{lead.message}</p>}
          <Field label="Status" htmlFor="lead-st">
            <Select id="lead-st" value={status} onChange={(e) => setStatus(e.target.value as Status)}>
              {(Object.keys(STATUS_LABEL) as Status[]).map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Your notes" htmlFor="lead-notes" hint="Only you see these. E.g. what you quoted, when to call back.">
            <Textarea id="lead-notes" rows={5} maxLength={4000} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </div>
      )}
    </Sheet>
  );
}

function Info({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="text-ink">{value || "—"}</dd>
    </div>
  );
}
