"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import * as P from "@radix-ui/react-popover";
import { Check, ChevronDown, Download, Eye, Info, LocateFixed, Plus, Search, TriangleAlert } from "lucide-react";
import type { Permission } from "@chefotrack/shared-types";
import { api, downloadFile, errorMessage, openPdf } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useFeatureOn, useSettings } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { addressText, approvalMethods, historyLabel, inr, pct, useBillingOn, useCustomerOptions, type Address, type Customer, type HistoryEntry, type Totals, type TaxMode } from "@/lib/business";
import { RequirePerm } from "@/components/shell/guard";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";

/* ---------------- page gate ---------------- */

/** A Quotation & Billing page: checks the permission and says so when the module is switched off (records stay readable). */
export function BizPage({ perm, what, section, create, children }: { perm: Permission | Permission[]; what: string; section?: BizSection; create?: boolean; children: ReactNode }) {
  const perms = Array.isArray(perm) ? perm : [perm];
  const { can } = useAuth();
  const featureOn = useFeatureOn();
  const settings = useSettings();
  // A "new …" page of a switched-off section has nothing to offer: say so instead of a form that cannot be saved.
  const blocked = create && !!section && !!settings.data && featureOn("billing") && !featureOn(section);
  // Any one of the permissions is enough to open the page.
  return (
    <RequirePerm perm={perms.some((p) => can(p)) ? undefined : perms[0]} what={what}>
      <ModuleOffNote section={section} />
      {!blocked && children}
    </RequirePerm>
  );
}

export type BizSection = "quotations" | "workOrders" | "invoices" | "payments" | "creditNotes" | "financeReports";
const SECTION_OFF: Record<BizSection, string> = {
  quotations: "Quotations are turned off. Quotations you saved can still be opened, but no new ones can be made.",
  workOrders: "Work orders are turned off. Work orders you saved can still be opened, but no new ones can be made.",
  invoices: "Invoices are turned off. Invoices you saved can still be opened, but no new ones can be made.",
  payments: "The Payments page is turned off. You can still record a payment on an invoice or an advance on a quotation.",
  creditNotes: "Credit notes and refunds are turned off. Those you saved can still be opened, but no new ones can be made.",
  financeReports: "Financial reports are turned off.",
};

export function ModuleOffNote({ section }: { section?: BizSection } = {}) {
  const on = useBillingOn();
  const featureOn = useFeatureOn();
  const { isRole, me } = useAuth();
  if (!me) return null;
  const sectionOff = on && !!section && !featureOn(section);
  if (on && !sectionOff) return null;
  return (
    <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      {sectionOff ? SECTION_OFF[section!] : "Quotation & Billing is turned off. Everything saved is kept and can be read, but nothing new can be made."}{" "}
      {isRole("company_owner", "company_admin") && (
        <Link className="font-medium underline" href="/settings?tab=features">
          Turn it on in Settings → Modules &amp; features
        </Link>
      )}
    </p>
  );
}

/* ---------------- small display pieces ---------------- */

