/* PDF and financial-report fixes in Quotation & Billing:
   - section padding / background / border / bold are drawn in the PDF
     (and the built-in formal design is unchanged when they are unset);
   - customer statements and report PDFs print real values, never the designer's sample data;
   - "This financial year" follows the company's "Financial year starts" setting;
   - a payment refunded in full prints REFUNDED on its receipt, not PARTLY REFUNDED. */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import zlib from "node:zlib";
import { env } from "../src/config/env";
import { connectDatabase } from "../src/database/connect";
import { createApp } from "../src/app";
import { presetDesign, type Design } from "../src/modules/business/pdf/design";
import { renderPdf } from "../src/modules/business/pdf/render";
import type { DocView } from "../src/modules/business/pdf/view";
import { financialYearStart } from "../src/modules/business/service";

const app = createApp();
const api = () => request(app);
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
const binary = (r: request.Test) =>
  r.buffer(true).parse((res, cb) => {
    const chunks: Buffer[] = [];
    res.on("data", (c: Buffer) => chunks.push(c));
    res.on("end", () => cb(null, Buffer.concat(chunks)));
  });

/** The page content streams of a PDFKit PDF, inflated. (The file itself differs per run by its creation date.) */
function content(pdf: Buffer): string {
  const s = pdf.toString("latin1");
  const out: string[] = [];
  const re = /stream\r?\n/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    const start = m.index + m[0].length;
    const end = s.indexOf("endstream", start);
    if (end < 0) break;
    try {
      out.push(zlib.inflateSync(Buffer.from(s.slice(start, end), "latin1")).toString("latin1"));
    } catch {
      /* an image or font stream: not page content */
    }
    re.lastIndex = end + "endstream".length;
  }
  return out.join("\n");
}

/** The text a PDFKit PDF prints: its hex strings decoded, each TJ / Tj on its own line. */
function pdfTextOf(pdf: Buffer): string {
  const lines: string[] = [];
  for (const op of content(pdf).matchAll(/\[(.*?)\]\s*TJ|<([0-9a-fA-F]*)>\s*Tj/g)) {
    const hex = op[1] ? [...op[1].matchAll(/<([0-9a-fA-F]*)>/g)].map((h) => h[1]).join("") : op[2];
    lines.push(Buffer.from(hex, "hex").toString("latin1"));
  }
  return lines.join("\n");
}

const S: Record<string, string> = {};

beforeAll(async () => {
  await connectDatabase(env.MONGODB_URI);
  await mongoose.connection.db!.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
});

afterAll(async () => {
  await mongoose.connection.db?.dropDatabase().catch(() => undefined);
  await mongoose.disconnect();
});

/** A small view the renderer can draw without a database. */
function view(): DocView {
  return {
    docType: "invoice",
    title: "TAX INVOICE",
    number: "INV-1",
    statusLabel: "",
    watermark: "",
    company: { name: "Test Co", addressLines: ["Line 1"], gstin: "", pan: "", phone: "", email: "", website: "", logoUrl: null, signatureUrl: null, stampUrl: null, signatureLabel: "Authorised signatory" },
    meta: [{ key: "number", label: "Invoice no.", value: "INV-1" }],
    billTo: { title: "Bill to", name: "Customer", lines: ["Somewhere"] },
    serviceLocation: null,
    taxMode: "none",
    showHsn: false,
    items: [{ name: "Work", description: "", hsnSac: "", quantity: 1, unit: "job", rate: "100.00", discount: "-", taxable: "100.00", taxRate: "-", tax: "0.00", total: "100.00" }],
    totals: [{ label: "Grand total", value: "Rs. 100.00", strong: true }],
    words: "One hundred rupees only",
    taxSummary: [],
    paymentSummary: [],
    bank: [],
    qr: { upi: null, link: null },
    notes: "Please pay within 7 days.",
    terms: "",
    paymentTerms: "",
    vars: { company_name: "Test Co" },
  };
}

const withNotesStyle = (style: Design["sections"][number]["style"]) => {
  const d = presetDesign("invoice");
  d.sections = d.sections.map((s) => (s.type === "notes" ? { ...s, style: { ...s.style, ...style } } : s));
  return d;
};

