"use client";

import { useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileText,
  History,
  Image as ImageIcon,
  Link2Off,
  Search,
  ThumbsDown,
  Upload,
  Video,
} from "lucide-react";
import { api, errorMessage, getAccessToken } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { CATEGORIES } from "@/lib/docs/categories";
import { renderMarkdown } from "@/lib/docs/markdown";
import type { DocArticle } from "@/lib/docs/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, PageHeader } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Segmented } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";

/* ChefoTech's documentation editor (super admins only).
   - Articles: every article, whether it comes from a file shipped with the portal or was
     written here. Editing a file article makes an editor copy that replaces it once published.
   - Health: broken links, articles never reviewed or reviewed long ago, empty categories,
     and the coverage matrix (what exists in ChefoTrack and where it is documented).
   - Feedback & search: "Was this helpful?" answers, comments, top and zero-result searches.
   - Media: screenshots and videos for articles. */

interface EditorRow {
  _id: string;
  docId: string;
  title: string;
  slug: string;
  category: string;
  status: "draft" | "published" | "archived";
  version: number;
  publishedVersion: number | null;
  publishAt: string | null;
  author: string;
  reviewer: string;
  reviewedAt: string | null;
  updatedBy: string;
  updatedAt: string;
}
interface VersionRow {
  _id: string;
  version: number;
  note: string;
  by: string;
  createdAt: string;
}
interface Media {
  _id: string;
  kind: "image" | "video";
  url: string;
  title: string;
  alt: string;
  captionsUrl: string;
  transcript: string;
  duration: string;
  module: string;
  replacedBy: string | null;
  by: string;
  createdAt: string;
}

type Tab = "articles" | "health" | "insights" | "media";

async function refreshSite() {
  const t = getAccessToken();
  if (!t) return;
  await fetch("/api/docs/revalidate", { method: "POST", headers: { Authorization: `Bearer ${t}` } }).catch(() => {});
}

export function DocsAdmin({ files, coverage }: { files: DocArticle[]; coverage: { name: string; body: string }[] }) {
  const [tab, setTab] = useState<Tab>("articles");
  const [editing, setEditing] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const rows = useQuery({ queryKey: ["admin", "docs"], queryFn: () => api.get<{ items: EditorRow[] }>("/admin/docs/articles") });

  if (editing || creating) {
    return (
      <Editor
        docId={editing}
        file={files.find((f) => f.id === editing) ?? null}
        files={files}
        onClose={() => {
          setEditing(null);
          setCreating(false);
        }}
      />
    );
  }

  return (
    <>
      <PageHeader
        title="Documentation"
        description="The public help centre at /docs. Edit or write articles, publish them, and see what readers search for and which pages are not helping."
        actions={
          <>
            <Button asChild variant="outline">
              <a href="/docs" target="_blank" rel="noreferrer">
                <ExternalLink /> Open /docs
              </a>
            </Button>
            <Button onClick={() => setCreating(true)}>
              <FileText /> New article
            </Button>
          </>
        }
      />
      <div className="mb-4">
        <Segmented
          value={tab}
          onChange={(v) => setTab(v as Tab)}
          options={[
            { value: "articles", label: "Articles" },
            { value: "health", label: "Health & coverage" },
            { value: "insights", label: "Feedback & searches" },
            { value: "media", label: "Media" },
          ]}
        />
      </div>
      {rows.isError ? (
        <ErrorState error={rows.error} onRetry={() => rows.refetch()} />
      ) : tab === "articles" ? (
        <ArticleList files={files} rows={rows.data?.items} loading={rows.isLoading} onOpen={setEditing} />
      ) : tab === "health" ? (
        <Health files={files} rows={rows.data?.items ?? []} coverage={coverage} onOpen={setEditing} />
      ) : tab === "insights" ? (
        <Insights files={files} onOpen={setEditing} />
      ) : (
        <MediaLibrary />
      )}
    </>
  );
}

const statusTone = (s: string) => (s === "published" ? "success" : s === "archived" ? "neutral" : "warning");

