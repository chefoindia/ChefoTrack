"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Save } from "lucide-react";
import { api, ApiError, errorMessage } from "@/lib/api";
import { API, useBizMeta, useCustomerOptions, type Quotation } from "@/lib/business";
import { BizPage } from "@/components/business/bits";
import { DocumentEditor, blankValues, editorErrors, editorPayload, quotationValues, type EditorValues } from "@/components/business/document-editor";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";
import { toast } from "@/components/ui/toast";

export default function QuotationEditorPage() {
  return (
    <BizPage perm="quotations.manage" what="quotations" section="quotations" create>
      <Suspense>
        <Editor />
      </Suspense>
    </BizPage>
  );
}

function Editor() {
  const sp = useSearchParams();
  const router = useRouter();
  const qc = useQueryClient();
  const editId = sp.get("id");
  const reviseId = sp.get("revise");
  const sourceId = editId ?? reviseId;
  const meta = useBizMeta();
  const customers = useCustomerOptions();
  const src = useQuery({ queryKey: ["biz", "quotation", sourceId], queryFn: () => api.get<{ quotation: Quotation }>(`${API}/quotations/${sourceId}`), enabled: !!sourceId });
  const [values, setValues] = useState<EditorValues | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const storageKey = `ct.biz.quotation.${editId ? `edit.${editId}` : reviseId ? `revise.${reviseId}` : "new"}`;

  useEffect(() => {
    if (values || !meta.data) return;
    if (sourceId) {
      if (!src.data) return;
      const base = blankValues("quotation", meta.data);
      const v = quotationValues(src.data.quotation, base);
      // A revision gets today's date and a fresh validity period.
      if (reviseId) setValues({ ...v, date: base.date, until: base.until });
      else setValues(v);
    } else setValues(blankValues("quotation", meta.data, sp.get("customerId") ?? ""));
  }, [meta.data, src.data, sourceId, reviseId, sp, values]);

  const q = src.data?.quotation;
  if (src.isError) return <ErrorState error={src.error} onRetry={() => src.refetch()} />;
  if (editId && q && q.status !== "draft")
    return (
      <ErrorState
        error={new Error(`${q.number} has been sent, so it cannot be edited. Make a revision instead; the sent version stays as it is.`)}
        onRetry={() => router.replace(`/business/quotations/new?revise=${q._id}`)}
      />
    );
  if (!values || meta.isLoading) return <Skeleton className="h-[70vh]" />;

  const save = async () => {
    const e = editorErrors("quotation", values, !!reviseId);
    setErrors(e);
    if (Object.keys(e).length) {
      toast.error("Some fields need attention.");
      return;
    }
    setSaving(true);
    const body = editorPayload("quotation", values, customers.data ?? []);
    try {
      const r = editId
        ? await api.patch<{ quotation: Quotation }>(`${API}/quotations/${editId}`, body)
        : reviseId
          ? await api.post<{ quotation: Quotation }>(`${API}/quotations/${reviseId}/revise`, body)
          : await api.post<{ quotation: Quotation }>(`${API}/quotations`, body);
      localStorage.removeItem(storageKey);
      qc.invalidateQueries({ queryKey: ["biz"] });
      toast.success(editId ? "Quotation saved" : `Quotation ${r.quotation.number} saved as a draft`);
      router.push(`/business/quotations/${r.quotation._id}`);
    } catch (err) {
      if (err instanceof ApiError && err.fieldIssues.length) setErrors(Object.fromEntries(err.fieldIssues.map((f) => [f.path, f.message])));
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Link href={q ? `/business/quotations/${q._id}` : "/business/quotations"} className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> {q ? q.number : "Quotations"}
      </Link>
      <PageHeader title={editId ? `Edit ${q?.number ?? "quotation"}` : reviseId ? `Revise ${q?.number ?? "quotation"}` : "New quotation"} description="Saved as a draft. Send it from the next page when it is ready." />
      <DocumentEditor
        kind="quotation"
        values={values}
        setValues={(fn) => setValues((v) => (v ? fn(v) : v))}
        errors={errors}
        revise={!!reviseId}
        lockCustomer={!!reviseId}
        storageKey={storageKey}
        ready={!!values}
        onRestore={(v) => setValues(v)}
        footer={
          <>
            <Button onClick={save} loading={saving}>
              <Save /> {reviseId ? "Save revision" : "Save draft"}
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