export function Note({ tone = "info", children, className }: { tone?: "info" | "warning" | "danger" | "success"; children: ReactNode; className?: string }) {
  const s = {
    info: "border-sky-200 bg-sky-50 text-sky-900",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
    danger: "border-danger-100 bg-danger-50 text-danger-700",
    success: "border-emerald-200 bg-emerald-50 text-emerald-900",
  }[tone];
  const Icon = tone === "info" || tone === "success" ? Info : TriangleAlert;
  return (
    <div className={cn("flex gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm", s, className)}>
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function KV({ label, children, className }: { label: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 break-words text-sm text-ink">{children || <span className="text-muted">—</span>}</dd>
    </div>
  );
}

export function TotalsBox({ totals, taxMode, extra, className }: { totals: Totals; taxMode: TaxMode; extra?: { label: string; value: number; tone?: "danger" | "success" | "muted"; strong?: boolean }[]; className?: string }) {
  const row = (label: ReactNode, v: number, opts: { strong?: boolean; tone?: string; neg?: boolean } = {}) => (
    <div className={cn("flex justify-between gap-6 py-1", opts.strong && "border-t border-line pt-2 text-base font-semibold text-ink", opts.tone)}>
      <span className={cn(!opts.strong && "text-muted")}>{label}</span>
      <span className="tabular-nums">{opts.neg && v ? `− ${inr(v)}` : inr(v)}</span>
    </div>
  );
  return (
    <div className={cn("text-sm", className)}>
      {row("Subtotal", totals.subtotal)}
      {totals.itemDiscount > 0 && row("Item discounts", totals.itemDiscount, { neg: true })}
      {totals.docDiscount > 0 && row("Discount", totals.docDiscount, { neg: true })}
      {totals.chargesTaxable > 0 && row("Other charges", totals.chargesTaxable)}
      {taxMode !== "none" &&
        (taxMode === "inter"
          ? row("IGST", totals.igst)
          : (
            <>
              {row("CGST", totals.cgst)}
              {row("SGST", totals.sgst)}
            </>
          ))}
      {totals.roundOff !== 0 && row("Round off", totals.roundOff)}
      {row("Total", totals.grandTotal, { strong: true })}
      {extra?.map((e) => (
        <div key={e.label} className={cn("flex justify-between gap-6 py-1", e.strong && "font-semibold", e.tone === "danger" ? "text-danger-600" : e.tone === "success" ? "text-emerald-700" : "")}>
          <span className={cn(!e.strong && !e.tone && "text-muted")}>{e.label}</span>
          <span className="tabular-nums">{inr(e.value)}</span>
        </div>
      ))}
      {taxMode !== "none" && totals.taxBreakup.length > 1 && (
        <details className="mt-2 text-xs text-muted">
          <summary className="cursor-pointer">GST by rate</summary>
          <div className="mt-1 space-y-0.5">
            {totals.taxBreakup.map((b) => (
              <div key={b.rateBp} className="flex justify-between gap-4">
                <span>
                  {pct(b.rateBp)} on {inr(b.taxable)}
                </span>
                <span className="tabular-nums">{inr(b.cgst + b.sgst + b.igst)}</span>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

export function HistoryList({ history, fmt }: { history: HistoryEntry[]; fmt: { dateTime: (v?: string | Date | null) => string } }) {
  const list = [...(history ?? [])].reverse();
  if (!list.length) return <p className="text-sm text-muted">Nothing yet.</p>;
  return (
    <ol className="space-y-3">
      {list.map((h, i) => (
        <li key={i} className="flex gap-3 text-sm">
          <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand-400" />
          <div className="min-w-0">
            <p className="text-ink">
              <span className="font-medium">{historyLabel(h.action)}</span>
              {h.byName && <span className="text-muted"> · {h.byName}</span>}
            </p>
            {h.note && <p className="whitespace-pre-line break-words text-xs text-muted">{h.note}</p>}
            <p className="text-[11px] text-muted">{fmt.dateTime(h.at)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** View the PDF in a new tab, or download it. */
export function PdfButtons({ path, filename, size = "md", query }: { path: string; filename: string; size?: "sm" | "md"; query?: Record<string, string> }) {
  const [busy, setBusy] = useState<"" | "view" | "get">("");
  const run = async (k: "view" | "get") => {
    setBusy(k);
    try {
      if (k === "view") await openPdf(path, query);
      else await downloadFile(path, query, `${filename}.pdf`);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };
  return (
    <>
      <Button variant="outline" size={size} onClick={() => run("view")} loading={busy === "view"}>
        <Eye /> PDF
      </Button>
      <Button variant="outline" size={size === "sm" ? "icon-sm" : "icon"} onClick={() => run("get")} loading={busy === "get"} aria-label="Download PDF" title="Download PDF">
        {busy !== "get" && <Download />}
      </Button>
    </>
  );
}

/* ---------------- money input ---------------- */

export function MoneyInput({ value, onChange, id, placeholder = "0.00", className, invalid, disabled, autoFocus, "aria-label": ariaLabel }: { value: string; onChange: (v: string) => void; id?: string; placeholder?: string; className?: string; invalid?: boolean; disabled?: boolean; autoFocus?: boolean; "aria-label"?: string }) {
  return (
    <div className={cn("relative", className)}>
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">₹</span>
      <Input
        id={id}
        aria-label={ariaLabel}
        inputMode="decimal"
        value={value}
        autoFocus={autoFocus}
        disabled={disabled}
        aria-invalid={invalid}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ""))}
        className="pl-7 text-right tabular-nums"
      />
    </div>
  );
}

/* ---------------- customer picker ---------------- */

/** Searchable list of customers; type to filter by name, phone, GSTIN or city. */
export function CustomerPicker({ value, onChange, id, invalid, disabled, onCreate }: { value: string; onChange: (id: string, c: Customer | undefined) => void; id?: string; invalid?: boolean; disabled?: boolean; onCreate?: () => void }) {
  const list = useCustomerOptions();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const items = useMemo(() => (list.data ?? []).filter((c) => c.status === "active" || c._id === value), [list.data, value]);
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return items.slice(0, 60);
    return items.filter((c) => [c.name, c.contactPerson, c.phone, c.gstin, c.billingAddress?.city].some((v) => v?.toLowerCase().includes(s))).slice(0, 60);
  }, [items, q]);
  const current = items.find((c) => c._id === value);
  return (
    <P.Root open={open} onOpenChange={setOpen}>
      <P.Trigger
        id={id}
        disabled={disabled}
        aria-invalid={invalid}
        className={cn(
          "flex h-9 w-full items-center gap-2 rounded-lg border border-line bg-white px-3 text-left text-sm shadow-xs focus:border-brand-400 focus:outline-none focus:ring-3 focus:ring-brand-100 disabled:bg-surface",
          invalid && "border-danger-300",
        )}
      >
        <span className={cn("min-w-0 flex-1 truncate", !current && "text-muted/80")}>{current ? `${current.name}${current.phone ? ` · ${current.phone}` : ""}` : list.isLoading ? "Loading customers…" : "Choose a customer"}</span>
        <ChevronDown className="size-4 text-muted" />
      </P.Trigger>
      <P.Portal>
        <P.Content align="start" sideOffset={6} className="z-[1100] w-[var(--radix-popover-trigger-width)] min-w-72 rounded-xl border border-line bg-white p-2 shadow-xl">
          <Input autoFocus icon={<Search />} placeholder="Search name, mobile, GSTIN, city" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search customers" />
          <ul className="mt-2 max-h-72 overflow-y-auto" role="listbox">
            {shown.map((c) => (
              <li key={c._id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={c._id === value}
                  onClick={() => {
                    onChange(c._id, c);
                    setOpen(false);
                    setQ("");
                  }}
                  className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-surface"
                >
                  <Check className={cn("mt-0.5 size-4 shrink-0 text-brand-600", c._id !== value && "invisible")} />
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-ink">{c.name}</span>
                    <span className="block truncate text-xs text-muted">{[c.phone, c.billingAddress?.city, c.gstin].filter(Boolean).join(" · ") || "—"}</span>
                  </span>
                </button>
              </li>
            ))}
            {!shown.length && <li className="px-2 py-3 text-center text-sm text-muted">{items.length ? "No customer matches." : "No customers yet."}</li>}
          </ul>
          {onCreate && (
            <Button
              variant="ghost"
              size="sm"
              className="mt-1 w-full justify-start"
              onClick={() => {
                setOpen(false);
                onCreate();
              }}
            >
              <Plus /> New customer
            </Button>
          )}
        </P.Content>
      </P.Portal>
    </P.Root>
  );
}

/* ---------------- address with "use my location" ---------------- */

export function AddressFields({ value, onChange, states, idPrefix, errors }: { value: Address; onChange: (a: Address) => void; states: { code: string; name: string }[]; idPrefix: string; errors?: Partial<Record<keyof Address, string>> }) {
  const [locating, setLocating] = useState(false);
  const set = (k: keyof Address, v: string) => onChange({ ...value, [k]: v });
  const fill = () => {
    if (!navigator.geolocation) return toast.error("This browser cannot share its location.");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const r = await api.get<{ address: { line: string; city: string; state: string; pin: string; country: string } | null }>("/auth/locate", { lat: pos.coords.latitude, lng: pos.coords.longitude });
          if (!r.address) return toast.error("Could not find an address here. Type it in.");
          const st = states.find((s) => s.name.toLowerCase() === r.address!.state.toLowerCase() || (r.address!.state.toLowerCase() === "orissa" && s.code === "21"));
          onChange({ ...value, line: r.address.line || value.line, city: r.address.city || value.city, state: st?.name ?? r.address.state, stateCode: st?.code ?? value.stateCode, pin: r.address.pin || value.pin, country: r.address.country || "India" });
          toast.success("Address filled from your location. Check it before saving.");
        } catch (e) {
          toast.error(errorMessage(e));
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        setLocating(false);
        toast.error(err.code === 1 ? "Location permission was denied. Allow it in the browser, or type the address." : "Could not get your location.");
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
    );
  };
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Address" htmlFor={`${idPrefix}-line`} className="sm:col-span-2" error={errors?.line}>
        <div className="flex gap-2">
          <Input id={`${idPrefix}-line`} value={value.line ?? ""} onChange={(e) => set("line", e.target.value)} placeholder="Building, street, area" />
          <Button type="button" variant="outline" onClick={fill} loading={locating} title="Use my current location" aria-label="Use my current location">
            {!locating && <LocateFixed />}
            <span className="hidden sm:inline">Use my location</span>
          </Button>
        </div>
      </Field>
      <Field label="City" htmlFor={`${idPrefix}-city`}>
        <Input id={`${idPrefix}-city`} value={value.city ?? ""} onChange={(e) => set("city", e.target.value)} />
      </Field>
      <Field label="PIN code" htmlFor={`${idPrefix}-pin`} error={errors?.pin}>
        <Input id={`${idPrefix}-pin`} inputMode="numeric" maxLength={6} value={value.pin ?? ""} onChange={(e) => set("pin", e.target.value.replace(/\D/g, ""))} />
      </Field>
      <Field label="State" htmlFor={`${idPrefix}-state`} className="sm:col-span-2" hint="Decides CGST + SGST (same state as you) or IGST (another state).">
        <Select
          id={`${idPrefix}-state`}
          value={value.stateCode ?? ""}
          onChange={(e) => {
            const s = states.find((x) => x.code === e.target.value);
            onChange({ ...value, stateCode: e.target.value, state: s?.name ?? "" });
          }}
        >
          <option value="">Choose a state</option>
          {states.map((s) => (
            <option key={s.code} value={s.code}>
              {s.name} ({s.code})
            </option>
          ))}
        </Select>
      </Field>
    </div>
  );
}

/* ---------------- dialogs ---------------- */

export interface ApprovalValues {
  method: string;
  approverName: string;
  note: string;
  at: string;
}

/** How the customer agreed: who, how, when. Used for quotations and additional work. */
export function ApprovalDialog({
  open,
  onOpenChange,
  title,
  description,
  defaultName,
  onSubmit,
  loading,
  extra,
  confirmLabel = "Record approval",
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: ReactNode;
  defaultName?: string;
  onSubmit: (v: ApprovalValues) => void;
  loading?: boolean;
  extra?: ReactNode;
  confirmLabel?: string;
}) {
  const [v, setV] = useState<ApprovalValues>({ method: "signed_document", approverName: defaultName ?? "", note: "", at: "" });
  const [err, setErr] = useState<Partial<Record<keyof ApprovalValues, string>>>({});
  const opened = useRef(false);
  useEffect(() => {
    if (open && !opened.current) setV({ method: "signed_document", approverName: defaultName ?? "", note: "", at: "" });
    opened.current = open;
  }, [open, defaultName]);
  const needsNote = ["verbal", "whatsapp", "other"].includes(v.method);
  const submit = () => {
    const e: typeof err = {};
    if (v.approverName.trim().length < 2) e.approverName = "Who approved it?";
    if (needsNote && v.note.trim().length < 3) e.note = "Add when and how the customer agreed.";
    setErr(e);
    if (Object.keys(e).length) return;
    onSubmit(v);
  };
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={submit} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {extra}
        <Field label="How did the customer approve?" htmlFor="ap-method">
          <Select id="ap-method" value={v.method} onChange={(e) => setV({ ...v, method: e.target.value })}>
            {approvalMethods.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Approved by" htmlFor="ap-name" required error={err.approverName}>
          <Input id="ap-name" value={v.approverName} onChange={(e) => setV({ ...v, approverName: e.target.value })} placeholder="Name of the person who agreed" />
        </Field>
        <Field label="When" htmlFor="ap-at" hint="Leave empty for now.">
          <Input id="ap-at" type="datetime-local" value={v.at} onChange={(e) => setV({ ...v, at: e.target.value })} />
        </Field>
        <Field label="Note" htmlFor="ap-note" required={needsNote} error={err.note} hint={needsNote ? "For a verbal, WhatsApp or other approval, say when and how they agreed." : undefined}>
          <Textarea id="ap-note" rows={3} value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} />
        </Field>
      </div>
    </Dialog>
  );
}

export const approvalBody = (v: ApprovalValues) => ({ method: v.method, approverName: v.approverName.trim(), note: v.note.trim(), ...(v.at ? { at: new Date(v.at).toISOString() } : {}) });

/** Asks for a reason (or a note) before an action. */
export function ReasonDialog({
  open,
  onOpenChange,
  title,
  description,
  label = "Reason",
  required = true,
  confirmLabel = "Confirm",
  tone = "danger",
  loading,
  onSubmit,
  placeholder,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: ReactNode;
  label?: string;
  required?: boolean;
  confirmLabel?: string;
  tone?: "danger" | "primary";
  loading?: boolean;
  onSubmit: (reason: string) => void;
  placeholder?: string;
}) {
  const [v, setV] = useState("");
  const [err, setErr] = useState("");
  useEffect(() => {
    if (open) {
      setV("");
      setErr("");
    }
  }, [open]);
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title={title}
      description={description}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant={tone === "danger" ? "danger" : "primary"}
            loading={loading}
            onClick={() => {
              if (required && v.trim().length < 3) return setErr("Write a few words.");
              onSubmit(v.trim());
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <Field label={label} htmlFor="reason" required={required} error={err}>
        <Textarea id="reason" rows={3} autoFocus value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} />
      </Field>
    </Dialog>
  );
}

/** One line under a document title: customer, address. */
export function PartyBlock({ title, party, location }: { title: string; party: { name?: string; phone?: string; email?: string; gstin?: string; billingAddress?: Address }; location?: (Address & { label?: string }) | null }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-muted">{title}</p>
        <p className="mt-1 font-medium text-ink">{party.name}</p>
        <p className="text-sm text-muted">{addressText(party.billingAddress)}</p>
        <p className="text-sm text-muted">{[party.phone, party.email].filter(Boolean).join(" · ")}</p>
        {party.gstin && <p className="text-sm text-muted">GSTIN {party.gstin}</p>}
      </div>
      {location && (location.line || location.city || location.label) && (
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted">Service location</p>
          {location.label && <p className="mt-1 font-medium text-ink">{location.label}</p>}
          <p className="text-sm text-muted">{addressText(location)}</p>
        </div>
      )}
    </div>
  );
}
