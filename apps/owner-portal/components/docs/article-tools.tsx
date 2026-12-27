"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, ChevronDown, Link2, Printer, ThumbsDown, ThumbsUp } from "lucide-react";
import type { TocItem } from "@/lib/docs/types";
import { cn } from "@/lib/utils";

/* Interactive bits of an article page: the "On this page" list that follows the
   reader, "Was this helpful?", copy link and print, and the docs sidebar. */

export function Toc({ items }: { items: TocItem[] }) {
  const [active, setActive] = useState(items[0]?.id);
  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter((e): e is HTMLElement => !!e);
    if (!els.length) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (vis[0]) setActive(vis[0].target.id);
      },
      { rootMargin: "-80px 0px -70% 0px" },
    );
    els.forEach((e) => obs.observe(e));
    return () => obs.disconnect();
  }, [items]);
  if (items.length < 2) return null;
  return (
    <nav aria-label="On this page" className="text-sm">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">On this page</p>
      <ul className="space-y-1 border-l border-line">
        {items.map((i) => (
          <li key={i.id}>
            <a
              href={`#${i.id}`}
              className={cn(
                "-ml-px block border-l-2 py-0.5 leading-snug transition-colors",
                i.depth === 3 ? "pl-6" : "pl-3",
                active === i.id ? "border-brand-500 font-medium text-brand-700" : "border-transparent text-muted hover:text-ink",
              )}
            >
              {i.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Same list, folded, at the top of the article on small screens. */
export function MobileToc({ items }: { items: TocItem[] }) {
  if (items.length < 2) return null;
  return (
    <details className="group rounded-xl border border-line bg-white xl:hidden doc-noprint">
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-semibold">
        On this page
        <ChevronDown className="size-4 transition group-open:rotate-180" />
      </summary>
      <ul className="space-y-1 border-t border-line px-4 py-3 text-sm">
        {items.map((i) => (
          <li key={i.id} className={i.depth === 3 ? "pl-4" : ""}>
            <a href={`#${i.id}`} className="text-muted hover:text-ink">
              {i.text}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}

export function ArticleActions() {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center gap-1 doc-noprint">
      <button
        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-muted hover:bg-surface hover:text-ink"
        onClick={() => {
          navigator.clipboard?.writeText(window.location.href.split("#")[0]).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          });
        }}
      >
        {copied ? <Check className="size-4 text-green-600" /> : <Link2 className="size-4" />}
        {copied ? "Copied" : "Copy link"}
      </button>
      <button className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-muted hover:bg-surface hover:text-ink" onClick={() => window.print()}>
        <Printer className="size-4" />
        Print
      </button>
    </div>
  );
}

export function Feedback({ docId }: { docId: string }) {
  const [state, setState] = useState<"ask" | "comment" | "done">("ask");
  const [helpful, setHelpful] = useState<boolean | null>(null);
  const [comment, setComment] = useState("");
  const path = usePathname();

  const send = (h: boolean, c = "") =>
    fetch("/api/v1/public/docs/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ docId, helpful: h, comment: c, path }),
      keepalive: true,
    }).catch(() => {});

  return (
    <section className="rounded-2xl border border-line bg-surface/60 p-5 doc-noprint" aria-live="polite">
      {state === "ask" && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="font-semibold">Was this article helpful?</p>
          <div className="flex gap-2">
            {[true, false].map((h) => (
              <button
                key={String(h)}
                onClick={() => {
                  setHelpful(h);
                  send(h);
                  setState("comment");
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-sm font-medium hover:border-brand-300"
              >
                {h ? <ThumbsUp className="size-4" /> : <ThumbsDown className="size-4" />}
                {h ? "Yes" : "No"}
              </button>
            ))}
          </div>
        </div>
      )}
      {state === "comment" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (comment.trim()) send(!!helpful, comment.trim());
            setState("done");
          }}
          className="space-y-3"
        >
          <p className="font-semibold">{helpful ? "Thanks! Anything we could add?" : "Sorry about that. What was missing or wrong?"}</p>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={1000}
            rows={3}
            placeholder="Optional. Please don't include passwords or personal details."
            className="w-full rounded-lg border border-line bg-white p-3 text-sm outline-none focus:border-brand-400"
          />
          <div className="flex gap-2">
            <button className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600">Send</button>
            <button type="button" onClick={() => setState("done")} className="rounded-lg px-3 py-2 text-sm text-muted hover:text-ink">
              Skip
            </button>
          </div>
        </form>
      )}
      {state === "done" && <p className="font-medium">Thank you — your feedback helps us improve this page.</p>}
    </section>
  );
}

export interface NavGroup {
  key: string;
  title: string;
  items: { slug: string; title: string; status: string }[];
}

export function DocsSidebar({ groups, onNavigate }: { groups: NavGroup[]; onNavigate?: () => void }) {
  const path = usePathname();
  const current = path.replace(/^\/docs\/?/, "");
  const currentCat = current.split("/")[0];
  return (
    <nav aria-label="Documentation" className="space-y-1 text-sm">
      {groups.map((g) => (
        <details key={g.key} open={g.key === currentCat} className="group">
          <summary className={cn("flex cursor-pointer list-none items-center justify-between rounded-lg px-2.5 py-1.5 font-medium hover:bg-surface", g.key === currentCat ? "text-ink" : "text-ink/80")}>
            <Link href={`/docs/${g.key}`} onClick={onNavigate} className="flex-1">
              {g.title}
            </Link>
            <ChevronDown className="size-4 text-muted transition group-open:rotate-180" />
          </summary>
          <ul className="mb-2 ml-3 mt-0.5 space-y-0.5 border-l border-line pl-2">
            {g.items.map((i) => (
              <li key={i.slug}>
                <Link
                  href={`/docs/${i.slug}`}
                  onClick={onNavigate}
                  aria-current={current === i.slug ? "page" : undefined}
                  className={cn(
                    "block rounded-md px-2 py-1 leading-snug",
                    current === i.slug ? "bg-brand-50 font-medium text-brand-700" : "text-muted hover:bg-surface hover:text-ink",
                  )}
                >
                  {i.title}
                  {i.status !== "available" && <span className="ml-1 text-[10px] font-semibold uppercase text-muted">· {i.status === "planned" ? "Planned" : "Soon"}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </nav>
  );
}
