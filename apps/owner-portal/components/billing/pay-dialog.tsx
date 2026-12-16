"use client";

import { useState } from "react";
import { Building2, Check, Copy, CreditCard, Landmark, Lock, MessageCircle, Phone, Smartphone } from "lucide-react";
import { api, ApiError, errorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { inr, monthName, type Gateway, type Invoice, type Party } from "@/lib/billing";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/toast";

const ICONS: Record<string, typeof CreditCard> = { upi: Smartphone, card: CreditCard, netbanking: Landmark };

/**
 * "Pay now". The online gateway is not switched on yet (WIP): the methods are
 * shown, the button asks the server, and the server answers that online
 * payment is coming soon — so the screen falls back to paying by UPI / bank
 * transfer with our help. When the gateway goes live only the server changes.
 */
export function PayDialog({
  open,
  onOpenChange,
  invoice,
  balance,
  gateway,
  seller,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  invoice: Pick<Invoice, "_id" | "number" | "period" | "total">;
  balance: number;
  gateway: Gateway;
  seller: Party;
}) {
  const [method, setMethod] = useState(gateway.methods[0]?.key ?? "upi");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const phone = (seller.phone ?? "").replace(/[^\d+]/g, "");
  const wa = phone.replace(/^\+/, "");
  const waText = encodeURIComponent(`Hello, I want to pay ChefoTrack bill ${invoice.number} (${monthName(invoice.period)}) of ${inr(balance)}.`);

  const pay = async () => {
    setBusy(true);
    setNotice(null);
    try {
      await api.post(`/billing/invoices/${invoice._id}/pay`, { method });
      toast.success("Payment started");
    } catch (e) {
      if (e instanceof ApiError && e.code === "PAYMENT_GATEWAY_INACTIVE") setNotice(e.message);
      else setNotice(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) setNotice(null);
      }}
      size="md"
      title={`Pay ${inr(balance)}`}
      description={`Bill ${invoice.number} · ${monthName(invoice.period)}`}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button onClick={pay} loading={busy} disabled={!gateway.active && !!notice}>
            <Lock /> Pay {inr(balance)}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-medium text-ink">Pay online</p>
            {!gateway.active && <Badge tone="warning">Coming soon</Badge>}
          </div>
          <div role="radiogroup" aria-label="Payment method" className="grid gap-2">
            {gateway.methods.map((m) => {
              const Icon = ICONS[m.key] ?? CreditCard;
              const on = method === m.key;
              return (
                <button
                  key={m.key}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setMethod(m.key)}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors",
                    on ? "border-brand-500 bg-brand-50/60 ring-1 ring-brand-500" : "border-line bg-white hover:border-brand-300",
                  )}
                >
                  <span className={cn("flex size-9 items-center justify-center rounded-lg", on ? "bg-brand-500 text-white" : "bg-surface text-muted")}>
                    <Icon className="size-[18px]" />
                  </span>
                  <span className="flex-1">
                    <span className="block text-sm font-medium text-ink">{m.label}</span>
                    <span className="block text-xs text-muted">{m.hint}</span>
                  </span>
                  {on && <Check className="size-4 text-brand-600" />}
                </button>
              );
            })}
          </div>
          {notice && (
            <p role="status" className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              {notice}
            </p>
          )}
          <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
            <Lock className="size-3.5" /> Payments will be handled by a licensed payment gateway. We never see or store your card details.
          </p>
        </div>

        <div className="rounded-xl border border-line bg-surface/60 p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Building2 className="size-4 text-brand-600" /> Pay today by UPI or bank transfer
          </p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-muted">
            {seller.upi ? (
              <li>
                Send <b className="text-ink">{inr(balance)}</b> to UPI ID <UpiId id={seller.upi} />.
              </li>
            ) : (
              <li>Call or WhatsApp us and we will share our UPI or bank details.</li>
            )}
            <li>
              Write <b className="text-ink">{invoice.number}</b> in the payment note.
            </li>
            <li>We mark the bill as paid, usually the same day.</li>
          </ol>
          {phone && (
            <div className="mt-3 flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm">
                <a href={`tel:${phone}`}>
                  <Phone /> Call {seller.phone}
                </a>
              </Button>
              <Button asChild variant="outline" size="sm">
                <a href={`https://wa.me/${wa}?text=${waText}`} target="_blank" rel="noreferrer">
                  <MessageCircle /> WhatsApp
                </a>
              </Button>
            </div>
          )}
        </div>
        <p className="text-xs text-muted">Your account keeps working while a bill is unpaid. Nothing is switched off.</p>
      </div>
    </Dialog>
  );
}

function UpiId({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(id);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="inline-flex items-center gap-1 rounded bg-white px-1.5 py-0.5 font-mono text-ink ring-1 ring-line"
    >
      {id} {copied ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3 text-muted" />}
    </button>
  );
}
