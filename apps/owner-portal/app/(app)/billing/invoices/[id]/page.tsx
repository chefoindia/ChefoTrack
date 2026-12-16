"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Printer } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { inr, type Gateway, type Invoice, type PaymentRow } from "@/lib/billing";
import { RequirePerm } from "@/components/shell/guard";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ErrorState, Spinner } from "@/components/ui/states";
import { PayDialog } from "@/components/billing/pay-dialog";
import { InvoiceDocument } from "@/components/billing/invoice-document";

interface Resp {
  invoice: Invoice;
  payments: PaymentRow[];
  paidAmount: number;
  balance: number;
  gateway: Gateway;
}

export default function InvoicePage() {
  return (
    <RequirePerm roles={["company_owner", "company_admin"]} what="billing">
      <InvoiceView />
    </RequirePerm>
  );
}

function InvoiceView() {
  const { id } = useParams<{ id: string }>();
  const q = useQuery({ queryKey: ["billing", "invoice", id], queryFn: () => api.get<Resp>(`/billing/invoices/${id}`) });
  const [pay, setPay] = useState(false);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Button asChild variant="ghost" size="sm">
          <Link href="/billing">
            <ArrowLeft /> Billing
          </Link>
        </Button>
        {q.data && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => window.print()}>
              <Printer /> Print / save PDF
            </Button>
            {q.data.invoice.status === "unpaid" && q.data.balance > 0 && <Button onClick={() => setPay(true)}>Pay {inr(q.data.balance)}</Button>}
          </div>
        )}
      </div>
      {q.isError ? (
        <Card>
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        </Card>
      ) : !q.data ? (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      ) : (
        <>
          <InvoiceDocument data={q.data} />
          {q.data.invoice.seller && (
            <PayDialog open={pay} onOpenChange={setPay} invoice={q.data.invoice} balance={q.data.balance} gateway={q.data.gateway} seller={q.data.invoice.seller} />
          )}
        </>
      )}
    </>
  );
}
