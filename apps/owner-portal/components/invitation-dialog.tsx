"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, MessageCircle } from "lucide-react";
import type { Invitation } from "@/lib/types";
import { copyText } from "@/lib/utils";
import { ON_PLAY_STORE, PLAY_STORE_URL, fieldAppPage } from "@/lib/field-app";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";

/* Shows an invitation link once, so the owner can share it (WhatsApp / SMS) when there is no e-mail.
   No password is ever generated or shown: the person chooses their own from the link. */
export function InvitationDialog({
  open,
  onOpenChange,
  invitation,
  name,
  kind,
  title,
  reset = false,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  invitation: Invitation | null;
  name: string;
  kind: "employee" | "staff";
  title?: string;
  /** The employer reset this person's password (the link chooses a new one). */
  reset?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  if (!invitation) return null;
  const msg =
    kind === "employee" && reset
      ? `Hello ${name}, your ChefoTrack password was reset. Tap this link on your phone and choose a new password. You're signed in straight away: ${invitation.link}\n\nYour sign-in: company code ${invitation.companyCode}, employee ID ${invitation.employeeCode ?? ""}. The link works once and is valid for ${invitation.expiresInHours} hours.`
      : kind === "employee"
      ? `Hello ${name}, you're invited to ChefoTrack.\n\n1. Install the ChefoTrack Field app: ${ON_PLAY_STORE ? PLAY_STORE_URL : fieldAppPage(typeof window === "undefined" ? "" : window.location.origin, invitation.companyCode)}\n2. Tap this link on your phone and choose a password. You're signed in straight away: ${invitation.link}\n\nYour sign-in: company code ${invitation.companyCode}, employee ID ${invitation.employeeCode ?? ""}. The link works once and is valid for ${invitation.expiresInHours} hours.`
      : `Hello ${name}, you're invited to the ChefoTrack Owner portal. Set your password here: ${invitation.link}\n\nThe link is valid for ${invitation.expiresInHours} hours.`;
  const copy = async (text: string) => {
    if (await copyText(text)) {
      setCopied(true);
      toast.success("Copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } else toast.error("Couldn't copy — select the text and copy it manually.");
  };
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={title ?? "Invitation ready"}
      description={invitation.emailed ? `We also e-mailed the link to ${name}.` : "Share this link with them — it was not e-mailed."}
      footer={<Button onClick={() => onOpenChange(false)}>Done</Button>}
    >
      <div className="space-y-4">
        <div>
          <p className="mb-1.5 text-xs font-medium text-muted">{reset ? "New password link" : "Activation link"} (valid {invitation.expiresInHours} h)</p>
          <div className="flex gap-2">
            <Input readOnly value={invitation.link} onFocus={(e) => e.currentTarget.select()} aria-label="Activation link" className="font-mono text-xs" />
            <Button variant="outline" size="icon" onClick={() => copy(invitation.link)} aria-label="Copy link">
              {copied ? <Check className="text-emerald-600" /> : <Copy />}
            </Button>
          </div>
        </div>
        {kind === "employee" && (
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-line bg-surface/60 p-3">
              <p className="text-xs text-muted">Company code</p>
              <p className="font-mono text-lg font-semibold tracking-wider text-ink">{invitation.companyCode}</p>
            </div>
            <div className="rounded-xl border border-line bg-surface/60 p-3">
              <p className="text-xs text-muted">Employee ID</p>
              <p className="font-mono text-lg font-semibold tracking-wider text-ink">{invitation.employeeCode}</p>
            </div>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="secondary">
            <a href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer">
              <MessageCircle /> Share on WhatsApp <ExternalLink className="opacity-60" />
            </a>
          </Button>
          <Button variant="outline" onClick={() => copy(msg)}>
            <Copy /> Copy message
          </Button>
        </div>
        {kind === "employee" && (
          <p className="text-xs text-muted">On their phone the link opens ChefoTrack Field (or the website if the app is not installed yet). After choosing a password they are signed in; later they sign in with the company code and employee ID, or their e-mail.</p>
        )}
      </div>
    </Dialog>
  );
}
