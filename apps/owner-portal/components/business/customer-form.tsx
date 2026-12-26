"use client";

import { useEffect, useState } from "react";
import { MapPin, Plus, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { api, ApiError, errorMessage } from "@/lib/api";
import { isValidGstin, stateName } from "@/lib/money";
import { API, useBizMeta, type Address, type Customer, type CustomerLocation } from "@/lib/business";
import { GST_STATES } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { AddressFields, Note } from "./bits";

type Values = {
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  gstin: string;
  type: Customer["type"];
  notes: string;
  status: Customer["status"];
  billingAddress: Address;
  locations: CustomerLocation[];
};

const blank = (): Values => ({ name: "", contactPerson: "", phone: "", email: "", gstin: "", type: "business", notes: "", status: "active", billingAddress: { country: "India" }, locations: [] });

function check(v: Values) {
  const e: Record<string, string> = {};
  if (v.name.trim().length < 2) e.name = "Enter the customer or business name";
  const ph = v.phone.replace(/[\s-]/g, "");
  if (ph && !/^\+?\d{10,15}$/.test(ph)) e.phone = "Enter a 10-digit mobile number";
  if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = "Enter a valid e-mail";
  if (v.gstin && !isValidGstin(v.gstin)) e.gstin = "This GSTIN is not valid: check the 15 characters";
  if (v.billingAddress.pin && !/^\d{6}$/.test(v.billingAddress.pin)) e.pin = "6 digits";
  v.locations.forEach((l, i) => {
    if (!l.label.trim()) e[`locations.${i}.label`] = "Give it a name";
  });
  return e;
}

/** Add or edit a customer, with any number of service locations. */
export function CustomerFormDialog({ open, onOpenChange, customer, onSaved }: { open: boolean; onOpenChange: (o: boolean) => void; customer?: Customer | null; onSaved?: (c: Customer) => void }) {
  const qc = useQueryClient();
  const meta = useBizMeta();
  const states = meta.data?.states ?? GST_STATES;
  const [v, setV] = useState<Values>(blank);
  const [err, setErr] = useState<Record<string, string>>({});
  const [dup, setDup] = useState<{ name: string; customerId: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErr({});
    setDup(null);
    setV(
      customer
        ? {
            name: customer.name,
            contactPerson: customer.contactPerson,
            phone: customer.phone,
            email: customer.email,
            gstin: customer.gstin,
            type: customer.type,
            notes: customer.notes,
            status: customer.status,
            billingAddress: { ...customer.billingAddress },
            locations: customer.locations.map((l) => ({ ...l })),
          }
        : blank(),
    );
  }, [open, customer]);

  const gstOk = v.gstin.length === 15 && isValidGstin(v.gstin);
  // A valid GSTIN tells the state: fill it in when it is still empty.
  useEffect(() => {
    if (gstOk && !v.billingAddress.stateCode) setV((x) => ({ ...x, billingAddress: { ...x.billingAddress, stateCode: x.gstin.slice(0, 2), state: stateName(x.gstin.slice(0, 2)) } }));
  }, [gstOk]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = async (allowDuplicate = false) => {
    const e = check(v);
    setErr(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    const body = { ...v, phone: v.phone.replace(/[\s-]/g, ""), email: v.email.trim(), gstin: v.gstin.trim().toUpperCase(), locations: v.locations.map((l) => ({ ...l, _id: l._id || undefined })) };
    try {
      const r = customer
        ? await api.patch<{ customer: Customer }>(`${API}/customers/${customer._id}`, body)
        : await api.post<{ customer: Customer }>(`${API}/customers${allowDuplicate ? "?allowDuplicate=1" : ""}`, body);
      qc.invalidateQueries({ queryKey: ["biz", "customers"] });
      qc.invalidateQueries({ queryKey: ["biz", "customer"] });
      toast.success(customer ? "Customer saved" : `${r.customer.name} added`);
      onOpenChange(false);
      onSaved?.(r.customer);
    } catch (e) {
      if (e instanceof ApiError && e.code === "DUPLICATE_CUSTOMER") {
        const d = e.details as { name: string; customerId: string } | undefined;
        setDup(d ?? { name: "Another customer", customerId: "" });
      } else if (e instanceof ApiError && e.fieldIssues.length) {
        setErr(Object.fromEntries(e.fieldIssues.map((f) => [f.path.replace(/^billingAddress\./, ""), f.message])));
        toast.error(errorMessage(e));
      } else toast.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const setLoc = (i: number, patch: Partial<CustomerLocation>) => setV((x) => ({ ...x, locations: x.locations.map((l, j) => (j === i ? { ...l, ...patch } : l)) }));

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={customer ? `Edit ${customer.name}` : "New customer"}
      description="Only the name is required. The rest prints on quotations and invoices."
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={() => save(false)} loading={saving}>
            {customer ? "Save" : "Add customer"}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        {dup && (
          <Note tone="warning">
            <p>
              <b>{dup.name}</b> already has this mobile number.
            </p>
            <div className="mt-2 flex gap-2">
              {dup.customerId && (
                <Button size="sm" variant="outline" asChild>
                  <a href={`/business/customers/${dup.customerId}`}>Open {dup.name}</a>
                </Button>
              )}
              <Button size="sm" variant="outline" onClick={() => save(true)} loading={saving}>
                It is a different customer: save
              </Button>
            </div>
          </Note>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Customer or business name" htmlFor="cu-name" required error={err.name} className="sm:col-span-2">
            <Input id="cu-name" autoFocus value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} aria-invalid={!!err.name} />
          </Field>
          <Field label="Contact person" htmlFor="cu-contact">
            <Input id="cu-contact" value={v.contactPerson} onChange={(e) => setV({ ...v, contactPerson: e.target.value })} />
          </Field>
          <Field label="Type" htmlFor="cu-type">
            <Select id="cu-type" value={v.type} onChange={(e) => setV({ ...v, type: e.target.value as Values["type"] })}>
              <option value="business">Business</option>
              <option value="individual">Individual</option>
              <option value="government">Government</option>
              <option value="other">Other</option>
            </Select>
          </Field>
          <Field label="Mobile" htmlFor="cu-phone" error={err.phone}>
            <Input id="cu-phone" type="tel" inputMode="tel" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} aria-invalid={!!err.phone} placeholder="98765 43210" />
          </Field>
          <Field label="E-mail" htmlFor="cu-email" error={err.email} hint="Quotations and invoices are sent here.">
            <Input id="cu-email" type="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} aria-invalid={!!err.email} />
          </Field>
          <Field
            label="GSTIN"
            htmlFor="cu-gstin"
            error={err.gstin}
            hint={v.gstin.length === 15 ? (gstOk ? `Valid format · ${stateName(v.gstin.slice(0, 2))}` : undefined) : "15 characters. Leave empty for an unregistered customer."}
            className="sm:col-span-2"
          >
            <Input id="cu-gstin" maxLength={15} value={v.gstin} onChange={(e) => setV({ ...v, gstin: e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, "") })} aria-invalid={!!err.gstin || (v.gstin.length === 15 && !gstOk)} className="font-mono uppercase" />
          </Field>
        </div>

        <section>
          <p className="mb-2 text-sm font-semibold text-ink">Billing address</p>
          <AddressFields idPrefix="cu-bill" value={v.billingAddress} onChange={(a) => setV({ ...v, billingAddress: a })} states={states} errors={{ pin: err.pin }} />
          {gstOk && v.billingAddress.stateCode && v.billingAddress.stateCode !== v.gstin.slice(0, 2) && <p className="mt-2 text-xs text-amber-700">The GSTIN is registered in {stateName(v.gstin.slice(0, 2))}, but the address says {stateName(v.billingAddress.stateCode)}. GST follows the GSTIN.</p>}
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-semibold text-ink">Service locations</p>
            <Button type="button" size="sm" variant="secondary" onClick={() => setV({ ...v, locations: [...v.locations, { label: v.locations.length ? `Site ${v.locations.length + 1}` : "Main site", ...v.billingAddress }] })}>
              <Plus /> Add location
            </Button>
          </div>
          {!v.locations.length && <p className="text-xs text-muted">Where the work happens, if not at the billing address. A customer can have many: branches, sites, flats.</p>}
          <div className="space-y-3">
            {v.locations.map((l, i) => (
              <div key={l._id ?? i} className="rounded-xl border border-line p-3">
                <div className="mb-3 flex items-start gap-2">
                  <MapPin className="mt-2 size-4 text-muted" />
                  <Field label="Name" htmlFor={`cu-loc-${i}`} error={err[`locations.${i}.label`]} className="flex-1">
                    <Input id={`cu-loc-${i}`} value={l.label} onChange={(e) => setLoc(i, { label: e.target.value })} placeholder="Head office, Site 2…" />
                  </Field>
                  <Button type="button" variant="ghost" size="icon" className="mt-6" onClick={() => setV({ ...v, locations: v.locations.filter((_, j) => j !== i) })} aria-label="Remove location">
                    <Trash2 />
                  </Button>
                </div>
                <AddressFields idPrefix={`cu-loc-${i}`} value={l} onChange={(a) => setLoc(i, a)} states={states} />
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <Field label="Contact at this place" htmlFor={`cu-loc-${i}-cp`}>
                    <Input id={`cu-loc-${i}-cp`} value={l.contactPerson ?? ""} onChange={(e) => setLoc(i, { contactPerson: e.target.value })} />
                  </Field>
                  <Field label="Phone" htmlFor={`cu-loc-${i}-ph`}>
                    <Input id={`cu-loc-${i}-ph`} type="tel" value={l.phone ?? ""} onChange={(e) => setLoc(i, { phone: e.target.value })} />
                  </Field>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Notes" htmlFor="cu-notes" className="sm:col-span-2">
            <Textarea id="cu-notes" rows={2} value={v.notes} onChange={(e) => setV({ ...v, notes: e.target.value })} />
          </Field>
          {customer && (
            <Field label="Status" htmlFor="cu-status" hint="Inactive customers are hidden from pickers; their records stay.">
              <Select id="cu-status" value={v.status} onChange={(e) => setV({ ...v, status: e.target.value as Values["status"] })}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </Select>
            </Field>
          )}
        </div>
      </div>
    </Dialog>
  );
}
