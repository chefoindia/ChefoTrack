"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { History, User, X } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

export const EMAIL_RX = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;

interface Contact {
  email: string;
  name: string;
  used: boolean;
}

/** "Ravi <ravi@x.com>, a@b.com; c@d.com" -> the addresses in it. */
function splitAddresses(text: string): string[] {
  return text
    .split(/[,;\s]+/)
    .map((p) => p.replace(/^.*</, "").replace(/>.*$/, "").trim().toLowerCase())
    .filter(Boolean);
}

function useDebounced<T>(v: T, ms: number) {
  const [d, setD] = useState(v);
  useEffect(() => {
    const t = setTimeout(() => setD(v), ms);
    return () => clearTimeout(t);
  }, [v, ms]);
  return d;
}

/**
 * An address field that works like a mail app's: each address becomes a chip,
 * several can be typed or pasted at once, and addresses used before (and the
 * customers' e-mails) are suggested while typing.
 */
export function RecipientInput({
  id,
  value,
  onChange,
  invalid,
  placeholder,
  autoFocus,
}: {
  id: string;
  value: string[];
  onChange: (v: string[]) => void;
  invalid?: boolean;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  const [text, setText] = useState("");
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const q = useDebounced(text.trim().toLowerCase(), 150);

  const sug = useQuery({
    queryKey: ["mail-contacts", q],
    queryFn: () => api.get<{ contacts: Contact[] }>(`/business/mail-contacts`, { q }),
    enabled: focused,
    staleTime: 60_000,
  });
  const options = (sug.data?.contacts ?? []).filter((c) => !value.includes(c.email)).slice(0, 8);
  const open = focused && options.length > 0;

  useEffect(() => setActive(0), [q]);

  /** Turn typed text into chips. Anything that is not an address stays in the box. */
  function commit(raw = text) {
    const parts = splitAddresses(raw);
    if (!parts.length) return setText("");
    const good = parts.filter((p) => EMAIL_RX.test(p));
    const bad = parts.filter((p) => !EMAIL_RX.test(p));
    if (good.length) onChange([...value, ...good.filter((g, i) => !value.includes(g) && good.indexOf(g) === i)]);
    setText(bad.join(", "));
  }

  function pick(c: Contact) {
    if (!value.includes(c.email)) onChange([...value, c.email]);
    setText("");
    inputRef.current?.focus();
  }

  return (
    <div className="relative">
      <div
        className={cn(
          "flex min-h-9 w-full cursor-text flex-wrap items-center gap-1.5 rounded-lg border border-line bg-white px-2 py-1 text-sm shadow-xs transition-colors focus-within:border-brand-400 focus-within:ring-3 focus-within:ring-brand-100",
          invalid && "border-danger-500 focus-within:ring-danger-100",
        )}
        onClick={() => inputRef.current?.focus()}
      >
        {value.map((e) => (
          <span key={e} className="inline-flex max-w-full items-center gap-1 rounded-full bg-brand-50 py-0.5 pl-2.5 pr-1 text-[13px] text-brand-800">
            <span className="truncate">{e}</span>
            <button
              type="button"
              aria-label={`Remove ${e}`}
              className="grid size-4 place-items-center rounded-full text-brand-700 hover:bg-brand-100"
              onClick={(ev) => {
                ev.stopPropagation();
                onChange(value.filter((x) => x !== e));
              }}
            >
              <X className="size-3" />
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          id={id}
          type="text"
          inputMode="email"
          autoComplete="off"
          autoFocus={autoFocus}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-invalid={invalid || undefined}
          placeholder={value.length ? "" : placeholder}
          className="h-7 min-w-[10rem] flex-1 border-0 bg-transparent px-1 text-ink outline-none placeholder:text-muted/70"
          value={text}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            commit();
          }}
          onChange={(e) => {
            const v = e.target.value;
            if (/[,;]/.test(v)) commit(v);
            else setText(v);
          }}
          onPaste={(e) => {
            const t = e.clipboardData.getData("text");
            if (/[,;\s]/.test(t.trim())) {
              e.preventDefault();
              commit(text + " " + t);
            }
          }}
          onKeyDown={(e) => {
            if (open && e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => (a + 1) % options.length);
            } else if (open && e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => (a - 1 + options.length) % options.length);
            } else if (e.key === "Enter" || e.key === "Tab") {
              if (open && text.trim() && options[active]) {
                e.preventDefault();
                pick(options[active]);
              } else if (text.trim()) {
                e.preventDefault();
                commit();
              }
            } else if (e.key === " " && text.trim()) {
              e.preventDefault();
              commit();
            } else if (e.key === "Backspace" && !text && value.length) {
              onChange(value.slice(0, -1));
            } else if (e.key === "Escape" && open) {
              e.stopPropagation();
              setFocused(false);
            }
          }}
        />
      </div>
      {open && (
        <ul id={listId} role="listbox" className="absolute inset-x-0 top-full z-50 mt-1 max-h-64 overflow-auto rounded-lg border border-line bg-white py-1 shadow-lg">
          {options.map((c, i) => (
            <li
              key={c.email}
              role="option"
              aria-selected={i === active}
              className={cn("flex cursor-pointer items-center gap-2.5 px-3 py-2 text-sm", i === active ? "bg-brand-50" : "hover:bg-surface")}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(c);
              }}
            >
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface text-muted [&_svg]:size-3.5">{c.used ? <History /> : <User />}</span>
              <span className="min-w-0">
                <span className="block truncate text-ink">{c.email}</span>
                {c.name && <span className="block truncate text-xs text-muted">{c.name}{c.used ? "" : " · customer"}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
