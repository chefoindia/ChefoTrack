"use client";

import { useEffect, useState } from "react";
import { DateTime } from "luxon";
import { CalendarClock, CircleCheck, IndianRupee, LayoutList, Power, Receipt, Users } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { inr, inrShort } from "@/lib/billing";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

/* ChefoTrack has two paid modules: Employee tracking (per active employee a month) and
   Quotation & Billing (flat per company a month). Before one is switched on the owner sees
   what it contains, exactly what it costs and how it is charged, and ticks that they agree.
   The portal then sends `acceptCharges: true`; the server refuses to switch it on without that. */

export const BILLING_MODULE_PRICE_FALLBACK = 299;
export const EMPLOYEE_PRICE_FALLBACK = 99;

export type PaidModule = "billing" | "workforce";

/** What each paid module contains, in the order the owner reads it. */
export const MODULE_CONTENTS: Record<PaidModule, { name: string; items: string[] }> = {
  workforce: {
    name: "Employee tracking",
    items: [
      "Check-in and check-out from the ChefoTrack Field app, with the time and place",
      "Live location during duty, Live map and Location history (routes and kilometres)",
      "Attendance register, late marks, corrections and reports",
      "Work zones, tasks with photo proof, leave requests, breaks and SOPs",
      "Employees page and the attendance dashboard",
    ],
  },
  billing: {
    name: "Quotation & Billing",
    items: [
      "Customers with service locations and GSTIN",
      "Quotations with customer approval, and work orders",
      "GST invoices, payments, receipts, credit notes and refunds",
      "Financial reports and your own PDF designs",
    ],
  },
};

export function ModuleChargeDialog({
  open,
  onOpenChange,
  onConfirm,
  price,
  gstPercent = 0,
  pricePerEmployee = EMPLOYEE_PRICE_FALLBACK,
  module = "billing",
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onConfirm: () => void;
  /** Quotation & Billing's monthly price (ignored for Employee tracking, which uses pricePerEmployee). */
  price: number;
  gstPercent?: number;
  pricePerEmployee?: number;
  module?: PaidModule;
}) {
  const { isRole } = useAuth();
  const owner = isRole("company_owner");
  const [agree, setAgree] = useState(false);
  useEffect(() => {
    if (open) setAgree(false);
  }, [open]);
  if (module === "workforce") return <WorkforceChargeDialog {...{ open, onOpenChange, onConfirm, gstPercent, pricePerEmployee }} />;

  // What the rest of this month costs if switched on today (today counts).
  const now = DateTime.now();
  const days = now.daysInMonth ?? 30;
  const left = days - now.day + 1;
  const thisMonth = (price * left) / days;
  const gst = gstPercent > 0 ? ` + ${gstPercent}% GST` : "";

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Quotation & Billing is a paid module"
      description="Please read how it is charged before you switch it on."
      footer={
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Not now
          </Button>
          {owner && (
            <Button disabled={!agree} onClick={onConfirm}>
              Switch on for {inrShort(price)}/month
            </Button>
          )}
        </>
      }
    >
      <div className="rounded-xl border border-brand-200 bg-brand-50/60 p-4">
        <p className="text-sm text-muted">Price</p>
        <p className="mt-0.5 text-2xl font-semibold tracking-tight text-ink">
          {inr(price)} <span className="text-base font-medium text-muted">per month{gst}</span>
        </p>
        <p className="mt-1 text-sm text-muted">For your whole company, however many quotations, invoices or users you have.</p>
      </div>

      <Contents module="billing" />

      <ul className="mt-4 space-y-3 text-sm text-ink">
        <Point icon={<Receipt />}>
          Added to your <b>monthly ChefoTrack invoice</b> as a separate line, next to Employee tracking ({inrShort(pricePerEmployee)} per active employee) if you use it.
        </Point>
        <Point icon={<CalendarClock />}>
          <b>Charged by the day.</b> Switch it on today and {now.toFormat("LLLL")} costs about <b>{inr(thisMonth)}</b> ({left} of {days} days). After that it is {inr(price)} for each full month.
        </Point>
        <Point icon={<CircleCheck />}>Days inside your free trial are not charged.</Point>
        <Point icon={<Power />}>
          Switch it off any time under Settings → Modules & features. Charging stops that day, and your customers, quotations and invoices are kept, not deleted.
        </Point>
        <Point icon={<IndianRupee />}>No setup fee, no contract, and nothing is ever locked if a bill is late.</Point>
      </ul>

      {owner ? (
        <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-surface/60 p-3 text-sm text-ink">
          <input type="checkbox" className="mt-0.5 size-4 accent-brand-600" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          <span>
            I agree to pay <b>{inr(price)} a month{gst}</b> for Quotation & Billing, added to my monthly ChefoTrack invoice from today.
          </span>
        </label>
      ) : (
        <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          Only the company owner can switch on a paid module. Ask your owner to switch it on.
        </p>
      )}
    </Dialog>
  );
}

