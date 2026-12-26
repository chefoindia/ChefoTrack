"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { History, Lightbulb } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { addDays } from "@/lib/format";
import { useEmployeeOptions } from "@/lib/queries";
import { isValidGstin } from "@/lib/money";
import { bpToPct, inr, pctToBp, rupeesInput, toPaise, useBizMeta, useCatalog, useCustomerOptions, type Address, type BizMeta, type Customer, type Invoice, type Quotation } from "@/lib/business";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { MultiSelect } from "@/components/ui/multi-select";
import { CustomerFormDialog } from "./customer-form";
import { CustomerPicker, MoneyInput, Note, TotalsBox } from "./bits";
import { LinesEditor, commercialDraft, computeDraft, emptyCommercial, useAutoTaxMode, useLocalDraft, validateCommercial, commercialPayload, type CommercialDraft } from "./lines-editor";

/* One editor for quotations, invoices and work orders made by hand. */

export type DocKind = "quotation" | "invoice" | "work_order";

export interface EditorValues {
  customerId: string;
  location: string; // "" = billing address, else a location id, "custom"
  customLocation: Address & { label?: string };
  date: string;
  /** Valid until (quotation) or due date (invoice). */
  until: string;
  scheduledDate: string;
  title: string;
  reference: string;
  description: string;
  assignedEmployeeId: string;
  assignedEmployeeIds: string[];
  advanceType: "none" | "fixed" | "percent";
  advanceValue: string;
  notes: string;
  terms: string;
  paymentTerms: string;
  changeNote: string;
  commercial: CommercialDraft;
}

export function blankValues(kind: DocKind, meta?: BizMeta, customerId = ""): EditorValues {
  const today = meta?.today ?? new Date().toISOString().slice(0, 10);
  const d = meta?.defaults;
  return {
    customerId,
    location: "",
    customLocation: {},
    date: today,
    until: kind === "quotation" ? addDays(today, d?.quotationValidityDays ?? 15) : kind === "invoice" ? addDays(today, d?.invoiceDueDays ?? 7) : "",
    scheduledDate: "",
    title: "",
    reference: "",
    description: "",
    assignedEmployeeId: "",
    assignedEmployeeIds: [],
    advanceType: d?.advanceType ?? "none",
    advanceValue: d?.advanceType === "percent" ? bpToPct(d.advanceValue) : d?.advanceType === "fixed" ? rupeesInput(d.advanceValue) : "",
    notes: d?.notes ?? "",
    terms: kind === "quotation" ? (d?.quotationTerms ?? "") : (d?.invoiceTerms ?? ""),
    paymentTerms: d?.paymentTerms ?? "",
    changeNote: "",
    commercial: emptyCommercial(meta),
  };
}

/** A saved quotation as editor values (edit a draft, or start a revision). */
export function quotationValues(q: Quotation, base: EditorValues): EditorValues {
  const loc = q.serviceLocation;
  return {
    ...base,
    customerId: q.customerId,
    location: loc && (loc.line || loc.city || loc.label) ? "custom" : "",
    customLocation: loc ?? {},
    date: q.date,
    until: q.validUntil,
    title: q.title,
    reference: q.reference,
    assignedEmployeeId: typeof q.assignedEmployeeId === "object" && q.assignedEmployeeId ? q.assignedEmployeeId._id : (q.assignedEmployeeId ?? ""),
    advanceType: q.advance?.type ?? "none",
    advanceValue: q.advance?.type === "percent" ? bpToPct(q.advance.value) : q.advance?.type === "fixed" ? rupeesInput(q.advance.value) : "",
    notes: q.notes,
    terms: q.terms,
    paymentTerms: q.paymentTerms,
    commercial: commercialDraft(q),
  };
}

