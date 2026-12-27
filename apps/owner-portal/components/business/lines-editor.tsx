"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { computeDocument, lineGross } from "@/lib/money";
import { bpToPct, inr, pct, rupeesInput, toPaise, type BizMeta, type Charge, type Line, type ServiceItem, type TaxMode } from "@/lib/business";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { MoneyInput } from "./bits";
import { api } from "@/lib/api";
import { toast } from "@/components/ui/toast";
import { useQueryClient } from "@tanstack/react-query";

/* The service lines, extra charges, discount and GST of a quotation, work order or invoice.
   Totals here are worked out with the same code the server uses (lib/money.ts); the server
   works them out again on save. */

export interface LineDraft {
  key: string;
  _id?: string;
  catalogItemId?: string | null;
  name: string;
  description: string;
  category: string;
  hsnSac: string;
  quantity: string;
  unit: string;
  rate: string;
  discountType: "" | "percent" | "amount";
  discountValue: string;
  taxRateBp: number;
  /** Work orders: kept as it is (edited on the work order page). */
  actualQuantity?: number | null;
}
export interface ChargeDraft {
  key: string;
  label: string;
  amount: string;
  taxRateBp: number;
}
export interface CommercialDraft {
  items: LineDraft[];
  charges: ChargeDraft[];
  discountType: "" | "percent" | "amount";
  discountValue: string;
  taxMode: TaxMode;
  /** Set once the person picks a tax mode themselves; until then it follows the place of supply. */
  taxModeTouched: boolean;
  placeOfSupply: string;
  reverseCharge: boolean;
  roundOff: boolean;
}

let seq = 0;
const key = () => `k${Date.now().toString(36)}${(seq++).toString(36)}`;

export function newLine(meta?: BizMeta): LineDraft {
  return { key: key(), name: "", description: "", category: "", hsnSac: "", quantity: "1", unit: meta?.units?.[0] ?? "nos", rate: "", discountType: "", discountValue: "", taxRateBp: meta?.company.registered === false ? 0 : (meta?.tax.defaultRateBp ?? 1800) };
}

export function emptyCommercial(meta?: BizMeta): CommercialDraft {
  return { items: [newLine(meta)], charges: [], discountType: "", discountValue: "", taxMode: meta?.company.registered === false ? "none" : "intra", taxModeTouched: false, placeOfSupply: meta?.company.stateCode ?? "", reverseCharge: false, roundOff: meta?.tax.roundOff ?? true };
}

const discountIn = (type: string | null | undefined, value: number | undefined) => (type === "percent" ? bpToPct(value ?? 0) : type === "amount" ? rupeesInput(value ?? 0) : "");

export function lineDraft(l: Line): LineDraft {
  return {
    key: key(),
    _id: l._id,
    catalogItemId: l.catalogItemId ?? null,
    name: l.name,
    description: l.description ?? "",
    category: l.category ?? "",
    hsnSac: l.hsnSac ?? "",
    quantity: String(l.quantity),
    unit: l.unit ?? "nos",
    rate: rupeesInput(l.rate),
    discountType: (l.discountType ?? "") as LineDraft["discountType"],
    discountValue: discountIn(l.discountType, l.discountValue),
    taxRateBp: l.taxRateBp ?? 0,
    actualQuantity: l.actualQuantity ?? null,
  };
}

export function commercialDraft(d: { items: Line[]; charges?: Charge[]; discount?: { type: "percent" | "amount" | null; value: number } | null; taxMode: TaxMode; placeOfSupply?: string; reverseCharge?: boolean; roundOff?: boolean }): CommercialDraft {
  return {
    items: d.items.map(lineDraft),
    charges: (d.charges ?? []).map((c) => ({ key: key(), label: c.label, amount: rupeesInput(c.amount), taxRateBp: c.taxRateBp ?? 0 })),
    discountType: (d.discount?.type ?? "") as CommercialDraft["discountType"],
    discountValue: discountIn(d.discount?.type, d.discount?.value),
    taxMode: d.taxMode,
    taxModeTouched: true,
    placeOfSupply: d.placeOfSupply ?? "",
    reverseCharge: !!d.reverseCharge,
    roundOff: d.roundOff ?? true,
  };
}

