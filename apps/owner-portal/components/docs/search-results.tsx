"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { highlight } from "@/lib/docs/search";
import { hitHref, logSearch, NoResults, rememberSearch, StatusPill, useDocsSearch } from "./search";

export function SearchResults() {
  const params = useSearchParams();
  const router = useRouter();
  const initial = params.get("q") ?? "";
  const [q, setQ] = useState(initial);
  const { hits, didYouMean, ready } = useDocsSearch(q);
  const logged = useRef("");

  useEffect(() => setQ(initial), [initial]);
  useEffect(() => {
    const t = q.trim();
    if (!ready || t.length < 3) return;
    const id = setTimeout(() => {
      if (logged.current === t) return;
      logged.current = t;
      logSearch(t, hits.length);
      router.replace(`/docs/search?q=${encodeURIComponent(t)}`, { scroll: false });
    }, 900);
    return () => clearTimeout(id);
  }, [q, ready, hits.length, router]);

  return (
    <div>
      <h1 className="text-2xl font-bold">Search the documentation</h1>
      <label className="mt-5 flex h-12 items-center gap-3 rounded-xl border border-line px-4 focus-within:border-brand-400">
        <Search className="size-5 text-brand-500" />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="e.g. employee cannot check in"
          className="flex-1 bg-transparent outline-none"
          aria-label="Search"
        />
      </label>
      {q.trim().length >= 2 && (
        <p className="mt-4 text-sm text-muted" aria-live="polite">
          {ready ? `${hits.length} ${hits.length === 1 ? "result" : "results"} for “${q.trim()}”` : "Loading…"}
        </p>
      )}
      <ol className="mt-4 space-y-3">
        {hits.map((h) => (
          <li key={h.doc.slug}>
            <Link
              href={hitHref(h)}
              onClick={() => {
                rememberSearch(q.trim());
                logSearch(q.trim(), hits.length, h.doc.slug);
              }}
              className="block rounded-2xl border border-line p-4 hover:border-brand-300 hover:shadow-sm"
            >
              <span className="text-xs text-muted">
                {h.doc.categoryTitle}
                {h.anchor ? ` › ${h.anchor.text}` : ""}
              </span>
              <span className="mt-0.5 flex flex-wrap items-center gap-2">
                <span className="text-lg font-semibold text-ink" dangerouslySetInnerHTML={{ __html: highlight(h.doc.title, q) }} />
                <StatusPill status={h.doc.status} />
              </span>
              <span className="mt-1 block text-sm text-muted [&_mark]:rounded [&_mark]:bg-accent-100 [&_mark]:text-ink" dangerouslySetInnerHTML={{ __html: highlight(h.snippet, q) }} />
            </Link>
          </li>
        ))}
      </ol>
      {q.trim().length >= 2 && hits.length === 0 && <NoResults q={q.trim()} didYouMean={didYouMean} onPick={setQ} ready={ready} />}
    </div>
  );
}