/** A draft invoice as editor values. */
export function invoiceValues(i: Invoice, base: EditorValues): EditorValues {
  const loc = i.serviceLocation;
  return {
    ...base,
    customerId: i.customerId,
    location: loc && (loc.line || loc.city || loc.label) ? "custom" : "",
    customLocation: loc ?? {},
    date: i.date,
    until: i.dueDate,
    title: i.title,
    reference: i.reference,
    notes: i.notes,
    terms: i.terms,
    paymentTerms: i.paymentTerms,
    commercial: commercialDraft(i),
  };
}

/** The place of supply a customer implies: the GSTIN's state, else the billing address state. */
export const placeOf = (c?: Customer) => (c?.gstin && isValidGstin(c.gstin) ? c.gstin.slice(0, 2) : (c?.billingAddress?.stateCode ?? ""));

export function serviceLocationOf(v: EditorValues, c?: Customer) {
  if (v.location === "custom") return v.customLocation.line || v.customLocation.city || v.customLocation.label ? v.customLocation : null;
  if (!v.location || !c) return null;
  const l = c.locations.find((x) => x._id === v.location);
  return l ? { label: l.label, line: l.line, city: l.city, state: l.state, stateCode: l.stateCode, pin: l.pin, country: l.country } : null;
}

export function editorErrors(kind: DocKind, v: EditorValues, revise: boolean) {
  const e: Record<string, string> = { ...validateCommercial(v.commercial) };
  if (!v.customerId) e.customerId = "Choose a customer";
  if (kind !== "work_order" && !v.date) e.date = "Pick a date";
  if (kind === "quotation" && v.until && v.date && v.until < v.date) e.until = "Before the quotation date";
  if (kind === "invoice" && v.until && v.date && v.until < v.date) e.until = "Before the invoice date";
  if (kind === "quotation" && v.advanceType === "percent" && !(Number(v.advanceValue) >= 0 && Number(v.advanceValue) <= 100)) e.advance = "0–100%";
  if (kind === "quotation" && v.advanceType === "fixed" && toPaise(v.advanceValue || "0") === null) e.advance = "Enter an amount";
  if (revise && v.changeNote.trim().length < 3) e.changeNote = 'Say briefly what changes, e.g. "Added 2 extra switch points"';
  return e;
}

export function editorPayload(kind: DocKind, v: EditorValues, customers: Customer[]) {
  const c = customers.find((x) => x._id === v.customerId);
  const base = { customerId: v.customerId, serviceLocation: serviceLocationOf(v, c), title: v.title.trim(), notes: v.notes, terms: v.terms, paymentTerms: v.paymentTerms, ...commercialPayload(v.commercial) };
  if (kind === "quotation")
    return {
      ...base,
      date: v.date,
      validUntil: v.until || undefined,
      reference: v.reference.trim(),
      assignedEmployeeId: v.assignedEmployeeId || null,
      advance: { type: v.advanceType, value: v.advanceType === "percent" ? pctToBp(v.advanceValue || "0") : v.advanceType === "fixed" ? (toPaise(v.advanceValue || "0") ?? 0) : 0 },
      ...(v.changeNote ? { changeNote: v.changeNote.trim() } : {}),
    };
  if (kind === "invoice") return { ...base, date: v.date, dueDate: v.until || undefined, reference: v.reference.trim() };
  return { ...base, description: v.description.trim(), scheduledDate: v.scheduledDate || null, assignedEmployeeIds: v.assignedEmployeeIds };
}

