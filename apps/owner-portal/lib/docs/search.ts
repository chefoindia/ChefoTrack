/* Documentation search: runs in the browser over a small JSON index, so it answers
   instantly and keeps working while ChefoTrack Core is asleep.

   Ranking: title > headings > keywords > description > body; whole words beat prefixes,
   prefixes beat near-misses (one or two wrong letters). Common ways owners phrase things
   ("salary", "punch in", "gps") are mapped to the words the docs use. */

export interface SearchDoc {
  slug: string;
  title: string;
  description: string;
  category: string;
  categoryTitle: string;
  status: "available" | "in_development" | "planned";
  keywords: string[];
  headings: { id: string; text: string }[];
  /** Plain text of the article (trimmed). */
  text: string;
}

export interface SearchHit {
  doc: SearchDoc;
  score: number;
  /** Heading the best body match sits under, for a deep link. */
  anchor?: { id: string; text: string };
  snippet: string;
}

/** Words people use → words the docs use. Each group is searched as one. */
const SYNONYMS: string[][] = [
  ["check-in", "checkin", "check in", "punch", "punch in", "clock in", "mark attendance", "present"],
  ["check-out", "checkout", "check out", "punch out", "clock out", "logout from work"],
  ["employee", "staff", "worker", "team member", "technician", "field staff"],
  ["company code", "join code", "organisation code", "organization code"],
  ["location", "gps", "position", "where", "map", "tracking"],
  ["live map", "live tracking", "real time", "realtime"],
  ["zone", "geofence", "geo-fence", "site", "work site", "boundary", "radius"],
  ["leave", "holiday request", "time off", "day off", "absence request"],
  ["holiday", "public holiday", "festival"],
  ["shift", "timing", "office hours", "working hours", "duty"],
  ["late", "late coming", "late arrival", "grace"],
  ["invoice", "bill", "tax invoice", "gst invoice"],
  ["quotation", "quote", "estimate", "proposal"],
  ["work order", "job", "job card", "work-order"],
  ["payment", "receipt", "collection", "paid", "money received"],
  ["refund", "return money", "money back"],
  ["credit note", "credit-note", "cn"],
  ["gst", "tax", "cgst", "sgst", "igst", "gstin"],
  ["pdf", "print", "download", "template", "design", "letterhead"],
  ["logo", "branding", "brand"],
  ["password", "forgot password", "reset password", "otp", "verification code"],
  ["login", "log in", "sign in", "signin"],
  ["register", "sign up", "signup", "create account"],
  ["permission", "access", "role", "rights"],
  ["supervisor", "manager", "team lead"],
  ["report", "export", "excel", "csv", "analytics"],
  ["task", "assignment", "job task", "work"],
  ["sop", "procedure", "standard operating procedure", "manual"],
  ["subscription", "plan", "pricing", "price", "charges", "bill from chefotrack", "fees"],
  ["battery", "battery optimisation", "battery optimization", "battery saver"],
  ["android", "app", "mobile", "phone", "field app", "chefotrack field"],
  ["delete", "remove", "deactivate"],
  ["customer", "client", "party"],
  ["break", "lunch", "tea break"],
  ["correction", "regularise", "regularize", "attendance correction", "wrong attendance"],
  ["salary", "payroll", "wages"],
  ["cannot", "cant", "can't", "unable", "not able", "not working", "fails", "failed", "error"],
];

const STOP = new Set(["a", "an", "the", "to", "of", "in", "on", "for", "and", "or", "is", "are", "how", "do", "i", "my", "can", "what", "why", "with", "it", "be", "does", "from", "when", "where", "who", "which", "not", "me", "we", "our"]);

export const normalise = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const words = (s: string) => normalise(s).split(/[\s-]+/).filter((w) => w && !STOP.has(w));

/** Edit distance with an early exit once it passes `max`. */
function within(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (best > cur[j]) best = cur[j];
    }
    if (best > max) return false;
    prev = cur;
  }
  return prev[b.length] <= max;
}

interface Prepared {
  doc: SearchDoc;
  title: Set<string>;
  heads: Set<string>;
  keys: Set<string>;
  desc: Set<string>;
  body: Set<string>;
  normTitle: string;
  normAll: string;
}

export function prepare(docs: SearchDoc[]): Prepared[] {
  return docs.map((doc) => ({
    doc,
    title: new Set(words(doc.title)),
    heads: new Set(doc.headings.flatMap((h) => words(h.text))),
    keys: new Set(doc.keywords.flatMap(words)),
    desc: new Set(words(doc.description)),
    body: new Set(words(doc.text)),
    normTitle: normalise(doc.title),
    normAll: normalise(`${doc.title} ${doc.keywords.join(" ")} ${doc.description} ${doc.text}`),
  }));
}