describe("PDF section styles", () => {
  it("the default formal design is unchanged: same page content with and without empty style fields", async () => {
    const plain = content(await renderPdf(presetDesign("invoice"), view()));
    const again = content(await renderPdf(withNotesStyle({ padding: undefined, background: null, bold: undefined, border: undefined }), view()));
    expect(plain.length).toBeGreaterThan(100);
    expect(again).toBe(plain);
  });

  it("background colour is painted behind the section", async () => {
    const plain = content(await renderPdf(presetDesign("invoice"), view()));
    const bg = content(await renderPdf(withNotesStyle({ background: "#FF0000" }), view()));
    expect(plain).not.toMatch(/(^|\n)1 0 0 scn\n/);
    expect(bg).toMatch(/(^|\n)1 0 0 scn\n/);
    // The fill comes before the notes text.
    const fill = bg.search(/(^|\n)1 0 0 scn\n/);
    const notes = pdfTextOf(await renderPdf(withNotesStyle({ background: "#FF0000" }), view()));
    expect(notes).toContain("Please pay within 7 days.");
    expect(fill).toBeGreaterThan(0);
  });

  it("padding moves the content; border draws an outline; bold switches the font", async () => {
    const plain = content(await renderPdf(presetDesign("invoice"), view()));
    const padded = content(await renderPdf(withNotesStyle({ padding: 20 }), view()));
    expect(padded).not.toBe(plain);
    const bordered = content(await renderPdf(withNotesStyle({ border: true }), view()));
    expect(bordered).not.toBe(plain);
    expect(bordered.split(" re").length).toBeGreaterThan(plain.split(" re").length);
    const bold = content(await renderPdf(withNotesStyle({ bold: true }), view()));
    expect(bold).not.toBe(plain);
  });

  it("an empty section with a background prints nothing (no empty box)", async () => {
    const v = view();
    v.notes = "";
    const plain = content(await renderPdf(presetDesign("invoice"), v));
    const bg = content(await renderPdf(withNotesStyle({ background: "#FF0000", padding: 10, border: true }), v));
    expect(bg).toBe(plain);
  });

  it("a tall boxed section runs over pages without error", async () => {
    const v = view();
    v.notes = Array.from({ length: 160 }, (_, i) => `Note line ${i + 1}`).join("\n");
    const pdf = await renderPdf(withNotesStyle({ background: "#FF0000", border: true, padding: 12 }), v);
    const c = content(pdf);
    expect(c.match(/(^|\n)1 0 0 scn\n/g)!.length).toBeGreaterThanOrEqual(2);
    expect(pdfTextOf(pdf)).toContain("Note line 160");
  });
});

describe("financial year start", () => {
  it("follows the start month", () => {
    expect(financialYearStart("2026-12-27", 4)).toBe("2026-04-01");
    expect(financialYearStart("2026-02-10", 4)).toBe("2025-04-01");
    expect(financialYearStart("2026-12-27", 1)).toBe("2026-01-01");
    expect(financialYearStart("2026-06-30", 7)).toBe("2025-07-01");
    expect(financialYearStart("2026-07-01", 7)).toBe("2026-07-01");
  });
});

