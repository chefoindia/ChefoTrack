"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Save } from "lucide-react";
import { api, ApiError, errorMessage } from "@/lib/api";
import { API, requestId, useBizMeta, useCustomerOptions, type Invoice } from "@/lib/business";
import { BizPage, Note } from "@/components/business/bits";
import { DocumentEditor, blankValues, editorErrors, editorPayload, invoiceValues, type EditorValues } from "@/components/business/document-editor";
import { Button } from "@/components/ui/button";
import { Card, CardBody, PageHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState, Spinner } from "@/components/ui/states";
import { toast } from "@/components/ui/toast";

export default function InvoiceEditorPage() {
  return (
    <BizPage perm="invoices.manage" what="invoices" section="invoices" create>
      <Suspense>
        <Router />
      </Suspense>
    </BizPage>
  );
}

function Router() {
  const sp = useSearchParams();
  if (sp.get("workOrderIds") || sp.get("quotationId")) return <FromSource workOrderIds={sp.get("workOrderIds")?.split(",").filter(Boolean) ?? []} quotationId={sp.get("quotationId")} />;
  return <Editor />;
}

/** From work orders or a quotation: the server builds the lines (approved work, actual quantities). */
function FromSource({ workOrderIds, quotationId }: { workOrderIds: string[]; quotationId: string | null }) {
  const router = useRouter();
  const qc = useQueryClient();
  const rid = useRef(requestId());
  const [problem, setProblem] = useState<ApiError | Error | null>(null);
  const [busy, setBusy] = useState(false);
  const started = useRef(false);
  const create = async (allowIncomplete: boolean) => {
    setBusy(true);
    setProblem(null);
    try {
      const r = await api.post<{ invoice: Invoice }>(`${API}/invoices`, { requestId: rid.current, workOrderIds, ...(quotationId ? { quotationId } : {}), allowIncomplete });
      qc.invalidateQueries({ queryKey: ["biz"] });
      toast.success("Draft invoice ready. Check it, then issue it.");
      router.replace(`/business/invoices/${r.invoice._id}`);
    } catch (e) {
      if (e instanceof ApiError && e.code === "ALREADY_INVOICED") {
        const iid = (e.details as { invoiceId?: string } | undefined)?.invoiceId;
        toast.error(e.message);
        if (iid) return router.replace(`/business/invoices/${iid}`);
      }
      setProblem(e as Error);
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    create(false);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const soft = problem instanceof ApiError && ["NOT_COMPLETED", "PENDING_APPROVAL"].includes(problem.code);
  return (
    <>
      <PageHeader title="New invoice" />
      <Card>
        <CardBody className="space-y-4">
          {busy && <Spinner label="Preparing the invoice" />}
          {problem && (
            <Note tone={soft ? "warning" : "danger"}>
              <p>{errorMessage(problem)}</p>
              <div className="mt-3 flex gap-2">
                {soft && (
                  <Button size="sm" onClick={() => create(true)} loading={busy}>
                    Bill it now anyway
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={() => router.back()}>
                  Go back
                </Button>
              </div>
            </Note>
          )}
        </CardBody>
      </Card>
    </>
  );
}

function Editor() {
  const sp = useSearchParams();
  const router = useRouter();
  const qc = useQueryClient();
  const editId = sp.get("id");
  const meta = useBizMeta();
  const customers = useCustomerOptions();
  const rid = useRef(requestId());
  const src = useQuery({ queryKey: ["biz", "invoice", editId], queryFn: () => api.get<{ invoice: Invoice }>(`${API}/invoices/${editId}`), enabled: !!editId });
  const [values, setValues] = useState<EditorValues | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const storageKey = `ct.biz.invoice.${editId ? `edit.${editId}` : "new"}`;
  useEffect(() => {
    if (values || !meta.data) return;
    if (editId) {
      if (src.data) setValues(invoiceValues(src.data.invoice, blankValues("invoice", meta.data)));
    } else setValues(blankValues("invoice", meta.data, sp.get("customerId") ?? ""));
  }, [meta.data, src.data, editId, values, sp]);

  const inv = src.data?.invoice;
  if (src.isError) return <ErrorState error={src.error} onRetry={() => src.refetch()} />;
  if (inv && inv.status !== "draft") return <ErrorState error={new Error(`Invoice ${inv.number} is issued and can no longer be edited. Use a credit note to correct it.`)} />;
  if (!values) return <Skeleton className="h-[70vh]" />;

  const save = async () => {
    const e = editorErrors("invoice", values, false);
    setErrors(e);
    if (Object.keys(e).length) return toast.error("Some fields need attention.");
    setSaving(true);
    const body = editorPayload("invoice", values, customers.data ?? []);
    try {
      const r = editId ? await api.patch<{ invoice: Invoice }>(`${API}/invoices/${editId}`, body) : await api.post<{ invoice: Invoice }>(`${API}/invoices`, { ...body, requestId: rid.current });
      localStorage.removeItem(storageKey);
      qc.invalidateQueries({ queryKey: ["biz"] });
      toast.success("Draft invoice saved");
      router.push(`/business/invoices/${r.invoice._id}`);
    } catch (err) {
      if (err instanceof ApiError && err.fieldIssues.length) setErrors(Object.fromEntries(err.fieldIssues.map((f) => [f.path, f.message])));
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Link href={inv ? `/business/invoices/${inv._id}` : "/business/invoices"} className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> {inv ? "Back to the invoice" : "Invoices"}
      </Link>
      <PageHeader title={editId ? "Edit draft invoice" : "New invoice"} description="A draft has no number and can still change. Issuing it gives it the next number and locks it." />
      <DocumentEditor
        kind="invoice"
        values={values}
        setValues={(fn) => setValues((v) => (v ? fn(v) : v))}
        errors={errors}
        lockCustomer={!!inv && (inv.workOrderIds.length > 0 || inv.quotationIds.length > 0)}
        storageKey={storageKey}
        ready
        onRestore={setValues}
        footer={
          <>
            <Button onClick={save} loading={saving}>
              <Save /> Save draft
            </Button>
            <Button variant="ghost" onClick={() => router.back()} disabled={saving}>
              Cancel
            </Button>
          </>
        }
      />
    </>
  );
}
