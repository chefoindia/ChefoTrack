import fs from "node:fs";
import path from "node:path";
import PDFDocument from "pdfkit";
import { Types } from "mongoose";
import { env } from "../config/env";
import { logger } from "../config/logger";
import { Company, User, Subscription } from "../models";
import { button, esc, factTable, sendMail, SUPPORT, type MailAttachment } from "./mailer";

/* The welcome mail a new company owner gets once their e-mail is confirmed:
   a warm letter, their account details, and the "virtual joining kit" —
   a personalised welcome letter PDF plus the Odia and English brochures.

   Sent at most once per company: `Company.welcomeKitSentAt` is claimed
   atomically before sending and released again if the send fails, so a
   double-click on Verify never mails twice. */

const KIT_DIR = path.resolve(__dirname, "../../assets/welcome-kit");
const kitFile = (f: string) => path.join(KIT_DIR, f);

const BROCHURES: { file: string; name: string }[] = [
  { file: "ChefoTrack-Brochure-Odia.pdf", name: "ChefoTrack Brochure (Odia).pdf" },
  { file: "ChefoTrack-Brochure-English.pdf", name: "ChefoTrack Brochure (English).pdf" },
];

const fmtDate = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
const portal = () => env.OWNER_PORTAL_URL.replace(/\/$/, "");
const portalHost = () => portal().replace(/^https?:\/\//, "");

export interface WelcomeFacts {
  ownerName: string;
  ownerEmail: string;
  companyName: string;
  companyCode: string;
  city?: string;
  trialEndsAt?: Date | null;
  date?: Date;
}

/* ---------------------------------------------------------------- letter PDF */

const C = { ink: "#0f1b33", brand: "#1f5faf", accent: "#f2b705", muted: "#5b6880", line: "#dde4f0", soft: "#f4f7fc" };

export function welcomeLetterPdf(f: WelcomeFacts): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margins: { top: 0, bottom: 0, left: 0, right: 0 }, info: { Title: `Welcome to ChefoTrack - ${f.companyName}`, Author: "ChefoTech", Subject: "Welcome letter" } });
    const chunks: Buffer[] = [];
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const W = doc.page.width;
    const H = doc.page.height;
    const L = 56;
    const R = W - 56;
    const TW = R - L;
    const first = f.ownerName.trim().split(/\s+/)[0] || f.ownerName;
    const date = f.date ?? new Date();

    const footer = () => {
      doc.rect(0, H - 54, W, 54).fill(C.ink);
      doc.rect(0, H - 57, W, 3).fill(C.accent);
      doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#ffffff").text("ChefoTech", L, H - 40, { continued: true }).font("Helvetica").fillColor("#aab4c8").text(`   ${SUPPORT.address}`);
      doc.font("Helvetica").fontSize(8.5).fillColor("#aab4c8").text(`${SUPPORT.phone}  /  ${SUPPORT.phone2}     ${SUPPORT.email}     ${portalHost()}`, L, H - 26);
    };

    /* letterhead */
    doc.rect(0, 0, W, 6).fill(C.brand);
    if (fs.existsSync(kitFile("logo.png"))) doc.image(kitFile("logo.png"), L, 30, { width: 44 });
    doc.font("Helvetica-Bold").fontSize(20).fillColor(C.ink).text("Chefo", L + 54, 36, { continued: true }).fillColor(C.brand).text("Track");
    doc.font("Helvetica").fontSize(9).fillColor(C.muted).text("by ChefoTech, Bhubaneswar", L + 54, 60);
    doc.font("Helvetica-Bold").fontSize(9).fillColor(C.brand).text("WELCOME LETTER", L, 38, { width: TW, align: "right" });
    doc.font("Helvetica").fontSize(9).fillColor(C.muted).text(fmtDate(date), L, 52, { width: TW, align: "right" });
    doc.text(`Ref: CT/WELCOME/${f.companyCode}`, L, 64, { width: TW, align: "right" });
    doc.moveTo(L, 92).lineTo(R, 92).lineWidth(1).strokeColor(C.line).stroke();

    /* addressee */
    let y = 108;
    doc.font("Helvetica").fontSize(10).fillColor(C.muted).text("To,", L, y);
    doc.font("Helvetica-Bold").fontSize(11).fillColor(C.ink).text(f.ownerName, L, y + 14);
    doc.font("Helvetica").fontSize(10).fillColor(C.ink).text(`Owner, ${f.companyName}${f.city ? `, ${f.city}` : ""}`, L, y + 29);

    y += 52;
    doc.font("Helvetica-Bold").fontSize(11).fillColor(C.ink).text("Subject: Welcome to the ChefoTrack family", L, y);

    /* body */
    y += 22;
    const para = (t: string, gap = 7) => {
      doc.font("Helvetica").fontSize(10).fillColor(C.ink).text(t, L, y, { width: TW, lineGap: 2, align: "justify" });
      y = doc.y + gap;
    };
    para(`Dear ${first},`);
    para(
      `On behalf of everyone at ChefoTech, it is our pleasure to welcome ${f.companyName} to ChefoTrack. Thank you for choosing a team from Bhubaneswar to look after your people in the field. We do not take that trust lightly.`,
    );
    para(
      "ChefoTrack was built for owners like you: to show you who came on time, where your team is right now, and how the working day went, without calling everyone to ask. Our promise is simple. Location is tracked only during duty hours, prices stay fair, and a real person from our team will help you set things up, in Odia, Hindi or English.",
    );
    para("As a small token of our love and gratitude, this letter comes with your virtual joining kit:");

    const kit = [
      ["This welcome letter", "your account details and first steps, to keep handy"],
      ["ChefoTrack brochure in Odia", "to read at leisure and share with your managers"],
      ["ChefoTrack brochure in English", "the same guide, for anyone who prefers English"],
    ];
    for (const [a, b] of kit) {
      doc.circle(L + 5, y + 6, 2.6).fill(C.accent);
      doc.font("Helvetica-Bold").fontSize(10).fillColor(C.ink).text(a, L + 16, y, { continued: true }).font("Helvetica").fillColor(C.muted).text(`  -  ${b}`, { width: TW - 16 });
      y = doc.y + 4;
    }
    y += 6;

    /* account box */
    const rows: [string, string][] = [
      ["Company", f.companyName],
      ["Company code", f.companyCode],
      ["Your sign-in e-mail", f.ownerEmail],
      ["Owner website", portalHost()],
      ["Staff app", `${portalHost()}/get-app`],
    ];
    if (f.trialEndsAt) rows.push(["Free trial until", fmtDate(f.trialEndsAt)]);
    const rowH = 17;
    const boxH = 26 + rows.length * rowH + 6;
    doc.roundedRect(L, y, TW, boxH, 8).fillAndStroke(C.soft, C.line);
    doc.font("Helvetica-Bold").fontSize(10).fillColor(C.brand).text("YOUR ACCOUNT AT A GLANCE", L + 16, y + 11);
    let ry = y + 30;
    for (const [k, v] of rows) {
      doc.font("Helvetica").fontSize(10).fillColor(C.muted).text(k, L + 16, ry, { width: 150 });
      doc.font("Helvetica-Bold").fontSize(10).fillColor(C.ink).text(v, L + 170, ry, { width: TW - 186 });
      ry += rowH;
    }
    y += boxH + 14;

    /* first steps */
    doc.font("Helvetica-Bold").fontSize(11).fillColor(C.ink).text("Your first day with ChefoTrack", L, y);
    y = doc.y + 6;
    const steps = [
      "Set your office location and working hours in Settings.",
      "Add your employees. Each one gets an employee ID under your company code.",
      `Share the staff app on WhatsApp from your Dashboard, or send them ${portalHost()}/get-app`,
      "They sign in once, check in from their phone, and you watch the day on your live map.",
    ];
    steps.forEach((s, i) => {
      doc.circle(L + 8, y + 6.5, 8).fill(C.brand);
      doc.font("Helvetica-Bold").fontSize(9).fillColor("#ffffff").text(String(i + 1), L, y + 2.4, { width: 16, align: "center" });
      doc.font("Helvetica").fontSize(10).fillColor(C.ink).text(s, L + 24, y + 1, { width: TW - 24, lineGap: 1.5 });
      y = Math.max(doc.y, y + 16) + 4;
    });
    y += 6;

    para(
      `Whenever you need us, call ${SUPPORT.phone} or ${SUPPORT.phone2}, or write to ${SUPPORT.email}. We will gladly set everything up with you on a call.`,
    );
    para(`Once again, welcome aboard. We look forward to growing with ${f.companyName}.`, 12);
    if (y > H - 110) {
      footer();
      doc.addPage();
      y = 60;
    }

    /* signature */
    doc.font("Helvetica").fontSize(10).fillColor(C.ink).text("With warm regards,", L, y);
    doc.font("Helvetica-Bold").fontSize(12).fillColor(C.brand).text("Team ChefoTech", L, doc.y + 4);
    doc.font("Helvetica").fontSize(9.5).fillColor(C.muted).text("ChefoTrack Customer Success, Bhubaneswar", L, doc.y + 1);

    footer();
    doc.end();
  });
}