const num = (v: string) => {
  const n = Number(String(v).replace(/,/g, ""));
  return Number.isFinite(n) ? n : NaN;
};
const discountValue = (type: string, v: string) => (type === "percent" ? Math.round(num(v || "0") * 100) : type === "amount" ? (toPaise(v || "0") ?? 0) : 0);

/** What the server accepts. */
export function commercialPayload(d: CommercialDraft) {
  return {
    items: d.items.map((l) => ({
      ...(l.catalogItemId ? { catalogItemId: l.catalogItemId } : {}),
      name: l.name.trim(),
      description: l.description.trim(),
      category: l.category.trim(),
      hsnSac: l.hsnSac.trim(),
      quantity: Math.round(num(l.quantity) * 1000) / 1000,
      unit: l.unit,
      rate: toPaise(l.rate || "0") ?? 0,
      discountType: l.discountType || null,
      discountValue: l.discountType ? discountValue(l.discountType, l.discountValue) : 0,
      taxRateBp: d.taxMode === "none" ? 0 : l.taxRateBp,
      ...(l.actualQuantity !== undefined ? { actualQuantity: l.actualQuantity } : {}),
    })),
    charges: d.charges.filter((c) => c.label.trim() || c.amount).map((c) => ({ label: c.label.trim() || "Charge", amount: toPaise(c.amount || "0") ?? 0, taxRateBp: d.taxMode === "none" ? 0 : c.taxRateBp })),
    discount: d.discountType ? { type: d.discountType, value: discountValue(d.discountType, d.discountValue) } : null,
    taxMode: d.taxMode,
    placeOfSupply: d.placeOfSupply,
    reverseCharge: d.reverseCharge,
    roundOff: d.roundOff,
  };
}

/** Field errors, keyed like the server's (items.0.name). Empty when it can be saved. */
export function validateCommercial(d: CommercialDraft): Record<string, string> {
  const e: Record<string, string> = {};
  if (!d.items.length) e.items = "Add at least one service line.";
  d.items.forEach((l, i) => {
    if (!l.name.trim()) e[`items.${i}.name`] = "Enter the service";
    const q = num(l.quantity);
    if (!(q > 0)) e[`items.${i}.quantity`] = "More than 0";
    else if (Math.round(q * 1000) !== q * 1000 && Math.abs(Math.round(q * 1000) - q * 1000) > 1e-6) e[`items.${i}.quantity`] = "Up to 3 decimals";
    if (toPaise(l.rate || "0") === null) e[`items.${i}.rate`] = "Enter a price";
    if (l.discountType === "percent" && !(num(l.discountValue || "0") >= 0 && num(l.discountValue || "0") <= 100)) e[`items.${i}.discountValue`] = "0–100%";
    if (l.discountType === "amount") {
      const dv = toPaise(l.discountValue || "0");
      if (dv === null) e[`items.${i}.discountValue`] = "Enter an amount";
      else if (dv > lineGross(num(l.quantity) || 0, toPaise(l.rate || "0") ?? 0)) e[`items.${i}.discountValue`] = "More than the line";
    }
  });
  d.charges.forEach((c, i) => {
    if ((c.label.trim() || c.amount) && toPaise(c.amount || "0") === null) e[`charges.${i}.amount`] = "Enter an amount";
  });
  if (d.discountType === "percent" && !(num(d.discountValue || "0") >= 0 && num(d.discountValue || "0") <= 100)) e.discount = "Discount must be 0–100%";
  if (d.discountType === "amount" && toPaise(d.discountValue || "0") === null) e.discount = "Enter a discount amount";
  return e;
}

/** The figures, live. `billActual` uses the actual quantity where one is recorded (work orders). */
export function computeDraft(d: CommercialDraft, billActual = false) {
  const p = commercialPayload(d);
  const items = p.items.map((l) => ({ ...l, quantity: billActual && l.actualQuantity != null ? l.actualQuantity : Number.isFinite(l.quantity) && l.quantity > 0 ? l.quantity : 0 }));
  return computeDocument(items, p.charges, p.discount, d.taxMode, d.roundOff);
}

