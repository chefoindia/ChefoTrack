"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Download, FileText, Mail, Phone, XCircle } from "lucide-react";
import { DateTime } from "luxon";
import { api, ApiError, errorMessage, fetchBlobUrl } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

/* The page a customer opens from the quotation link. No sign-in: the long random token in the
   address is the only key, and it shows this one quotation and nothing else. */

interface Row {
  label: string;
  value: string;
  strong?: boolean;
}
interface PublicQuote {
  company: { name: string; phone?: string; email?: string; logoUrl?: string | null };
  quotation: {
    number: string;
    status: string;
    date: string;
    validUntil: string;
    title?: string;
    customerName?: string;
    items: { name: string; description?: string; quantity: string | number; unit: string; rate: string; total: string }[];
    totals: Row[];
    advance: Row[] | null;
    terms?: string;
    paymentTerms?: string;
    approval: { at: string; approverName: string } | null;
    canRespond: boolean;
  };
  newer: { number: string; url: string } | null;
}

const STATUS: Record<string, { label: string; cls: string }> = {
  sent: { label: "Awaiting your approval", cls: "bg-sky-50 text-sky-700" },
  viewed: { label: "Awaiting your approval", cls: "bg-sky-50 text-sky-700" },
  approved: { label: "Approved", cls: "bg-emerald-50 text-emerald-700" },
  rejected: { label: "Declined", cls: "bg-danger-50 text-danger-600" },
  expired: { label: "Expired", cls: "bg-amber-50 text-amber-800" },
  revised: { label: "Replaced by a newer version", cls: "bg-slate-100 text-slate-700" },
  cancelled: { label: "Withdrawn", cls: "bg-slate-100 text-slate-700" },
  converted: { label: "Approved · work order raised", cls: "bg-emerald-50 text-emerald-700" },
};
/** The API formats money for PDFs ("Rs."); the web page can show the rupee sign. */
const rs = (v: string) => v.replace(/Rs\.\s?/g, "₹");
const day = (d?: string) => (d ? DateTime.fromISO(d).toFormat("d LLL yyyy") : "");

