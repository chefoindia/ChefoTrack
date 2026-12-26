/* A copy of backend/src/modules/business/money.ts, so forms show the same figures the server will store.
   The server always works the figures out again; keep the two files the same. */

/* The arithmetic of quotations, work orders, invoices and credit notes.

   Everything is whole paise (integers). Multiplications that could pass
   2^53 use BigInt. Rounding is half-up (0.5 paise → 1 paise), line by line,
   the way GST invoices are usually printed. A browser may show its own
   running totals while someone types, but only these figures are stored. */

export type TaxMode = "intra" | "inter" | "none";

export interface LineInput {
  name: string;
  quantity: number;
  rate: number;
  discountType?: "percent" | "amount" | null;
  discountValue?: number;
  taxRateBp?: number;
  [k: string]: unknown;
}
export interface ChargeInput {
  label: string;
  amount: number;
  taxRateBp?: number;
  [k: string]: unknown;
}
export interface DocDiscount {
  type?: "percent" | "amount" | null;
  value?: number;
}

export interface LineOut {
  gross: number;
  discount: number;
  docDiscount: number;
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
}
export interface Totals {
  subtotal: number;
  itemDiscount: number;
  docDiscount: number;
  taxable: number;
  chargesTaxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  tax: number;
  roundOff: number;
  grandTotal: number;
  taxBreakup: { rateBp: number; taxable: number; cgst: number; sgst: number; igst: number }[];
}

/** a × b ÷ d, rounded half-up, exact for any size. */
export function mulDiv(a: number, b: number, d: number): number {
  if (!d) return 0;
  const n = BigInt(Math.round(a)) * BigInt(Math.round(b));
  const D = BigInt(d);
  const neg = n < 0n !== D < 0n;
  const abs = (x: bigint) => (x < 0n ? -x : x);
  const q = abs(n) / abs(D);
  const r = abs(n) % abs(D);
  const rounded = r * 2n >= abs(D) ? q + 1n : q;
  return Number(neg ? -rounded : rounded);
}

/** Quantity (up to 3 decimals) × rate in paise. */
export const lineGross = (quantity: number, rate: number) => mulDiv(Math.round(quantity * 1000), rate, 1000);

/** Split `total` across `weights` in proportion, so the parts always add up to `total` exactly. */
export function allocate(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (!total || !sum) return weights.map(() => 0);
  const raw = weights.map((w) => Number((BigInt(total) * BigInt(w)) / BigInt(sum)));
  let left = total - raw.reduce((a, b) => a + b, 0);
  const order = weights
    .map((w, i) => ({ i, rem: Number((BigInt(total) * BigInt(w)) % BigInt(sum)) }))
    .sort((a, b) => b.rem - a.rem);
  for (let k = 0; left > 0 && k < order.length; k++, left--) raw[order[k].i] += 1;
  return raw;
}

/** GST on an amount: half CGST + half SGST inside the state, IGST across states, nothing for "none". */
export function taxOn(taxable: number, rateBp: number, mode: TaxMode) {
  if (mode === "none" || !rateBp || taxable <= 0) return { cgst: 0, sgst: 0, igst: 0 };
  if (mode === "inter") return { cgst: 0, sgst: 0, igst: mulDiv(taxable, rateBp, 10000) };
  const half = mulDiv(taxable, rateBp, 20000);
  return { cgst: half, sgst: half, igst: 0 };
}

/**
 * The figures of a whole document. Item discounts come off each line; a document discount is then
 * shared across the lines in proportion (so tax is charged on the discounted value); extra charges
 * are taxed at their own rate and are not discounted.
 */
