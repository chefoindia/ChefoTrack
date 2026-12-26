"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Archive, ArchiveRestore, Copy, Eye, LayoutTemplate, MoreHorizontal, Palette, Plus, Star } from "lucide-react";
import { api, errorMessage, fetchBlobUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApiMutation } from "@/lib/queries";
import { API } from "@/lib/business";
import { BizPage } from "@/components/business/bits";
import { DOC_LABEL, DOC_TYPES, type DocTemplate, type DocType, type PresetsResp } from "@/components/business/templates";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, PageHeader } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Field, Input, Select } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Segmented } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";

export default function TemplatesPage() {
  return (
    <BizPage perm="templates.manage" what="document templates">
      <Templates />
    </BizPage>
  );
}

/** Open the PDF a template makes with sample data. */
async function previewTemplate(docType: DocType, templateId: string) {
  const w = window.open("", "_blank");
  try {
    const url = await fetchBlobUrl(`${API}/templates/preview`, undefined, { method: "POST", body: { docType, templateId } });
    if (w) w.location.href = url;
  } catch (e) {
    w?.close();
    toast.error(errorMessage(e));
  }
}

function Templates() {
  const router = useRouter();
  const { fmt } = useAuth();
  const [docType, setDocType] = useState<DocType>("quotation");
  const [archived, setArchived] = useState(false);
  const [create, setCreate] = useState<{ fromId?: string; name?: string } | null>(null);
  const list = useQuery({ queryKey: ["biz", "templates", docType, archived], queryFn: () => api.get<{ items: DocTemplate[] }>(`${API}/templates`, { docType, archived: archived ? "true" : undefined }) });
  const act = useApiMutation((v: { id: string; path: string; body?: unknown }) => api.post(`${API}/templates/${v.id}/${v.path}`, v.body ?? {}), { invalidate: [["biz", "templates"]] });

  return (
    <>
      <PageHeader
        title="Document templates"
        description="How your quotations, invoices and receipts look as PDFs. Each document type has a default; changes apply to documents printed after you publish."
        actions={
          <Button onClick={() => setCreate({})}>
            <Plus /> New template
          </Button>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented value={docType} onChange={setDocType} options={DOC_TYPES.map((t) => ({ value: t, label: DOC_LABEL[t] }))} />
        <label className="ml-auto flex items-center gap-2 text-sm text-muted">
          <Checkbox checked={archived} onCheckedChange={(v) => setArchived(v === true)} /> Show archived
        </label>
      </div>
      {list.isError ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      ) : !list.data ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
      ) : !list.data.items.length ? (
        <Card>
          <EmptyState
            icon={<LayoutTemplate />}
            title={archived ? "No archived templates" : `No ${DOC_LABEL[docType].toLowerCase()} template yet`}
            description={archived ? "" : "Until you make one, the built-in design is used. Start from a ready-made design and change anything."}
            action={
              !archived && (
                <Button onClick={() => setCreate({})}>
                  <Plus /> New template
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.data.items.map((t) => (
            <Card key={t._id} className="flex flex-col">
              <CardBody className="flex-1 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">{t.name}</p>
                    <p className="text-xs text-muted">
                      Version {t.version} · changed {fmt.ago(t.updatedAt)}
                    </p>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label="Template actions">
                        <MoreHorizontal />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem onSelect={() => previewTemplate(t.docType, t._id)}>
                        <Eye /> Preview PDF
                      </DropdownMenuItem>
                      {!t.archivedAt && !t.isDefault && (
                        <DropdownMenuItem onSelect={() => act.mutate({ id: t._id, path: "default" }, { onSuccess: () => toast.success(`${t.name} is now the default`) })}>
                          <Star /> Make default
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem onSelect={() => setCreate({ fromId: t._id, name: `${t.name} (copy)` })}>
                        <Copy /> Duplicate
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      {t.archivedAt ? (
                        <DropdownMenuItem onSelect={() => act.mutate({ id: t._id, path: "archive", body: { restore: true } }, { onSuccess: () => toast.success("Restored") })}>
                          <ArchiveRestore /> Restore
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem danger disabled={t.isDefault} onSelect={() => act.mutate({ id: t._id, path: "archive" }, { onSuccess: () => toast.success("Archived. Documents already printed are not affected.") })}>
                          <Archive /> Archive{t.isDefault ? " (make another default first)" : ""}
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <div className="flex h-16 overflow-hidden rounded-lg border border-line" aria-hidden>
                  <div className="w-1/3" style={{ background: t.design.colors.primary }} />
                  <div className="w-1/6" style={{ background: t.design.colors.accent }} />
                  <div className="flex-1" style={{ background: t.design.colors.tableHeaderBg }} />
                  <div className="flex-1" style={{ background: t.design.colors.stripe }} />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {t.isDefault && <Badge tone="success">Default</Badge>}
                  {t.draft && <Badge tone="warning">Unpublished changes</Badge>}
                  {t.archivedAt && <Badge>Archived</Badge>}
                  <Badge>{t.design.font}</Badge>
                  <Badge>
                    {t.design.page.size} {t.design.page.orientation}
                  </Badge>
                </div>
              </CardBody>
              {!t.archivedAt && (
                <div className="border-t border-line p-3">
                  <Button variant="outline" className="w-full" asChild>
                    <Link href={`/business/templates/${t._id}`}>
                      <Palette /> Open designer
                    </Link>
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
      <CreateDialog
        open={!!create}
        onOpenChange={(o) => !o && setCreate(null)}
        docType={docType}
        fromId={create?.fromId}
        defaultName={create?.name}
        onCreated={(t) => {
          setCreate(null);
          router.push(`/business/templates/${t._id}`);
        }}
      />
    </>
  );
}

function CreateDialog({ open, onOpenChange, docType: initialType, fromId, defaultName, onCreated }: { open: boolean; onOpenChange: (o: boolean) => void; docType: DocType; fromId?: string; defaultName?: string; onCreated: (t: DocTemplate) => void }) {
  const presets = useQuery({ queryKey: ["biz", "template-presets"], queryFn: () => api.get<PresetsResp>(`${API}/templates/presets`), enabled: open, staleTime: Infinity });
  const [docType, setDocType] = useState<DocType>(initialType);
  const [preset, setPreset] = useState("");
  const [name, setName] = useState("");
  const [makeDefault, setMakeDefault] = useState(false);
  const [err, setErr] = useState("");
  const create = useApiMutation((b: unknown) => api.post<{ template: DocTemplate }>(`${API}/templates`, b), { invalidate: [["biz", "templates"]], onSuccess: (d) => (toast.success("Template created"), onCreated(d.template)) });
  const list = presets.data?.presets[docType] ?? [];
  useEffect(() => {
    if (!open) return;
    setDocType(initialType);
    setPreset("");
    setName(defaultName ?? "");
    setMakeDefault(false);
    setErr("");
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={fromId ? "Duplicate template" : "New template"}
      description={fromId ? "A copy you can change without touching the original." : "Pick a ready-made design to start from. You can change everything after."}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={create.isPending}>
            Cancel
          </Button>
          <Button
            loading={create.isPending}
            onClick={() => {
              const n = name.trim() || list.find((p) => p.key === (preset || list[0]?.key))?.name || "";
              if (n.length < 2) return setErr("Give the template a name");
              create.mutate({ docType, name: n, ...(fromId ? { fromId } : { preset: preset || list[0]?.key }), makeDefault });
            }}
          >
            Create and open designer
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {!fromId && (
          <Field label="Document" htmlFor="tp-type">
            <Select id="tp-type" value={docType} onChange={(e) => (setDocType(e.target.value as DocType), setPreset(""))}>
              {DOC_TYPES.map((t) => (
                <option key={t} value={t}>
                  {DOC_LABEL[t]}
                </option>
              ))}
            </Select>
          </Field>
        )}
        {!fromId && (
          <div className="grid gap-2 sm:grid-cols-2">
            {!presets.data
              ? [0, 1].map((i) => <Skeleton key={i} className="h-24" />)
              : list.map((p, i) => {
                  const on = (preset || list[0]?.key) === p.key;
                  return (
                    <button key={p.key} type="button" onClick={() => setPreset(p.key)} className={`rounded-xl border p-3 text-left transition ${on ? "border-brand-500 ring-2 ring-brand-200" : "border-line hover:bg-surface"}`}>
                      <div className="mb-2 flex h-6 overflow-hidden rounded" aria-hidden>
                        <div className="w-1/2" style={{ background: p.design.colors.primary }} />
                        <div className="w-1/6" style={{ background: p.design.colors.accent }} />
                        <div className="flex-1" style={{ background: p.design.colors.tableHeaderBg }} />
                      </div>
                      <p className="text-sm font-medium text-ink">
                        {p.name} {i === 0 && <span className="text-xs font-normal text-muted">(built-in default)</span>}
                      </p>
                      <p className="text-xs text-muted">{p.description}</p>
                    </button>
                  );
                })}
          </div>
        )}
        <Field label="Name" htmlFor="tp-name" error={err}>
          <Input id="tp-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={list.find((p) => p.key === (preset || list[0]?.key))?.name} />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={makeDefault} onCheckedChange={(v) => setMakeDefault(v === true)} /> Make it the default for {DOC_LABEL[docType].toLowerCase()}s
        </label>
      </div>
    </Dialog>
  );
}
