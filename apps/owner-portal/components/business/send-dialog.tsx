"use client";

import { useEffect, useState } from "react";
import { Copy, MessageCircle, Send } from "lucide-react";
import { copyText } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/input";
import { EMAIL_RX, RecipientInput } from "./recipient-input";
import { toast } from "@/components/ui/toast";

export interface SendValues {
  to: string[];
  cc: string[];
  bcc: string[];
  message: string;
}

/** "a@x.com" or "a@x.com and 2 more", for the toast after sending. */
export const recipientSummary = (v: SendValues) => {
  const n = v.to.length + v.cc.length + v.bcc.length;
  return n > 1 ? `${v.to[0]} and ${n - 1} more` : v.to[0];
};

/** E-mail a document with its PDF attached: To, CC and BCC like a mail app, with suggestions. */
export function SendDialog({
  open,
  onOpenChange,
  title,
  defaultTo,
  defaultMessage = "",
  onSend,
  loading,
  note,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  defaultTo?: string;
  defaultMessage?: string;
  onSend: (v: SendValues) => void;
  loading?: boolean;
  note?: string;
}) {
  const [to, setTo] = useState<string[]>([]);
  const [cc, setCc] = useState<string[]>([]);
  const [bcc, setBcc] = useState<string[]>([]);
  const [showCc, setShowCc] = useState(false);
  const [showBcc, setShowBcc] = useState(false);
  const [message, setMessage] = useState(defaultMessage);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (open) {
      setTo(defaultTo && EMAIL_RX.test(defaultTo) ? [defaultTo.toLowerCase()] : []);
      setCc([]);
      setBcc([]);
      setShowCc(false);
      setShowBcc(false);
      setMessage(defaultMessage);
      setErr("");
    }
  }, [open, defaultTo, defaultMessage]);

  function send() {
    // Text still in a box (typed but not turned into a chip) is committed on blur; read the boxes once more to be sure.
    const leftover = ["send-to", "send-cc", "send-bcc"].map((i) => (document.getElementById(i) as HTMLInputElement | null)?.value.trim()).filter(Boolean);
    if (leftover.length) return setErr(`"${leftover[0]}" is not a valid e-mail address`);
    if (!to.length) return setErr("Add at least one address in To");
    if (to.length + cc.length + bcc.length > 50) return setErr("A mail can go to at most 50 addresses");
    onSend({ to, cc, bcc, message: message.trim() });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={note ?? "The PDF is attached. The e-mail comes from ChefoTrack with your company name."}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button loading={loading} onClick={send}>
            <Send /> Send
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="send-to" className="text-sm font-medium text-ink">
              To <span className="text-danger-600">*</span>
            </label>
            <span className="flex gap-3 text-sm">
              {!showCc && (
                <button type="button" className="font-medium text-brand-700 hover:underline" onClick={() => setShowCc(true)}>
                  Cc
                </button>
              )}
              {!showBcc && (
                <button type="button" className="font-medium text-brand-700 hover:underline" onClick={() => setShowBcc(true)}>
                  Bcc
                </button>
              )}
            </span>
          </div>
          <RecipientInput id="send-to" value={to} onChange={(v) => (setTo(v), setErr(""))} invalid={!!err} placeholder="Type a name or e-mail" />
          {err ? (
            <p className="mt-1.5 text-sm text-danger-600" role="alert">{err}</p>
          ) : (
            <p className="mt-1.5 text-xs text-muted">Add several addresses with Enter or a comma. Addresses you used before are suggested.</p>
          )}
        </div>
        {showCc && (
          <Field label="Cc" htmlFor="send-cc" hint="They get a copy and can see everyone in To and Cc.">
            <RecipientInput id="send-cc" value={cc} onChange={(v) => (setCc(v), setErr(""))} autoFocus />
          </Field>
        )}
        {showBcc && (
          <Field label="Bcc" htmlFor="send-bcc" hint="They get a copy; nobody else sees these addresses.">
            <RecipientInput id="send-bcc" value={bcc} onChange={(v) => (setBcc(v), setErr(""))} autoFocus />
          </Field>
        )}
        <Field label="Message" htmlFor="send-msg" hint="Optional. A polite default is used when empty.">
          <Textarea id="send-msg" rows={4} value={message} onChange={(e) => setMessage(e.target.value)} />
        </Field>
      </div>
    </Dialog>
  );
}

/** Copy a link, or open WhatsApp with it. */
export function ShareLink({ url, text }: { url: string; text: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input readOnly value={url} className="min-w-0 flex-1 font-mono text-xs" onFocus={(e) => e.target.select()} aria-label="Approval link" />
      <Button
        variant="outline"
        size="sm"
        onClick={async () => {
          if (await copyText(url)) toast.success("Link copied");
        }}
      >
        <Copy /> Copy
      </Button>
      <Button variant="outline" size="sm" asChild>
        <a href={`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`} target="_blank" rel="noreferrer">
          <MessageCircle /> WhatsApp
        </a>
      </Button>
    </div>
  );
}
