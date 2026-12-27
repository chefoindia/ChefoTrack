"use client";

import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { DateTime } from "luxon";
import { CheckCircle2, ImageUp, Package, Pencil, Plus, Save, ShieldCheck, Trash2, XCircle } from "lucide-react";
import { api, ApiError, errorMessage } from "@/lib/api";
import { useApiMutation } from "@/lib/queries";
import { useAuth } from "@/lib/auth";
import { API, inr, pct, pctToBp, rupeesInput, SERIES_LABEL, toPaise, useBizMeta, type Address, type BizSettings, type Series, type SeriesKey, type ServiceItem } from "@/lib/business";
import { AddressFields, BizPage, MoneyInput, Note } from "@/components/business/bits";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Switch, SwitchRow } from "@/components/ui/switch";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";

export default function BillingSettingsPage() {
  return (
    <BizPage perm="finance.settings" what="billing settings">
      <Suspense>
        <SettingsView />
      </Suspense>
    </BizPage>
  );
}

const TABS = ["business", "tax", "numbering", "defaults", "bank", "methods", "catalog"] as const;
type Tab = (typeof TABS)[number];
type Patch = Partial<Omit<BizSettings, "tax" | "defaults" | "bank" | "signature" | "numbering">> & { tax?: Partial<BizSettings["tax"]>; defaults?: Partial<BizSettings["defaults"]>; bank?: Partial<BizSettings["bank"]>; signature?: Partial<BizSettings["signature"]>; numbering?: Partial<Record<SeriesKey, Series>> };

function SettingsView() {
  const sp = useSearchParams();
  const router = useRouter();
  const initial = (TABS as readonly string[]).includes(sp.get("tab") ?? "") ? (sp.get("tab") as Tab) : "business";
  const [tab, setTab] = useState<Tab>(initial);
  const q = useQuery({ queryKey: ["biz", "settings"], queryFn: () => api.get<{ settings: BizSettings }>(`${API}/settings`) });
  const meta = useBizMeta();
  if (q.isError) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const s = q.data?.settings;
  return (
    <>
      <PageHeader title="Billing settings" description="Your business details as they print on quotations and invoices, GST, numbering, defaults and payment details." />
      <Tabs
        value={tab}
        onValueChange={(v) => {
          setTab(v as Tab);
          router.replace(`/business/settings?tab=${v}`, { scroll: false });
        }}
      >
        <TabsList className="mb-4 flex-wrap">
          <TabsTrigger value="business">Business</TabsTrigger>
          <TabsTrigger value="tax">GST</TabsTrigger>
          <TabsTrigger value="numbering">Numbering</TabsTrigger>
          <TabsTrigger value="defaults">Defaults</TabsTrigger>
          <TabsTrigger value="bank">Bank and signature</TabsTrigger>
          <TabsTrigger value="methods">Payment methods and lists</TabsTrigger>
          <TabsTrigger value="catalog">Service catalogue</TabsTrigger>
        </TabsList>
        {!s || !meta.data ? (
          <Skeleton className="h-96" />
        ) : (
          <>
            <TabsContent value="business">
              <BusinessTab s={s} states={meta.data.states} />
            </TabsContent>
            <TabsContent value="tax">
              <TaxTab s={s} />
            </TabsContent>
            <TabsContent value="numbering">
              <NumberingTab s={s} today={meta.data.today} next={meta.data.nextNumbers} />
            </TabsContent>
            <TabsContent value="defaults">
              <DefaultsTab s={s} />
            </TabsContent>
            <TabsContent value="bank">
              <BankTab s={s} uploads={meta.data.uploads} />
            </TabsContent>
            <TabsContent value="methods">
              <ListsTab s={s} />
            </TabsContent>
            <TabsContent value="catalog">
              <CatalogTab s={s} />
            </TabsContent>
          </>
        )}
      </Tabs>
    </>
  );
}

/** Save part of the settings; field errors from the server come back keyed by path. */
function useSave() {
  const qc = useQueryClient();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const m = useApiMutation((b: Patch) => api.patch<{ settings: BizSettings }>(`${API}/settings`, b), {
    onSuccess: (r) => {
      qc.setQueryData(["biz", "settings"], r);
      qc.invalidateQueries({ queryKey: ["biz", "meta"] });
      setErrors({});
      toast.success("Saved");
    },
    onError: (e) => {
      if (e instanceof ApiError && e.fieldIssues.length) setErrors(Object.fromEntries(e.fieldIssues.map((f) => [f.path, f.message])));
    },
  });
  return { save: m.mutate, saving: m.isPending, errors, setErrors };
}

function SaveBar({ onSave, saving, dirty, children }: { onSave: () => void; saving: boolean; dirty: boolean; children?: ReactNode }) {
  return (
    <div className="flex items-center justify-end gap-3 border-t border-line px-5 py-3">
      {children}
      {dirty && <span className="text-xs text-amber-700">Unsaved changes</span>}
      <Button onClick={onSave} loading={saving} disabled={!dirty}>
        <Save /> Save
      </Button>
    </div>
  );
}

