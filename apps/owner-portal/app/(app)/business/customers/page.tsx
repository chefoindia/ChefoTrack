"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Contact, Plus, Search } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useDebounced } from "@/hooks/use-debounce";
import { API, addressText, customerType, inr, useBillingOn, type Customer, type Paged } from "@/lib/business";
import { useFeatureOn } from "@/lib/queries";
import { BizPage } from "@/components/business/bits";
import { CustomerFormDialog } from "@/components/business/customer-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { TableSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Pagination, Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export default function CustomersPage() {
  return (
    <BizPage perm={["customers.view", "quotations.view", "invoices.view"]} what="customers">
      <Suspense>
        <Customers />
      </Suspense>
    </BizPage>
  );
}

function Customers() {
  const router = useRouter();
  const sp = useSearchParams();
  const { can } = useAuth();
  const featureOn = useFeatureOn();
  const billing = useBillingOn();
  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim(), 300);
  const [status, setStatus] = useState("active");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(sp.get("new") === "1");
  const params = { q: q || undefined, status, page, limit: 25, withBalance: billing && can("invoices.view") ? "true" : undefined };
  const list = useQuery({ queryKey: ["biz", "customers", "list", params], queryFn: () => api.get<Paged<Customer>>(`${API}/customers`, params), placeholderData: keepPreviousData });
  const canAdd = can("customers.manage") && featureOn("customers");

  return (
    <>
      <PageHeader
        title="Customers"
        description="The people and businesses you work for, with every place you serve them."
        actions={
          canAdd && (
            <Button onClick={() => setForm(true)}>
              <Plus /> New customer
            </Button>
          )
        }
      />
      <Card>
        <div className="flex flex-col gap-2 border-b border-line p-4 sm:flex-row">
          <Input icon={<Search />} placeholder="Search name, mobile, e-mail, GSTIN, city" value={search} onChange={(e) => (setSearch(e.target.value), setPage(1))} className="sm:max-w-sm" aria-label="Search customers" />
          <Select value={status} onChange={(e) => (setStatus(e.target.value), setPage(1))} className="sm:ml-auto sm:w-40" aria-label="Status">
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="all">All</option>
          </Select>
        </div>
        {list.isError ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} />
        ) : !list.data ? (
          <TableSkeleton rows={6} />
        ) : !list.data.items.length ? (
          <EmptyState
            icon={<Contact />}
            title={q ? "No customer matches" : "No customers yet"}
            description={q ? "Try another name or number." : "Add your first customer. Their address and GSTIN print on quotations and invoices."}
            action={
              !q && canAdd ? (
                <Button onClick={() => setForm(true)}>
                  <Plus /> New customer
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <Table>
              <THead>
                <tr>
                  <TH>Customer</TH>
                  <TH>Contact</TH>
                  <TH>Address</TH>
                  <TH>Locations</TH>
                  {params.withBalance && <TH className="text-right">Outstanding</TH>}
                </tr>
              </THead>
              <TBody>
                {list.data.items.map((c) => (
                  <TR key={c._id} className="cursor-pointer" onClick={() => router.push(`/business/customers/${c._id}`)}>
                    <TD>
                      <p className="font-medium text-ink">{c.name}</p>
                      <p className="flex gap-2 text-xs text-muted">
                        {customerType[c.type]}
                        {c.gstin && <span className="font-mono">{c.gstin}</span>}
                        {c.status === "inactive" && <Badge>Inactive</Badge>}
                      </p>
                    </TD>
                    <TD>
                      <p className="text-ink">{c.contactPerson || "—"}</p>
                      <p className="text-xs text-muted">{[c.phone, c.email].filter(Boolean).join(" · ")}</p>
                    </TD>
                    <TD className="max-w-xs truncate text-muted">{addressText(c.billingAddress) || "—"}</TD>
                    <TD className="text-muted">{c.locations.length || "—"}</TD>
                    {params.withBalance && (
                      <TD className="text-right tabular-nums">
                        {c.outstanding ? <span className="font-medium text-ink">{inr(c.outstanding)}</span> : <span className="text-muted">—</span>}
                        {c.openInvoices ? <span className="block text-xs text-muted">{c.openInvoices} open</span> : null}
                      </TD>
                    )}
                  </TR>
                ))}
              </TBody>
            </Table>
            <Pagination page={list.data.page} limit={list.data.limit} total={list.data.total} onPage={setPage} />
          </>
        )}
      </Card>
      <CustomerFormDialog open={form} onOpenChange={setForm} onSaved={(c) => router.push(`/business/customers/${c._id}`)} />
    </>
  );
}
