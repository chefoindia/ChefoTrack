"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { BookOpenCheck, Plus, Search } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { sopStatus } from "@/lib/labels";
import type { Paged, SopListItem, SopStatus } from "@/lib/types";
import { useDebounced } from "@/hooks/use-debounce";
import { RequirePerm } from "@/components/shell/guard";
import { useSopCategories } from "@/components/sops/sop-editor";
import { AckProgress } from "@/components/sops/ack-progress";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { TableSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Pagination, Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Segmented } from "@/components/ui/tabs";

export default function SopsPage() {
  return (
    <RequirePerm roles={["company_owner", "company_admin", "supervisor"]} what="SOPs">
      <Sops />
    </RequirePerm>
  );
}

function Sops() {
  const { fmt, isRole } = useAuth();
  const router = useRouter();
  const canWrite = isRole("company_owner", "company_admin");
  const [status, setStatus] = useState<SopStatus | "">("");
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim(), 300);
  const [page, setPage] = useState(1);
  const categories = useSopCategories();
  const params = { status, category, q, page, limit: 25 };
  const list = useQuery({
    queryKey: ["sops", "list", params],
    queryFn: () => api.get<Paged<SopListItem>>("/sops", params),
    placeholderData: keepPreviousData,
  });
  const set = (fn: () => void) => (fn(), setPage(1));
  const filtered = !!(status || category || q);

  return (
    <>
      <PageHeader
        title="SOPs"
        description="Company procedures and records. Employees read them in ChefoTrack Field and acknowledge the ones that ask for it."
        actions={
          canWrite && (
            <Button asChild>
              <Link href="/sops/new">
                <Plus /> New SOP
              </Link>
            </Button>
          )
        }
      />
      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
          <Segmented
            value={status}
            onChange={(v) => set(() => setStatus(v))}
            options={[
              // Supervisors never see drafts (the API hides them from supervisors).
              ...(canWrite ? [{ value: "draft" as const, label: "Draft" }] : []),
              { value: "published" as const, label: "Published" },
              { value: "archived" as const, label: "Archived" },
              { value: "" as const, label: "All" },
            ]}
          />
          <div className="flex flex-col gap-2 sm:flex-row lg:ml-auto">
            <div className="sm:w-64">
              <Input icon={<Search />} type="search" placeholder="Search title or text" aria-label="Search SOPs" value={search} onChange={(e) => set(() => setSearch(e.target.value))} />
            </div>
            <Select aria-label="Category" value={category} onChange={(e) => set(() => setCategory(e.target.value))} className="sm:w-48">
              <option value="">All categories</option>
              {(categories.data ?? []).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
        </div>
        {list.isError ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} />
        ) : list.isLoading ? (
          <TableSkeleton />
        ) : !list.data?.items.length ? (
          <EmptyState
            icon={<BookOpenCheck />}
            title={filtered ? "No SOPs match" : "No SOPs yet"}
            description={filtered ? "Try another filter or search." : "Write down how things are done — safety rules, cash handling, opening and closing — and ask your team to acknowledge them."}
            action={
              !filtered && canWrite ? (
                <Button asChild>
                  <Link href="/sops/new">
                    <Plus /> New SOP
                  </Link>
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            {/* Phones: one card per SOP. */}
            <ul className="divide-y divide-line sm:hidden">
              {list.data.items.map((s) => (
                <li key={s._id}>
                  <Link href={`/sops/${s._id}`} className="block px-4 py-3.5 active:bg-surface">
                    <span className="flex items-start justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block break-words font-medium text-ink">{s.title}</span>
                        <span className="mt-0.5 block text-xs text-muted">
                          {s.category || "General"} · v{s.version} · {fmt.ago(s.updatedAt)}
                        </span>
                      </span>
                      <StatusBadge map={sopStatus} value={s.status} />
                    </span>
                    {s.status !== "draft" && (
                      <span className="mt-2 block">
                        <AckProgress sop={s} />
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="hidden sm:block">
              <Table>
                <THead>
                  <tr>
                    <TH>Title</TH>
                    <TH>Category</TH>
                    <TH>Status</TH>
                    <TH>Version</TH>
                    <TH>Acknowledged</TH>
                    <TH>Updated</TH>
                  </tr>
                </THead>
                <TBody>
                  {list.data.items.map((s) => (
                    <TR key={s._id} className="cursor-pointer" onClick={() => router.push(`/sops/${s._id}`)}>
                      <TD className="max-w-md">
                        <Link href={`/sops/${s._id}`} className="line-clamp-2 font-medium text-ink hover:text-brand-700" onClick={(e) => e.stopPropagation()}>
                          {s.title}
                        </Link>
                      </TD>
                      <TD className="text-muted">{s.category || "General"}</TD>
                      <TD>
                        <StatusBadge map={sopStatus} value={s.status} />
                      </TD>
                      <TD className="tabular-nums">v{s.version}</TD>
                      <TD>{s.status === "draft" ? <span className="text-muted">—</span> : <AckProgress sop={s} />}</TD>
                      <TD className="whitespace-nowrap text-muted">{fmt.ago(s.updatedAt)}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>
            <Pagination page={list.data.page} limit={list.data.limit} total={list.data.total} onPage={setPage} />
          </>
        )}
      </Card>
    </>
  );
}