const pick = <T extends object, K extends keyof T>(o: T, keys: K[]) => Object.fromEntries(keys.map((k) => [k, o[k]])) as Pick<T, K>;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/* ---------------- business ---------------- */

function BusinessTab({ s, states }: { s: BizSettings; states: { code: string; name: string }[] }) {
  const base = useMemo(() => pick(s, ["legalName", "gstin", "pan", "stateCode", "address", "phone", "email", "website", "dateFormat", "fyStartMonth"]), [s]);
  const [v, setV] = useState(base);
  useEffect(() => setV(base), [base]);
  const { save, saving, errors, setErrors } = useSave();
  const [gst, setGst] = useState<{ valid: boolean; stateName: string | null; pan: string | null } | null>(null);
  useEffect(() => {
    const g = v.gstin.trim().toUpperCase();
    if (g.length !== 15) return setGst(null);
    let live = true;
    api.get<{ valid: boolean; stateName: string | null; stateCode: string | null; pan: string | null }>(`${API}/gstin/${g}`).then((r) => {
      if (!live) return;
      setGst(r);
      if (r.valid) setV((x) => ({ ...x, stateCode: r.stateCode ?? x.stateCode, pan: x.pan || r.pan || "" }));
    });
    return () => {
      live = false;
    };
  }, [v.gstin]);
  const submit = () => {
    const e: Record<string, string> = {};
    if (v.gstin && gst && !gst.valid) e.gstin = "This GSTIN is not valid (wrong format or check digit)";
    if (v.pan && !/^[A-Z]{5}\d{4}[A-Z]$/.test(v.pan)) e.pan = "PAN looks like ABCDE1234F";
    if (v.email && !/^\S+@\S+\.\S+$/.test(v.email)) e.email = "Enter a valid e-mail";
    setErrors(e);
    if (Object.keys(e).length) return;
    save({ ...v, gstin: v.gstin.trim().toUpperCase(), pan: v.pan.trim().toUpperCase() });
  };
  return (
    <Card>
      <CardHeader title="Business details" description="Printed on every document. Leave a field empty to use your company profile." />
      <CardBody className="grid gap-4 md:grid-cols-2">
        <Field label="Legal name" htmlFor="bs-legal" hint="As registered, if different from the trading name" error={errors.legalName}>
          <Input id="bs-legal" value={v.legalName} onChange={(e) => setV({ ...v, legalName: e.target.value })} />
        </Field>
        <Field
          label="GSTIN"
          htmlFor="bs-gstin"
          error={errors.gstin}
          hint={gst ? (gst.valid ? `Valid format · ${gst.stateName}` : "Check digit or format is wrong") : "15 characters. Checked offline for format and check digit."}
        >
          <Input
            id="bs-gstin"
            value={v.gstin}
            maxLength={15}
            onChange={(e) => setV({ ...v, gstin: e.target.value.toUpperCase().replace(/\s/g, "") })}
            icon={gst ? gst.valid ? <CheckCircle2 className="text-emerald-600" /> : <XCircle className="text-danger-600" /> : <ShieldCheck />}
            className="font-mono uppercase"
          />
        </Field>
        <Field label="PAN" htmlFor="bs-pan" error={errors.pan}>
          <Input id="bs-pan" value={v.pan} maxLength={10} onChange={(e) => setV({ ...v, pan: e.target.value.toUpperCase() })} className="font-mono uppercase" />
        </Field>
        <Field label="State (for GST)" htmlFor="bs-state" error={errors.stateCode} hint="Decides CGST + SGST or IGST on each document">
          <Select id="bs-state" value={v.stateCode} onChange={(e) => setV({ ...v, stateCode: e.target.value })} disabled={!!gst?.valid}>
            <option value="">Choose…</option>
            {states.map((x) => (
              <option key={x.code} value={x.code}>
                {x.code} · {x.name}
              </option>
            ))}
          </Select>
        </Field>
        <div className="md:col-span-2">
          <p className="mb-2 text-sm font-medium text-ink">Address</p>
          <AddressFields idPrefix="bs-addr" value={v.address ?? {}} onChange={(a: Address) => setV({ ...v, address: a })} states={states} />
        </div>
        <Field label="Phone" htmlFor="bs-phone">
          <Input id="bs-phone" type="tel" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} />
        </Field>
        <Field label="E-mail" htmlFor="bs-email" error={errors.email}>
          <Input id="bs-email" type="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} />
        </Field>
        <Field label="Website" htmlFor="bs-web">
          <Input id="bs-web" value={v.website} onChange={(e) => setV({ ...v, website: e.target.value })} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date format" htmlFor="bs-df">
            <Select id="bs-df" value={v.dateFormat} onChange={(e) => setV({ ...v, dateFormat: e.target.value })}>
              {["dd/MM/yyyy", "dd-MM-yyyy", "d MMM yyyy", "MMM d, yyyy", "yyyy-MM-dd"].map((f) => (
                <option key={f} value={f}>
                  {DateTime.now().toFormat(f)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Financial year starts" htmlFor="bs-fy">
            <Select id="bs-fy" value={String(v.fyStartMonth)} onChange={(e) => setV({ ...v, fyStartMonth: Number(e.target.value) })}>
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  {DateTime.fromObject({ month: i + 1 }).toFormat("LLLL")}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </CardBody>
      <SaveBar onSave={submit} saving={saving} dirty={!same(v, base)} />
    </Card>
  );
}

/* ---------------- tax ---------------- */

function TaxTab({ s }: { s: BizSettings }) {
  const [v, setV] = useState(s.tax);
  useEffect(() => setV(s.tax), [s.tax]);
  const [rate, setRate] = useState("");
  const { save, saving } = useSave();
  const addRate = () => {
    const bp = pctToBp(rate);
    if (bp === null || bp < 0 || bp > 10000) return toast.error("Enter a rate between 0 and 100");
    if (v.rates.includes(bp)) return setRate("");
    setV({ ...v, rates: [...v.rates, bp].sort((a, b) => a - b) });
    setRate("");
  };
  return (
    <Card>
      <CardHeader title="GST" description="Tax is worked out on each line after discounts. Within your state it is split into CGST and SGST; for another state it is IGST." />
      <CardBody className="space-y-4">
        <SwitchRow id="tx-gst" label="Registered for GST" hint="Off: documents carry no GST and print as a bill of supply / invoice without tax." checked={v.regime === "gst"} onCheckedChange={(on) => setV({ ...v, regime: on ? "gst" : "none" })} />
        {v.regime === "gst" && (
          <>
            {!s.gstin && <Note tone="warning">Add your GSTIN under Business: a tax invoice cannot be issued without it.</Note>}
            <div>
              <p className="mb-2 text-sm font-medium text-ink">Rates offered on lines</p>
              <div className="flex flex-wrap items-center gap-2">
                {v.rates.map((r) => (
                  <span key={r} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-sm">
                    {pct(r)}
                    {r === v.defaultRateBp && <Badge tone="brand">default</Badge>}
                    <button type="button" aria-label={`Remove ${pct(r)}`} className="text-muted hover:text-danger-600 disabled:opacity-30" disabled={v.rates.length === 1 || r === v.defaultRateBp} onClick={() => setV({ ...v, rates: v.rates.filter((x) => x !== r) })}>
                      <XCircle className="size-3.5" />
                    </button>
                  </span>
                ))}
                <Input value={rate} onChange={(e) => setRate(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addRate()} placeholder="e.g. 12" className="h-8 w-24" aria-label="New rate (%)" inputMode="decimal" />
                <Button size="sm" variant="outline" onClick={addRate}>
                  <Plus /> Add
                </Button>
              </div>
            </div>
            <Field label="Default rate for new lines" htmlFor="tx-def">
              <Select id="tx-def" value={String(v.defaultRateBp)} onChange={(e) => setV({ ...v, defaultRateBp: Number(e.target.value) })} className="max-w-48">
                {v.rates.map((r) => (
                  <option key={r} value={r}>
                    {pct(r)}
                  </option>
                ))}
              </Select>
            </Field>
            <SwitchRow id="tx-hsn" label="Ask for SAC / HSN codes" hint="Printed on lines and in the GST summary." checked={v.showHsnSac} onCheckedChange={(x) => setV({ ...v, showHsnSac: x })} />
          </>
        )}
        <SwitchRow id="tx-round" label="Round the total to whole rupees" hint="The difference prints as Round off." checked={v.roundOff} onCheckedChange={(x) => setV({ ...v, roundOff: x })} />
      </CardBody>
      <SaveBar onSave={() => save({ tax: v })} saving={saving} dirty={!same(v, s.tax)} />
    </Card>
  );
}

/* ---------------- numbering ---------------- */

function yearPart(fmt: Series["yearFormat"], date: string, fyStart: number) {
  const d = DateTime.fromISO(date);
  if (fmt === "none") return "";
  if (fmt === "calendar") return String(d.year);
  const start = d.month >= fyStart ? d.year : d.year - 1;
  if (fyStart === 1) return String(start);
  return fmt === "fy_short" ? `${String(start).slice(2)}-${String(start + 1).slice(2)}` : `${start}-${String(start + 1).slice(2)}`;
}
const sample = (x: Series, today: string, fy: number, n: number) => [x.prefix, yearPart(x.yearFormat, today, fy), String(n).padStart(x.pad, "0")].filter(Boolean).join(x.separator);

function NumberingTab({ s, today, next }: { s: BizSettings; today: string; next: Record<string, string> }) {
  const [v, setV] = useState(s.numbering);
  useEffect(() => setV(s.numbering), [s.numbering]);
  const { save, saving, errors } = useSave();
  const keys = Object.keys(SERIES_LABEL) as SeriesKey[];
  const set = (k: SeriesKey, patch: Partial<Series>) => setV({ ...v, [k]: { ...v[k], ...patch } });
  const dirty = !same(v, s.numbering);
  return (
    <Card>
      <CardHeader title="Document numbers" description="Numbers are given when a document is issued, never reused, and never skipped back. Changing the prefix or year style starts a new sequence." />
      <Table>
        <THead>
          <tr>
            <TH>Series</TH>
            <TH>Prefix</TH>
            <TH>Year</TH>
            <TH>Separator</TH>
            <TH>Digits</TH>
            <TH>Start at</TH>
            <TH>Next number</TH>
          </tr>
        </THead>
        <TBody>
          {keys.map((k) => {
            const x = v[k];
            const changed = !same(x, s.numbering[k]);
            return (
              <TR key={k}>
                <TD className="font-medium">{SERIES_LABEL[k]}</TD>
                <TD>
                  <Input value={x.prefix} maxLength={12} onChange={(e) => set(k, { prefix: e.target.value.replace(/[^A-Za-z0-9/_-]/g, "") })} className="h-8 w-24 font-mono" aria-label={`${SERIES_LABEL[k]} prefix`} />
                  {errors[`numbering.${k}.prefix`] && <p className="text-xs text-danger-600">{errors[`numbering.${k}.prefix`]}</p>}
                </TD>
                <TD>
                  <Select value={x.yearFormat} onChange={(e) => set(k, { yearFormat: e.target.value as Series["yearFormat"] })} className="h-8 w-36" aria-label="Year style">
                    <option value="fy">Financial year {yearPart("fy", today, s.fyStartMonth)}</option>
                    <option value="fy_short">Short FY {yearPart("fy_short", today, s.fyStartMonth)}</option>
                    <option value="calendar">Calendar year {yearPart("calendar", today, s.fyStartMonth)}</option>
                    <option value="none">No year</option>
                  </Select>
                </TD>
                <TD>
                  <Select value={x.separator} onChange={(e) => set(k, { separator: e.target.value as Series["separator"] })} className="h-8 w-20" aria-label="Separator">
                    <option value="-">-</option>
                    <option value="/">/</option>
                    <option value="_">_</option>
                    <option value="">none</option>
                  </Select>
                </TD>
                <TD>
                  <Input type="number" min={1} max={8} value={x.pad} onChange={(e) => set(k, { pad: Math.max(1, Math.min(8, Number(e.target.value) || 1)) })} className="h-8 w-16" aria-label="Digits" />
                </TD>
                <TD>
                  <Input type="number" min={1} value={x.start} onChange={(e) => set(k, { start: Math.max(1, Math.floor(Number(e.target.value) || 1)) })} className="h-8 w-24" aria-label="Start at" />
                </TD>
                <TD className="font-mono text-sm">
                  {changed ? <span className="text-amber-700">{sample(x, today, s.fyStartMonth, x.start)}*</span> : next[k]}
                </TD>
              </TR>
            );
          })}
        </TBody>
      </Table>
      <SaveBar onSave={() => save({ numbering: v })} saving={saving} dirty={dirty}>
        {dirty && <span className="mr-auto text-xs text-muted">* the first number with the new settings, if that sequence has not been used yet. A sequence already used continues from its last number.</span>}
      </SaveBar>
    </Card>
  );
}

/* ---------------- defaults ---------------- */

function DefaultsTab({ s }: { s: BizSettings }) {
  const [v, setV] = useState(s.defaults);
  useEffect(() => setV(s.defaults), [s.defaults]);
  const [adv, setAdv] = useState(s.defaults.advanceType === "fixed" ? rupeesInput(s.defaults.advanceValue) : s.defaults.advanceType === "percent" ? String(s.defaults.advanceValue / 100) : "");
  const { save, saving } = useSave();
  const submit = () => {
    let advanceValue = 0;
    if (v.advanceType === "fixed") advanceValue = toPaise(adv || "0") ?? 0;
    if (v.advanceType === "percent") {
      const bp = pctToBp(adv || "0");
      if (bp === null || bp > 10000) return toast.error("An advance is at most 100%.");
      advanceValue = bp;
    }
    save({ defaults: { ...v, advanceValue } });
  };
  return (
    <Card>
      <CardHeader title="Defaults for new documents" description="Filled in on each new quotation and invoice; they can be changed on the document." />
      <CardBody className="grid gap-4 md:grid-cols-2">
        <Field label="Quotations are valid for (days)" htmlFor="df-valid">
          <Input id="df-valid" type="number" min={1} max={365} value={v.quotationValidityDays} onChange={(e) => setV({ ...v, quotationValidityDays: Math.max(1, Math.min(365, Number(e.target.value) || 1)) })} />
        </Field>
        <Field label="Invoices are due after (days)" htmlFor="df-due" hint="0 = due on the invoice date">
          <Input id="df-due" type="number" min={0} max={365} value={v.invoiceDueDays} onChange={(e) => setV({ ...v, invoiceDueDays: Math.max(0, Math.min(365, Number(e.target.value) || 0)) })} />
        </Field>
        <Field label="Advance asked on quotations" htmlFor="df-adv">
          <div className="flex gap-2">
            <Select id="df-adv" value={v.advanceType} onChange={(e) => setV({ ...v, advanceType: e.target.value as BizSettings["defaults"]["advanceType"] })} className="w-40">
              <option value="none">No advance</option>
              <option value="percent">Percent of total</option>
              <option value="fixed">Fixed amount</option>
            </Select>
            {v.advanceType === "fixed" && <MoneyInput value={adv} onChange={setAdv} className="flex-1" />}
            {v.advanceType === "percent" && <Input value={adv} onChange={(e) => setAdv(e.target.value)} placeholder="%" inputMode="decimal" className="w-24" aria-label="Advance percent" />}
          </div>
        </Field>
        <Field label="Payment terms" htmlFor="df-pt">
          <Input id="df-pt" value={v.paymentTerms} onChange={(e) => setV({ ...v, paymentTerms: e.target.value })} placeholder="50% advance, balance on completion" />
        </Field>
        <Field label="Quotation terms and conditions" htmlFor="df-qt">
          <Textarea id="df-qt" rows={6} value={v.quotationTerms} onChange={(e) => setV({ ...v, quotationTerms: e.target.value })} />
        </Field>
        <Field label="Invoice terms" htmlFor="df-it">
          <Textarea id="df-it" rows={6} value={v.invoiceTerms} onChange={(e) => setV({ ...v, invoiceTerms: e.target.value })} />
        </Field>
        <div className="md:col-span-2">
          <SwitchRow
            id="df-extra-approval"
            label="Extra work on a work order needs the customer's approval"
            hint="Off: extra work added on site is billed straight away. On: it waits until you record who approved it."
            checked={!!v.additionalWorkNeedsApproval}
            onCheckedChange={(x) => setV({ ...v, additionalWorkNeedsApproval: x })}
          />
        </div>
        <Field label="Notes" htmlFor="df-notes" className="md:col-span-2">
          <Textarea id="df-notes" rows={2} value={v.notes} onChange={(e) => setV({ ...v, notes: e.target.value })} placeholder="Thank you for your business." />
        </Field>
      </CardBody>
      <SaveBar onSave={submit} saving={saving} dirty={!same(v, s.defaults) || (v.advanceType !== "none" && adv !== (s.defaults.advanceType === "fixed" ? rupeesInput(s.defaults.advanceValue) : String(s.defaults.advanceValue / 100)))} />
    </Card>
  );
}

/* ---------------- bank and signature ---------------- */

function BankTab({ s, uploads }: { s: BizSettings; uploads: boolean }) {
  const [v, setV] = useState(s.bank);
  const [label, setLabel] = useState(s.signature.label);
  useEffect(() => (setV(s.bank), setLabel(s.signature.label)), [s.bank, s.signature.label]);
  const { save, saving, errors, setErrors } = useSave();
  const submit = () => {
    const e: Record<string, string> = {};
    if (v.ifsc && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(v.ifsc)) e["bank.ifsc"] = "IFSC looks like SBIN0001234";
    if (v.upiId && !/^[\w.-]+@[\w.-]+$/.test(v.upiId)) e["bank.upiId"] = "UPI ID looks like name@bank";
    if (v.accountNumber && !/^[0-9A-Za-z]+$/.test(v.accountNumber)) e["bank.accountNumber"] = "Digits only";
    setErrors(e);
    if (Object.keys(e).length) return;
    save({ bank: v, signature: { label } });
  };
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Card>
        <CardHeader title="Bank and UPI" description="Printed under How to pay. The UPI ID also makes the pay-by-QR code on invoices." />
        <CardBody className="grid gap-4 sm:grid-cols-2">
          <Field label="Account name" htmlFor="bk-name">
            <Input id="bk-name" value={v.accountName} onChange={(e) => setV({ ...v, accountName: e.target.value })} />
          </Field>
          <Field label="Account number" htmlFor="bk-no" error={errors["bank.accountNumber"]}>
            <Input id="bk-no" value={v.accountNumber} inputMode="numeric" onChange={(e) => setV({ ...v, accountNumber: e.target.value.replace(/\s/g, "") })} />
          </Field>
          <Field label="IFSC" htmlFor="bk-ifsc" error={errors["bank.ifsc"]}>
            <Input id="bk-ifsc" value={v.ifsc} maxLength={11} onChange={(e) => setV({ ...v, ifsc: e.target.value.toUpperCase() })} className="font-mono uppercase" />
          </Field>
          <Field label="Bank" htmlFor="bk-bank">
            <Input id="bk-bank" value={v.bankName} onChange={(e) => setV({ ...v, bankName: e.target.value })} />
          </Field>
          <Field label="Branch" htmlFor="bk-branch">
            <Input id="bk-branch" value={v.branch} onChange={(e) => setV({ ...v, branch: e.target.value })} />
          </Field>
          <Field label="UPI ID" htmlFor="bk-upi" error={errors["bank.upiId"]}>
            <Input id="bk-upi" value={v.upiId} onChange={(e) => setV({ ...v, upiId: e.target.value.trim() })} placeholder="business@okbank" />
          </Field>
          <Field label="Signatory label" htmlFor="bk-sig" hint="Printed under the signature" className="sm:col-span-2">
            <Input id="bk-sig" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Authorised signatory" />
          </Field>
        </CardBody>
        <SaveBar onSave={submit} saving={saving} dirty={!same(v, s.bank) || label !== s.signature.label} />
      </Card>
      <Card>
        <CardHeader title="Logo, signature and stamp" description="The logo prints at the top of every quotation, invoice and receipt. The signature and stamp print in the signature block. PNG with a transparent background looks best." />
        <CardBody className="grid gap-4 sm:grid-cols-3">
          {!uploads && <Note tone="warning">Image storage is not set up on this server, so images cannot be uploaded yet.</Note>}
          <LogoSlot disabled={!uploads} />
          <ImageSlot kind="signature" label="Signature" url={s.signature.imageUrl} disabled={!uploads} />
          <ImageSlot kind="stamp" label="Company stamp" url={s.signature.stampUrl} disabled={!uploads} />
        </CardBody>
      </Card>
    </div>
  );
}

function ImageSlot({ kind, label, url, disabled }: { kind: "signature" | "stamp"; label: string; url: string | null; disabled: boolean }) {
  const qc = useQueryClient();
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const { save } = useSave();
  const upload = async (f: File) => {
    if (!["image/png", "image/jpeg"].includes(f.type)) return toast.error("Use a PNG or JPEG image.");
    if (f.size > 2 * 1024 * 1024) return toast.error("Use an image under 2 MB.");
    setBusy(true);
    try {
      await api.upload(`${API}/settings/images`, "image", f, { kind });
      await qc.invalidateQueries({ queryKey: ["biz", "settings"] });
      toast.success(`${label} uploaded`);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="rounded-xl border border-line p-3">
      <p className="mb-2 text-sm font-medium text-ink">{label}</p>
      <div className="mb-3 flex h-28 items-center justify-center rounded-lg bg-[repeating-conic-gradient(#f1f5f9_0_25%,#fff_0_50%)] bg-[length:16px_16px]">
        {url ? <img src={url} alt={label} className="max-h-24 max-w-full object-contain" /> : <span className="text-xs text-muted">None</span>}
      </div>
      <input ref={ref} type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => (e.target.files?.[0] && upload(e.target.files[0]), (e.target.value = ""))} />
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={() => ref.current?.click()} loading={busy} disabled={disabled}>
          <ImageUp /> {url ? "Replace" : "Upload"}
        </Button>
        {url && (
          <Button size="sm" variant="ghost" onClick={() => save({ signature: kind === "signature" ? { imageUrl: null } : { stampUrl: null } })}>
            <Trash2 /> Remove
          </Button>
        )}
      </div>
    </div>
  );
}

/** The company logo is the one in the company profile (also shown in the sidebar), so it is uploaded there. */
function LogoSlot({ disabled }: { disabled: boolean }) {
  const { me, can, reloadMe } = useAuth();
  const qc = useQueryClient();
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const url = me?.company?.logoUrl ?? null;
  const allowed = can("settings.manage");
  const upload = async (f: File) => {
    if (!["image/png", "image/jpeg"].includes(f.type)) return toast.error("Use a PNG or JPEG image.");
    if (f.size > 2 * 1024 * 1024) return toast.error("Use an image under 2 MB.");
    setBusy(true);
    try {
      await api.upload("/settings/company/logo", "logo", f);
      await Promise.all([reloadMe(), qc.invalidateQueries({ queryKey: ["settings"] })]);
      toast.success("Logo uploaded. New PDFs print it.");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="rounded-xl border border-line p-3">
      <p className="mb-2 text-sm font-medium text-ink">Company logo</p>
      <div className="mb-3 flex h-28 items-center justify-center rounded-lg bg-[repeating-conic-gradient(#f1f5f9_0_25%,#fff_0_50%)] bg-[length:16px_16px]">
        {url ? <img src={url} alt="Company logo" className="max-h-24 max-w-full object-contain" /> : <span className="text-xs text-muted">None</span>}
      </div>
      <input ref={ref} type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => (e.target.files?.[0] && upload(e.target.files[0]), (e.target.value = ""))} />
      {allowed ? (
        <Button size="sm" variant="outline" onClick={() => ref.current?.click()} loading={busy} disabled={disabled}>
          <ImageUp /> {url ? "Replace" : "Upload"}
        </Button>
      ) : (
        <p className="text-xs text-muted">Only the owner can change the logo.</p>
      )}
    </div>
  );
}

/* ---------------- payment methods, units, categories ---------------- */

function ListsTab({ s }: { s: BizSettings }) {
  const [methods, setMethods] = useState(s.paymentMethods);
  const [units, setUnits] = useState(s.units);
  const [cats, setCats] = useState(s.categories);
  useEffect(() => (setMethods(s.paymentMethods), setUnits(s.units), setCats(s.categories)), [s.paymentMethods, s.units, s.categories]);
  const [newMethod, setNewMethod] = useState("");
  const { save, saving } = useSave();
  const addMethod = () => {
    const label = newMethod.trim();
    if (!label) return;
    const key = label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40) || `m_${Date.now().toString(36)}`;
    if (methods.some((m) => m.key === key)) return toast.error("That method is already in the list.");
    setMethods([...methods, { key, label, active: true }]);
    setNewMethod("");
  };
  const dirty = !same(methods, s.paymentMethods) || !same(units, s.units) || !same(cats, s.categories);
  return (
    <Card>
      <CardBody className="grid gap-8 lg:grid-cols-3">
        <div>
          <h3 className="mb-1 text-sm font-semibold text-ink">Payment methods</h3>
          <p className="mb-3 text-xs text-muted">Switched-off methods are hidden from new payments; old payments keep theirs.</p>
          <ul className="space-y-1.5">
            {methods.map((m, i) => (
              <li key={m.key} className="flex items-center gap-2">
                <Input value={m.label} onChange={(e) => setMethods(methods.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} className="h-8 flex-1" aria-label="Method name" />
                <Switch checked={m.active} onCheckedChange={(on) => setMethods(methods.map((x, j) => (j === i ? { ...x, active: on } : x)))} aria-label={`${m.label} on`} />
              </li>
            ))}
          </ul>
          <div className="mt-2 flex gap-2">
            <Input value={newMethod} onChange={(e) => setNewMethod(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addMethod()} placeholder="Add a method" className="h-8" />
            <Button size="sm" variant="outline" onClick={addMethod}>
              <Plus />
            </Button>
          </div>
        </div>
        <TagList title="Units" hint="Offered on each line: nos, hours, sq ft…" items={units} onChange={setUnits} max={20} />
        <TagList title="Service categories" hint="For grouping the service catalogue." items={cats} onChange={setCats} max={40} />
      </CardBody>
      <SaveBar
        onSave={() => {
          if (!methods.some((m) => m.active)) return toast.error("Keep at least one payment method switched on.");
          if (methods.some((m) => !m.label.trim())) return toast.error("Every method needs a name.");
          save({ paymentMethods: methods.map((m) => ({ ...m, label: m.label.trim() })), units, categories: cats });
        }}
        saving={saving}
        dirty={dirty}
      />
    </Card>
  );
}

function TagList({ title, hint, items, onChange, max }: { title: string; hint: string; items: string[]; onChange: (v: string[]) => void; max: number }) {
  const [v, setV] = useState("");
  const add = () => {
    const t = v.trim().slice(0, max);
    if (!t || items.some((x) => x.toLowerCase() === t.toLowerCase())) return setV("");
    onChange([...items, t]);
    setV("");
  };
  return (
    <div>
      <h3 className="mb-1 text-sm font-semibold text-ink">{title}</h3>
      <p className="mb-3 text-xs text-muted">{hint}</p>
      <div className="flex flex-wrap gap-1.5">
        {items.map((x) => (
          <span key={x} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-sm">
            {x}
            <button type="button" aria-label={`Remove ${x}`} className="text-muted hover:text-danger-600" onClick={() => onChange(items.filter((y) => y !== x))}>
              <XCircle className="size-3.5" />
            </button>
          </span>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <Input value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder={`Add`} className="h-8" aria-label={`Add to ${title}`} />
        <Button size="sm" variant="outline" onClick={add}>
          <Plus />
        </Button>
      </div>
    </div>
  );
}

/* ---------------- service catalogue ---------------- */

function CatalogTab({ s }: { s: BizSettings }) {
  const [all, setAll] = useState(false);
  const [edit, setEdit] = useState<ServiceItem | "new" | null>(null);
  const q = useQuery({ queryKey: ["biz", "catalog", "manage", all], queryFn: () => api.get<{ items: ServiceItem[] }>(`${API}/catalog`, { all: all ? "true" : undefined }) });
  return (
    <Card>
      <CardHeader
        title="Service catalogue"
        description="Saved services fill in name, rate, unit, GST and SAC when you type them on a quotation or invoice. Changing a rate here does not change documents already made."
        actions={
          <>
            <label className="flex items-center gap-2 text-sm text-muted">
              <Switch checked={all} onCheckedChange={setAll} aria-label="Show inactive" /> Show inactive
            </label>
            <Button onClick={() => setEdit("new")}>
              <Plus /> Add service
            </Button>
          </>
        }
      />
      {q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !q.data ? (
        <Skeleton className="m-4 h-40" />
      ) : !q.data.items.length ? (
        <EmptyState icon={<Package />} title="No saved services" description="Add the services you quote often, so they fill in with one click on quotations and invoices." />
      ) : (
        <Table>
          <THead>
            <tr>
              <TH>Service</TH>
              <TH>Category</TH>
              <TH>Unit</TH>
              <TH>SAC/HSN</TH>
              <TH>GST</TH>
              <TH className="text-right">Rate</TH>
              <TH />
            </tr>
          </THead>
          <TBody>
            {q.data.items.map((i) => (
              <TR key={i._id} className={i.active ? "" : "opacity-60"}>
                <TD>
                  <p className="font-medium text-ink">{i.name}</p>
                  {i.description && <p className="max-w-sm truncate text-xs text-muted">{i.description}</p>}
                </TD>
                <TD>{i.category}</TD>
                <TD>{i.unit}</TD>
                <TD className="font-mono text-xs">{i.hsnSac}</TD>
                <TD>{pct(i.taxRateBp)}</TD>
                <TD className="text-right tabular-nums">{inr(i.rate)}</TD>
                <TD className="text-right">
                  {!i.active && <Badge className="mr-2">Inactive</Badge>}
                  <Button size="icon-sm" variant="ghost" onClick={() => setEdit(i)} aria-label={`Edit ${i.name}`}>
                    <Pencil />
                  </Button>
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      )}
      <ServiceDialog item={edit} onOpenChange={(o) => !o && setEdit(null)} s={s} />
    </Card>
  );
}

function ServiceDialog({ item, onOpenChange, s }: { item: ServiceItem | "new" | null; onOpenChange: (o: boolean) => void; s: BizSettings }) {
  const open = !!item;
  const blank = { name: "", description: "", category: "", unit: s.units[0] ?? "nos", rate: "", taxRateBp: s.tax.defaultRateBp, hsnSac: "", active: true };
  const [v, setV] = useState(blank);
  const [err, setErr] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!item) return;
    setErr({});
    setV(item === "new" ? blank : { name: item.name, description: item.description, category: item.category, unit: item.unit, rate: rupeesInput(item.rate), taxRateBp: item.taxRateBp, hsnSac: item.hsnSac, active: item.active });
  }, [item]); // eslint-disable-line react-hooks/exhaustive-deps
  const m = useApiMutation((b: unknown) => (item && item !== "new" ? api.patch(`${API}/catalog/${item._id}`, b) : api.post(`${API}/catalog`, b)), {
    invalidate: [["biz", "catalog"]],
    success: "Saved",
    onSuccess: () => onOpenChange(false),
  });
  const submit = () => {
    const e: Record<string, string> = {};
    if (!v.name.trim()) e.name = "Enter the service name";
    const rate = toPaise(v.rate || "0");
    if (rate === null || rate < 0) e.rate = "Enter a valid rate";
    setErr(e);
    if (Object.keys(e).length) return;
    m.mutate({ ...v, name: v.name.trim(), rate });
  };
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={item === "new" ? "Add service" : "Edit service"}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={m.isPending}>
            Cancel
          </Button>
          <Button onClick={submit} loading={m.isPending}>
            Save
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" htmlFor="sv-name" required error={err.name} className="sm:col-span-2">
          <Input id="sv-name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} autoFocus />
        </Field>
        <Field label="Description" htmlFor="sv-desc" className="sm:col-span-2">
          <Textarea id="sv-desc" rows={2} value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} />
        </Field>
        <Field label="Rate" htmlFor="sv-rate" required error={err.rate}>
          <MoneyInput id="sv-rate" value={v.rate} onChange={(x) => setV({ ...v, rate: x })} />
        </Field>
        <Field label="Unit" htmlFor="sv-unit">
          <Select id="sv-unit" value={v.unit} onChange={(e) => setV({ ...v, unit: e.target.value })}>
            {[...new Set([...s.units, v.unit])].map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="GST" htmlFor="sv-gst">
          <Select id="sv-gst" value={String(v.taxRateBp)} onChange={(e) => setV({ ...v, taxRateBp: Number(e.target.value) })}>
            {[...new Set([...s.tax.rates, v.taxRateBp])].map((r) => (
              <option key={r} value={r}>
                {pct(r)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="SAC / HSN" htmlFor="sv-sac">
          <Input id="sv-sac" value={v.hsnSac} maxLength={12} onChange={(e) => setV({ ...v, hsnSac: e.target.value.replace(/\s/g, "") })} />
        </Field>
        <Field label="Category" htmlFor="sv-cat">
          <Select id="sv-cat" value={v.category} onChange={(e) => setV({ ...v, category: e.target.value })}>
            <option value="">None</option>
            {[...new Set([...s.categories, ...(v.category ? [v.category] : [])])].map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </Field>
        <div className="flex items-end">
          <SwitchRow id="sv-active" label="Active" hint="Inactive services are not suggested" checked={v.active} onCheckedChange={(x) => setV({ ...v, active: x })} />
        </div>
      </div>
    </Dialog>
  );
}