/** Expand the query with synonym groups whose phrase appears in it. */
function expand(q: string) {
  const nq = ` ${normalise(q)} `;
  const extra: string[] = [];
  for (const g of SYNONYMS) if (g.some((p) => nq.includes(` ${normalise(p)} `))) extra.push(...g);
  return extra;
}

type Match = 0 | 1 | 2 | 3; // none, fuzzy, prefix, exact
function matchIn(set: Set<string>, w: string): Match {
  if (set.has(w)) return 3;
  let m: Match = 0;
  for (const t of set) {
    if (w.length >= 3 && t.startsWith(w)) return 2;
    if (m === 0 && w.length >= 4 && (within(w, t, w.length >= 8 ? 2 : 1))) m = 1;
  }
  return m;
}

const WEIGHT = { title: 10, heads: 5, keys: 6, desc: 3, body: 1 };

export function search(index: Prepared[], query: string, limit = 20): SearchHit[] {
  const q = query.trim();
  if (q.length < 2) return [];
  const terms = [...new Set(words(q))];
  const syn = [...new Set(expand(q).flatMap(words))].filter((w) => !terms.includes(w));
  if (!terms.length && !syn.length) return [];
  const phrase = normalise(q);

  const hits: SearchHit[] = [];
  for (const p of index) {
    let score = 0;
    let matched = 0;
    for (const w of terms) {
      let best = 0;
      for (const f of ["title", "heads", "keys", "desc", "body"] as const) {
        const m = matchIn(p[f], w);
        if (m) best = Math.max(best, WEIGHT[f] * (m === 3 ? 1 : m === 2 ? 0.7 : 0.4));
      }
      if (best) matched++;
      score += best;
    }
    for (const w of syn) {
      for (const f of ["title", "heads", "keys", "desc"] as const) if (p[f].has(w)) score += WEIGHT[f] * 0.35;
    }
    if (terms.length > 1 && matched < Math.ceil(terms.length * 0.6) && score < 12) continue;
    if (!score) continue;
    if (p.normTitle.includes(phrase)) score += 25;
    else if (phrase.length > 4 && p.normAll.includes(phrase)) score += 8;
    if (p.doc.status !== "available") score *= 0.6;
    if (p.doc.category === "troubleshooting" && /\b(not|error|fail\w*|problem|issue|cannot|cant|unable|wrong|missing|stuck|stops?)\b/.test(phrase)) score *= 1.8;
    hits.push({ doc: p.doc, score, ...snippetFor(p.doc, [...terms, ...syn]) });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}

function snippetFor(doc: SearchDoc, terms: string[]): { snippet: string; anchor?: { id: string; text: string } } {
  const lower = doc.text.toLowerCase();
  let at = -1;
  for (const t of terms) {
    if (t.length < 3) continue;
    const i = lower.search(new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
    if (i >= 0 && (at < 0 || i < at)) at = i;
  }
  if (at < 0) return { snippet: doc.description || doc.text.slice(0, 160) };
  const start = Math.max(0, doc.text.lastIndexOf(" ", Math.max(0, at - 60)));
  const raw = doc.text.slice(start, start + 200).replace(/\s+/g, " ").trim();
  // The heading this passage falls under, so a result can jump straight there.
  let anchor: { id: string; text: string } | undefined;
  for (const h of doc.headings) {
    const hi = lower.indexOf(h.text.toLowerCase());
    if (hi >= 0 && hi <= at) anchor = h;
  }
  return { snippet: `${start > 0 ? "…" : ""}${raw}…`, anchor };
}

/** Wrap matched words in <mark> for display. Input is plain text; output is escaped HTML. */
export function highlight(text: string, query: string) {
  const esc = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const ws = words(query).filter((w) => w.length >= 3);
  if (!ws.length) return esc;
  const re = new RegExp(`\\b(${ws.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})[a-z]*`, "gi");
  return esc.replace(re, "<mark>$&</mark>");
}

/** "Did you mean" from article titles and keywords when nothing matched. */
export function suggest(index: Prepared[], query: string): string | null {
  const terms = words(query);
  if (!terms.length) return null;
  const vocab = new Set<string>();
  for (const p of index) {
    p.title.forEach((w) => vocab.add(w));
    p.keys.forEach((w) => vocab.add(w));
    p.heads.forEach((w) => vocab.add(w));
  }
  let changed = false;
  const fixed = terms.map((t) => {
    if (vocab.has(t) || t.length < 4) return t;
    for (const v of vocab) if (within(t, v, t.length >= 8 ? 2 : 1)) {
      changed = true;
      return v;
    }
    return t;
  });
  return changed ? fixed.join(" ") : null;
}

export const POPULAR_SEARCHES = [
  "add employee",
  "check in",
  "company code",
  "live map",
  "work zone",
  "leave approval",
  "battery optimisation",
  "create quotation",
  "gst invoice",
  "record payment",
  "pdf design",
  "pricing",
];