function Contents({ module }: { module: PaidModule }) {
  return (
    <div className="mt-4">
      <p className="flex items-center gap-2 text-sm font-medium text-ink">
        <LayoutList className="size-4 text-brand-600" /> What it contains
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-9 text-sm text-muted">
        {MODULE_CONTENTS[module].items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </div>
  );
}

function WorkforceChargeDialog({
  open,
  onOpenChange,
  onConfirm,
  gstPercent,
  pricePerEmployee,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onConfirm: () => void;
  gstPercent: number;
  pricePerEmployee: number;
}) {
  const { isRole } = useAuth();
  const owner = isRole("company_owner");
  const [agree, setAgree] = useState(false);
  useEffect(() => {
    if (open) setAgree(false);
  }, [open]);
  const gst = gstPercent > 0 ? ` + ${gstPercent}% GST` : "";
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Employee tracking is a paid module"
      description="Please read what it contains and how it is charged before you switch it on."
      footer={
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Not now
          </Button>
          {owner && (
            <Button disabled={!agree} onClick={onConfirm}>
              Switch on for {inrShort(pricePerEmployee)}/employee
            </Button>
          )}
        </>
      }
    >
      <div className="rounded-xl border border-brand-200 bg-brand-50/60 p-4">
        <p className="text-sm text-muted">Price</p>
        <p className="mt-0.5 text-2xl font-semibold tracking-tight text-ink">
          {inr(pricePerEmployee)} <span className="text-base font-medium text-muted">per active employee a month{gst}</span>
        </p>
        <p className="mt-1 text-sm text-muted">Example: 10 active employees cost {inr(pricePerEmployee * 10)} a month.</p>
      </div>

      <Contents module="workforce" />

      <ul className="mt-4 space-y-3 text-sm text-ink">
        <Point icon={<Users />}>
          Only <b>active</b> employees are charged. Invited (not yet signed in), suspended and removed employees cost nothing.
        </Point>
        <Point icon={<CalendarClock />}>
          <b>Charged by the day</b> on your monthly ChefoTrack invoice: an employee active for 10 days of a 30-day month costs a third of the price.
        </Point>
        <Point icon={<CircleCheck />}>Days inside your free trial are not charged.</Point>
        <Point icon={<Power />}>
          Switch it off any time under Settings → Modules & features. Employees are not charged from the next day, and attendance and routes already saved are kept.
        </Point>
      </ul>

      {owner ? (
        <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-surface/60 p-3 text-sm text-ink">
          <input type="checkbox" className="mt-0.5 size-4 accent-brand-600" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          <span>
            I agree to pay <b>{inr(pricePerEmployee)} per active employee a month{gst}</b> for Employee tracking, added to my monthly ChefoTrack invoice from today.
          </span>
        </label>
      ) : (
        <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          Only the company owner can switch on a paid module. Ask your owner to switch it on.
        </p>
      )}
    </Dialog>
  );
}

function Point({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center text-brand-600 [&>svg]:size-4">{icon}</span>
      <span>{children}</span>
    </li>
  );
}
