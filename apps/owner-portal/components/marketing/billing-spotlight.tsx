"use client";

import { Check, FileSignature, FileText, IndianRupee, Receipt, Wrench, type LucideIcon } from "lucide-react";
import { PHONE_DISPLAY, PHONE_TEL, type Lang } from "./copy";

const STEP_ICONS: LucideIcon[] = [FileSignature, Wrench, FileText, IndianRupee];

type BillingCopy = {
  badge: string;
  title: string;
  sub: string;
  steps: { title: string; text: string }[];
  points: string[];
  price: string;
  priceNote: string;
  cta: string;
  learn: string;
  mock: { quotation: string; approved: string; workOrder: string; invoice: string; paid: string; total: string; gst: string };
};

const COPY: Record<Lang, BillingCopy> = {
  en: {
    badge: "Optional module · Quotation & Billing",
    title: "Quotations, work orders, GST invoices and payments, in the same app",
    sub: "Send a professional quotation, turn the approved one into a work order for your team, bill it with a GST invoice and record the payment. Every step carries over, so nothing is typed twice.",
    steps: [
      { title: "Quotation", text: "Services, GST and totals worked out for you. Send the PDF or an approval link on WhatsApp." },
      { title: "Work order", text: "One click from the approved quotation. Assign it to your staff as tasks." },
      { title: "GST invoice", text: "Made from the work order, with CGST/SGST or IGST, HSN/SAC and your logo." },
      { title: "Payment", text: "Record cash, UPI, bank or cheque. Receipts, refunds and customer statements included." },
    ],
    points: [
      "Your own PDF designs: logo, colours and wording",
      "Advances follow the job from quotation to invoice",
      "Outstanding and overdue amounts at a glance",
      "Sales, GST and collection reports for your accountant",
      "Permissions: who can make, approve or confirm",
      "Switch it on or off any time from Settings",
    ],
    price: "₹299 a month for the whole company",
    priceNote: "Not per employee. Charged only for the days it is switched on.",
    cta: "Ask for a demo",
    learn: "Read how it works",
    mock: { quotation: "Quotation", approved: "Approved", workOrder: "Work order", invoice: "Tax invoice", paid: "Paid", total: "Total", gst: "GST 18%" },
  },
  hi: {
    badge: "अतिरिक्त मॉड्यूल · Quotation & Billing",
    title: "कोटेशन, वर्क ऑर्डर, GST इनवॉइस और पेमेंट, उसी ऐप में",
    sub: "प्रोफ़ेशनल कोटेशन भेजें, मंज़ूर होने पर उसे टीम के लिए वर्क ऑर्डर बनाएँ, GST इनवॉइस से बिल करें और पेमेंट दर्ज करें। हर कदम आगे अपने-आप जाता है, कुछ भी दोबारा टाइप नहीं करना।",
    steps: [
      { title: "कोटेशन", text: "सर्विस, GST और टोटल अपने-आप। PDF या मंज़ूरी का लिंक WhatsApp पर भेजें।" },
      { title: "वर्क ऑर्डर", text: "मंज़ूर कोटेशन से एक क्लिक में। स्टाफ़ को टास्क के रूप में दें।" },
      { title: "GST इनवॉइस", text: "वर्क ऑर्डर से बनता है — CGST/SGST या IGST, HSN/SAC और आपका लोगो।" },
      { title: "पेमेंट", text: "कैश, UPI, बैंक या चेक दर्ज करें। रसीद, रिफ़ंड और ग्राहक स्टेटमेंट भी।" },
    ],
    points: [
      "अपने PDF डिज़ाइन: लोगो, रंग और शब्द",
      "एडवांस कोटेशन से इनवॉइस तक साथ चलता है",
      "बकाया और ओवरड्यू रकम एक नज़र में",
      "आपके अकाउंटेंट के लिए बिक्री, GST और वसूली रिपोर्ट",
      "अनुमति: कौन बनाए, मंज़ूर करे या कन्फ़र्म करे",
      "Settings से कभी भी चालू या बंद करें",
    ],
    price: "पूरी कंपनी के लिए ₹299 प्रति माह",
    priceNote: "हर कर्मचारी के हिसाब से नहीं। सिर्फ़ चालू रहने वाले दिनों का पैसा।",
    cta: "डेमो माँगें",
    learn: "यह कैसे काम करता है, पढ़ें",
    mock: { quotation: "कोटेशन", approved: "मंज़ूर", workOrder: "वर्क ऑर्डर", invoice: "टैक्स इनवॉइस", paid: "भुगतान हुआ", total: "कुल", gst: "GST 18%" },
  },
  or: {
    badge: "ଅତିରିକ୍ତ ମଡ୍ୟୁଲ୍ · Quotation & Billing",
    title: "କୋଟେସନ୍, ୱର୍କ ଅର୍ଡର, GST ଇନଭଏସ୍ ଓ ପେମେଣ୍ଟ, ସେହି ଆପ୍‌ରେ",
    sub: "ପ୍ରଫେସନାଲ୍ କୋଟେସନ୍ ପଠାନ୍ତୁ, ମଞ୍ଜୁର ହେଲେ ଟିମ୍ ପାଇଁ ୱର୍କ ଅର୍ଡର କରନ୍ତୁ, GST ଇନଭଏସ୍‌ରେ ବିଲ୍ କରନ୍ତୁ ଓ ପେମେଣ୍ଟ ଲେଖନ୍ତୁ। ପ୍ରତି ପଦକ୍ଷେପ ଆପେ ଆଗକୁ ଯାଏ, କିଛି ଦୁଇଥର ଟାଇପ୍ କରିବାକୁ ପଡ଼େ ନାହିଁ।",
    steps: [
      { title: "କୋଟେସନ୍", text: "ସେବା, GST ଓ ମୋଟ ଆପେ ହିସାବ। PDF ବା ମଞ୍ଜୁରୀ ଲିଙ୍କ୍ WhatsAppରେ ପଠାନ୍ତୁ।" },
      { title: "ୱର୍କ ଅର୍ଡର", text: "ମଞ୍ଜୁର କୋଟେସନ୍‌ରୁ ଗୋଟିଏ କ୍ଲିକ୍‌ରେ। କର୍ମଚାରୀଙ୍କୁ ଟାସ୍କ ଭାବେ ଦିଅନ୍ତୁ।" },
      { title: "GST ଇନଭଏସ୍", text: "ୱର୍କ ଅର୍ଡରରୁ ତିଆରି — CGST/SGST ବା IGST, HSN/SAC ଓ ଆପଣଙ୍କ ଲୋଗୋ।" },
      { title: "ପେମେଣ୍ଟ", text: "ନଗଦ, UPI, ବ୍ୟାଙ୍କ ବା ଚେକ୍ ଲେଖନ୍ତୁ। ରସିଦ, ଫେରସ୍ତ ଓ ଗ୍ରାହକ ଷ୍ଟେଟମେଣ୍ଟ ବି।" },
    ],
    points: [
      "ନିଜର PDF ଡିଜାଇନ୍: ଲୋଗୋ, ରଙ୍ଗ ଓ ଲେଖା",
      "ଆଡଭାନ୍ସ କୋଟେସନ୍‌ରୁ ଇନଭଏସ୍ ପର୍ଯ୍ୟନ୍ତ ସାଙ୍ଗରେ ଯାଏ",
      "ବାକି ଓ ଓଭରଡ୍ୟୁ ଟଙ୍କା ଗୋଟିଏ ନଜରରେ",
      "ଆପଣଙ୍କ ଆକାଉଣ୍ଟାଣ୍ଟ ପାଇଁ ବିକ୍ରି, GST ଓ ଆଦାୟ ରିପୋର୍ଟ",
      "ଅନୁମତି: କିଏ ତିଆରି, ମଞ୍ଜୁର ବା କନଫର୍ମ କରିବ",
      "Settingsରୁ ଯେକୌଣସି ସମୟରେ ଚାଲୁ ବା ବନ୍ଦ କରନ୍ତୁ",
    ],
    price: "ପୂରା କମ୍ପାନୀ ପାଇଁ ମାସକୁ ₹299",
    priceNote: "ପ୍ରତି କର୍ମଚାରୀ ହିସାବରେ ନୁହେଁ। କେବଳ ଚାଲୁ ଥିବା ଦିନର ଦେୟ।",
    cta: "ଡେମୋ ମାଗନ୍ତୁ",
    learn: "ଏହା କିପରି କାମ କରେ, ପଢ଼ନ୍ତୁ",
    mock: { quotation: "କୋଟେସନ୍", approved: "ମଞ୍ଜୁର", workOrder: "ୱର୍କ ଅର୍ଡର", invoice: "ଟ୍ୟାକ୍ସ ଇନଭଏସ୍", paid: "ଦେୟ ହୋଇଛି", total: "ମୋଟ", gst: "GST 18%" },
  },
};