export default function PublicQuotationPage() {
  const { token } = useParams<{ token: string }>();
  const q = useQuery({ queryKey: ["public-quote", token], queryFn: () => api.get<PublicQuote>(`/public/quotations/${token}`), retry: false });
  const [respond, setRespond] = useState<"approve" | "reject" | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);

  if (q.isError) {
    const gone = q.error instanceof ApiError && q.error.status === 404;
    return (
      <Shell>
        <div className="py-20 text-center">
          <FileText className="mx-auto size-10 text-muted" />
          <h1 className="mt-4 text-lg font-semibold text-ink">{gone ? "This link does not open a quotation" : "Could not load the quotation"}</h1>
          <p className="mt-1 text-sm text-muted">{gone ? "It may have been mistyped or withdrawn. Please ask the sender for a new link." : errorMessage(q.error)}</p>
        </div>
      </Shell>
    );
  }
  if (!q.data) {
    return (
      <Shell>
        <Skeleton className="h-[70vh]" />
      </Shell>
    );
  }
  const { company, quotation: x, newer } = q.data;
  const st = STATUS[x.status] ?? { label: x.status, cls: "bg-slate-100 text-slate-700" };
  const pdf = async () => {
    setPdfBusy(true);
    const w = window.open("", "_blank");
    try {
      const url = await fetchBlobUrl(`/public/quotations/${token}/pdf`);
      if (w) w.location.href = url;
      else window.location.href = url;
    } catch (e) {
      w?.close();
      toast.error(errorMessage(e));
    } finally {
      setPdfBusy(false);
    }
  };

  return (
    <Shell company={company}>
      {newer && (
        <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          This quotation was replaced by {newer.number}.{" "}
          <a href={newer.url} className="font-semibold underline">
            Open the latest version
          </a>
        </div>
      )}
      <div className="rounded-2xl border border-line bg-white shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line p-5 sm:p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Quotation</p>
            <h1 className="mt-1 text-xl font-semibold text-ink">{x.number}</h1>
            {x.title && <p className="mt-1 text-sm text-ink">{x.title}</p>}
            <p className="mt-2 text-sm text-muted">
              For {x.customerName} · {day(x.date)} · valid until {day(x.validUntil)}
            </p>
          </div>
          <span className={cn("rounded-full px-3 py-1 text-sm font-medium", st.cls)}>{st.label}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="bg-surface text-left text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-5 py-2.5 font-medium">Service</th>
                <th className="px-3 py-2.5 text-right font-medium">Qty</th>
                <th className="px-3 py-2.5 text-right font-medium">Rate</th>
                <th className="px-5 py-2.5 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {x.items.map((i, k) => (
                <tr key={k}>
                  <td className="px-5 py-3">
                    <p className="font-medium text-ink">{i.name}</p>
                    {i.description && <p className="whitespace-pre-line text-xs text-muted">{i.description}</p>}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">
                    {i.quantity} {i.unit}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums">{i.rate}</td>
                  <td className="whitespace-nowrap px-5 py-3 text-right tabular-nums">{i.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex justify-end border-t border-line p-5 sm:p-6">
          <dl className="w-full max-w-xs space-y-1.5 text-sm">
            {x.totals.map((t) => (
              <div key={t.label} className={cn("flex justify-between gap-4", t.strong && "border-t border-line pt-2 text-base font-semibold text-ink")}>
                <dt className={t.strong ? "" : "text-muted"}>{t.label}</dt>
                <dd className="tabular-nums">{rs(t.value)}</dd>
              </div>
            ))}
            {x.advance?.map((t) => (
              <div key={t.label} className="flex justify-between gap-4 text-brand-700">
                <dt>{t.label}</dt>
                <dd className="tabular-nums">{rs(t.value)}</dd>
              </div>
            ))}
          </dl>
        </div>
        {(x.paymentTerms || x.terms) && (
          <div className="space-y-3 border-t border-line p-5 text-sm sm:p-6">
            {x.paymentTerms && (
              <p>
                <span className="font-medium text-ink">Payment terms: </span>
                {x.paymentTerms}
              </p>
            )}
            {x.terms && (
              <div>
                <p className="mb-1 font-medium text-ink">Terms and conditions</p>
                <p className="whitespace-pre-line text-muted">{x.terms}</p>
              </div>
            )}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 border-t border-line p-5 sm:p-6">
          <Button variant="outline" onClick={pdf} loading={pdfBusy}>
            <Download /> PDF
          </Button>
          {x.canRespond && (
            <>
              <Button variant="danger-outline" className="ml-auto" onClick={() => setRespond("reject")}>
                <XCircle /> Decline
              </Button>
              <Button onClick={() => setRespond("approve")}>
                <CheckCircle2 /> Approve quotation
              </Button>
            </>
          )}
          {x.approval && (
            <p className="ml-auto text-sm text-emerald-700">
              Approved by {x.approval.approverName} on {DateTime.fromISO(x.approval.at).toFormat("d LLL yyyy, h:mm a")}
            </p>
          )}
        </div>
      </div>
      <RespondDialog token={token} decision={respond} onClose={() => setRespond(null)} onDone={() => q.refetch()} total={rs(x.totals.find((t) => t.strong)?.value ?? "")} />
    </Shell>
  );
}

function RespondDialog({ token, decision, onClose, onDone, total }: { token: string; decision: "approve" | "reject" | null; onClose: () => void; onDone: () => void; total?: string }) {
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (name.trim().length < 2) return setErr("Type your full name");
    if (decision === "reject" && !note.trim()) return setErr("");
    setBusy(true);
    try {
      await api.post(`/public/quotations/${token}/respond`, { decision, name: name.trim(), note: note.trim() });
      toast.success(decision === "approve" ? "Thank you. The quotation is approved and the sender has been told." : "Thank you. The sender has been told.");
      onClose();
      onDone();
    } catch (e) {
      toast.error(errorMessage(e));
      onDone();
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog
      open={!!decision}
      onOpenChange={(o) => {
        if (o) return;
        setErr("");
        onClose();
      }}
      title={decision === "approve" ? "Approve this quotation" : "Decline this quotation"}
      description={decision === "approve" ? `By approving you accept the work and the total of ${total ?? "the quotation"} on the terms shown. Your name, the time and your network address are recorded.` : "Let the sender know why, so they can send a better offer."}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant={decision === "approve" ? "primary" : "danger"} loading={busy} onClick={submit} disabled={decision === "reject" && !note.trim()}>
            {decision === "approve" ? "Approve" : "Decline"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Your full name" htmlFor="rs-name" required error={err}>
          <Input id="rs-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" autoFocus />
        </Field>
        <Field label={decision === "approve" ? "Message (optional)" : "Reason"} htmlFor="rs-note" required={decision === "reject"}>
          <Textarea id="rs-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder={decision === "approve" ? "Please start on Monday." : "The price is above our budget."} />
        </Field>
      </div>
    </Dialog>
  );
}

function Shell({ company, children }: { company?: PublicQuote["company"]; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-surface">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-3 px-5 py-4">
          {company?.logoUrl && <img src={company.logoUrl} alt="" className="h-9 w-auto max-w-32 object-contain" />}
          <p className="font-semibold text-ink">{company?.name ?? ""}</p>
          <div className="ml-auto flex flex-wrap gap-4 text-sm text-muted">
            {company?.phone && (
              <a href={`tel:${company.phone}`} className="inline-flex items-center gap-1.5 hover:text-ink">
                <Phone className="size-4" /> {company.phone}
              </a>
            )}
            {company?.email && (
              <a href={`mailto:${company.email}`} className="inline-flex items-center gap-1.5 hover:text-ink">
                <Mail className="size-4" /> {company.email}
              </a>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-5 py-6">{children}</main>
      <footer className="pb-8 text-center text-xs text-muted">Sent with ChefoTrack</footer>
    </div>
  );
}