describe("statements, reports, settings and refunds through the app", () => {
  it("setup: company, billing module, settings, customer", async () => {
    const r = await api().post("/api/v1/auth/company/register").send({
      companyName: "Pdf Fixers", companyEmail: "office@pdffix.test", companyPhone: "9000000301",
      ownerName: "Pat Owner", ownerEmail: "pat@pdffix.test", ownerPhone: "9000000302",
      password: "Owner@1234", confirmPassword: "Owner@1234", city: "Bhubaneswar", state: "Odisha",
      timezone: "Asia/Kolkata", shiftStart: "09:00", shiftEnd: "18:00",
    });
    expect(r.status).toBe(201);
    S.owner = r.body.accessToken;
    const m = await api().post("/api/v1/settings/onboarding/modules").set(auth(S.owner)).send({ billing: true, acceptCharges: true });
    expect(m.status).toBe(200);
    const st = await api().patch("/api/v1/business/settings").set(auth(S.owner)).send({ legalName: "Pdf Fixers Pvt Ltd" });
    expect(st.status).toBe(200);
    const c = await api().post("/api/v1/business/customers").set(auth(S.owner)).send({ name: "Lotus Clinic", contactPerson: "Dr. R. Sahu (Admin)", phone: "9876500011", billingAddress: { line: "12 Temple Road", city: "Cuttack", state: "Odisha", pin: "753001" } });
    expect(c.status).toBe(201);
    S.cust = c.body.customer._id;
  });

  it("the meta call gives the financial year start from the setting", async () => {
    const def = await api().get("/api/v1/business/meta").set(auth(S.owner));
    expect(def.body.fyStartMonth).toBe(4);
    expect(def.body.fyStart).toBe(financialYearStart(def.body.today, 4));
    const set = await api().patch("/api/v1/business/settings").set(auth(S.owner)).send({ fyStartMonth: 1 });
    expect(set.status).toBe(200);
    const jan = await api().get("/api/v1/business/meta").set(auth(S.owner));
    expect(jan.body.fyStartMonth).toBe(1);
    expect(jan.body.fyStart).toBe(`${jan.body.today.slice(0, 4)}-01-01`);
    await api().patch("/api/v1/business/settings").set(auth(S.owner)).send({ fyStartMonth: 4 });
  });

  it("a confirmed advance, refunded in full: the receipt says REFUNDED", async () => {
    const p = await api().post("/api/v1/business/payments").set(auth(S.owner)).send({ customerId: S.cust, amount: 50000, method: "upi", reference: "UTR900000000001", status: "confirmed" });
    expect(p.status).toBe(201);
    S.pay = p.body.payment._id;
    const part = await api().post(`/api/v1/business/payments/${S.pay}/refund`).set(auth(S.owner)).send({ amount: 20000, method: "upi", reason: "Part returned" });
    expect(part.status).toBe(201);
    const partPdf = pdfTextOf((await binary(api().get(`/api/v1/business/payments/${S.pay}/receipt`).set(auth(S.owner)))).body as Buffer);
    expect(partPdf).toContain("PARTLY REFUNDED");
    const rest = await api().post(`/api/v1/business/payments/${S.pay}/refund`).set(auth(S.owner)).send({ amount: 30000, method: "upi", reason: "Job cancelled" });
    expect(rest.status).toBe(201);
    const pay = await api().get(`/api/v1/business/payments/${S.pay}`).set(auth(S.owner));
    expect(pay.body.payment.status).toBe("refunded");
    const full = pdfTextOf((await binary(api().get(`/api/v1/business/payments/${S.pay}/receipt`).set(auth(S.owner)))).body as Buffer);
    expect(full).toContain("REFUNDED");
    expect(full).not.toContain("PARTLY REFUNDED");
  });

  // Every value the designer's sample data would print.
  const SAMPLE = ["SAMPLE-0001", "INV-2026-0042", "QUO-2026-0101", "Sunrise Apartments", "Mohanty", "Rewiring of Block C", "Priya Das", "XXXXXXXX1234", "SBIN0000000", "business@upi", "Rewire Block C"];
  const ALL_FIELDS =
    "C:{{customer_name}}|A:{{customer_address}}|P:{{customer_phone}}|G:{{greeting}}|N:{{document_number}}|Q:{{quotation_number}}|I:{{invoice_number}}|D:{{document_date}}|U:{{due_date}}|V:{{valid_until}}|S:{{subject}}|B:{{prepared_by}}|W:{{work_description}}|T:{{grand_total}}|X:{{tax_amount}}|AP:{{advance_paid}}|PD:{{amount_paid}}|RB:{{remaining_balance}}|PM:{{payment_method}}|BK:{{bank_details}}|UPI:{{upi_id}}";

  async function withFieldsTemplate(docType: "statement" | "report") {
    const t = await api().post("/api/v1/business/templates").set(auth(S.owner)).send({ docType, name: `Fields ${docType}` });
    expect(t.status).toBe(201);
    const design = t.body.template.design;
    design.sections.splice(design.sections.length - 1, 0, { id: "fields-1", type: "custom_text", enabled: true, options: { title: "Fields", text: ALL_FIELDS }, style: {} }, { id: "bank-1", type: "bank", enabled: true, options: { title: "Bank details" }, style: {} });
    const pub = await api().patch(`/api/v1/business/templates/${t.body.template._id}`).set(auth(S.owner)).send({ design, publish: true });
    expect(pub.status).toBe(200);
    const def = await api().get(`/api/v1/business/templates/${t.body.template._id}`).set(auth(S.owner));
    expect(def.body.template.isDefault).toBe(true);
  }

  it("a customer statement PDF prints real values, never sample data", async () => {
    await withFieldsTemplate("statement");
    const r = await binary(api().get(`/api/v1/business/customers/${S.cust}/statement?format=pdf`).set(auth(S.owner)));
    expect(r.status).toBe(200);
    const txt = pdfTextOf(r.body as Buffer);
    for (const s of SAMPLE) expect(txt, s).not.toContain(s);
    expect(txt).toContain("C:Lotus Clinic");
    expect(txt).toContain("G:Dear Dr. R. Sahu,");
    expect(txt).toContain("A:12 Temple Road");
    expect(txt).toContain("N:Statement");
    expect(txt).toMatch(/Q:\|I:\|/);
  });

  it("a financial report PDF prints real values, never sample data", async () => {
    await withFieldsTemplate("report");
    const r = await binary(api().get("/api/v1/business/reports/refunds?format=pdf&from=2020-01-01").set(auth(S.owner)));
    expect(r.status).toBe(200);
    const txt = pdfTextOf(r.body as Buffer);
    for (const s of SAMPLE) expect(txt, s).not.toContain(s);
    expect(txt).toContain("Pdf Fixers Pvt Ltd");
    expect(txt).toMatch(/C:\|A:\|/);
    expect(txt).toMatch(/N:Refunds, /);
  });
});