export function DocumentEditor({
  kind,
  values,
  setValues,
  errors,
  revise,
  lockCustomer,
  storageKey,
  ready,
  onRestore,
  footer,
  sideNote,
}: {
  kind: DocKind;
  values: EditorValues;
  setValues: (fn: (v: EditorValues) => EditorValues) => void;
  errors: Record<string, string>;
  revise?: boolean;
  lockCustomer?: boolean;
  storageKey: string | null;
  ready: boolean;
  onRestore?: (v: EditorValues) => void;
  footer: ReactNode;
  sideNote?: ReactNode;
}) {
  const { fmt, can } = useAuth();
  const meta = useBizMeta();
  const catalog = useCatalog();
  const customers = useCustomerOptions();
  const emps = useEmployeeOptions();
  const [newCustomer, setNewCustomer] = useState(false);
  const v = values;
  const set = (patch: Partial<EditorValues>) => setValues((x) => ({ ...x, ...patch }));
  const setCommercial = (fn: (d: CommercialDraft) => CommercialDraft) => setValues((x) => ({ ...x, commercial: fn(x.commercial) }));
  useAutoTaxMode(v.commercial, setCommercial, meta.data);
  const customer = customers.data?.find((c) => c._id === v.customerId);
  const r = useMemo(() => computeDraft(v.commercial), [v.commercial]);
  const local = useLocalDraft(storageKey, v, ready);
  const advance = v.advanceType === "percent" ? Math.round((r.totals.grandTotal * pctToBp(v.advanceValue || "0")) / 10000) : v.advanceType === "fixed" ? Math.min(toPaise(v.advanceValue || "0") ?? 0, r.totals.grandTotal) : 0;

  // The customer decides the place of supply (and so CGST+SGST or IGST) unless it was changed by hand.
  useEffect(() => {
    if (!customer) return;
    const place = placeOf(customer) || meta.data?.company.stateCode || "";
    setCommercial((d) => (d.taxModeTouched ? d : { ...d, placeOfSupply: place }));
  }, [customer?._id]); // eslint-disable-line react-hooks/exhaustive-deps

  const title = kind === "quotation" ? "Quotation" : kind === "invoice" ? "Invoice" : "Work order";
  const warnings: string[] = [];
  if (customer && !customer.billingAddress?.line && !customer.billingAddress?.city) warnings.push("This customer has no billing address; it will be blank on the PDF.");
  if (kind === "invoice" && meta.data?.company.registered && !meta.data.company.gstin) warnings.push("Add your GSTIN under Billing settings before issuing a tax invoice.");
  if (kind !== "work_order" && v.commercial.taxMode !== "none" && customer?.gstin && !isValidGstin(customer.gstin)) warnings.push("The customer's GSTIN does not look valid.");
  if (kind === "quotation" && v.until && meta.data && v.until < meta.data.today) warnings.push("The validity date is already past.");
  if (r.totals.grandTotal === 0 && v.commercial.items.some((l) => l.name)) warnings.push("The total is zero. Check the rates.");

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 space-y-6">
        {local.saved && onRestore && (
          <Note tone="info">
            <p>You have unsaved changes from {fmt.ago(new Date(local.saved.at))}.</p>
            <div className="mt-2 flex gap-2">
              <Button
                size="sm"
                onClick={() => {
                  onRestore(local.saved!.value);
                  local.dismiss();
                }}
              >
                <History /> Restore them
              </Button>
              <Button size="sm" variant="outline" onClick={local.clear}>
                Discard
              </Button>
            </div>
          </Note>
        )}
        {revise && (
          <Note tone="warning">
            A revision is a new version ({`-R`}n). The version the customer already has stays as it is, so you can always see what was sent.
          </Note>
        )}
        <Card>
          <CardHeader title="Customer" />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <Field label="Customer" htmlFor="ed-customer" required error={errors.customerId} className="sm:col-span-2">
              <CustomerPicker id="ed-customer" value={v.customerId} disabled={lockCustomer} invalid={!!errors.customerId} onChange={(id) => set({ customerId: id, location: "" })} onCreate={can("customers.manage") ? () => setNewCustomer(true) : undefined} />
            </Field>
            {customer && (
              <Field label="Service location" htmlFor="ed-loc" className="sm:col-span-2" hint={customer.locations.length ? undefined : "This customer has no saved locations. Add them on the customer."}>
                <Select id="ed-loc" value={v.location} onChange={(e) => set({ location: e.target.value })}>
                  <option value="">Same as billing address</option>
                  {customer.locations.map((l) => (
                    <option key={l._id} value={l._id}>
                      {l.label} — {[l.line, l.city].filter(Boolean).join(", ")}
                    </option>
                  ))}
                  <option value="custom">Another address…</option>
                </Select>
              </Field>
            )}
            {v.location === "custom" && (
              <div className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
                <Field label="Place name" htmlFor="ed-cl-label">
                  <Input id="ed-cl-label" value={v.customLocation.label ?? ""} onChange={(e) => set({ customLocation: { ...v.customLocation, label: e.target.value } })} />
                </Field>
                <Field label="City" htmlFor="ed-cl-city">
                  <Input id="ed-cl-city" value={v.customLocation.city ?? ""} onChange={(e) => set({ customLocation: { ...v.customLocation, city: e.target.value } })} />
                </Field>
                <Field label="Address" htmlFor="ed-cl-line" className="sm:col-span-2">
                  <Input id="ed-cl-line" value={v.customLocation.line ?? ""} onChange={(e) => set({ customLocation: { ...v.customLocation, line: e.target.value } })} />
                </Field>
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title={`${title} details`} />
          <CardBody className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {kind !== "work_order" && (
              <Field label={kind === "quotation" ? "Quotation date" : "Invoice date"} htmlFor="ed-date" required error={errors.date}>
                <Input id="ed-date" type="date" value={v.date} onChange={(e) => set({ date: e.target.value })} />
              </Field>
            )}
            {kind === "quotation" && (
              <Field label="Valid until" htmlFor="ed-until" error={errors.until}>
                <Input id="ed-until" type="date" min={v.date} value={v.until} onChange={(e) => set({ until: e.target.value })} />
              </Field>
            )}
            {kind === "invoice" && (
              <Field label="Due date" htmlFor="ed-until" error={errors.until}>
                <Input id="ed-until" type="date" min={v.date} value={v.until} onChange={(e) => set({ until: e.target.value })} />
              </Field>
            )}
            {kind === "work_order" && (
              <Field label="Scheduled for" htmlFor="ed-sched">
                <Input id="ed-sched" type="date" value={v.scheduledDate} onChange={(e) => set({ scheduledDate: e.target.value })} />
              </Field>
            )}
            {kind !== "work_order" && (
              <Field label="Customer reference / PO" htmlFor="ed-ref">
                <Input id="ed-ref" value={v.reference} onChange={(e) => set({ reference: e.target.value })} />
              </Field>
            )}
            <Field label="Title" htmlFor="ed-title" className="sm:col-span-2 lg:col-span-3" hint="A short subject, e.g. “Electrical work, 3rd floor”.">
              <Input id="ed-title" value={v.title} onChange={(e) => set({ title: e.target.value })} />
            </Field>
            {kind === "work_order" && (
              <Field label="What is to be done" htmlFor="ed-desc" className="sm:col-span-2 lg:col-span-3">
                <Textarea id="ed-desc" rows={3} value={v.description} onChange={(e) => set({ description: e.target.value })} />
              </Field>
            )}
            {kind === "quotation" && emps.data && (
              <Field label="Assigned to" htmlFor="ed-emp" hint="Who will do or follow up this work.">
                <Select id="ed-emp" value={v.assignedEmployeeId} onChange={(e) => set({ assignedEmployeeId: e.target.value })}>
                  <option value="">Nobody yet</option>
                  {emps.data.map((e) => (
                    <option key={e._id} value={e._id}>
                      {e.name}
                    </option>
                  ))}
                </Select>
              </Field>
            )}
            {kind === "work_order" && emps.data && (
              <Field label="Team" htmlFor="ed-team" className="sm:col-span-2">
                <MultiSelect id="ed-team" options={emps.data.map((e) => ({ value: e._id, label: e.name, hint: e.code }))} value={v.assignedEmployeeIds} onChange={(ids) => set({ assignedEmployeeIds: ids })} placeholder="Choose employees" />
              </Field>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Services" description="Type to pick from your service list; the rate, unit and GST fill in." />
          <CardBody>
            <LinesEditor draft={v.commercial} setDraft={setCommercial} meta={meta.data} catalog={catalog.data} errors={errors} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Notes and terms" description="Prefilled from Billing settings. Change them for this document only." />
          <CardBody className="grid gap-4 lg:grid-cols-2">
            {kind === "quotation" && (
              <Field label="Advance on acceptance" htmlFor="ed-adv" error={errors.advance} className="lg:col-span-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Select id="ed-adv" className="w-44" value={v.advanceType} onChange={(e) => set({ advanceType: e.target.value as EditorValues["advanceType"], advanceValue: "" })}>
                    <option value="none">No advance</option>
                    <option value="percent">Percentage</option>
                    <option value="fixed">Fixed amount</option>
                  </Select>
                  {v.advanceType === "percent" && <Input className="w-24 text-right" inputMode="decimal" value={v.advanceValue} onChange={(e) => set({ advanceValue: e.target.value.replace(/[^\d.]/g, "") })} aria-label="Advance percent" />}
                  {v.advanceType === "fixed" && <MoneyInput className="w-40" value={v.advanceValue} onChange={(x) => set({ advanceValue: x })} />}
                  {v.advanceType !== "none" && <span className="text-sm text-muted">= {inr(advance)}</span>}
                </div>
              </Field>
            )}
            <Field label="Payment terms" htmlFor="ed-pt" className="lg:col-span-2">
              <Input id="ed-pt" value={v.paymentTerms} onChange={(e) => set({ paymentTerms: e.target.value })} />
            </Field>
            <Field label="Notes" htmlFor="ed-notes">
              <Textarea id="ed-notes" rows={4} value={v.notes} onChange={(e) => set({ notes: e.target.value })} />
            </Field>
            <Field label="Terms and conditions" htmlFor="ed-terms">
              <Textarea id="ed-terms" rows={4} value={v.terms} onChange={(e) => set({ terms: e.target.value })} />
            </Field>
            {revise && (
              <Field label="What changed in this revision" htmlFor="ed-change" required error={errors.changeNote} className="lg:col-span-2">
                <Input id="ed-change" value={v.changeNote} onChange={(e) => set({ changeNote: e.target.value })} placeholder="Added 2 extra switch points after the site visit" />
              </Field>
            )}
          </CardBody>
        </Card>
      </div>

      <aside className="space-y-4 xl:sticky xl:top-20 xl:self-start">
        <Card>
          <CardHeader title="Total" />
          <CardBody>
            <TotalsBox totals={r.totals} taxMode={v.commercial.taxMode} extra={kind === "quotation" && advance ? [{ label: "Advance asked", value: advance }] : undefined} />
            {kind !== "work_order" && meta.data && <p className="mt-3 text-xs text-muted">{kind === "quotation" ? `Number on save: ${revise ? "next revision" : (meta.data.nextNumbers.quotation ?? "")}` : `The number (${meta.data.nextNumbers.invoice}) is given when you issue it, not on a draft.`}</p>}
          </CardBody>
          <div className="flex flex-col gap-2 border-t border-line p-4">{footer}</div>
        </Card>
        {warnings.length > 0 && (
          <Note tone="warning">
            <ul className="list-disc space-y-1 pl-4">
              {warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </Note>
        )}
        {sideNote ?? (
          <div className="flex gap-2 rounded-xl border border-line bg-white p-3 text-xs text-muted">
            <Lightbulb className="size-4 shrink-0 text-accent-500" />
            <p>Figures here are worked out the same way the server stores them: GST on the discounted amount, CGST and SGST split evenly, rounded to the paisa per line.</p>
          </div>
        )}
      </aside>
      <CustomerFormDialog open={newCustomer} onOpenChange={setNewCustomer} onSaved={(c) => set({ customerId: c._id, location: "" })} />
    </div>
  );
}
