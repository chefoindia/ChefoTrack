"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Clock, CornerDownLeft, FileText, Search, TrendingUp, X } from "lucide-react";
import { highlight, POPULAR_SEARCHES, prepare, search, suggest, type SearchDoc, type SearchHit } from "@/lib/docs/search";
import { cn } from "@/lib/utils";

/* The docs search: a Ctrl+K dialog anywhere in /docs, and the full results page.
   The index is one JSON file fetched once; searching happens in the browser. */

let indexPromise: Promise<ReturnType<typeof prepare>> | null = null;
export function loadIndex() {
  indexPromise ??= fetch("/docs/search.json")
    .then((r) => (r.ok ? (r.json() as Promise<SearchDoc[]>) : []))
    .then(prepare)
    .catch(() => {
      indexPromise = null;
      return prepare([]);
    });
  return indexPromise;
}

const RECENT_KEY = "ct-docs-recent";
export function recentSearches(): string[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]").slice(0, 6);
  } catch {
    return [];
  }
}
export function rememberSearch(q: string) {
  try {
    const list = [q, ...recentSearches().filter((x) => x !== q)].slice(0, 6);
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch {
    /* private mode */
  }
}

/** Tell ChefoTech what was searched (no personal data: the words and the result count). */
export function logSearch(q: string, results: number, picked = "") {
  const body = JSON.stringify({ q: q.slice(0, 120), results, picked });
  try {
    fetch("/api/v1/public/docs/searches", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
  } catch {
    /* ignore */
  }
}

export const hitHref = (h: SearchHit) => `/docs/${h.doc.slug}${h.anchor ? `#${h.anchor.id}` : ""}`;

export function useDocsSearch(query: string) {
  const [index, setIndex] = useState<ReturnType<typeof prepare> | null>(null);
  useEffect(() => {
    let live = true;
    loadIndex().then((i) => live && setIndex(i));
    return () => {
      live = false;
    };
  }, []);
  const hits = useMemo(() => (index ? search(index, query) : []), [index, query]);
  const didYouMean = useMemo(() => (index && query.trim().length > 2 && hits.length === 0 ? suggest(index, query) : null), [index, query, hits.length]);
  return { ready: !!index, hits, didYouMean };
}

export function SearchTrigger({ className, large }: { className?: string; large?: boolean }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !/input|textarea|select/i.test((e.target as HTMLElement)?.tagName))) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        onMouseEnter={() => void loadIndex()}
        className={cn(
          "flex w-full items-center gap-2.5 rounded-xl border border-line bg-white text-left text-muted shadow-sm transition hover:border-brand-300",
          large ? "h-14 px-5 text-base" : "h-10 px-3 text-sm",
          className,
        )}
        aria-label="Search the documentation"
      >
        <Search className={large ? "size-5 text-brand-500" : "size-4"} />
        <span className="flex-1 truncate">{large ? "Search: e.g. “add employee”, “battery”, “GST invoice”" : "Search docs"}</span>
        <kbd className="hidden rounded border border-line bg-surface px-1.5 py-0.5 text-[11px] font-medium sm:inline">Ctrl K</kbd>
      </button>
      {open && <SearchDialog onClose={() => setOpen(false)} />}
    </>
  );
}

function SearchDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const { hits, didYouMean, ready } = useDocsSearch(q);
  const input = useRef<HTMLInputElement>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const logged = useRef("");

  useEffect(() => {
    input.current?.focus();
    setRecent(recentSearches());
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);
  useEffect(() => setActive(0), [q]);

  // Log a search once the person stops typing for a moment.
  useEffect(() => {
    const t = q.trim();
    if (t.length < 3 || !ready) return;
    const id = setTimeout(() => {
      if (logged.current !== t) {
        logged.current = t;
        logSearch(t, hits.length);
      }
    }, 1500);
    return () => clearTimeout(id);
  }, [q, hits.length, ready]);

  const go = useCallback(
    (h: SearchHit) => {
      const t = q.trim();
      if (t) {
        rememberSearch(t);
        logSearch(t, hits.length, h.doc.slug);
        logged.current = t;
      }
      onClose();
      router.push(hitHref(h));
    },
    [q, hits.length, onClose, router],
  );

  const all = () => {
    const t = q.trim();
    if (!t) return;
    rememberSearch(t);
    onClose();
    router.push(`/docs/search?q=${encodeURIComponent(t)}`);
  };

  const shown = hits.slice(0, 8);
  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center bg-ink/40 p-3 pt-[8vh] backdrop-blur-[2px]" onMouseDown={onClose} role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search the documentation"
        className="flex max-h-[80vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="size-5 text-brand-500" />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              else if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, shown.length));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === "Enter") {
                e.preventDefault();
                if (shown[active]) go(shown[active]);
                else all();
              }
            }}
            placeholder="What do you need help with?"
            className="h-14 flex-1 bg-transparent text-base outline-none placeholder:text-muted"
            aria-label="Search"
            role="combobox"
            aria-expanded={shown.length > 0}
            aria-controls="docs-search-results"
          />
          <button onClick={onClose} className="rounded-md p-1 text-muted hover:bg-surface" aria-label="Close search">
            <X className="size-5" />
          </button>
        </div>
        <div className="overflow-y-auto p-2" id="docs-search-results" role="listbox">
          {!q.trim() ? (
            <div className="space-y-4 p-2">
              {recent.length > 0 && (
                <Chips title="Recent" icon={<Clock className="size-3.5" />} items={recent} onPick={setQ} />
              )}
              <Chips title="Popular" icon={<TrendingUp className="size-3.5" />} items={POPULAR_SEARCHES} onPick={setQ} />
            </div>
          ) : shown.length ? (
            <>
              {shown.map((h, i) => (
                <button
                  key={h.doc.slug}
                  role="option"
                  aria-selected={i === active}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(h)}
                  className={cn("flex w-full gap-3 rounded-xl px-3 py-2.5 text-left", i === active ? "bg-brand-50" : "hover:bg-surface")}
                >
                  <FileText className="mt-0.5 size-4 shrink-0 text-brand-500" />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-baseline gap-x-2">
                      <span className="font-semibold text-ink" dangerouslySetInnerHTML={{ __html: highlight(h.doc.title, q) }} />
                      <span className="text-xs text-muted">
                        {h.doc.categoryTitle}
                        {h.anchor ? ` › ${h.anchor.text}` : ""}
                      </span>
                      {h.doc.status !== "available" && <StatusPill status={h.doc.status} />}
                    </span>
                    <span className="mt-0.5 line-clamp-2 block text-sm text-muted [&_mark]:rounded [&_mark]:bg-accent-100 [&_mark]:text-ink" dangerouslySetInnerHTML={{ __html: highlight(h.snippet, q) }} />
                  </span>
                  {i === active && <CornerDownLeft className="mt-1 size-4 shrink-0 text-brand-400" />}
                </button>
              ))}
              <button
                onClick={all}
                aria-selected={active === shown.length}
                className={cn("mt-1 flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-brand-600", active === shown.length ? "bg-brand-50" : "hover:bg-surface")}
              >
                See all {hits.length} results <ArrowRight className="size-4" />
              </button>
            </>
          ) : (
            <NoResults q={q} didYouMean={didYouMean} onPick={setQ} ready={ready} />
          )}
        </div>
      </div>
    </div>
  );
}

function Chips({ title, icon, items, onPick }: { title: string; icon: React.ReactNode; items: string[]; onPick: (q: string) => void }) {
  return (
    <div>
      <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
        {icon}
        {title}
      </p>
      <div className="flex flex-wrap gap-2">
        {items.map((s) => (
          <button key={s} onClick={() => onPick(s)} className="rounded-full border border-line px-3 py-1 text-sm text-ink hover:border-brand-300 hover:bg-brand-50">
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}

export function NoResults({ q, didYouMean, onPick, ready }: { q: string; didYouMean: string | null; onPick: (q: string) => void; ready: boolean }) {
  if (!ready) return <p className="p-6 text-center text-sm text-muted">Loading…</p>;
  return (
    <div className="space-y-3 p-6 text-center text-sm text-muted">
      <p>
        No articles match <b className="text-ink">“{q}”</b>.
      </p>
      {didYouMean && (
        <p>
          Did you mean{" "}
          <button className="font-semibold text-brand-600 underline" onClick={() => onPick(didYouMean)}>
            {didYouMean}
          </button>
          ?
        </p>
      )}
      <p>
        Try fewer words, or ask us: WhatsApp <a className="text-brand-600 underline" href="https://wa.me/919938179834">+91 99381 79834</a>.
      </p>
    </div>
  );
}

export function StatusPill({ status }: { status: SearchDoc["status"] }) {
  if (status === "available") return null;
  return (
    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", status === "planned" ? "bg-surface text-muted" : "bg-accent-50 text-[#8a6400]")}>
      {status === "planned" ? "Planned" : "In development"}
    </span>
  );
}
