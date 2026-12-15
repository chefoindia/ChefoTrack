"use client";

import { useMemo, useState } from "react";
import * as P from "@radix-ui/react-popover";
import { ChevronDown, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Checkbox } from "./switch";

export interface Option {
  value: string;
  label: string;
  hint?: string;
}

/** Searchable checkbox list in a popover — zones, supervisors, team members. */
export function MultiSelect({
  id,
  options,
  value,
  onChange,
  placeholder = "Select…",
  emptyText = "Nothing to choose from",
  disabled,
}: {
  id?: string;
  options: Option[];
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
  emptyText?: string;
  disabled?: boolean;
}) {
  const [q, setQ] = useState("");
  const selected = useMemo(() => options.filter((o) => value.includes(o.value)), [options, value]);
  const shown = options.filter((o) => !q || o.label.toLowerCase().includes(q.toLowerCase()) || o.hint?.toLowerCase().includes(q.toLowerCase()));
  const toggle = (v: string) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  return (
    <P.Root>
      <P.Trigger
        id={id}
        disabled={disabled}
        className="flex min-h-9 w-full items-center gap-2 rounded-lg border border-line bg-white px-3 py-1.5 text-left text-sm shadow-xs focus:border-brand-400 focus:outline-none focus:ring-3 focus:ring-brand-100 disabled:bg-surface"
      >
        <span className="flex min-w-0 flex-1 flex-wrap gap-1">
          {selected.length === 0 && <span className="text-muted/80">{placeholder}</span>}
          {selected.slice(0, 4).map((o) => (
            <span key={o.value} className="inline-flex items-center gap-1 rounded-md bg-brand-50 px-1.5 py-0.5 text-xs text-brand-700">
              {o.label}
              <span
                role="button"
                tabIndex={-1}
                aria-label={`Remove ${o.label}`}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  toggle(o.value);
                }}
                className="cursor-pointer opacity-70 hover:opacity-100"
              >
                <X className="size-3" />
              </span>
            </span>
          ))}
          {selected.length > 4 && <span className="text-xs text-muted">+{selected.length - 4} more</span>}
        </span>
        <ChevronDown className="size-4 shrink-0 text-muted" />
      </P.Trigger>
      <P.Portal>
        <P.Content align="start" sideOffset={6} className="z-[1100] w-[var(--radix-popover-trigger-width)] min-w-64 rounded-xl border border-line bg-white p-1 shadow-lg">
          <div className="relative p-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search"
              className="h-8 w-full rounded-md border border-line pl-8 pr-2 text-sm focus:border-brand-400 focus:outline-none"
            />
          </div>
          <div className="max-h-64 overflow-y-auto py-1">
            {shown.length === 0 && <p className="px-3 py-4 text-center text-xs text-muted">{options.length ? "No matches" : emptyText}</p>}
            {shown.map((o) => (
              <label key={o.value} className={cn("flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm hover:bg-surface")}>
                <Checkbox checked={value.includes(o.value)} onCheckedChange={() => toggle(o.value)} />
                <span className="min-w-0 flex-1 truncate">{o.label}</span>
                {o.hint && <span className="truncate text-xs text-muted">{o.hint}</span>}
              </label>
            ))}
          </div>
          {value.length > 0 && (
            <div className="flex justify-between border-t border-line px-2.5 py-1.5 text-xs">
              <span className="text-muted">{value.length} selected</span>
              <button type="button" className="text-brand-600 hover:underline" onClick={() => onChange([])}>
                Clear
              </button>
            </div>
          )}
        </P.Content>
      </P.Portal>
    </P.Root>
  );
}
