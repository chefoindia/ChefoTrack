import { env } from "../config/env";
import { logger } from "../config/logger";

/* Transactional mail through Brevo. With MAIL_ENABLED=false (development) the
   message is logged instead — the link inside still works — so test accounts
   never send real mail.

   Every mail goes out in the same formal ChefoTech letter layout: logo header,
   the message, a signature, and a support block with both numbers and the
   support e-mail. Callers pass only the message body. */

export const SUPPORT = {
  email: "chefoindia25@gmail.com",
  phone: "+91 99381 79834",
  phoneTel: "+919938179834",
  phone2: "+91 97777 05759",
  phone2Tel: "+919777705759",
  whatsapp: "919938179834",
  address: "Kanan Vihar Phase 2, KIIT Square, Bhubaneswar, Odisha",
};

function parseFrom(s: string) {
  const m = s.match(/^\s*(.*?)\s*<\s*([^>]+)\s*>\s*$/);
  return m ? { name: m[1] || "ChefoTrack", email: m[2] } : { name: "ChefoTrack", email: s.trim() };
}

export const esc = (s: string) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const logoUrl = () => `${env.OWNER_PORTAL_URL.replace(/\/$/, "")}/chefotech-logo.png`;

const shell = (title: string, body: string, preheader: string) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title></head>
<body style="margin:0;background:#eef2f8;font-family:'Segoe UI',Arial,sans-serif;color:#0f1b33">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #dde4f0">
<tr><td style="padding:20px 32px;border-bottom:3px solid #f2b705">
  <!-- Logo and name in their own cells with nowrap: on a narrow phone screen they stay on one line. -->
  <table role="presentation" cellpadding="0" cellspacing="0"><tr>
    <td style="vertical-align:middle;width:40px"><img src="${logoUrl()}" width="40" height="38" alt="ChefoTech" style="display:block;border:0"></td>
    <td style="vertical-align:middle;padding-left:10px;white-space:nowrap;font-size:20px;font-weight:700;color:#0f1b33">Chefo<span style="color:#1f5faf">Track</span></td>
  </tr></table>
</td></tr>
<tr><td style="padding:30px 32px 8px;font-size:15px;line-height:1.65">
  <h1 style="margin:0 0 18px;font-size:22px;line-height:1.3;color:#0f1b33">${esc(title)}</h1>
  ${body}
  <p style="margin:26px 0 0">Warm regards,<br><b>Team ChefoTech</b><br><span style="color:#6b778c;font-size:13px">ChefoTrack Customer Success</span></p>
</td></tr>
<tr><td style="padding:22px 32px 26px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f7fc;border-radius:10px"><tr><td style="padding:14px 18px;font-size:13px;line-height:1.7;color:#33415c">
    <b style="color:#0f1b33">Need help? We are a call away, in Odia, Hindi or English.</b><br>
    Phone: <a href="tel:${SUPPORT.phoneTel}" style="color:#1f5faf;text-decoration:none">${SUPPORT.phone}</a> / <a href="tel:${SUPPORT.phone2Tel}" style="color:#1f5faf;text-decoration:none">${SUPPORT.phone2}</a>
    &nbsp;·&nbsp; WhatsApp: <a href="https://wa.me/${SUPPORT.whatsapp}" style="color:#1f5faf;text-decoration:none">${SUPPORT.phone}</a><br>
    E-mail: <a href="mailto:${SUPPORT.email}" style="color:#1f5faf;text-decoration:none">${SUPPORT.email}</a>
  </td></tr></table>
</td></tr>
<tr><td style="padding:16px 32px;background:#0f1b33;color:#aab4c8;font-size:12px;line-height:1.6">
  <b style="color:#ffffff">ChefoTech</b> · ${SUPPORT.address}<br>
  You received this e-mail because of your ChefoTrack account. <a href="${env.OWNER_PORTAL_URL}" style="color:#f2b705;text-decoration:none">${env.OWNER_PORTAL_URL.replace(/^https?:\/\//, "").replace(/\/$/, "")}</a>
</td></tr>
</table></td></tr></table></body></html>`;

export const button = (href: string, label: string) =>
  `<p style="margin:24px 0"><a href="${href}" style="background:#1f5faf;color:#fff;text-decoration:none;padding:13px 24px;border-radius:8px;font-weight:600;display:inline-block">${esc(label)}</a></p>
<p style="font-size:12px;color:#6b778c">If the button does not work, copy this link into your browser:<br><span style="word-break:break-all">${href}</span></p>`;

/** A two-column "label: value" table for account details inside a mail. */
export const factTable = (rows: [string, string][]) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:16px 0;border:1px solid #dde4f0;border-radius:10px;width:100%;font-size:14px">${rows
    .map(
      ([k, v], i) =>
        `<tr><td style="padding:10px 14px;color:#6b778c;width:42%;${i ? "border-top:1px solid #eef2f8" : ""}">${esc(k)}</td><td style="padding:10px 14px;font-weight:600;${i ? "border-top:1px solid #eef2f8" : ""}">${v}</td></tr>`,
    )
    .join("")}</table>`;

export interface MailAttachment {
  name: string;
  content: Buffer;
}

export interface MailOptions {
  attachments?: MailAttachment[];
  /** Copies. Every address gets the same mail; BCC addresses are hidden from the others. */
  cc?: string[];
  bcc?: string[];
  /** The grey line mail apps show after the subject. Defaults to the title. */
  preheader?: string;
}

export interface MailResult {
  sent: boolean;
  devLink?: string;
}

export async function sendMail(to: string | string[], subject: string, title: string, bodyHtml: string, devLink?: string, opts: MailOptions = {}): Promise<MailResult> {
  const toList = Array.isArray(to) ? to : [to];
  const cc = (opts.cc ?? []).filter(Boolean);
  const bcc = (opts.bcc ?? []).filter(Boolean);
  if (!env.MAIL_ENABLED || !env.BREVO_API_KEY) {
    const files = opts.attachments?.length ? ` attachments=${opts.attachments.map((a) => `${a.name}(${Math.round(a.content.length / 1024)} KB)`).join(",")}` : "";
    logger.info(`[mail:dev] to=${toList.join(",")}${cc.length ? ` cc=${cc.join(",")}` : ""}${bcc.length ? ` bcc=${bcc.join(",")}` : ""} subject="${subject}"${devLink ? ` link=${devLink}` : ""}${files}`);
    return { sent: false, devLink };
  }
  try {
    const r = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        sender: parseFrom(env.MAIL_FROM),
        replyTo: { email: SUPPORT.email, name: "ChefoTech Support" },
        to: toList.map((email) => ({ email })),
        ...(cc.length ? { cc: cc.map((email) => ({ email })) } : {}),
        ...(bcc.length ? { bcc: bcc.map((email) => ({ email })) } : {}),
        subject,
        htmlContent: shell(title, bodyHtml, opts.preheader ?? title),
        ...(opts.attachments?.length ? { attachment: opts.attachments.map((a) => ({ name: a.name, content: a.content.toString("base64") })) } : {}),
      }),
    });
    if (!r.ok) {
      logger.error(`Brevo refused mail to ${toList.join(",")}: ${r.status} ${await r.text()}`);
      return { sent: false };
    }
    return { sent: true };
  } catch (e) {
    logger.error(`Mail to ${toList.join(",")} failed: ${(e as Error).message}`);
    return { sent: false };
  }
}

/** Render the full HTML of a mail without sending it (previews and tests). */
export const renderMail = (title: string, bodyHtml: string, preheader = title) => shell(title, bodyHtml, preheader);