function ArticleList({ files, rows, loading, onOpen }: { files: DocArticle[]; rows?: EditorRow[]; loading: boolean; onOpen: (id: string) => void }) {
  const { fmt } = useAuth();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const list = useMemo(() => {
    const byId = new Map<string, { id: string; title: string; slug: string; category: string; file: boolean; row?: EditorRow; reviewed: string | null; featureStatus: string }>();
    for (const f of files) byId.set(f.id, { id: f.id, title: f.title, slug: f.slug, category: f.category, file: true, reviewed: f.reviewed, featureStatus: f.status });
    for (const r of rows ?? []) {
      const prev = byId.get(r.docId);
      byId.set(r.docId, { id: r.docId, title: r.title, slug: r.slug, category: r.category, file: !!prev?.file, row: r, reviewed: r.reviewedAt?.slice(0, 10) ?? prev?.reviewed ?? null, featureStatus: prev?.featureStatus ?? "available" });
    }
    const n = q.trim().toLowerCase();
    return [...byId.values()]
      .filter((x) => (!cat || x.category === cat) && (!n || `${x.title} ${x.slug}`.toLowerCase().includes(n)))
      .sort((a, b) => a.category.localeCompare(b.category) || a.title.localeCompare(b.title));
  }, [files, rows, q, cat]);

  return (
    <Card>
      <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input className="pl-9" placeholder="Title or address" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Select value={cat} onChange={(e) => setCat(e.target.value)} className="w-full sm:w-64">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c.key} value={c.key}>
              {c.title}
            </option>
          ))}
        </Select>
        <span className="ml-auto text-sm text-muted">{list.length} articles</span>
      </div>
      {loading ? (
        <div className="space-y-2 p-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12" />
          ))}
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {list.map((x) => (
            <li key={x.id}>
              <button onClick={() => onOpen(x.id)} className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 text-left hover:bg-surface/60">
                <span className="min-w-0 flex-1">
                  <span className="font-medium text-ink">{x.title}</span>
                  <span className="block text-xs text-muted">/docs/{x.slug}</span>
                </span>
                {x.featureStatus !== "available" && <Badge tone="accent">{x.featureStatus === "planned" ? "Planned" : "In development"}</Badge>}
                {x.row ? (
                  <Badge tone={statusTone(x.row.status)}>
                    {x.row.status === "published" ? (x.row.publishAt && new Date(x.row.publishAt) > new Date() ? `Scheduled ${fmt.date(x.row.publishAt)}` : `Edited · v${x.row.publishedVersion}`) : x.row.status === "archived" ? "Taken down" : `Draft v${x.row.version}`}
                  </Badge>
                ) : (
                  <Badge tone="brand">From file</Badge>
                )}
                {x.row && x.row.status === "published" && x.row.version !== x.row.publishedVersion && <Badge tone="warning">Unpublished changes</Badge>}
                <span className="w-32 text-right text-xs text-muted">{x.reviewed ? `Reviewed ${x.reviewed}` : "Never reviewed"}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/* ---------------- editor ---------------- */

interface Form {
  title: string;
  slug: string;
  category: string;
  order: number;
  description: string;
  audience: string;
  module: string;
  permissions: string;
  featureStatus: "available" | "in_development" | "planned";
  keywords: string;
  related: string;
  body: string;
  note: string;
}
const split = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

function Editor({ docId, file, files, onClose }: { docId: string | null; file: DocArticle | null; files: DocArticle[]; onClose: () => void }) {
  const qc = useQueryClient();
  const { fmt, me } = useAuth();
  const [id, setId] = useState(docId ?? "");
  const detail = useQuery({
    queryKey: ["admin", "docs", docId],
    queryFn: () => api.get<{ article: (EditorRow & Record<string, unknown>) | null; versions: VersionRow[] }>(`/admin/docs/articles/${docId}`),
    enabled: !!docId,
  });
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState("");
  const [when, setWhen] = useState("");
  const [preview, setPreview] = useState(true);
  const [pickMedia, setPickMedia] = useState(false);
  const body = useRef<HTMLTextAreaElement>(null);

  const a = detail.data?.article;
  // Fill the form once: from the editor copy if there is one, else from the file.
  if (!form && (!docId || detail.isSuccess)) {
    const src = a
      ? {
          title: String(a.title ?? ""),
          slug: String(a.slug ?? ""),
          category: String(a.category ?? ""),
          order: Number(a.order ?? 100),
          description: String(a.description ?? ""),
          audience: ((a.audience as string[]) ?? []).join(", "),
          module: String(a.module ?? ""),
          permissions: ((a.permissions as string[]) ?? []).join(", "),
          featureStatus: (a.featureStatus as Form["featureStatus"]) ?? "available",
          keywords: ((a.keywords as string[]) ?? []).join(", "),
          related: ((a.related as string[]) ?? []).join(", "),
          body: String(a.body ?? ""),
        }
      : file
        ? {
            title: file.title,
            slug: file.slug,
            category: file.category,
            order: file.order,
            description: file.description,
            audience: file.audience.join(", "),
            module: file.module,
            permissions: file.permissions.join(", "),
            featureStatus: file.status,
            keywords: file.keywords.join(", "),
            related: file.related.join(", "),
            body: file.body,
          }
        : { title: "", slug: "", category: "getting-started", order: 100, description: "", audience: "owner, admin", module: "", permissions: "", featureStatus: "available" as const, keywords: "", related: "", body: "## What it does\n\n## Who can use it\n\n## Where to find it\n\n## Step by step\n\n1. \n\n## What happens next\n\n## Troubleshooting\n" };
    setForm({ ...src, note: "" });
  }

  const rendered = useMemo(() => (form && preview ? renderMarkdown(form.body) : null), [form, preview]);
  const brokenLinks = useMemo(() => {
    if (!form) return [];
    const slugs = new Set(files.map((f) => f.slug));
    return [...form.body.matchAll(/\]\(\/docs\/([a-z0-9-]+\/[a-z0-9-]+)/g)].map((m) => m[1]).filter((s) => !slugs.has(s) && s !== form.slug);
  }, [form, files]);

  if (docId && detail.isLoading) return <Skeleton className="h-96" />;
  if (detail.isError) return <ErrorState error={detail.error} onRetry={() => detail.refetch()} />;
  if (!form) return null;

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm({ ...form, [k]: v });
  const payload = () => ({
    title: form.title,
    slug: form.slug,
    category: form.category,
    order: Number(form.order) || 100,
    description: form.description,
    audience: split(form.audience),
    module: form.module,
    permissions: split(form.permissions),
    featureStatus: form.featureStatus,
    keywords: split(form.keywords),
    related: split(form.related),
    body: form.body,
    note: form.note,
  });
  const run = async (label: string, fn: () => Promise<unknown>, ok: string, refresh = false) => {
    setBusy(label);
    try {
      await fn();
      toast.success(ok);
      qc.invalidateQueries({ queryKey: ["admin", "docs"] });
      if (refresh) await refreshSite();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };
  const theId = docId ?? id;
  const save = () => {
    if (!theId) return toast.error("Give the article an id first (lower-case letters, digits and dashes).");
    return run("save", () => api.put(`/admin/docs/articles/${theId}`, payload()), "Draft saved");
  };
  const insert = (text: string) => {
    const el = body.current;
    if (!el) return set("body", `${form.body}\n\n${text}\n`);
    const s = el.selectionStart;
    set("body", `${form.body.slice(0, s)}${text}${form.body.slice(el.selectionEnd)}`);
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button variant="ghost" onClick={onClose}>
          <ArrowLeft /> All articles
        </Button>
        <h1 className="text-lg font-semibold">{form.title || "New article"}</h1>
        {a && <Badge tone={statusTone(a.status)}>{a.status === "published" ? `Published v${a.publishedVersion}` : a.status === "archived" ? "Taken down" : `Draft v${a.version}`}</Badge>}
        {!a && file && <Badge tone="brand">From file — saving makes an editor copy</Badge>}
        <div className="ml-auto flex flex-wrap gap-2">
          {form.slug && (
            <Button asChild variant="outline" size="sm">
              <a href={`/docs/${form.slug}`} target="_blank" rel="noreferrer">
                <ExternalLink /> View live
              </a>
            </Button>
          )}
          <Button variant="outline" size="sm" loading={busy === "save"} onClick={save}>
            Save draft
          </Button>
          <Button
            size="sm"
            loading={busy === "publish"}
            onClick={() =>
              run(
                "publish",
                async () => {
                  await api.put(`/admin/docs/articles/${theId}`, payload());
                  await api.post(`/admin/docs/articles/${theId}/publish`, when ? { publishAt: new Date(when).toISOString() } : {});
                },
                when ? "Saved and scheduled" : "Published — live within a minute",
                true,
              )
            }
            disabled={!theId}
          >
            <CheckCircle2 /> {when ? "Schedule" : "Publish"}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card className="space-y-4 p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            {!docId && (
              <Field label="Article id" hint="Permanent. Lower-case letters, digits and dashes." htmlFor="d-id">
                <Input id="d-id" value={id} onChange={(e) => setId(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} placeholder="e.g. attendance-night-shift" />
              </Field>
            )}
            <Field label="Title" htmlFor="d-title">
              <Input id="d-title" value={form.title} onChange={(e) => set("title", e.target.value)} />
            </Field>
            <Field label="Address" hint="category/name — the page is /docs/<address>" htmlFor="d-slug">
              <Input id="d-slug" value={form.slug} onChange={(e) => set("slug", e.target.value)} placeholder="attendance/night-shifts" />
            </Field>
            <Field label="Category" htmlFor="d-cat">
              <Select id="d-cat" value={form.category} onChange={(e) => set("category", e.target.value)}>
                {CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.title}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Order in category" htmlFor="d-order">
              <Input id="d-order" type="number" value={form.order} onChange={(e) => set("order", Number(e.target.value))} />
            </Field>
            <Field label="Feature status" hint="Never mark a feature available unless it is in the product." htmlFor="d-fs">
              <Select id="d-fs" value={form.featureStatus} onChange={(e) => set("featureStatus", e.target.value as Form["featureStatus"])}>
                <option value="available">Available</option>
                <option value="in_development">In development</option>
                <option value="planned">Planned</option>
              </Select>
            </Field>
            <Field label="Module" hint="e.g. attendance, billing" htmlFor="d-mod">
              <Input id="d-mod" value={form.module} onChange={(e) => set("module", e.target.value)} />
            </Field>
          </div>
          <Field label="Summary" hint="One or two sentences; shown under the title, in search and to AI assistants." htmlFor="d-desc">
            <Textarea id="d-desc" rows={2} maxLength={400} value={form.description} onChange={(e) => set("description", e.target.value)} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Who it is for" hint="owner, admin, supervisor, manager, accountant, employee" htmlFor="d-aud">
              <Input id="d-aud" value={form.audience} onChange={(e) => set("audience", e.target.value)} />
            </Field>
            <Field label="Permissions needed" hint="Comma-separated permission keys" htmlFor="d-perm">
              <Input id="d-perm" value={form.permissions} onChange={(e) => set("permissions", e.target.value)} />
            </Field>
            <Field label="Search keywords" hint="Other words people use, comma-separated" htmlFor="d-kw">
              <Input id="d-kw" value={form.keywords} onChange={(e) => set("keywords", e.target.value)} />
            </Field>
            <Field label="Related articles" hint="Addresses, comma-separated" htmlFor="d-rel">
              <Input id="d-rel" value={form.related} onChange={(e) => set("related", e.target.value)} />
            </Field>
          </div>
          <div>
            <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
              <span className="mr-auto text-sm font-medium">Article (Markdown)</span>
              <Button size="sm" variant="ghost" onClick={() => insert("\n> [!TIP]\n> \n")}>
                Tip
              </Button>
              <Button size="sm" variant="ghost" onClick={() => insert("\n> [!WARNING]\n> \n")}>
                Warning
              </Button>
              <Button size="sm" variant="ghost" onClick={() => insert("\n```flow\nStep one -> Step two -> Step three\n```\n")}>
                Flow
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setPickMedia(true)}>
                <ImageIcon /> Media
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setPreview((p) => !p)}>
                {preview ? "Hide preview" : "Preview"}
              </Button>
            </div>
            <Textarea ref={body} rows={28} value={form.body} onChange={(e) => set("body", e.target.value)} className="font-mono text-[13px] leading-relaxed" spellCheck />
            {brokenLinks.length > 0 && (
              <p className="mt-2 flex items-center gap-1.5 text-sm text-danger-600">
                <Link2Off className="size-4" /> Links to pages that do not exist: {brokenLinks.join(", ")}
              </p>
            )}
          </div>
          <div className="grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
            <Field label="What changed (for the version history)" htmlFor="d-note">
              <Input id="d-note" value={form.note} onChange={(e) => set("note", e.target.value)} placeholder="e.g. New screenshot of the zones page" maxLength={300} />
            </Field>
            <Field label="Publish later (optional)" hint="Leave empty to publish now." htmlFor="d-when">
              <Input id="d-when" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
            </Field>
          </div>
          {a && (
            <div className="flex flex-wrap gap-2 border-t border-line pt-4">
              <Button
                size="sm"
                variant="outline"
                loading={busy === "review"}
                onClick={() => run("review", () => api.post(`/admin/docs/articles/${theId}/review`, { reviewer: me?.user?.name ?? "ChefoTech" }), "Marked as reviewed today", true)}
              >
                <CheckCircle2 /> I checked this against the product
              </Button>
              {a.status === "published" && (
                <Button size="sm" variant="outline" loading={busy === "unpub"} onClick={() => run("unpub", () => api.post(`/admin/docs/articles/${theId}/unpublish`), "Unpublished — the file version shows again", true)}>
                  Unpublish my edit
                </Button>
              )}
              <Button size="sm" variant="danger-outline" loading={busy === "arch"} onClick={() => run("arch", () => api.post(`/admin/docs/articles/${theId}/archive`, {}), "Taken off the site", true)}>
                Take off the site
              </Button>
              <Button
                size="sm"
                variant="ghost"
                loading={busy === "del"}
                onClick={() =>
                  confirm("Delete the editor copy? The site goes back to the file version (if there is one). Saved versions are kept.") &&
                  run("del", () => api.delete(`/admin/docs/articles/${theId}`), "Editor copy deleted", true).then(onClose)
                }
              >
                Delete editor copy
              </Button>
            </div>
          )}
          {!a && file && (
            <div className="border-t border-line pt-4">
              <Button size="sm" variant="danger-outline" loading={busy === "arch"} onClick={() => run("arch", () => api.post(`/admin/docs/articles/${file.id}/archive`, { title: file.title, slug: file.slug, category: file.category }), "Taken off the site", true)}>
                Take this file article off the site
              </Button>
            </div>
          )}
        </Card>

        <div className="space-y-4">
          {preview && rendered && (
            <Card className="max-h-[1100px] overflow-y-auto p-6">
              <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-muted">Preview</p>
              <h1 className="text-2xl font-bold">{form.title}</h1>
              <p className="mt-2 text-muted">{form.description}</p>
              <div className="doc-prose mt-6" dangerouslySetInnerHTML={{ __html: rendered.html }} />
            </Card>
          )}
          {detail.data && detail.data.versions.length > 0 && (
            <Card className="p-5">
              <p className="mb-3 flex items-center gap-2 font-semibold">
                <History className="size-4" /> Version history
              </p>
              <ul className="divide-y divide-line text-sm">
                {detail.data.versions.map((v) => (
                  <li key={v._id} className="flex items-center gap-3 py-2">
                    <span className="w-10 font-mono text-muted">v{v.version}</span>
                    <span className="min-w-0 flex-1">
                      {v.note || <span className="text-muted">No note</span>}
                      <span className="block text-xs text-muted">
                        {v.by} · {fmt.dateTime(v.createdAt)}
                        {a?.publishedVersion === v.version ? " · live" : ""}
                      </span>
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        run("restore", async () => {
                          await api.post(`/admin/docs/articles/${theId}/restore`, { version: v.version });
                          const d = await api.get<{ version: Record<string, unknown> }>(`/admin/docs/articles/${theId}/versions/${v.version}`);
                          setForm({ ...form, body: String(d.version.body ?? ""), title: String(d.version.title ?? form.title), description: String(d.version.description ?? ""), note: "" });
                        }, `Version ${v.version} restored as a new draft`)
                      }
                    >
                      Restore
                    </Button>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
      <MediaPicker open={pickMedia} onClose={() => setPickMedia(false)} onPick={(m) => (insert(mediaSnippet(m)), setPickMedia(false))} />
    </>
  );
}

function mediaSnippet(m: Media) {
  if (m.kind === "image") return `\n![${m.alt}](${m.url} "${m.title.replace(/"/g, "'")}")\n`;
  return `\n\`\`\`video\ntitle: ${m.title}\nsrc: ${m.url}\n${m.captionsUrl ? `captions: ${m.captionsUrl}\n` : ""}${m.duration ? `duration: ${m.duration}\n` : ""}${m.transcript ? `transcript: ${m.transcript.replace(/\n+/g, "\n")}\n` : ""}\`\`\`\n`;
}

/* ---------------- health ---------------- */

function Health({ files, rows, coverage, onOpen }: { files: DocArticle[]; rows: EditorRow[]; coverage: { name: string; body: string }[]; onOpen: (id: string) => void }) {
  const slugs = new Set([...files.map((f) => f.slug), ...rows.filter((r) => r.status !== "archived").map((r) => r.slug)]);
  const broken = files.flatMap((f) =>
    [...f.body.matchAll(/\]\(\/docs\/([a-z0-9-]+\/[a-z0-9-]+)/g), ...f.related.map((r) => [r, r.replace(/^\/?docs\//, "").replace(/#.*$/, "")] as unknown as RegExpMatchArray)]
      .map((m) => m[1])
      .filter((s) => !slugs.has(s))
      .map((s) => ({ from: f, to: s })),
  );
  const reviewed = new Map(rows.map((r) => [r.docId, r.reviewedAt?.slice(0, 10) ?? null]));
  const stale = files.filter((f) => {
    const d = reviewed.get(f.id) ?? f.reviewed;
    return !d || Date.now() - new Date(d).getTime() > 183 * 86400_000;
  });
  const used = new Set(files.map((f) => f.category));
  const empty = CATEGORIES.filter((c) => !used.has(c.key));
  const notAvailable = files.filter((f) => f.status !== "available");
  const [cov, setCov] = useState(coverage[0]?.name ?? "");
  const covDoc = coverage.find((c) => c.name === cov);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Articles" value={files.length} />
        <Stat label="Broken links" value={broken.length} warn={broken.length > 0} />
        <Stat label="Not reviewed in 6 months" value={stale.length} warn={stale.length > 0} />
        <Stat label="Planned / in development" value={notAvailable.length} />
      </div>
      {broken.length > 0 && (
        <Card className="p-5">
          <p className="mb-2 flex items-center gap-2 font-semibold text-danger-600">
            <Link2Off className="size-4" /> Broken links
          </p>
          <ul className="space-y-1 text-sm">
            {broken.map((b, i) => (
              <li key={i}>
                <button className="text-brand-600 hover:underline" onClick={() => onOpen(b.from.id)}>
                  {b.from.title}
                </button>{" "}
                links to <code>/docs/{b.to}</code>, which does not exist.
              </li>
            ))}
          </ul>
        </Card>
      )}
      {empty.length > 0 && (
        <Card className="p-5 text-sm">
          <p className="mb-1 flex items-center gap-2 font-semibold">
            <AlertTriangle className="size-4 text-accent-600" /> Categories with no articles
          </p>
          {empty.map((c) => c.title).join(", ")}
        </Card>
      )}
      <Card className="p-5">
        <p className="mb-2 font-semibold">Needs a review</p>
        <p className="mb-3 text-sm text-muted">Open each one, check it against the product, then press “I checked this against the product”. Readers see the review date.</p>
        <ul className="grid gap-1 text-sm sm:grid-cols-2">
          {stale.slice(0, 200).map((f) => (
            <li key={f.id}>
              <button className="text-left text-brand-600 hover:underline" onClick={() => onOpen(f.id)}>
                {f.title}
              </button>{" "}
              <span className="text-xs text-muted">{reviewed.get(f.id) ?? f.reviewed ?? "never"}</span>
            </li>
          ))}
        </ul>
      </Card>
      {coverage.length > 0 && (
        <Card className="p-5">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <p className="font-semibold">Coverage matrix</p>
            <Select value={cov} onChange={(e) => setCov(e.target.value)} className="w-auto">
              {coverage.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </Select>
            <span className="text-sm text-muted">Every topic, whether ChefoTrack has it, and where it is documented.</span>
          </div>
          {covDoc && <div className="doc-prose text-sm" dangerouslySetInnerHTML={{ __html: renderMarkdown(covDoc.body).html }} />}
        </Card>
      )}
    </div>
  );
}

function Stat({ label, value, warn }: { label: string; value: number; warn?: boolean }) {
  return (
    <Card className="p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${warn ? "text-danger-600" : ""}`}>{value}</p>
    </Card>
  );
}

/* ---------------- insights ---------------- */

interface InsightsData {
  feedback: { _id: string; yes: number; no: number }[];
  comments: { _id: string; docId: string; helpful: boolean; comment: string; path: string; createdAt: string }[];
  topSearches: { _id: string; n: number; results: number }[];
  noResults: { _id: string; n: number }[];
  picked: { _id: string; n: number }[];
  totals: { feedback: number; searches: number };
}

function Insights({ files, onOpen }: { files: DocArticle[]; onOpen: (id: string) => void }) {
  const { fmt } = useAuth();
  const [days, setDays] = useState("90");
  const q = useQuery({ queryKey: ["admin", "docs", "insights", days], queryFn: () => api.get<InsightsData>("/admin/docs/insights", { days }) });
  const title = (id: string) => files.find((f) => f.id === id)?.title ?? id;
  const titleBySlug = (s: string) => files.find((f) => f.slug === s)?.title ?? s;
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  if (!q.data) return <Skeleton className="h-64" />;
  const d = q.data;
  const unhelpful = d.feedback.filter((f) => f.no > 0);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Segmented value={days} onChange={setDays} options={[{ value: "7", label: "7 days" }, { value: "30", label: "30 days" }, { value: "90", label: "90 days" }, { value: "365", label: "1 year" }]} />
        <span className="text-sm text-muted">
          {d.totals.searches} searches · {d.totals.feedback} feedback answers
        </span>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <p className="mb-3 flex items-center gap-2 font-semibold">
            <ThumbsDown className="size-4" /> Pages readers found unhelpful
          </p>
          {unhelpful.length ? (
            <ul className="divide-y divide-line text-sm">
              {unhelpful.map((f) => (
                <li key={f._id} className="flex items-center gap-3 py-2">
                  <button className="flex-1 text-left text-brand-600 hover:underline" onClick={() => onOpen(f._id)}>
                    {title(f._id)}
                  </button>
                  <Badge tone="danger">{f.no} no</Badge>
                  <Badge tone="success">{f.yes} yes</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Nobody has said a page was unhelpful in this period.</p>
          )}
        </Card>
        <Card className="p-5">
          <p className="mb-3 flex items-center gap-2 font-semibold">
            <Search className="size-4" /> Searches with no results — write these next
          </p>
          {d.noResults.length ? (
            <ul className="flex flex-wrap gap-2 text-sm">
              {d.noResults.map((s) => (
                <li key={s._id} className="rounded-full border border-line px-3 py-1">
                  {s._id} <span className="text-muted">×{s.n}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Every search found something.</p>
          )}
        </Card>
        <Card className="p-5">
          <p className="mb-3 font-semibold">Most searched</p>
          <ul className="divide-y divide-line text-sm">
            {d.topSearches.map((s) => (
              <li key={s._id} className="flex justify-between py-1.5">
                <span>{s._id}</span>
                <span className="text-muted">
                  ×{s.n} · {Math.round(s.results)} results
                </span>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-5">
          <p className="mb-3 font-semibold">Most opened from search</p>
          <ul className="divide-y divide-line text-sm">
            {d.picked.map((s) => (
              <li key={s._id} className="flex justify-between py-1.5">
                <span>{titleBySlug(s._id)}</span>
                <span className="text-muted">×{s.n}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <Card className="p-5">
        <p className="mb-3 font-semibold">Comments from readers</p>
        {d.comments.length ? (
          <ul className="divide-y divide-line text-sm">
            {d.comments.map((c) => (
              <li key={c._id} className="py-2.5">
                <span className="flex items-center gap-2 text-xs text-muted">
                  <Badge tone={c.helpful ? "success" : "danger"}>{c.helpful ? "Helpful" : "Not helpful"}</Badge>
                  {title(c.docId)} · {fmt.ago(c.createdAt)}
                </span>
                <p className="mt-1 whitespace-pre-wrap">{c.comment}</p>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={<BookOpen />} title="No comments yet" />
        )}
      </Card>
    </div>
  );
}

/* ---------------- media ---------------- */

function useMedia() {
  return useQuery({ queryKey: ["admin", "docs", "media"], queryFn: () => api.get<{ items: Media[] }>("/admin/docs/media") });
}

function MediaLibrary() {
  const q = useMedia();
  const [adding, setAdding] = useState(false);
  return (
    <Card>
      <div className="flex items-center justify-between border-b border-line p-4">
        <p className="text-sm text-muted">Screenshots and videos for articles. Use real screens from a demo company — never a customer&apos;s data.</p>
        <Button onClick={() => setAdding(true)}>
          <Upload /> Add media
        </Button>
      </div>
      {q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !q.data ? (
        <Skeleton className="m-4 h-40" />
      ) : !q.data.items.length ? (
        <EmptyState icon={<ImageIcon />} title="No media yet" description="Upload a screenshot or add a video link, then insert it into an article from the editor." />
      ) : (
        <MediaGrid items={q.data.items} />
      )}
      <AddMedia open={adding} onClose={() => setAdding(false)} />
    </Card>
  );
}

function MediaGrid({ items, onPick }: { items: Media[]; onPick?: (m: Media) => void }) {
  return (
    <ul className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((m) => (
        <li key={m._id} className={`overflow-hidden rounded-xl border border-line ${m.replacedBy ? "opacity-50" : ""}`}>
          <div className="grid aspect-video place-items-center bg-surface">
            {m.kind === "image" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={m.url} alt={m.alt} className="h-full w-full object-contain" />
            ) : (
              <Video className="size-10 text-muted" />
            )}
          </div>
          <div className="space-y-1 p-3 text-sm">
            <p className="font-medium">{m.title || "(no title)"}</p>
            <p className="line-clamp-2 text-xs text-muted">{m.kind === "image" ? m.alt : [m.duration, m.captionsUrl ? "captions" : "no captions", m.transcript ? "transcript" : "no transcript"].filter(Boolean).join(" · ")}</p>
            {m.replacedBy && <Badge tone="neutral">Replaced</Badge>}
            <div className="flex gap-2 pt-1">
              {onPick ? (
                <Button size="sm" onClick={() => onPick(m)}>
                  Insert
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => navigator.clipboard.writeText(mediaSnippet(m).trim()).then(() => toast.success("Copied — paste it into an article"))}
                >
                  <Copy /> Copy Markdown
                </Button>
              )}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

function MediaPicker({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (m: Media) => void }) {
  const q = useMedia();
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()} title="Insert media" size="lg">
      {!q.data ? <Skeleton className="h-40" /> : q.data.items.length ? <MediaGrid items={q.data.items.filter((m) => !m.replacedBy)} onPick={onPick} /> : <p className="p-4 text-sm text-muted">Add media in the Media tab first.</p>}
    </Dialog>
  );
}

function AddMedia({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [f, setF] = useState({ kind: "image", url: "", title: "", alt: "", captionsUrl: "", transcript: "", duration: "", module: "" });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f, v: string) => setF({ ...f, [k]: v });
  const submit = async () => {
    setBusy(true);
    try {
      const meta = Object.fromEntries(Object.entries(f).filter(([k, v]) => v && (file ? k !== "url" && k !== "kind" : true)));
      if (file) await api.upload("/admin/docs/media", "file", file, meta as Record<string, string>);
      else await api.post("/admin/docs/media", meta);
      toast.success("Added to the media library");
      qc.invalidateQueries({ queryKey: ["admin", "docs", "media"] });
      setFile(null);
      setF({ kind: "image", url: "", title: "", alt: "", captionsUrl: "", transcript: "", duration: "", module: "" });
      onClose();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const isVideo = file ? file.type.startsWith("video/") : f.kind === "video";
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title="Add media"
      description="Upload a screenshot (PNG, JPEG, WebP up to 8 MB) or a short video (MP4/WebM up to 60 MB), or add a YouTube/Vimeo link."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={busy} onClick={submit}>
            Add
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Field label="File" htmlFor="m-file" hint="Or leave empty and give a link below.">
          <Input id="m-file" type="file" accept="image/png,image/jpeg,image/webp,video/mp4,video/webm" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </Field>
        {!file && (
          <div className="grid gap-3 sm:grid-cols-[8rem_1fr]">
            <Field label="Kind" htmlFor="m-kind">
              <Select id="m-kind" value={f.kind} onChange={(e) => set("kind", e.target.value)}>
                <option value="image">Image</option>
                <option value="video">Video</option>
              </Select>
            </Field>
            <Field label="Link" htmlFor="m-url">
              <Input id="m-url" value={f.url} onChange={(e) => set("url", e.target.value)} placeholder="https://www.youtube.com/watch?v=…" />
            </Field>
          </div>
        )}
        <Field label="Title" htmlFor="m-title">
          <Input id="m-title" value={f.title} onChange={(e) => set("title", e.target.value)} />
        </Field>
        {!isVideo && (
          <Field label="Describe the picture" hint="Required. What it shows, e.g. “Zones page with the Add zone button”." htmlFor="m-alt">
            <Input id="m-alt" value={f.alt} onChange={(e) => set("alt", e.target.value)} />
          </Field>
        )}
        {isVideo && (
          <>
            <div className="grid gap-3 sm:grid-cols-[8rem_1fr]">
              <Field label="Duration" htmlFor="m-dur">
                <Input id="m-dur" value={f.duration} onChange={(e) => set("duration", e.target.value)} placeholder="2:35" />
              </Field>
              <Field label="Captions file (.vtt) link" htmlFor="m-cap">
                <Input id="m-cap" value={f.captionsUrl} onChange={(e) => set("captionsUrl", e.target.value)} />
              </Field>
            </div>
            <Field label="Transcript" hint="Every video needs one, for people who cannot watch or hear it, and for search." htmlFor="m-tr">
              <Textarea id="m-tr" rows={5} value={f.transcript} onChange={(e) => set("transcript", e.target.value)} />
            </Field>
          </>
        )}
      </div>
    </Dialog>
  );
}
