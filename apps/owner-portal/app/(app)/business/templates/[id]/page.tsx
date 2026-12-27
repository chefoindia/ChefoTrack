"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowLeft, ArrowUp, Copy, Eye, EyeOff, GripVertical, History, Plus, Redo2, RotateCcw, Save, Send, Trash2, Undo2 } from "lucide-react";
import { api, errorMessage, fetchBlobUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApiMutation } from "@/lib/queries";
import { API } from "@/lib/business";
import { BizPage, Note } from "@/components/business/bits";
import { COLOR_LABEL, DOC_LABEL, SECTION_LABEL, type Column, type Design, type DocTemplate, type DocType, type PresetsResp, type Section, type SectionStyle } from "@/components/business/templates";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Spinner } from "@/components/ui/states";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";
import { Switch, SwitchRow } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

export default function TemplateDesignerPage() {
  return (
    <BizPage perm="templates.manage" what="document templates">
      <Designer />
    </BizPage>
  );
}

/* ---------------- undo / redo ---------------- */

interface Hist {
  past: Design[];
  present: Design | null;
  future: Design[];
  tag: string;
  at: number;
}
type HAction = { type: "load"; design: Design } | { type: "set"; design: Design; tag?: string } | { type: "undo" } | { type: "redo" };
function hist(s: Hist, a: HAction): Hist {
  switch (a.type) {
    case "load":
      return { past: [], present: a.design, future: [], tag: "", at: 0 };
    case "set": {
      if (!s.present) return s;
      const now = Date.now();
      // Typing in one field, or dragging a colour picker, is one step, not one per keystroke.
      const merge = !!a.tag && a.tag === s.tag && now - s.at < 900;
      return { past: merge ? s.past : [...s.past.slice(-79), s.present], present: a.design, future: [], tag: a.tag ?? "", at: now };
    }
    case "undo":
      if (!s.past.length || !s.present) return s;
      return { past: s.past.slice(0, -1), present: s.past[s.past.length - 1], future: [s.present, ...s.future], tag: "", at: 0 };
    case "redo":
      if (!s.future.length || !s.present) return s;
      return { past: [...s.past, s.present], present: s.future[0], future: s.future.slice(1), tag: "", at: 0 };
  }
}

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const ADDABLE_MANY = new Set(["custom_text", "divider", "spacer"]);
const DOC_SOURCES: Partial<Record<DocType, { path: string; query?: Record<string, string> }>> = {
  quotation: { path: "/quotations" },
  invoice: { path: "/invoices" },
  receipt: { path: "/payments", query: { status: "confirmed" } },
  work_order: { path: "/work-orders" },
  credit_note: { path: "/credit-notes" },
};

