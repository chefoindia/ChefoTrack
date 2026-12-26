"use client";

import { useEffect, useState } from "react";
import { Copy, MessageCircle, Send } from "lucide-react";
import { copyText } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";

/** E-mail a document with its PDF attached. */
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
  onSend: (v: { to?: string; message: string }) => void;
  loading?: boolean;
  note?: string;
}) {
  const [to, setTo] = useState(defaultTo ?? "");
  const [message, setMessage] = useState(defaultMessage);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (open) {
      setTo(defaultTo ?? "");
      setMessage(defaultMessage);
      setErr("");
    }
  }, [open, defaultTo, defaultMessage]);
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
          <Button
            loading={loading}
            onClick={() => {
              if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to.trim())) return setErr("Enter the customer's e-mail");
              onSend({ to: to.trim(), message: message.trim() });
            }}
          >
            <Send /> Send
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="To" htmlFor="send-to" required error={err}>
          <Input id="send-to" type="email" value={to} onChange={(e) => setTo(e.target.value)} />
        </Field>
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
