import { env } from "../config/env";
import { logger } from "../config/logger";

/* Transactional mail through Brevo. With MAIL_ENABLED=false (development) the
   message is logged instead — the link inside still works — so test accounts
   never send real mail. */

function parseFrom(s: string) {
  const m = s.match(/^\s*(.*?)\s*<\s*([^>]+)\s*>\s*$/);
  return m ? { name: m[1] || "ChefoTrack", email: m[2] } : { name: "ChefoTrack", email: s.trim() };
}

const shell = (title: string, body: string) => `<!doctype html><html><body style="margin:0;background:#f4f6fb;font-family:Segoe UI,Arial,sans-serif;color:#0f1b33">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 12px">
<table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:14px;overflow:hidden;border:1px solid #e3e8f2">
<tr><td style="background:#1f5faf;padding:18px 28px;color:#fff;font-size:20px;font-weight:700">ChefoTrack<span style="color:#f2b705">.</span></td></tr>
<tr><td style="padding:28px"><h2 style="margin:0 0 12px;font-size:20px">${title}</h2>${body}</td></tr>
<tr><td style="padding:16px 28px;background:#f8fafd;color:#6b778c;font-size:12px">ChefoTrack by ChefoTech · Kanan Vihar Phase 2, KIIT Square, Bhubaneswar, Odisha · +91 99381 79834</td></tr>
</table></td></tr></table></body></html>`;

export const button = (href: string, label: string) =>
  `<p style="margin:22px 0"><a href="${href}" style="background:#1f5faf;color:#fff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:600;display:inline-block">${label}</a></p>
<p style="font-size:12px;color:#6b778c">If the button does not work, open this link:<br><span style="word-break:break-all">${href}</span></p>`;

export interface MailResult {
  sent: boolean;
  devLink?: string;
}

export async function sendMail(to: string, subject: string, title: string, bodyHtml: string, devLink?: string): Promise<MailResult> {
  if (!env.MAIL_ENABLED || !env.BREVO_API_KEY) {
    logger.info(`[mail:dev] to=${to} subject="${subject}"${devLink ? ` link=${devLink}` : ""}`);
    return { sent: false, devLink };
  }
  try {
    const r = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ sender: parseFrom(env.MAIL_FROM), to: [{ email: to }], subject, htmlContent: shell(title, bodyHtml) }),
    });
    if (!r.ok) {
      logger.error(`Brevo refused mail to ${to}: ${r.status} ${await r.text()}`);
      return { sent: false };
    }
    return { sent: true };
  } catch (e) {
    logger.error(`Mail to ${to} failed: ${(e as Error).message}`);
    return { sent: false };
  }
}
