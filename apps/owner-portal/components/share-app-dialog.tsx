"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Download, ExternalLink, MessageCircle, Smartphone } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { FIELD_APP, INSTALL_URL, ON_PLAY_STORE, fieldAppMessage, fieldAppPage } from "@/lib/field-app";
import { copyText } from "@/lib/utils";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";

/* "Share employee app": the owner sends the ChefoTrack Field download link to employees on WhatsApp
   (or copies it). Employees open the link, install the APK and sign in with the company code. */
export function ShareAppButton({ variant = "outline" }: { variant?: "outline" | "secondary" | "primary" }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} onClick={() => setOpen(true)}>
        <Smartphone /> Share employee app
      </Button>
      <ShareAppDialog open={open} onOpenChange={setOpen} />
    </>
  );
}

export function ShareAppDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { me } = useAuth();
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState<"link" | "msg" | null>(null);
  useEffect(() => setOrigin(window.location.origin), []);
  const company = me?.company;
  const link = fieldAppPage(origin, company?.code);
  const msg = fieldAppMessage(origin, company?.name ?? "your company", company?.code);

  const copy = async (what: "link" | "msg", text: string) => {
    if (await copyText(text)) {
      setCopied(what);
      toast.success("Copied to clipboard");
      setTimeout(() => setCopied(null), 2000);
    } else toast.error("Couldn't copy — select the text and copy it manually.");
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Share the employee app"
      description="Send this link to your employees. They install ChefoTrack Field on their Android phone and sign in with your company code."
      footer={<Button onClick={() => onOpenChange(false)}>Done</Button>}
    >
      <div className="space-y-4">
        <Button asChild className="w-full" size="lg">
          <a href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer">
            <MessageCircle /> Share on WhatsApp <ExternalLink className="opacity-60" />
          </a>
        </Button>
        <div>
          <p className="mb-1.5 text-xs font-medium text-muted">Download link</p>
          <div className="flex gap-2">
            <Input readOnly value={link} onFocus={(e) => e.currentTarget.select()} aria-label="Download link" className="font-mono text-xs" />
            <Button variant="outline" size="icon" onClick={() => copy("link", link)} aria-label="Copy link">
              {copied === "link" ? <Check className="text-emerald-600" /> : <Copy />}
            </Button>
          </div>
        </div>
        {company?.code && (
          <div className="rounded-xl border border-line bg-surface/60 p-3">
            <p className="text-xs text-muted">Company code (employees type this when signing in)</p>
            <p className="font-mono text-lg font-semibold tracking-wider text-ink">{company.code}</p>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => copy("msg", msg)}>
            {copied === "msg" ? <Check className="text-emerald-600" /> : <Copy />} Copy message
          </Button>
          <Button asChild variant="outline">
            <a href={INSTALL_URL} {...(ON_PLAY_STORE ? { target: "_blank", rel: "noreferrer" } : { download: true })}>
              <Download /> {ON_PLAY_STORE ? "Open on Google Play" : "Download APK"}
            </a>
          </Button>
        </div>
        <p className="text-xs text-muted">
          Android only ({FIELD_APP.minAndroid} or newer). Each employee also needs their own sign-in: add them under Employees and share their
          invitation.
        </p>
      </div>
    </Dialog>
  );
}