/** Keeps CGST/SGST vs IGST in step with the place of supply until the person picks one. */
export function useAutoTaxMode(d: CommercialDraft, setD: (fn: (d: CommercialDraft) => CommercialDraft) => void, meta?: BizMeta) {
  useEffect(() => {
    if (!meta || d.taxModeTouched) return;
    const want: TaxMode = !meta.company.registered ? "none" : !meta.company.stateCode || !d.placeOfSupply ? "intra" : meta.company.stateCode === d.placeOfSupply ? "intra" : "inter";
    if (want !== d.taxMode) setD((x) => ({ ...x, taxMode: want }));
  }, [d.placeOfSupply, d.taxModeTouched, meta]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function LinesEditor({
  draft,
  setDraft,
  meta,
  catalog,
  errors = {},
  disabled,
  showTaxControls = true,
}: {
  draft: CommercialDraft;
  setDraft: (fn: (d: CommercialDraft) => CommercialDraft) => void;
  meta?: BizMeta;
  catalog?: ServiceItem[];
  errors?: Record<string, string>;
  disabled?: boolean;
  showTaxControls?: boolean;
}) {
  const r = useMemo(() => computeDraft(draft), [draft]);
  const noTax = draft.taxMode === "none";
  const showHsn = meta?.tax.showHsnSac !== false;
  const rates = meta?.tax.rates ?? [0, 500, 1200, 1800, 2800];
  const units = meta?.units ?? ["nos"];
  const byName = useMemo(() => new Map((catalog ?? []).map((c) => [c.name.toLowerCase(), c])), [catalog]);
  const lastAdded = useRef<string | null>(null);

  const setLine = (k: string, patch: Partial<LineDraft>) => setDraft((d) => ({ ...d, items: d.items.map((l) => (l.key === k ? { ...l, ...patch } : l)) }));
  const onName = (l: LineDraft, v: string) => {
    const hit = byName.get(v.trim().toLowerCase());
    if (hit && hit._id !== l.catalogItemId) {
      // Picked from the catalogue: fill what is empty, keep what was typed.
      setLine(l.key, {
        name: hit.name,
        catalogItemId: hit._id,
        description: l.description || hit.description,
        category: hit.category,
        hsnSac: l.hsnSac || hit.hsnSac,
        unit: hit.unit || l.unit,
        rate: l.rate && toPaise(l.rate) ? l.rate : rupeesInput(hit.rate),
        taxRateBp: noTax ? 0 : hit.taxRateBp,
      });
    } else setLine(l.key, { name: v, ...(hit ? {} : { catalogItemId: null }) });
  };
  const add = () => {
    const l = newLine(meta);
    lastAdded.current = l.key;
    setDraft((d) => ({ ...d, items: [...d.items, l] }));
  };
  useEffect(() => {
    if (!lastAdded.current) return;
    document.getElementById(`ln-${lastAdded.current}-name`)?.focus();
    lastAdded.current = null;
  }, [draft.items.length]);
  const move = (i: number, by: number) =>
    setDraft((d) => {
      const items = [...d.items];
      const j = i + by;
      if (j < 0 || j >= items.length) return d;
      [items[i], items[j]] = [items[j], items[i]];
      return { ...d, items };
    });

  return (
    <div className="space-y-4">
      {catalog && catalog.length > 0 && (
        <datalist id="biz-catalog">
          {catalog.map((c) => (
            <option key={c._id} value={c.name}>
              {inr(c.rate)} / {c.unit}
            </option>
          ))}
        </datalist>
      )}
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[1100px] text-sm">
          <thead className="bg-surface/70 text-left text-xs text-muted">
            <tr>
              <th className="w-8 px-2 py-2 font-medium">#</th>
              <th className="min-w-[14rem] px-2 py-2 font-medium">Service</th>
              {showHsn && <th className="w-24 px-2 py-2 font-medium">HSN/SAC</th>}
              <th className="w-20 px-2 py-2 font-medium">Qty</th>
              <th className="w-24 px-2 py-2 font-medium">Unit</th>
              <th className="w-32 px-2 py-2 font-medium">Rate</th>
              <th className="w-36 px-2 py-2 font-medium">Discount</th>
              {!noTax && <th className="w-24 px-2 py-2 font-medium">GST</th>}
              <th className="w-32 px-2 py-2 text-right font-medium">Amount</th>
              <th className="w-20 px-2 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line align-top">
            {draft.items.map((l, i) => {
              const out = r.items[i];
              const er = (f: string) => errors[`items.${i}.${f}`];
              return (
                <tr key={l.key}>
                  <td className="px-2 py-2 pt-4 text-xs text-muted">{i + 1}</td>
                  <td className="px-2 py-2">
                    <Input
                      id={`ln-${l.key}-name`}
                      list="biz-catalog"
                      value={l.name}
                      disabled={disabled}
                      onChange={(e) => onName(l, e.target.value)}
                      placeholder="Service, e.g. AC servicing"
                      aria-invalid={!!er("name")}
                      aria-label={`Line ${i + 1} service`}
                    />
                    <Input className="mt-1.5 h-8 text-xs" value={l.description} disabled={disabled} onChange={(e) => setLine(l.key, { description: e.target.value })} placeholder="Description (optional)" aria-label={`Line ${i + 1} description`} />
                    {er("name") && <p className="mt-1 text-xs text-danger-600">{er("name")}</p>}
                  </td>
                  {showHsn && (
                    <td className="px-2 py-2">
                      <Input value={l.hsnSac} disabled={disabled} maxLength={12} onChange={(e) => setLine(l.key, { hsnSac: e.target.value.replace(/[^\dA-Za-z]/g, "") })} placeholder="9987" aria-label={`Line ${i + 1} HSN or SAC`} />
                    </td>
                  )}
                  <td className="px-2 py-2">
                    <Input inputMode="decimal" value={l.quantity} disabled={disabled} onChange={(e) => setLine(l.key, { quantity: e.target.value.replace(/[^\d.]/g, "") })} aria-invalid={!!er("quantity")} className="text-right" aria-label={`Line ${i + 1} quantity`} />
                    {er("quantity") && <p className="mt-1 text-xs text-danger-600">{er("quantity")}</p>}
                  </td>
                  <td className="px-2 py-2">
                    <UnitPicker value={l.unit} units={units} disabled={disabled} label={`Line ${i + 1} unit`} onChange={(u) => setLine(l.key, { unit: u })} />
                  </td>
                  <td className="px-2 py-2">
                    <MoneyInput aria-label={`Line ${i + 1} rate`} value={l.rate} disabled={disabled} onChange={(v) => setLine(l.key, { rate: v })} invalid={!!er("rate")} />
                    {er("rate") && <p className="mt-1 text-xs text-danger-600">{er("rate")}</p>}
                  </td>
                  <td className="px-2 py-2">
                    <div className="flex gap-1">
                      <Select className="w-16 px-1.5" value={l.discountType} disabled={disabled} onChange={(e) => setLine(l.key, { discountType: e.target.value as LineDraft["discountType"], discountValue: "" })} aria-label={`Line ${i + 1} discount type`}>
                        <option value="">—</option>
                        <option value="percent">%</option>
                        <option value="amount">₹</option>
                      </Select>
                      {l.discountType && <Input inputMode="decimal" className="text-right" value={l.discountValue} disabled={disabled} onChange={(e) => setLine(l.key, { discountValue: e.target.value.replace(/[^\d.]/g, "") })} aria-invalid={!!er("discountValue")} aria-label={`Line ${i + 1} discount`} />}
                    </div>
                    {er("discountValue") && <p className="mt-1 text-xs text-danger-600">{er("discountValue")}</p>}
                  </td>
                  {!noTax && (
                    <td className="px-2 py-2">
                      <Select value={String(l.taxRateBp)} disabled={disabled} onChange={(e) => setLine(l.key, { taxRateBp: Number(e.target.value) })} aria-label={`Line ${i + 1} GST rate`}>
                        {[...new Set([...rates, l.taxRateBp])].sort((a, b) => a - b).map((bp) => (
                          <option key={bp} value={bp}>
                            {pct(bp)}
                          </option>
                        ))}
                      </Select>
                    </td>
                  )}
                  <td className="px-2 py-2 pt-4 text-right tabular-nums">
                    <span className="font-medium text-ink">{inr(out?.taxable ?? 0)}</span>
                    {!noTax && out && out.cgst + out.sgst + out.igst > 0 && <span className="block text-[11px] text-muted">+ GST {inr(out.cgst + out.sgst + out.igst)}</span>}
                    {out && out.discount > 0 && <span className="block text-[11px] text-muted">after {inr(out.discount)} off</span>}
                  </td>
                  <td className="px-1 py-2">
                    {!disabled && (
                      <div className="flex flex-wrap justify-end gap-0.5">
                        <button type="button" className="rounded p-1 text-muted hover:bg-surface hover:text-ink disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">
                          <ArrowUp className="size-3.5" />
                        </button>
                        <button type="button" className="rounded p-1 text-muted hover:bg-surface hover:text-ink disabled:opacity-30" disabled={i === draft.items.length - 1} onClick={() => move(i, 1)} aria-label="Move down">
                          <ArrowDown className="size-3.5" />
                        </button>
                        <button type="button" className="rounded p-1 text-muted hover:bg-surface hover:text-ink" onClick={() => setDraft((d) => ({ ...d, items: [...d.items.slice(0, i + 1), { ...l, key: key(), _id: undefined }, ...d.items.slice(i + 1)] }))} aria-label="Duplicate line">
                          <Copy className="size-3.5" />
                        </button>
                        <button type="button" className="rounded p-1 text-muted hover:bg-danger-50 hover:text-danger-600 disabled:opacity-30" disabled={draft.items.length === 1} onClick={() => setDraft((d) => ({ ...d, items: d.items.filter((x) => x.key !== l.key) }))} aria-label="Remove line">
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {errors.items && <p className="text-xs text-danger-600">{errors.items}</p>}
      {!disabled && (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={add}>
            <Plus /> Add line
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setDraft((d) => ({ ...d, charges: [...d.charges, { key: key(), label: "", amount: "", taxRateBp: noTax ? 0 : (meta?.tax.defaultRateBp ?? 1800) }] }))}>
            <Plus /> Other charge (travel, transport…)
          </Button>
        </div>
      )}

      {draft.charges.length > 0 && (
        <div className="space-y-2 rounded-xl border border-line p-3">
          <p className="text-xs font-medium text-muted">Other charges (not discounted)</p>
          {draft.charges.map((c, i) => (
            <div key={c.key} className="flex flex-wrap items-start gap-2">
              <Input className="min-w-40 flex-1" value={c.label} disabled={disabled} onChange={(e) => setDraft((d) => ({ ...d, charges: d.charges.map((x) => (x.key === c.key ? { ...x, label: e.target.value } : x)) }))} placeholder="Travel charges" aria-label={`Charge ${i + 1} name`} />
              <MoneyInput aria-label={`Charge ${i + 1} amount`} className="w-36" value={c.amount} disabled={disabled} invalid={!!errors[`charges.${i}.amount`]} onChange={(v) => setDraft((d) => ({ ...d, charges: d.charges.map((x) => (x.key === c.key ? { ...x, amount: v } : x)) }))} />
              {!noTax && (
                <Select className="w-24" value={String(c.taxRateBp)} disabled={disabled} onChange={(e) => setDraft((d) => ({ ...d, charges: d.charges.map((x) => (x.key === c.key ? { ...x, taxRateBp: Number(e.target.value) } : x)) }))} aria-label={`Charge ${i + 1} GST`}>
                  {rates.map((bp) => (
                    <option key={bp} value={bp}>
                      {pct(bp)}
                    </option>
                  ))}
                </Select>
              )}
              {!disabled && (
                <Button type="button" variant="ghost" size="icon" onClick={() => setDraft((d) => ({ ...d, charges: d.charges.filter((x) => x.key !== c.key) }))} aria-label="Remove charge">
                  <Trash2 />
                </Button>
              )}
            </div>
          ))}
        </div>
      )}

      {showTaxControls && (
        <div className="grid gap-3 rounded-xl border border-line bg-surface/40 p-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-xs text-muted">
            Discount on the whole document
            <div className="mt-1 flex gap-1">
              <Select className="w-20" value={draft.discountType} disabled={disabled} onChange={(e) => setDraft((d) => ({ ...d, discountType: e.target.value as CommercialDraft["discountType"], discountValue: "" }))} aria-label="Discount type">
                <option value="">None</option>
                <option value="percent">%</option>
                <option value="amount">₹</option>
              </Select>
              {draft.discountType && <Input inputMode="decimal" className="text-right" value={draft.discountValue} disabled={disabled} onChange={(e) => setDraft((d) => ({ ...d, discountValue: e.target.value.replace(/[^\d.]/g, "") }))} aria-invalid={!!errors.discount} aria-label="Discount" />}
            </div>
            {errors.discount && <span className="mt-1 block text-danger-600">{errors.discount}</span>}
          </label>
          <label className="text-xs text-muted">
            Place of supply
            <Select className="mt-1" value={draft.placeOfSupply} disabled={disabled} onChange={(e) => setDraft((d) => ({ ...d, placeOfSupply: e.target.value }))}>
              <option value="">—</option>
              {(meta?.states ?? []).map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name}
                </option>
              ))}
            </Select>
          </label>
          <label className="text-xs text-muted">
            GST
            <Select className="mt-1" value={draft.taxMode} disabled={disabled || meta?.company.registered === false} onChange={(e) => setDraft((d) => ({ ...d, taxMode: e.target.value as TaxMode, taxModeTouched: true }))}>
              <option value="intra">CGST + SGST (same state)</option>
              <option value="inter">IGST (another state)</option>
              <option value="none">No GST</option>
            </Select>
            {meta && draft.taxMode !== "none" && meta.company.stateCode && draft.placeOfSupply && (meta.company.stateCode === draft.placeOfSupply) !== (draft.taxMode === "intra") && <span className="mt-1 block text-amber-700">Place of supply suggests {meta.company.stateCode === draft.placeOfSupply ? "CGST + SGST" : "IGST"}.</span>}
          </label>
          <div className="flex flex-col gap-2 text-xs text-muted">
            <label className="flex items-center justify-between gap-2">
              Round off to rupees
              <Switch checked={draft.roundOff} disabled={disabled} onCheckedChange={(v) => setDraft((d) => ({ ...d, roundOff: v }))} aria-label="Round off" />
            </label>
            {draft.taxMode !== "none" && (
              <label className="flex items-center justify-between gap-2">
                Reverse charge
                <Switch checked={draft.reverseCharge} disabled={disabled} onCheckedChange={(v) => setDraft((d) => ({ ...d, reverseCharge: v }))} aria-label="Reverse charge" />
              </label>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** Restores what was typed if the tab closed before saving. */
export function useLocalDraft<T>(storageKey: string | null, value: T, ready: boolean) {
  const [saved, setSaved] = useState<{ at: number; value: T } | null>(null);
  const loaded = useRef(false);
  useEffect(() => {
    if (!storageKey || loaded.current) return;
    loaded.current = true;
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) setSaved(JSON.parse(raw));
    } catch {}
  }, [storageKey]);
  useEffect(() => {
    if (!storageKey || !ready || saved) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(storageKey, JSON.stringify({ at: Date.now(), value }));
      } catch {}
    }, 800);
    return () => clearTimeout(t);
  }, [storageKey, value, ready, saved]);
  return {
    saved,
    dismiss: () => setSaved(null),
    clear: () => {
      if (storageKey) localStorage.removeItem(storageKey);
      setSaved(null);
    },
  };
}

export const discountText = (l: Line) => (l.discountType === "percent" ? pct(l.discountValue ?? 0) : l.discountType === "amount" ? inr(l.discountValue ?? 0) : "");

/** Read-only lines on a detail page. */
export function LinesTable({ items, taxMode, showActual, highlightPending }: { items: Line[]; taxMode: TaxMode; showActual?: boolean; highlightPending?: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-sm">
        <thead className="bg-surface/70 text-left text-xs text-muted">
          <tr>
            <th className="px-3 py-2 font-medium">Service</th>
            <th className="px-3 py-2 text-right font-medium">Qty</th>
            {showActual && <th className="px-3 py-2 text-right font-medium">Done</th>}
            <th className="px-3 py-2 text-right font-medium">Rate</th>
            {taxMode !== "none" && <th className="px-3 py-2 text-right font-medium">GST</th>}
            <th className="px-3 py-2 text-right font-medium">Amount</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {items.map((l, i) => (
            <tr key={l._id ?? i} className={cn(highlightPending && l.approvalStatus === "pending" && "bg-amber-50/60", l.approvalStatus === "rejected" && "text-muted line-through")}>
              <td className="px-3 py-2">
                <p className="font-medium text-ink">{l.name}</p>
                {l.description && <p className="whitespace-pre-line text-xs text-muted">{l.description}</p>}
                {l.hsnSac && <p className="text-[11px] text-muted">HSN/SAC {l.hsnSac}</p>}
                {l.discount ? <p className="text-[11px] text-muted">Discount {discountText(l)}</p> : null}
              </td>
              <td className="px-3 py-2 text-right tabular-nums">
                {l.quantity} {l.unit}
              </td>
              {showActual && <td className={cn("px-3 py-2 text-right tabular-nums", l.actualQuantity != null && l.actualQuantity !== l.quantity && "font-medium text-amber-700")}>{l.actualQuantity ?? "as quoted"}</td>}
              <td className="px-3 py-2 text-right tabular-nums">{inr(l.rate)}</td>
              {taxMode !== "none" && <td className="px-3 py-2 text-right tabular-nums text-muted">{pct(l.taxRateBp ?? 0)}</td>}
              <td className="px-3 py-2 text-right tabular-nums">{inr(l.taxable ?? 0)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const NEW_UNIT = "__new_unit__";

/** The unit list, with "+ Add new unit…" at the end: type it in place, it is picked for the line and remembered for next time. */
function UnitPicker({ value, units, disabled, label, onChange }: { value: string; units: string[]; disabled?: boolean; label: string; onChange: (u: string) => void }) {
  const qc = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState("");
  const closed = useRef(false);
  const done = (save: boolean) => {
    if (closed.current) return;
    closed.current = true;
    const u = text.trim().replace(/\s+/g, " ").slice(0, 20);
    setAdding(false);
    setText("");
    if (!save || !u) return;
    const known = units.find((x) => x.toLowerCase() === u.toLowerCase());
    onChange(known ?? u);
    if (known) return;
    api
      .post<{ unit: string }>("/business/settings/units", { unit: u })
      .then(() => qc.invalidateQueries({ queryKey: ["biz", "meta"] }))
      .catch(() => toast.info(`"${u}" is used on this line. Ask the owner to add it in Billing settings to keep it in the list.`));
  };
  if (adding)
    return (
      <Input
        autoFocus
        value={text}
        maxLength={20}
        placeholder="e.g. rft, box"
        aria-label={`${label}: new unit`}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            done(true);
          } else if (e.key === "Escape") done(false);
        }}
        onBlur={() => done(true)}
      />
    );
  return (
    <Select value={value} disabled={disabled} aria-label={label} onChange={(e) => {
        if (e.target.value !== NEW_UNIT) return onChange(e.target.value);
        closed.current = false;
        setAdding(true);
      }}>
      {[...new Set([...units, value])].map((u) => (
        <option key={u} value={u}>
          {u}
        </option>
      ))}
      <option value={NEW_UNIT}>+ Add new unit…</option>
    </Select>
  );
}
