"use client";

import { useState, type KeyboardEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Pencil, Plus, Settings2, Trash2, X } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Ref } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";

type Kind = "departments" | "designations";
const WORD: Record<Kind, { one: string; many: string; eg: string }> = {
  departments: { one: "department", many: "departments", eg: "e.g. Sales, Service, Delivery" },
  designations: { one: "designation", many: "designations", eg: "e.g. Field executive, Technician" },
};

/**
 * A department/designation picker that lets the owner add, rename and remove
 * entries on the spot, without leaving the employee form. It lives inside that
 * form, so it uses no <form> of its own: Enter is handled per input and every
 * button is type="button".
 */
export function ManagedSelect({
  kind,
  id,
  items,
  value,
  onChange,
  error,
}: {
  kind: Kind;
  id: string;
  items: Ref[];
  value: string;
  onChange: (id: string) => void;
  error?: string;
}) {
  const w = WORD[kind];
  const title = w.one[0].toUpperCase() + w.one.slice(1);
  const { can } = useAuth();
  const canManage = can("settings.manage");
  const qc = useQueryClient();
  const [mode, setMode] = useState<"pick" | "add" | "manage">("pick");
  const [name, setName] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const refresh = () => qc.invalidateQueries({ queryKey: ["settings"] });
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const enter = (fn: () => void) => (e: KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      fn();
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      setMode("pick");
      setEditId(null);
    }
  };

  const add = async () => {
    const n = name.trim();
    if (!n || busy) return;
    const existing = items.find((i) => same(i.name, n));
    if (existing) {
      // Already there: just pick it instead of making a duplicate.
      onChange(existing._id);
      setName("");
      setMode("pick");
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const r = await api.post<{ item: Ref }>(`/settings/${kind}`, { name: n });
      await refresh();
      onChange(r.item._id);
      toast.success(`${title} "${n}" added`);
      setName("");
      setMode("pick");
    } catch (e) {
      setMsg(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const rename = async (item: Ref) => {
    const n = editName.trim();
    if (!n || busy) return;
    if (same(n, item.name)) return setEditId(null);
    if (items.some((i) => i._id !== item._id && same(i.name, n))) return setMsg(`"${n}" is already in the list.`);
    setBusy(true);
    setMsg(null);
    try {
      await api.patch(`/settings/${kind}/${item._id}`, { name: n });
      await refresh();
      qc.invalidateQueries({ queryKey: ["employees"] });
      setEditId(null);
    } catch (e) {
      setMsg(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (item: Ref) => {
    if (busy || !window.confirm(`Remove the ${w.one} "${item.name}"?`)) return;
    setBusy(true);
    setMsg(null);
    try {
      await api.delete(`/settings/${kind}/${item._id}`);
      if (value === item._id) onChange("");
      await refresh();
      toast.success(`"${item.name}" removed`);
    } catch (e) {
      const m = errorMessage(e);
      setMsg((e as { code?: string }).code === "IN_USE" ? `Can't remove "${item.name}": ${m}` : m);
    } finally {
      setBusy(false);
    }
  };

  const link = "inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline disabled:opacity-50";

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id}>{title}</Label>
        {canManage && mode === "pick" && items.length > 0 && (
          <span className="flex items-center gap-3">
            <button type="button" className={link} onClick={() => { setMode("add"); setMsg(null); }}>
              <Plus className="size-3.5" /> New
            </button>
            {items.length > 0 && (
              <button type="button" className={link} onClick={() => { setMode("manage"); setMsg(null); }}>
                <Settings2 className="size-3.5" /> Edit list
              </button>
            )}
          </span>
        )}
      </div>

      {mode === "add" ? (
        <div className="flex gap-2">
          <Input
            id={id}
            autoFocus
            value={name}
            maxLength={80}
            placeholder={w.eg}
            aria-label={`New ${w.one} name`}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={enter(add)}
          />
          <Button type="button" onClick={add} loading={busy} disabled={!name.trim()}>
            Add
          </Button>
          <Button type="button" variant="ghost" size="icon" aria-label="Cancel" onClick={() => { setMode("pick"); setName(""); setMsg(null); }}>
            <X />
          </Button>
        </div>
      ) : items.length === 0 && canManage ? (
        <button
          type="button"
          id={id}
          onClick={() => { setMode("add"); setMsg(null); }}
          className="flex h-10 items-center gap-2 rounded-lg border border-dashed border-brand-300 bg-brand-50/50 px-3 text-sm font-medium text-brand-700 hover:bg-brand-50"
        >
          <Plus className="size-4" /> Add your first {w.one}
        </button>
      ) : (
        <Select id={id} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error}>
          <option value="">{items.length ? "— Not set —" : `No ${w.many} yet`}</option>
          {items.map((d) => (
            <option key={d._id} value={d._id}>
              {d.name}
            </option>
          ))}
        </Select>
      )}

      {mode === "manage" && (
        <div className="rounded-lg border border-line bg-surface/60 p-2">
          <ul className="max-h-48 space-y-1 overflow-y-auto">
            {items.map((d) => (
              <li key={d._id} className="flex items-center gap-1.5 rounded-md bg-white px-2 py-1">
                {editId === d._id ? (
                  <>
                    <Input
                      autoFocus
                      value={editName}
                      maxLength={80}
                      aria-label={`New name for ${d.name}`}
                      className="h-8"
                      onChange={(e) => setEditName(e.target.value)}
                      onKeyDown={enter(() => rename(d))}
                    />
                    <Button type="button" size="icon-sm" variant="outline" aria-label="Save name" onClick={() => rename(d)} loading={busy}>
                      <Check />
                    </Button>
                    <Button type="button" size="icon-sm" variant="ghost" aria-label="Cancel" onClick={() => setEditId(null)}>
                      <X />
                    </Button>
                  </>
                ) : (
                  <>
                    <span className="flex-1 truncate text-sm text-ink">{d.name}</span>
                    <Button type="button" size="icon-sm" variant="ghost" aria-label={`Rename ${d.name}`} disabled={busy} onClick={() => { setEditId(d._id); setEditName(d.name); setMsg(null); }}>
                      <Pencil />
                    </Button>
                    <Button type="button" size="icon-sm" variant="ghost" aria-label={`Remove ${d.name}`} disabled={busy} onClick={() => remove(d)}>
                      <Trash2 className="text-danger-500" />
                    </Button>
                  </>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-2 flex justify-between">
            <button type="button" className={link} onClick={() => { setMode("add"); setEditId(null); setMsg(null); }}>
              <Plus className="size-3.5" /> New {w.one}
            </button>
            <button type="button" className={link} onClick={() => { setMode("pick"); setEditId(null); setMsg(null); }}>
              Done
            </button>
          </div>
        </div>
      )}

      {msg && <p className="text-xs text-danger-600">{msg}</p>}
      {error && <p className="text-xs text-danger-600">{error}</p>}
    </div>
  );
}