function Designer() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const { fmt } = useAuth();
  const q = useQuery({ queryKey: ["biz", "template", id], queryFn: () => api.get<{ template: DocTemplate }>(`${API}/templates/${id}`) });
  const presets = useQuery({ queryKey: ["biz", "template-presets"], queryFn: () => api.get<PresetsResp>(`${API}/templates/presets`), staleTime: Infinity });
  const [h, dispatch] = useReducer(hist, { past: [], present: null, future: [], tag: "", at: 0 });
  const [loadedVersion, setLoadedVersion] = useState<string>("");
  const [saved, setSaved] = useState<Design | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [dlg, setDlg] = useState<"" | "publish" | "versions" | "reset">("");
  const [name, setName] = useState("");
  const t = q.data?.template;

  // Load the template (its unpublished draft, if there is one) once per server version.
  useEffect(() => {
    if (!t) return;
    const key = `${t._id}:${t.version}:${t.updatedAt}`;
    if (key === loadedVersion) return;
    const start = clone(t.draft ?? t.design);
    dispatch({ type: "load", design: start });
    setSaved(start);
    setName(t.name);
    setLoadedVersion(key);
  }, [t, loadedVersion]);

  const d = h.present;
  const dirty = !!d && !!saved && !same(d, saved);
  const set = useCallback((fn: (x: Design) => void, tag?: string) => {
    if (!h.present) return;
    const next = clone(h.present);
    fn(next);
    dispatch({ type: "set", design: next, tag });
  }, [h.present]);

  // Keyboard: Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y, but not while typing in a field (the browser undoes text there).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)) return;
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === "z" && !e.shiftKey) (e.preventDefault(), dispatch({ type: "undo" }));
      else if ((k === "z" && e.shiftKey) || k === "y") (e.preventDefault(), dispatch({ type: "redo" }));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const save = useApiMutation((b: { design?: Design; publish?: boolean; note?: string; name?: string; discardDraft?: boolean }) => api.patch<{ template: DocTemplate }>(`${API}/templates/${id}`, b), {
    onSuccess: (r, b) => {
      qc.setQueryData(["biz", "template", id], r);
      qc.invalidateQueries({ queryKey: ["biz", "templates"] });
      if (b.design) setSaved(clone(b.design));
      if (b.publish) setLoadedVersion(`${r.template._id}:${r.template.version}:${r.template.updatedAt}`);
    },
  });
  const post = useApiMutation((v: { path: string; body?: unknown }) => api.post<{ template: DocTemplate }>(`${API}/templates/${id}/${v.path}`, v.body ?? {}), {
    invalidate: [["biz", "templates"]],
    onSuccess: (r) => {
      qc.setQueryData(["biz", "template", id], r);
      setDlg("");
    },
  });

  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!t || !d) return <Skeleton className="h-[80vh]" />;
  const sel = d.sections.find((s) => s.id === selected) ?? null;

  return (
    <div className="flex h-[calc(100vh-7rem)] min-h-[640px] flex-col">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Link href="/business/templates" className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
          <ArrowLeft className="size-4" /> Templates
        </Link>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => name.trim().length >= 2 && name.trim() !== t.name && save.mutate({ name: name.trim() }, { onSuccess: () => toast.success("Renamed") })}
          className="h-9 w-64 font-semibold"
          aria-label="Template name"
        />
        <Badge tone="info">{DOC_LABEL[t.docType]}</Badge>
        <Badge>Version {t.version}</Badge>
        {t.isDefault && <Badge tone="success">Default</Badge>}
        {dirty ? <Badge tone="warning">Unsaved changes</Badge> : t.draft ? <Badge tone="warning">Draft saved, not published</Badge> : null}
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          <Button variant="ghost" size="icon" onClick={() => dispatch({ type: "undo" })} disabled={!h.past.length} aria-label="Undo" title="Undo (Ctrl+Z)">
            <Undo2 />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => dispatch({ type: "redo" })} disabled={!h.future.length} aria-label="Redo" title="Redo (Ctrl+Y)">
            <Redo2 />
          </Button>
          <Button variant="outline" onClick={() => setDlg("versions")}>
            <History /> Versions
          </Button>
          <Button variant="outline" onClick={() => setDlg("reset")}>
            <RotateCcw /> Reset
          </Button>
          <Button variant="outline" disabled={!dirty} loading={save.isPending && !dlg} onClick={() => save.mutate({ design: d }, { onSuccess: () => toast.success("Draft saved. Documents still print with the published version.") })}>
            <Save /> Save draft
          </Button>
          <Button onClick={() => setDlg("publish")} disabled={!dirty && !t.draft}>
            <Send /> Publish
          </Button>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[420px_minmax(0,1fr)]">
        <Card className="flex min-h-0 flex-col overflow-hidden">
          <Tabs defaultValue="layout" className="flex min-h-0 flex-1 flex-col">
            <TabsList className="mx-3 mt-3">
              <TabsTrigger value="layout">Layout</TabsTrigger>
              <TabsTrigger value="style">Style</TabsTrigger>
              <TabsTrigger value="page">Page</TabsTrigger>
              <TabsTrigger value="fields">Fields</TabsTrigger>
            </TabsList>
            <div className="min-h-0 flex-1 overflow-y-auto p-3">
              <TabsContent value="layout">
                <SectionList d={d} set={set} selected={selected} setSelected={setSelected} sectionTypes={presets.data?.sectionTypes ?? []} />
                {sel && <SectionEditor key={sel.id} s={sel} set={set} variables={presets.data?.variables ?? []} />}
              </TabsContent>
              <TabsContent value="style">
                <StylePanel d={d} set={set} presets={presets.data?.presets[t.docType] ?? []} />
              </TabsContent>
              <TabsContent value="page">
                <PagePanel d={d} set={set} />
              </TabsContent>
              <TabsContent value="fields">
                <FieldsPanel variables={presets.data?.variables ?? []} />
              </TabsContent>
            </div>
          </Tabs>
        </Card>
        <Preview docType={t.docType} design={d} />
      </div>

      <PublishDialog open={dlg === "publish"} onOpenChange={(o) => !o && setDlg("")} loading={save.isPending} onPublish={(note) => save.mutate({ design: d, publish: true, note }, { onSuccess: (r) => (setDlg(""), toast.success(`Published as version ${r.template.version}. New PDFs use it from now on.`)) })} />
      <VersionsDialog
        open={dlg === "versions"}
        onOpenChange={(o) => !o && setDlg("")}
        template={t}
        fmt={fmt}
        loading={post.isPending}
        onLoad={(v) => {
          dispatch({ type: "set", design: clone(v) });
          setDlg("");
          toast.success("Loaded into the designer. Publish to use it.");
        }}
        onRestore={(version) => post.mutate({ path: "restore-version", body: { version } }, { onSuccess: () => toast.success(`Version ${version} restored and published`) })}
      />
      <ConfirmDialog
        open={dlg === "reset"}
        onOpenChange={(o) => !o && setDlg("")}
        title="Reset to the original design?"
        description="The template goes back to the ready-made design it started from and is published. The current design stays in Versions, so this can be undone."
        confirmLabel="Reset"
        loading={post.isPending}
        onConfirm={() => post.mutate({ path: "reset" }, { onSuccess: () => toast.success("Reset to the original design") })}
      />
    </div>
  );
}

