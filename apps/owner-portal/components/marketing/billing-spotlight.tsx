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
  docsTitle: string;
  docsNote: string;
  open: string;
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
    docsTitle: "The documents ChefoTrack makes for you",
    docsNote: "Real PDFs from ChefoTrack, shown with an example company. Yours carry your name, logo, GSTIN and bank details. Credit notes, customer statements and reports are made the same way.",
    open: "Open full size",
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
    docsTitle: "ChefoTrack आपके लिए ये दस्तावेज़ बनाता है",
    docsNote: "ChefoTrack से बने असली PDF, एक उदाहरण कंपनी के साथ। आपके PDF पर आपका नाम, लोगो, GSTIN और बैंक विवरण होगा। क्रेडिट नोट, ग्राहक स्टेटमेंट और रिपोर्ट भी इसी तरह बनते हैं।",
    open: "पूरे आकार में खोलें",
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
    docsTitle: "ChefoTrack ଆପଣଙ୍କ ପାଇଁ ଏହି ଡକ୍ୟୁମେଣ୍ଟ ତିଆରି କରେ",
    docsNote: "ChefoTrackରୁ ତିଆରି ପ୍ରକୃତ PDF, ଏକ ଉଦାହରଣ କମ୍ପାନୀ ସହ। ଆପଣଙ୍କ PDFରେ ଆପଣଙ୍କ ନାମ, ଲୋଗୋ, GSTIN ଓ ବ୍ୟାଙ୍କ ବିବରଣୀ ରହିବ। କ୍ରେଡିଟ୍ ନୋଟ୍, ଗ୍ରାହକ ଷ୍ଟେଟମେଣ୍ଟ ଓ ରିପୋର୍ଟ ବି ଏହିପରି ତିଆରି ହୁଏ।",
    open: "ପୂରା ଆକାରରେ ଖୋଲନ୍ତୁ",
  },
};

/** Page one of each real PDF, made by the PDF engine for the demo company (Kalinga Facility Services). */
const DOCS = [
  { src: "/marketing/docs/quotation.webp", alt: "Quotation PDF made by ChefoTrack: services with SAC codes, CGST and SGST, total, advance and terms" },
  { src: "/marketing/docs/work-order.webp", alt: "Work order PDF made by ChefoTrack: the job, the services and quantities, quoted total, and signature lines" },
  { src: "/marketing/docs/invoice.webp", alt: "GST tax invoice PDF made by ChefoTrack: taxable value, CGST and SGST, GST summary, payments received and balance due" },
  { src: "/marketing/docs/receipt.webp", alt: "Payment receipt PDF made by ChefoTrack: amount received by UPI and the invoice it was applied to" },
];

/** The optional Quotation & Billing module, on its own band: the four documents it makes, in order. */
export function BillingSpotlight({ lang }: { lang: Lang }) {
  const t = COPY[lang];
  return (
    <section id="billing" className="relative scroll-mt-20 overflow-hidden bg-gradient-to-b from-white via-brand-50/50 to-white py-16 sm:py-24">
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-3 py-1 text-sm font-bold uppercase tracking-wide text-white shadow-sm">
            <Receipt className="size-4" /> {t.badge}
          </span>
          <h2 className="mt-5 text-3xl font-bold leading-tight tracking-tight sm:text-[2.6rem]">{t.title}</h2>
          <p className="mt-4 text-[17px] leading-relaxed text-muted">{t.sub}</p>
        </div>

        <h3 className="mt-12 text-center text-xl font-bold sm:text-2xl">{t.docsTitle}</h3>
        <ol className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {t.steps.map((s, i) => {
            const Icon = STEP_ICONS[i] ?? Check;
            const doc = DOCS[i];
            return (
              <li key={s.title} className="flex flex-col">
                <a href={doc.src} target="_blank" rel="noopener" className="group relative block overflow-hidden rounded-xl border border-line bg-white shadow-lg ring-1 ring-black/5 transition hover:-translate-y-1 hover:shadow-2xl" aria-label={`${s.title}: ${t.open}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={doc.src} alt={doc.alt} width={1075} height={1521} loading="lazy" className="aspect-[1075/1521] w-full object-cover object-top" />
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/70 to-transparent px-3 pb-2 pt-8 text-right text-xs font-semibold text-white opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
                    {t.open} ↗
                  </span>
                </a>
                <div className="mt-4 flex items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-600 text-white">
                    <Icon className="size-5" />
                  </span>
                  <p className="text-[17px] font-semibold leading-snug">
                    <span className="mr-1.5 text-brand-600">{i + 1}.</span>
                    {s.title}
                  </p>
                </div>
                <p className="mt-2 text-[15px] leading-relaxed text-muted">{s.text}</p>
              </li>
            );
          })}
        </ol>
        <p className="mx-auto mt-6 max-w-3xl text-center text-sm text-muted">{t.docsNote}</p>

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