export function computeDocument(
  items: LineInput[],
  charges: ChargeInput[],
  discount: DocDiscount | null | undefined,
  mode: TaxMode,
  roundOff: boolean,
): { items: LineOut[]; charges: { cgst: number; sgst: number; igst: number; total: number }[]; totals: Totals } {
  const pre = items.map((l) => {
    const gross = lineGross(l.quantity, l.rate);
    let d = 0;
    if (l.discountType === "percent") d = mulDiv(gross, Math.min(10000, Math.max(0, l.discountValue ?? 0)), 10000);
    else if (l.discountType === "amount") d = Math.min(gross, Math.max(0, Math.round(l.discountValue ?? 0)));
    return { gross, discount: d, net: gross - d };
  });
  const netSum = pre.reduce((a, p) => a + p.net, 0);
  let docDisc = 0;
  if (discount?.type === "percent") docDisc = mulDiv(netSum, Math.min(10000, Math.max(0, discount.value ?? 0)), 10000);
  else if (discount?.type === "amount") docDisc = Math.min(netSum, Math.max(0, Math.round(discount.value ?? 0)));
  const shares = allocate(docDisc, pre.map((p) => Math.max(0, p.net)));

  const breakup = new Map<number, { rateBp: number; taxable: number; cgst: number; sgst: number; igst: number }>();
  const add = (rateBp: number, taxable: number, t: { cgst: number; sgst: number; igst: number }) => {
    if (mode === "none") return;
    const b = breakup.get(rateBp) ?? { rateBp, taxable: 0, cgst: 0, sgst: 0, igst: 0 };
    b.taxable += taxable;
    b.cgst += t.cgst;
    b.sgst += t.sgst;
    b.igst += t.igst;
    breakup.set(rateBp, b);
  };

  const outItems: LineOut[] = pre.map((p, i) => {
    const taxable = p.net - shares[i];
    const rate = mode === "none" ? 0 : items[i].taxRateBp ?? 0;
    const t = taxOn(taxable, rate, mode);
    add(rate, taxable, t);
    return { gross: p.gross, discount: p.discount, docDiscount: shares[i], taxable, ...t, total: taxable + t.cgst + t.sgst + t.igst };
  });
  const outCharges = charges.map((c) => {
    const amt = Math.round(c.amount);
    const rate = mode === "none" ? 0 : c.taxRateBp ?? 0;
    const t = taxOn(amt, rate, mode);
    add(rate, amt, t);
    return { ...t, total: amt + t.cgst + t.sgst + t.igst };
  });

  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  const cgst = sum(outItems.map((l) => l.cgst)) + sum(outCharges.map((c) => c.cgst));
  const sgst = sum(outItems.map((l) => l.sgst)) + sum(outCharges.map((c) => c.sgst));
  const igst = sum(outItems.map((l) => l.igst)) + sum(outCharges.map((c) => c.igst));
  const taxable = sum(outItems.map((l) => l.taxable));
  const chargesTaxable = sum(charges.map((c) => Math.round(c.amount)));
  const before = taxable + chargesTaxable + cgst + sgst + igst;
  const rounded = roundOff ? Math.round(before / 100) * 100 : before;
  return {
    items: outItems,
    charges: outCharges,
    totals: {
      subtotal: sum(pre.map((p) => p.gross)),
      itemDiscount: sum(pre.map((p) => p.discount)),
      docDiscount: docDisc,
      taxable,
      chargesTaxable,
      cgst,
      sgst,
      igst,
      tax: cgst + sgst + igst,
      roundOff: rounded - before,
      grandTotal: rounded,
      taxBreakup: [...breakup.values()].filter((b) => b.taxable || b.cgst || b.igst).sort((a, b) => a.rateBp - b.rateBp),
    },
  };
}

/* ---------------- formatting ---------------- */