/* ---------------------------------------------------------------- the mail */

export function welcomeMailBody(f: WelcomeFacts) {
  const first = esc(f.ownerName.trim().split(/\s+/)[0] || f.ownerName);
  const rows: [string, string][] = [
    ["Company", esc(f.companyName)],
    ["Company code", `<span style="letter-spacing:1px">${esc(f.companyCode)}</span>`],
    ["Your sign-in e-mail", esc(f.ownerEmail)],
    ["Owner website", `<a href="${portal()}" style="color:#1f5faf">${esc(portalHost())}</a>`],
  ];
  if (f.trialEndsAt) rows.push(["Free trial until", esc(fmtDate(f.trialEndsAt))]);
  const li = (a: string, b: string) => `<li style="margin:0 0 6px"><b>${a}</b> <span style="color:#5b6880">- ${b}</span></li>`;
  return `<p>Dear ${first},</p>
<p>Your e-mail is confirmed and <b>${esc(f.companyName)}</b> is now part of the ChefoTrack family. On behalf of everyone at ChefoTech, a very warm welcome. Thank you for trusting a team from Bhubaneswar with your people in the field.</p>
<p>As a small token of our love and gratitude, we have attached your <b>virtual joining kit</b>:</p>
<ul style="padding-left:20px;margin:10px 0 16px">
${li("Welcome letter (PDF)", "your account details and first steps, to keep handy")}
${li("ChefoTrack brochure in Odia (PDF)", "to read at leisure and share with your managers")}
${li("ChefoTrack brochure in English (PDF)", "the same guide, for anyone who prefers English")}
</ul>
<p style="margin:20px 0 4px"><b>Your account at a glance</b></p>
${factTable(rows)}
<p style="margin:20px 0 6px"><b>Your first day with ChefoTrack</b></p>
<ol style="padding-left:20px;margin:0 0 6px">
<li style="margin:0 0 6px">Set your office location and working hours in <b>Settings</b>.</li>
<li style="margin:0 0 6px">Add your employees. Each one gets an employee ID under company code <b>${esc(f.companyCode)}</b>.</li>
<li style="margin:0 0 6px">Share the staff app with them on WhatsApp from your <b>Dashboard</b>, or send them to <a href="${portal()}/get-app?c=${encodeURIComponent(f.companyCode)}" style="color:#1f5faf">${esc(portalHost())}/get-app</a>.</li>
<li style="margin:0 0 6px">They sign in once and check in from their phone. You watch the day on your live map.</li>
</ol>
${button(`${portal()}/dashboard`, "Open my dashboard")}
<p>If you would like, we will happily sit with you on a phone call and set everything up together. Just reply to this e-mail or call us.</p>`;
}