/* ---------------- live preview ---------------- */

function Preview({ docType, design }: { docType: DocType; design: Design }) {
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [documentId, setDocumentId] = useState("");
  const src = DOC_SOURCES[docType];
  const docs = useQuery({
    queryKey: ["biz", "template-docs", docType],
    queryFn: () => api.get<{ items: { _id: string; number?: string | null; receiptNumber?: string | null; customer?: { name: string }; customerName?: string }[] }>(`${API}${src!.path}`, { limit: 20, ...(src!.query ?? {}) }),
    enabled: !!src,
  });
  const seq = useRef(0);
  const key = JSON.stringify(design) + documentId;
  useEffect(() => {
    const mine = ++seq.current;
    const timer = setTimeout(async () => {
      setBusy(true);
      try {
        const u = await fetchBlobUrl(`${API}/templates/preview`, undefined, { method: "POST", body: { docType, design, ...(documentId ? { documentId } : {}) } });
        if (mine !== seq.current) return URL.revokeObjectURL(u);
        setUrl((old) => {
          if (old) setTimeout(() => URL.revokeObjectURL(old), 5000);
          return u;
        });
        setErr("");
      } catch (e) {
        if (mine === seq.current) setErr(errorMessage(e));
      } finally {
        if (mine === seq.current) setBusy(false);
      }
    }, 700);
    return () => clearTimeout(timer);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Card className="flex min-h-[480px] flex-col overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2 text-sm">
        <Eye className="size-4 text-muted" />
        <span className="font-medium text-ink">Live preview</span>
        {busy && <Spinner label="Updating" />}
        {src && (
          <Select value={documentId} onChange={(e) => setDocumentId(e.target.value)} className="ml-auto h-8 w-60" aria-label="Preview with">
            <option value="">Sample data</option>
            {(docs.data?.items ?? [])
              .filter((x) => x.number || x.receiptNumber)
              .map((x) => (
                <option key={x._id} value={x._id}>
                  {x.receiptNumber ?? x.number} · {x.customer?.name ?? x.customerName}
                </option>
              ))}
          </Select>
        )}
        {url && (
          <Button size="sm" variant="ghost" asChild>
            <a href={url} target="_blank" rel="noreferrer">
              Open
            </a>
          </Button>
        )}
      </div>
      {err && (
        <div className="p-3">
          <Note tone="danger">{err}</Note>
        </div>
      )}
      <div className="relative min-h-0 flex-1 bg-slate-100">
        {url ? <iframe key={url} src={`${url}#toolbar=0&navpanes=0&view=FitH`} title="Template preview" className="size-full" /> : <Skeleton className="m-6 h-[90%]" />}
      </div>
    </Card>
  );
}

/* ---------------- layout: sections ---------------- */

type SetD = (fn: (d: Design) => void, tag?: string) => void;

function SectionList({ d, set, selected, setSelected, sectionTypes }: { d: Design; set: SetD; selected: string | null; setSelected: (id: string | null) => void; sectionTypes: string[] }) {
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const move = (from: number, to: number) => {
    if (from === to || to < 0 || to >= d.sections.length) return;
    set((x) => {
      const [s] = x.sections.splice(from, 1);
      x.sections.splice(to, 0, s);
    });
  };
  const present = new Set(d.sections.map((s) => s.type));
  const addable = sectionTypes.filter((t) => ADDABLE_MANY.has(t) || !present.has(t));
  const add = (type: string) => {
    const s: Section = {
      id: `${type}-${Date.now().toString(36)}`,
      type,
      enabled: true,
      options: type === "custom_text" ? { title: "", text: "" } : type === "spacer" ? { height: 12 } : type === "qr" ? { kind: "upi", size: 84, label: "Scan to pay" } : {},
      style: { marginTop: 10 },
    };
    set((x) => {
      const footer = x.sections.findIndex((y) => y.type === "footer");
      x.sections.splice(footer === -1 ? x.sections.length : footer, 0, s);
    });
    setSelected(s.id);
  };
  return (
    <div className="mb-4">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-xs text-muted">Drag to reorder. Switch off what should not print. Click a section to change it.</p>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="outline">
              <Plus /> Add
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="max-h-80 overflow-y-auto">
            {addable.map((t) => (
              <DropdownMenuItem key={t} onSelect={() => add(t)}>
                <span>
                  {SECTION_LABEL[t]?.label ?? t}
                  {SECTION_LABEL[t]?.hint && <span className="block text-xs text-muted">{SECTION_LABEL[t].hint}</span>}
                </span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <ul className="space-y-1" onDragLeave={() => setOver(null)}>
        {d.sections.map((s, i) => (
          <li
            key={s.id}
            draggable
            onDragStart={(e) => {
              setDrag(i);
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData("text/plain", s.id);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(i);
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (drag !== null) move(drag, i);
              setDrag(null);
              setOver(null);
            }}
            onDragEnd={() => (setDrag(null), setOver(null))}
            className={cn(
              "group flex items-center gap-2 rounded-lg border px-2 py-1.5 text-sm transition",
              selected === s.id ? "border-brand-400 bg-brand-50/60" : "border-line bg-white hover:bg-surface",
              over === i && drag !== null && drag !== i && "ring-2 ring-brand-300",
              drag === i && "opacity-40",
              !s.enabled && "text-muted",
            )}
          >
            <GripVertical className="size-4 shrink-0 cursor-grab text-muted" aria-hidden />
            <button type="button" className="min-w-0 flex-1 truncate text-left" onClick={() => setSelected(selected === s.id ? null : s.id)}>
              {SECTION_LABEL[s.type]?.label ?? s.type}
              {s.type === "custom_text" && s.options.title ? <span className="text-muted"> · {String(s.options.title)}</span> : null}
            </button>
            <span className="flex shrink-0 items-center opacity-60 group-hover:opacity-100">
              <Button size="icon-sm" variant="ghost" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label="Move up">
                <ArrowUp />
              </Button>
              <Button size="icon-sm" variant="ghost" onClick={() => move(i, i + 1)} disabled={i === d.sections.length - 1} aria-label="Move down">
                <ArrowDown />
              </Button>
              {ADDABLE_MANY.has(s.type) && (
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label="Duplicate"
                  onClick={() =>
                    set((x) => {
                      x.sections.splice(i + 1, 0, { ...clone(s), id: `${s.type}-${Date.now().toString(36)}` });
                    })
                  }
                >
                  <Copy />
                </Button>
              )}
              {(ADDABLE_MANY.has(s.type) || s.type === "qr") && (
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label="Remove"
                  onClick={() => {
                    set((x) => {
                      x.sections.splice(i, 1);
                    });
                    if (selected === s.id) setSelected(null);
                  }}
                >
                  <Trash2 />
                </Button>
              )}
            </span>
            <Switch
              checked={s.enabled}
              onCheckedChange={(v) =>
                set((x) => {
                  x.sections[i].enabled = v;
                })
              }
              aria-label={s.enabled ? "Shown" : "Hidden"}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function SectionEditor({ s, set, variables }: { s: Section; set: SetD; variables: PresetsResp["variables"] }) {
  const opt = (k: string, v: unknown) =>
    set((x) => {
      const t = x.sections.find((y) => y.id === s.id);
      if (t) t.options = { ...t.options, [k]: v };
    }, `${s.id}.o.${k}`);
  const sty = (k: keyof SectionStyle, v: unknown) =>
    set((x) => {
      const t = x.sections.find((y) => y.id === s.id);
      if (!t) return;
      const next = { ...t.style, [k]: v } as Record<string, unknown>;
      if (v === undefined) delete next[k];
      t.style = next as SectionStyle;
    }, `${s.id}.s.${k}`);
  const o = s.options as Record<string, string | number | boolean | undefined>;
  const text = (k: string, label: string, hint?: string) => (
    <Field label={label} htmlFor={`${s.id}-${k}`} hint={hint}>
      <Input id={`${s.id}-${k}`} value={String(o[k] ?? "")} onChange={(e) => opt(k, e.target.value)} />
    </Field>
  );
  const flag = (k: string, label: string, dflt = true) => <SwitchRow id={`${s.id}-${k}`} label={label} checked={o[k] === undefined ? dflt : !!o[k]} onCheckedChange={(v) => opt(k, v)} />;
  const area = (k: string, label: string) => (
    <Field label={label} htmlFor={`${s.id}-${k}`} hint="Fields in {{double braces}} are filled in for each document.">
      <Textarea id={`${s.id}-${k}`} rows={4} value={String(o[k] ?? "")} onChange={(e) => opt(k, e.target.value)} />
      <div className="mt-1.5 flex flex-wrap gap-1">
        {variables.slice(0, 40).map((v) => (
          <button key={v.key} type="button" className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-700 hover:bg-brand-50" onClick={() => opt(k, `${String(o[k] ?? "")}{{${v.key}}}`)} title={`Insert ${v.label}`}>
            {v.label}
          </button>
        ))}
      </div>
    </Field>
  );

  return (
    <div className="space-y-3 rounded-xl border border-brand-200 bg-white p-3">
      <p className="text-sm font-semibold text-ink">{SECTION_LABEL[s.type]?.label ?? s.type}</p>
      {s.type === "header" && (
        <>
          <Field label="Letterhead style" htmlFor={`${s.id}-variant`}>
            <Select id={`${s.id}-variant`} value={String(o.variant ?? "classic")} onChange={(e) => opt("variant", e.target.value)}>
              <option value="formal">Formal: black and white, double rule</option>
              <option value="classic">Classic: logo left, details beside it</option>
              <option value="band">Colour band across the top</option>
              <option value="centered">Centred</option>
              <option value="minimal">Minimal, logo right</option>
              <option value="split">Split: name left, details right</option>
            </Select>
          </Field>
          {flag("showAddress", "Show address")}
          {flag("showGstin", "Show GSTIN")}
          {flag("showContact", "Show phone and e-mail")}
        </>
      )}
      {s.type === "title" && (
        <>
          {text("text", "Title", "For example TAX INVOICE or ESTIMATE")}
          {flag("showStatus", "Show status (Draft, Paid…)")}
          {text("copyLabel", "Copy label (optional)", "For example Original for recipient")}
        </>
      )}
      {s.type === "meta" && (
        <Field label="Arrangement" htmlFor={`${s.id}-layout`}>
          <Select id={`${s.id}-layout`} value={String(o.layout ?? "grid")} onChange={(e) => opt("layout", e.target.value)}>
            <option value="grid">Grid</option>
            <option value="stacked">One under another</option>
            <option value="box">In a box</option>
          </Select>
        </Field>
      )}
      {s.type === "parties" && (
        <>
          {text("billToLabel", "Heading", "Default: Bill to")}
          {flag("showServiceLocation", "Show the service location", false)}
        </>
      )}
      {["notes", "terms", "bank", "payment_summary", "tax_summary"].includes(s.type) && text("title", "Heading")}
      {s.type === "custom_text" && (
        <>
          {text("title", "Heading (optional)")}
          {area("text", "Text")}
        </>
      )}
      {s.type === "footer" && area("text", "Footer text")}
      {s.type === "qr" && (
        <>
          <Field label="QR code for" htmlFor={`${s.id}-kind`}>
            <Select id={`${s.id}-kind`} value={String(o.kind ?? "upi")} onChange={(e) => opt("kind", e.target.value)}>
              <option value="upi">UPI payment of the balance (needs a UPI ID in Billing settings)</option>
              <option value="link">Link to the online quotation</option>
            </Select>
          </Field>
          <Num label="Size" value={Number(o.size ?? 84)} min={40} max={200} onChange={(v) => opt("size", v)} />
          {text("label", "Caption")}
        </>
      )}
      {s.type === "signature" && (
        <>
          {text("label", "Signatory label", "Default: Authorised signatory")}
          {text("second", "Second signature (optional)", "For example Customer signature")}
          {flag("showImage", "Print the signature image")}
          {flag("showStamp", "Print the company stamp")}
        </>
      )}
      {s.type === "spacer" && <Num label="Height (points)" value={Number(o.height ?? 12)} min={2} max={200} onChange={(v) => opt("height", v)} />}
      {s.type === "divider" && <Num label="Thickness" value={Number(o.thickness ?? 0.8)} min={0.2} max={4} step={0.2} onChange={(v) => opt("thickness", v)} />}

      {!["spacer"].includes(s.type) && (
        <details className="rounded-lg bg-surface/60 p-2" open={s.type === "custom_text"}>
          <summary className="cursor-pointer text-xs font-medium text-muted">Text and spacing</summary>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Num label="Space above" value={s.style.marginTop ?? 0} min={0} max={200} onChange={(v) => sty("marginTop", v)} />
            <Num label="Font size" value={s.style.fontSize ?? 0} min={0} max={40} hint="0 = normal" onChange={(v) => sty("fontSize", v || undefined)} />
            <Field label="Align" htmlFor={`${s.id}-align`}>
              <Select id={`${s.id}-align`} value={s.style.align ?? ""} onChange={(e) => sty("align", e.target.value || undefined)}>
                <option value="">Normal</option>
                <option value="left">Left</option>
                <option value="center">Centre</option>
                <option value="right">Right</option>
              </Select>
            </Field>
            <Num label="Padding" value={s.style.padding ?? 0} min={0} max={60} onChange={(v) => sty("padding", v || undefined)} />
            <ColorField label="Text colour" value={s.style.color ?? ""} onChange={(v) => sty("color", v || undefined)} optional />
            <ColorField label="Background" value={s.style.background ?? ""} onChange={(v) => sty("background", v || null)} optional />
            <SwitchRow id={`${s.id}-bold`} label="Bold" checked={!!s.style.bold} onCheckedChange={(v) => sty("bold", v || undefined)} />
            <SwitchRow id={`${s.id}-border`} label="Border" checked={!!s.style.border} onCheckedChange={(v) => sty("border", v || undefined)} />
          </div>
        </details>
      )}
    </div>
  );
}

/* ---------------- style ---------------- */

function StylePanel({ d, set, presets }: { d: Design; set: SetD; presets: PresetsResp["presets"][DocType] }) {
  const col = (i: number, patch: Partial<Column>, tag?: string) =>
    set((x) => {
      x.table.columns[i] = { ...x.table.columns[i], ...patch };
    }, tag);
  return (
    <div className="space-y-5">
      {presets.length > 1 && (
        <Group title="Start from a look" hint="Changes the type, colours and table style. Your sections stay as they are.">
          <div className="grid grid-cols-2 gap-2">
            {presets.map((p) => (
              <button
                key={p.key}
                type="button"
                className="rounded-lg border border-line p-2 text-left text-xs hover:bg-surface"
                onClick={() =>
                  set((x) => {
                    x.font = p.design.font;
                    x.baseSize = p.design.baseSize;
                    x.colors = { ...p.design.colors };
                    x.table.style = p.design.table.style;
                    const hd = x.sections.find((s) => s.type === "header");
                    const ph = p.design.sections.find((s) => s.type === "header");
                    if (hd && ph) hd.options = { ...hd.options, variant: ph.options.variant };
                  })
                }
              >
                <span className="mb-1 flex h-3 overflow-hidden rounded" aria-hidden>
                  <span className="w-1/2" style={{ background: p.design.colors.primary }} />
                  <span className="w-1/4" style={{ background: p.design.colors.accent }} />
                  <span className="flex-1" style={{ background: p.design.colors.tableHeaderBg }} />
                </span>
                {p.name}
              </button>
            ))}
          </div>
        </Group>
      )}
      <Group title="Type">
        <div className="grid grid-cols-2 gap-2">
          <Field label="Font" htmlFor="ds-font">
            <Select id="ds-font" value={d.font} onChange={(e) => set((x) => void (x.font = e.target.value as Design["font"]))}>
              <option value="Helvetica">Sans-serif (Helvetica)</option>
              <option value="Times">Serif (Times)</option>
              <option value="Courier">Monospace (Courier)</option>
            </Select>
          </Field>
          <Num label="Text size" value={d.baseSize} min={6} max={14} step={0.5} onChange={(v) => set((x) => void (x.baseSize = v), "baseSize")} />
        </div>
      </Group>
      <Group title="Colours">
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(COLOR_LABEL) as (keyof Design["colors"])[]).map((k) => (
            <ColorField key={k} label={COLOR_LABEL[k]} value={d.colors[k]} onChange={(v) => v && set((x) => void (x.colors[k] = v), `color.${k}`)} />
          ))}
        </div>
      </Group>
      <Group title="Items table">
        <Field label="Table style" htmlFor="ds-table">
          <Select id="ds-table" value={d.table.style} onChange={(e) => set((x) => void (x.table.style = e.target.value as Design["table"]["style"]))}>
            <option value="lined">Lined</option>
            <option value="striped">Striped rows</option>
            <option value="boxed">Boxed</option>
            <option value="minimal">Minimal</option>
          </Select>
        </Field>
        <SwitchRow id="ds-desc" label="Show each line's description" checked={d.table.showDescription} onCheckedChange={(v) => set((x) => void (x.table.showDescription = v))} />
        <p className="mb-1 mt-2 text-xs text-muted">Columns: tick to show, rename, set width (share of the table), reorder.</p>
        <ul className="space-y-1">
          {d.table.columns.map((c, i) => (
            <li key={c.key} className="flex items-center gap-1.5">
              <input type="checkbox" checked={c.show} onChange={(e) => col(i, { show: e.target.checked })} aria-label={`Show ${c.label}`} disabled={c.key === "item" || c.key === "total"} />
              <Input value={c.label} onChange={(e) => col(i, { label: e.target.value.slice(0, 40) }, `col.${c.key}.label`)} className="h-8 flex-1" aria-label="Column heading" />
              <Input type="number" min={1} max={100} value={c.width} onChange={(e) => col(i, { width: Math.max(1, Math.min(100, Number(e.target.value) || 1)) }, `col.${c.key}.w`)} className="h-8 w-16" aria-label="Width" />
              <Button
                size="icon-sm"
                variant="ghost"
                disabled={i === 0}
                aria-label="Move left"
                onClick={() =>
                  set((x) => {
                    const [m] = x.table.columns.splice(i, 1);
                    x.table.columns.splice(i - 1, 0, m);
                  })
                }
              >
                <ArrowUp />
              </Button>
            </li>
          ))}
        </ul>
      </Group>
    </div>
  );
}

/* ---------------- page ---------------- */

function PagePanel({ d, set }: { d: Design; set: SetD }) {
  return (
    <div className="space-y-5">
      <Group title="Paper">
        <div className="grid grid-cols-2 gap-2">
          <Field label="Size" htmlFor="pg-size">
            <Select id="pg-size" value={d.page.size} onChange={(e) => set((x) => void (x.page.size = e.target.value as Design["page"]["size"]))}>
              <option value="A4">A4</option>
              <option value="A5">A5 (half page)</option>
              <option value="LETTER">Letter</option>
              <option value="LEGAL">Legal</option>
            </Select>
          </Field>
          <Field label="Orientation" htmlFor="pg-or">
            <Select id="pg-or" value={d.page.orientation} onChange={(e) => set((x) => void (x.page.orientation = e.target.value as Design["page"]["orientation"]))}>
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
            </Select>
          </Field>
          {(["top", "right", "bottom", "left"] as const).map((k) => (
            <Num key={k} label={`Margin ${k}`} value={d.page.margins[k]} min={10} max={150} onChange={(v) => set((x) => void (x.page.margins[k] = v), `m.${k}`)} />
          ))}
        </div>
      </Group>
      <Group title="Logo" hint="The logo comes from your company profile unless you give another image address.">
        <SwitchRow id="pg-logo" label="Show logo" checked={d.logo.show} onCheckedChange={(v) => set((x) => void (x.logo.show = v))} />
        <div className="grid grid-cols-2 gap-2">
          <Num label="Width" value={d.logo.width} min={20} max={240} onChange={(v) => set((x) => void (x.logo.width = v), "logo.w")} />
          <AlignField label="Position" value={d.logo.align} onChange={(v) => set((x) => void (x.logo.align = v))} />
        </div>
        <Field label="Other logo image (https address)" htmlFor="pg-logo-url">
          <Input id="pg-logo-url" value={d.logo.url ?? ""} placeholder="Leave empty to use the company logo" onChange={(e) => set((x) => void (x.logo.url = e.target.value.trim() || null), "logo.url")} />
        </Field>
      </Group>
      <Group title="Page numbers">
        <SwitchRow id="pg-num" label="Show page numbers" checked={d.pageNumbers.show} onCheckedChange={(v) => set((x) => void (x.pageNumbers.show = v))} />
        <div className="grid grid-cols-2 gap-2">
          <Field label="Text" htmlFor="pg-num-t" hint="{page} and {pages}">
            <Input id="pg-num-t" value={d.pageNumbers.text} onChange={(e) => set((x) => void (x.pageNumbers.text = e.target.value.slice(0, 60)), "pn.text")} />
          </Field>
          <AlignField label="Position" value={d.pageNumbers.align} onChange={(v) => set((x) => void (x.pageNumbers.align = v))} />
        </div>
      </Group>
      <Group title="Watermark" hint="Drafts print DRAFT, cancelled documents CANCELLED and unconfirmed receipts NOT CONFIRMED across the page. Final documents print no watermark.">
        <SwitchRow id="pg-wm" label="Print status watermarks" checked={d.watermark.show} onCheckedChange={(v) => set((x) => void (x.watermark.show = v))} />
        <Field label="Use other wording (optional)" htmlFor="pg-wm-t" hint="Replaces the status word when a watermark is printed.">
          <Input id="pg-wm-t" value={d.watermark.text} placeholder="For example NOT VALID" onChange={(e) => set((x) => void (x.watermark.text = e.target.value.slice(0, 30)), "wm.text")} />
        </Field>
      </Group>
    </div>
  );
}

function FieldsPanel({ variables }: { variables: PresetsResp["variables"] }) {
  const groups = useMemo(() => {
    const m = new Map<string, PresetsResp["variables"]>();
    for (const v of variables) m.set(v.group, [...(m.get(v.group) ?? []), v]);
    return [...m.entries()];
  }, [variables]);
  return (
    <div className="space-y-4">
      <p className="text-xs text-muted">Use these in Custom text and the footer. Click one to copy it. A field with no value prints nothing.</p>
      {groups.map(([g, vs]) => (
        <Group key={g} title={g}>
          <ul className="divide-y divide-line rounded-lg border border-line text-sm">
            {vs.map((v) => (
              <li key={v.key}>
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left hover:bg-surface"
                  onClick={() => {
                    navigator.clipboard?.writeText(`{{${v.key}}}`);
                    toast.success(`Copied {{${v.key}}}`);
                  }}
                >
                  <span>{v.label}</span>
                  <code className="text-xs text-muted">{`{{${v.key}}}`}</code>
                </button>
              </li>
            ))}
          </ul>
        </Group>
      ))}
    </div>
  );
}

/* ---------------- dialogs ---------------- */

function PublishDialog({ open, onOpenChange, onPublish, loading }: { open: boolean; onOpenChange: (o: boolean) => void; onPublish: (note: string) => void; loading: boolean }) {
  const [note, setNote] = useState("");
  useEffect(() => {
    if (open) setNote("");
  }, [open]);
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Publish this design"
      description="Every PDF made from now on uses it. Documents already sent are not changed. The previous design stays under Versions."
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button loading={loading} onClick={() => onPublish(note.trim())}>
            <Send /> Publish
          </Button>
        </>
      }
    >
      <Field label="What changed (optional)" htmlFor="pb-note">
        <Input id="pb-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="New bank details, bigger logo" maxLength={200} />
      </Field>
    </Dialog>
  );
}

function VersionsDialog({ open, onOpenChange, template, fmt, onLoad, onRestore, loading }: { open: boolean; onOpenChange: (o: boolean) => void; template: DocTemplate; fmt: ReturnType<typeof useAuth>["fmt"]; onLoad: (d: Design) => void; onRestore: (v: number) => void; loading: boolean }) {
  const versions = [...(template.versions ?? [])].reverse();
  return (
    <Dialog open={open} onOpenChange={onOpenChange} size="lg" title="Versions" description="Each publish is kept (the last 30). Open one in the designer to look at it, or restore it straight away.">
      <ul className="divide-y divide-line">
        {versions.map((v) => (
          <li key={v.version} className="flex items-center justify-between gap-3 py-2.5 text-sm">
            <span>
              <span className="font-medium text-ink">Version {v.version}</span>
              {v.version === template.version && <Badge tone="success" className="ml-2">Published</Badge>}
              <span className="block text-xs text-muted">
                {fmt.dateTime(v.savedAt)} · {v.savedBy} · {v.note}
              </span>
            </span>
            <span className="flex gap-1.5">
              <Button size="sm" variant="ghost" onClick={() => onLoad(v.design)}>
                Open
              </Button>
              {v.version !== template.version && (
                <Button size="sm" variant="outline" loading={loading} onClick={() => onRestore(v.version)}>
                  Restore
                </Button>
              )}
            </span>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}

/* ---------------- small controls ---------------- */

function Group({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">{title}</h3>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
      <div className="mt-2 space-y-2">{children}</div>
    </section>
  );
}

function Num({ label, value, onChange, min, max, step = 1, hint }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; step?: number; hint?: string }) {
  const [v, setV] = useState(String(value));
  useEffect(() => setV(String(value)), [value]);
  const id = `n-${label.replace(/\W+/g, "-")}`;
  const commit = (s: string) => {
    const n = Number(s);
    if (!Number.isFinite(n)) return;
    const c = Math.max(min, Math.min(max, n));
    if (c !== value) onChange(c);
  };
  return (
    <Field label={label} htmlFor={id} hint={hint}>
      <Input
        id={id}
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step={step}
        value={v}
        onChange={(e) => {
          setV(e.target.value);
          const n = Number(e.target.value);
          if (e.target.value !== "" && Number.isFinite(n) && n >= min && n <= max) onChange(n);
        }}
        onBlur={(e) => (commit(e.target.value), setV(String(value)))}
        className="h-9"
      />
    </Field>
  );
}

function ColorField({ label, value, onChange, optional }: { label: string; value: string; onChange: (v: string) => void; optional?: boolean }) {
  const [txt, setTxt] = useState(value);
  useEffect(() => setTxt(value), [value]);
  const id = `c-${label.replace(/\W+/g, "-")}`;
  return (
    <Field label={label} htmlFor={id}>
      <div className="flex items-center gap-1.5">
        <input type="color" value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#ffffff"} onChange={(e) => onChange(e.target.value.toUpperCase())} className="h-9 w-10 shrink-0 cursor-pointer rounded border border-line bg-white p-0.5" aria-label={`${label} picker`} />
        <Input
          id={id}
          value={txt}
          placeholder={optional ? "Default" : "#000000"}
          onChange={(e) => {
            setTxt(e.target.value);
            if (/^#[0-9a-f]{6}$/i.test(e.target.value)) onChange(e.target.value.toUpperCase());
            if (optional && !e.target.value) onChange("");
          }}
          className="h-9 font-mono text-xs"
        />
        {optional && value && (
          <Button size="icon-sm" variant="ghost" aria-label="Clear" onClick={() => onChange("")}>
            <EyeOff />
          </Button>
        )}
      </div>
    </Field>
  );
}

function AlignField({ label, value, onChange }: { label: string; value: "left" | "center" | "right"; onChange: (v: "left" | "center" | "right") => void }) {
  const id = `a-${label.replace(/\W+/g, "-")}`;
  return (
    <Field label={label} htmlFor={id}>
      <Select id={id} value={value} onChange={(e) => onChange(e.target.value as "left" | "center" | "right")}>
        <option value="left">Left</option>
        <option value="center">Centre</option>
        <option value="right">Right</option>
      </Select>
    </Field>
  );
}
