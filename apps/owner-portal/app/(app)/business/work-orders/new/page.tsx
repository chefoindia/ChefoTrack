"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Save } from "lucide-react";
import { api, ApiError, errorMessage } from "@/lib/api";
import { API, useBizMeta, useCustomerOptions, type WorkOrder } from "@/lib/business";
import { BizPage } from "@/components/business/bits";
import { DocumentEditor, blankValues, editorErrors, editorPayload, type EditorValues } from "@/components/business/document-editor";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";

export default function NewWorkOrderPage() {
  return (
    <BizPage perm="workorders.manage" what="work orders" section="workOrders" create>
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
  const meta = useBizMeta();
  const customers = useCustomerOptions();
  const [values, setValues] = useState<EditorValues | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const storageKey = "ct.biz.work_order.new";
  useEffect(() => {
    if (!values && meta.data) setValues(blankValues("work_order", meta.data, sp.get("customerId") ?? ""));
  }, [meta.data, values, sp]);
  if (!values) return <Skeleton className="h-[70vh]" />;

  const save = async () => {
    const e = editorErrors("work_order", values, false);
    setErrors(e);
    if (Object.keys(e).length) return toast.error("Some fields need attention.");
    setSaving(true);
    try {
      const r = await api.post<{ workOrder: WorkOrder }>(`${API}/work-orders`, editorPayload("work_order", values, customers.data ?? []));
      localStorage.removeItem(storageKey);
      qc.invalidateQueries({ queryKey: ["biz"] });
      toast.success(`Work order ${r.workOrder.number} created`);
      router.push(`/business/work-orders/${r.workOrder._id}`);
    } catch (err) {
      if (err instanceof ApiError && err.fieldIssues.length) setErrors(Object.fromEntries(err.fieldIssues.map((f) => [f.path, f.message])));
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Link href="/business/work-orders" className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Work orders
      </Link>
      <PageHeader title="New work order" description="For a job without a quotation: a small repair, a repeat customer. Larger jobs usually start as a quotation." />
      <DocumentEditor
        kind="work_order"
        values={values}
        setValues={(fn) => setValues((v) => (v ? fn(v) : v))}
        errors={errors}
        storageKey={storageKey}
        ready
        onRestore={setValues}
        footer={
          <>
            <Button onClick={save} loading={saving}>
              <Save /> Create work order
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