async function kitAttachments(f: WelcomeFacts): Promise<MailAttachment[]> {
  const files: MailAttachment[] = [{ name: `Welcome Letter - ${f.companyName.replace(/[\\/:*?"<>|]/g, "")}.pdf`, content: await welcomeLetterPdf(f) }];
  for (const b of BROCHURES) {
    try {
      files.push({ name: b.name, content: fs.readFileSync(kitFile(b.file)) });
    } catch (e) {
      logger.error(`Welcome kit: ${b.file} missing (${(e as Error).message}); sending without it`);
    }
  }
  return files;
}

/** Send the welcome mail + joining kit to a company's owner, once. Never throws. */
export async function sendWelcomeKit(companyId: Types.ObjectId | string): Promise<{ sent: boolean; skipped?: boolean }> {
  const claimed = await Company.findOneAndUpdate({ _id: companyId, welcomeKitSentAt: null }, { $set: { welcomeKitSentAt: new Date() } }, { new: true }).lean();
  if (!claimed) return { sent: false, skipped: true };
  try {
    const owner = await User.findOne({ companyId: claimed._id, role: "company_owner" }, { name: 1, email: 1 }).sort({ createdAt: 1 }).lean();
    if (!owner?.email) throw new Error("company has no owner e-mail");
    const sub = await Subscription.findOne({ companyId: claimed._id }, { trialEndsAt: 1, status: 1 }).lean();
    const facts: WelcomeFacts = {
      ownerName: owner.name,
      ownerEmail: owner.email,
      companyName: claimed.name,
      companyCode: claimed.code,
      city: claimed.address?.city || undefined,
      trialEndsAt: sub?.status === "trial" ? (sub.trialEndsAt ?? null) : null,
    };
    const m = await sendMail(owner.email, `Welcome to ChefoTrack, ${facts.ownerName.split(/\s+/)[0]} - your joining kit is inside`, `Welcome to the ChefoTrack family`, welcomeMailBody(facts), undefined, {
      attachments: await kitAttachments(facts),
      preheader: `Your welcome letter and brochures are attached. Company code ${facts.companyCode}.`,
    });
    // In development nothing is really sent; keep the claim so it is not retried on every verify.
    if (!m.sent && env.MAIL_ENABLED && env.BREVO_API_KEY) throw new Error("mail provider refused it");
    return { sent: m.sent };
  } catch (e) {
    logger.error(`Welcome kit for company ${String(companyId)} not sent: ${(e as Error).message}`);
    await Company.updateOne({ _id: companyId }, { $set: { welcomeKitSentAt: null } }).catch(() => undefined);
    return { sent: false };
  }
}