/** The optional Quotation & Billing module, on its own band. The picture is drawn (not a screenshot) so it reads the same in every language. */
export function BillingSpotlight({ lang }: { lang: Lang }) {
  const t = COPY[lang];
  return (
    <section id="billing" className="relative scroll-mt-20 overflow-hidden bg-gradient-to-b from-white via-brand-50/50 to-white py-16 sm:py-24">
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-3 py-1 text-sm font-bold uppercase tracking-wide text-white shadow-sm">
              <Receipt className="size-4" /> {t.badge}
            </span>
            <h2 className="mt-5 text-3xl font-bold leading-tight tracking-tight sm:text-[2.6rem]">{t.title}</h2>
            <p className="mt-4 text-[17px] leading-relaxed text-muted">{t.sub}</p>
            <ol className="mt-8 grid gap-3 sm:grid-cols-2">
              {t.steps.map((s, i) => {
                const Icon = STEP_ICONS[i] ?? Check;
                return (
                  <li key={s.title} className="rounded-2xl border border-line bg-white p-4 shadow-sm">
                    <div className="flex items-center gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-600 text-white">
                        <Icon className="size-5" />
                      </span>
                      <p className="text-[17px] font-semibold leading-snug">
                        <span className="mr-1.5 text-brand-600">{i + 1}.</span>
                        {s.title}
                      </p>
                    </div>
                    <p className="mt-2.5 text-[15px] leading-relaxed text-muted">{s.text}</p>
                  </li>
                );
              })}
            </ol>
          </div>
          <BillingVisual t={t} />
        </div>

        <div className="mt-12 grid gap-6 rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-8 lg:grid-cols-[1.6fr_1fr]">
          <ul className="grid gap-4 sm:grid-cols-2">
            {t.points.map((p) => (
              <li key={p} className="flex items-start gap-3 text-[16px]">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700">
                  <Check className="size-4" />
                </span>
                {p}
              </li>
            ))}
          </ul>
          <div className="rounded-2xl bg-[#0b1f3f] p-6 text-white">
            <p className="text-2xl font-bold">{t.price}</p>
            <p className="mt-2 text-[15px] text-white/80">{t.priceNote}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a href={`tel:${PHONE_TEL}`} className="inline-flex items-center gap-2 rounded-xl bg-accent-500 px-5 py-3 font-bold text-ink hover:bg-accent-400">
                {t.cta} · {PHONE_DISPLAY}
              </a>
              <a href="/docs/quotations/create-quotation" className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-5 py-3 font-semibold hover:bg-white/15">
                {t.learn}
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function BillingVisual({ t }: { t: BillingCopy }) {
  const m = t.mock;
  const rows = [
    { label: m.quotation, no: "QUO-0042", badge: m.approved, tone: "bg-emerald-100 text-emerald-700" },
    { label: m.workOrder, no: "WO-0031", badge: "✓", tone: "bg-brand-50 text-brand-700" },
    { label: m.invoice, no: "INV-0058", badge: m.paid, tone: "bg-emerald-100 text-emerald-700" },
  ];
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-md">
      <div className="rounded-3xl border border-line bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">{m.invoice}</p>
            <p className="text-lg font-bold">INV-0058</p>
          </div>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-700">{m.paid}</span>
        </div>
        <div className="space-y-2 py-4 text-[15px]">
          <div className="flex justify-between"><span className="text-muted">AMC · 12 visits</span><span>₹21,600.00</span></div>
          <div className="flex justify-between"><span className="text-muted">{m.gst}</span><span>₹3,888.00</span></div>
          <div className="flex justify-between border-t border-line pt-2 text-lg font-bold"><span>{m.total}</span><span>₹25,488.00</span></div>
        </div>
        <ol className="space-y-2 border-t border-line pt-4">
          {rows.map((r, i) => (
            <li key={r.no} className="flex items-center gap-3 rounded-xl bg-surface px-3 py-2.5">
              <span className="grid size-7 place-items-center rounded-full bg-brand-600 text-sm font-bold text-white">{i + 1}</span>
              <span className="flex-1 text-[15px] font-medium">{r.label} <span className="text-muted">{r.no}</span></span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${r.tone}`}>{r.badge}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