/** 1234567 paise → "12,345.67" in the Indian grouping (12,34,567.00 for 12 lakh). */
export function formatAmount(paise: number, currency = "INR"): string {
  const neg = paise < 0;
  const abs = Math.abs(Math.round(paise));
  const rupees = Math.floor(abs / 100);
  const p = String(abs % 100).padStart(2, "0");
  let whole: string;
  if (currency === "INR") {
    const s = String(rupees);
    const last3 = s.slice(-3);
    const rest = s.slice(0, -3);
    whole = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",")},${last3}` : last3;
  } else {
    whole = String(rupees).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  return `${neg ? "-" : ""}${whole}.${p}`;
}

/** The currency mark PDFs print. The built-in PDF fonts have no ₹ glyph, so INR prints as "Rs.". */
export const currencyMark = (currency = "INR") => (currency === "INR" ? "Rs." : currency);

export const money = (paise: number, currency = "INR") => `${currencyMark(currency)} ${formatAmount(paise, currency)}`;

export const percent = (bp: number) => `${(bp / 100).toFixed(bp % 100 ? 2 : 0).replace(/\.?0+$/, (m) => (m.includes(".") ? "" : m))}%`;

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
function below1000(n: number): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  const parts: string[] = [];
  if (h) parts.push(`${ONES[h]} Hundred`);
  if (r) parts.push(r < 20 ? ONES[r] : `${TENS[Math.floor(r / 10)]}${r % 10 ? ` ${ONES[r % 10]}` : ""}`);
  return parts.join(" ");
}
/** Whole number in words, Indian system: 1,25,000 → "One Lakh Twenty Five Thousand". */
export function numberInWords(n: number): string {
  n = Math.floor(Math.abs(n));
  if (n === 0) return "Zero";
  const crore = Math.floor(n / 1e7);
  const lakh = Math.floor((n % 1e7) / 1e5);
  const thousand = Math.floor((n % 1e5) / 1000);
  const rest = n % 1000;
  const parts: string[] = [];
  if (crore) parts.push(`${numberInWords(crore)} Crore`);
  if (lakh) parts.push(`${below1000(lakh)} Lakh`);
  if (thousand) parts.push(`${below1000(thousand)} Thousand`);
  if (rest) parts.push(below1000(rest));
  return parts.join(" ");
}
/** 1250050 paise → "Rupees Twelve Thousand Five Hundred and Fifty Paise Only". */
export function amountInWords(paise: number, currency = "INR"): string {
  const abs = Math.abs(Math.round(paise));
  const r = Math.floor(abs / 100);
  const p = abs % 100;
  if (currency !== "INR") return `${currency} ${numberInWords(r)}${p ? ` and ${numberInWords(p)} Cents` : ""} Only`;
  return `Rupees ${numberInWords(r)}${p ? ` and ${numberInWords(p)} Paise` : ""} Only`;
}

/* ---------------- GST registration ---------------- */

/** GST state codes (first two digits of a GSTIN). */
export const GST_STATES: { code: string; name: string }[] = [
  { code: "01", name: "Jammu and Kashmir" }, { code: "02", name: "Himachal Pradesh" }, { code: "03", name: "Punjab" },
  { code: "04", name: "Chandigarh" }, { code: "05", name: "Uttarakhand" }, { code: "06", name: "Haryana" },
  { code: "07", name: "Delhi" }, { code: "08", name: "Rajasthan" }, { code: "09", name: "Uttar Pradesh" },
  { code: "10", name: "Bihar" }, { code: "11", name: "Sikkim" }, { code: "12", name: "Arunachal Pradesh" },
  { code: "13", name: "Nagaland" }, { code: "14", name: "Manipur" }, { code: "15", name: "Mizoram" },
  { code: "16", name: "Tripura" }, { code: "17", name: "Meghalaya" }, { code: "18", name: "Assam" },
  { code: "19", name: "West Bengal" }, { code: "20", name: "Jharkhand" }, { code: "21", name: "Odisha" },
  { code: "22", name: "Chhattisgarh" }, { code: "23", name: "Madhya Pradesh" }, { code: "24", name: "Gujarat" },
  { code: "26", name: "Dadra and Nagar Haveli and Daman and Diu" }, { code: "27", name: "Maharashtra" },
  { code: "29", name: "Karnataka" }, { code: "30", name: "Goa" }, { code: "31", name: "Lakshadweep" },
  { code: "32", name: "Kerala" }, { code: "33", name: "Tamil Nadu" }, { code: "34", name: "Puducherry" },
  { code: "35", name: "Andaman and Nicobar Islands" }, { code: "36", name: "Telangana" }, { code: "37", name: "Andhra Pradesh" },
  { code: "38", name: "Ladakh" }, { code: "97", name: "Other Territory" },
];
export const stateName = (code?: string | null) => GST_STATES.find((s) => s.code === code)?.name ?? "";
export const stateCodeOf = (name?: string | null) => {
  const n = (name ?? "").trim().toLowerCase();
  return GST_STATES.find((s) => s.name.toLowerCase() === n || (n === "orissa" && s.code === "21"))?.code ?? "";
};

const GSTIN_CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
/** Format and check digit of a GSTIN (15 characters, e.g. 21AAACB1234C1Z5). */
export function isValidGstin(g: string): boolean {
  const v = g.trim().toUpperCase();
  if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v)) return false;
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const code = GSTIN_CHARS.indexOf(v[i]);
    const p = code * (i % 2 ? 2 : 1);
    sum += Math.floor(p / 36) + (p % 36);
  }
  const check = GSTIN_CHARS[(36 - (sum % 36)) % 36];
  return check === v[14];
}
