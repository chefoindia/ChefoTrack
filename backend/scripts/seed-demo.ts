/* Demo company for screenshots and sales demos — DEV DATABASE ONLY.

   npx tsx scripts/seed-demo.ts        (or: npm run seed:demo)

   Creates "Kalinga Field Services" (Bhubaneswar) with 14 employees, 4 zones, today's
   attendance (checked in / late / on break / checked out / on leave / not yet in), ten
   working days of history, road-following routes with location points and zone events,
   breaks, leave requests, two SOPs with acknowledgements and owner notifications.

   Idempotent: re-running deletes everything belonging to this one company (found by its
   e-mail) and builds it again, anchored on the current time — "live" employees get points
   from the last two minutes, so run it right before taking screenshots. Nothing of any
   other company is read or changed. Refuses to run with NODE_ENV=production.

   Local throwaway test logins (not real credentials):
     owner (portal):     demo.owner@example.test            / KalingaDemo@2026
     employees (app):    <first>.<last>@example.test        / FieldDemo@2026
                         e.g. ananya.patnaik@example.test — left without tracking consent and
                         without attendance today, so the app shows its first-run flow.

   The day's shift is placed so "now" falls inside it (start = now − 6½ h, clamped to
   07:00–13:00 IST), so the dashboard shows a working day whenever this is run.
   Routes follow real Bhubaneswar roads (OpenStreetMap geometry, encoded polylines). */
import mongoose, { Types } from "mongoose";
import crypto from "node:crypto";
import { DateTime } from "luxon";
import { env } from "../src/config/env";
import { connectDatabase, disconnectDatabase } from "../src/database/connect";
import {
  Attendance,
  BreakRecord,
  Company,
  CompanySettings,
  Department,
  Designation,
  Employee,
  EmployeeDevice,
  GeofenceEvent,
  LastLocation,
  LeaveRequest,
  LocationRecord,
  Notification,
  OneTimeToken,
  RefreshSession,
  EmailCode,
  Shift,
  Sop,
  SopAck,
  TrackingSession,
  User,
  Zone,
  type AttendanceDoc,
  type EmployeeDoc,
  type SettingsDoc,
} from "../src/models";
import { registerCompany, hashPassword, issueOneTime, consumeOneTime } from "../src/modules/auth/auth.service";
import { registerSchema } from "../src/modules/auth/auth.schemas";
import { recompute, shiftWindow, zoneStamp } from "../src/modules/attendance/attendance.service";
import { loadSettings, invalidateSettings } from "../src/modules/settings/settings.service";
import { circleVerdict, haversine } from "../src/utils/geo";
import { addDays, dateIn, dateRange, fmtTime, instantAt, minutesBetween, weekdayOf } from "../src/utils/time";

const TZ = "Asia/Kolkata";
const COMPANY_EMAIL = "contact@kalinga-field.example.test";
const OWNER_EMAIL = "demo.owner@example.test";
const OWNER_PASSWORD = "KalingaDemo@2026";
const EMPLOYEE_PASSWORD = "FieldDemo@2026";
const APP_VERSION = "1.0.0";

/* ---------------- deterministic randomness ---------------- */
let seedState = 20261215;
function rnd() {
  seedState |= 0;
  seedState = (seedState + 0x6d2b79f5) | 0;
  let t = Math.imul(seedState ^ (seedState >>> 15), 1 | seedState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const between = (a: number, b: number) => a + (b - a) * rnd();
const pick = <T>(xs: T[]) => xs[Math.floor(rnd() * xs.length)];
const MIN = 60_000;
const addMin = (d: Date, m: number) => new Date(d.getTime() + m * MIN);

/* ---------------- places and road geometry ---------------- */
type PlaceKey = "HO" | "PATIA" | "SAHEED" | "HUB" | "JAYDEV" | "VANI" | "ACHARYA" | "CSPUR" | "INFOCITY" | "NAYAPALLI" | "RASULGARH";
/** Road nodes the routes start and end on (OpenStreetMap). */
const PLACES: Record<PlaceKey, [number, number]> = {
  HO: [20.3537, 85.81931],
  PATIA: [20.35934, 85.82801],
  SAHEED: [20.28602, 85.84777],
  HUB: [20.30434, 85.86698],
  JAYDEV: [20.29274, 85.82083],
  VANI: [20.30502, 85.83352],
  ACHARYA: [20.29685, 85.8295],
  CSPUR: [20.34265, 85.82001],
  INFOCITY: [20.34301, 85.8105],
  NAYAPALLI: [20.27855, 85.81423],
  RASULGARH: [20.29977, 85.86277],
};
const ADDRESS: Record<PlaceKey, string> = {
  HO: "KIIT Square, Patia, Bhubaneswar, Odisha 751024",
  PATIA: "Patia Industrial Area, Bhubaneswar, Odisha 751024",
  SAHEED: "Saheed Nagar, Bhubaneswar, Odisha 751007",
  HUB: "Cuttack Road, Palasuni, Bhubaneswar, Odisha 751010",
  JAYDEV: "Jaydev Vihar, Bhubaneswar, Odisha 751013",
  VANI: "Vani Vihar, Bhubaneswar, Odisha 751004",
  ACHARYA: "Acharya Vihar, Bhubaneswar, Odisha 751013",
  CSPUR: "Chandrasekharpur, Bhubaneswar, Odisha 751016",
  INFOCITY: "Infocity, Chandrasekharpur, Bhubaneswar, Odisha 751024",
  NAYAPALLI: "Nayapalli, Bhubaneswar, Odisha 751012",
  RASULGARH: "Rasulgarh, Bhubaneswar, Odisha 751010",
};
/** Shortest road routes between places (Google encoded polylines, 1e-5). Reverse lookups are allowed. */
const ROUTES: Record<string, string> = {
  "HO-SAHEED": "sif{BuqxjOhAei@V}@d@S|`AvU@OhkBhMngBxAjFyApJqFvy@{Pv@iAqDqJ_AwDq@sFYaI^gPdAUzBer@`Aq@p_AoGgBwZ",
  "SAHEED-VANI": "sbyzBqc~jOfBvZq_AnGaAp@{Bdr@eATC\\oIj@ue@}A",
  "VANI-ACHARYA": "ky|zBoj{jOte@|AnIk@C|@t@FJRYrJVbH",
  "ACHARYA-JAYDEV": "if{zBkqzjObAvHxB~HdOjZZrAtAlC",
  "HO-HUB": "sif{BuqxjOx@}b@NgEb@iAXG|`AvU@Or}@jGl@eOr@sGb@qJnAqDxAeMjQc@|Bl@|C@pa@Y~AgRM_GrTWVkPM}GbCoMdBcRvQbGdIaMnCiDgJus@~VeTxL{Kf@y@bAQfJgHzQgG_TmT",
  "HUB-RASULGARH": "cu|zBs{akOw@gAt@w@jBzA|DvF~CfDf@dAxIvIV@n@l@",
  "RASULGARH-SAHEED": "qx{zBiaakOjXnXtC`E?z@fHf@rb@q@`CFM`G~@jHjD|i@",
  "PATIA-CSPUR": "{lg{BahzjOxV`CrpAh[c@rP",
  "CSPUR-INFOCITY": "qdd{BavxjOeArPAjGO?Nl`@",
  "INFOCITY-PATIA": "yfd{BszvjOOch@zB}b@spAi[yVaC",
  "PATIA-NAYAPALLI": "{lg{BahzjOxV`CnqAn[`lBjMleB~ArB_@`DoAhJiF`_AoRd~@tgBp@LxRuPnQ}S",
  "PATIA-SAHEED": "{lg{BahzjOxV`CrpAh[@OhkBhMxdB|A|BKbEqApJqFvy@{Ph@i@L_@qDqJ_AwDq@sFYaI^gPdAUzBer@`Aq@p_AoGgBwZ",
  "SAHEED-ACHARYA": "sbyzBqc~jOfBvZq_AnGaAp@yCr}@GrCVbH",
  "HO-JAYDEV": "sif{BuqxjOhAei@V}@d@Sl|@hTlF`A~iB|Lr{AlAlGTbBOzCaAjLkG`_AoRxIdQZrAtAlC",
  "JAYDEV-NAYAPALLI": "slzzBe{xjOfBhDhAtAfj@lfAp@LxRuPnQ}S",
  "HO-INFOCITY": "sif{BuqxjOiC~kAnfAw@?yQKk@",
  "INFOCITY-CSPUR": "yfd{BszvjOOm`@N?@kGdAsP",
  "HO-PATIA": "sif{BuqxjOjAwj@Om@QUmLuCcVyB",
  "HO-VANI": "sif{BuqxjOhAei@V}@d@S|`AvU@OhkBhMz_Av@lAuj@pGsRbFaU|@]|Hl@x]nA",
  "PATIA-HUB": "{lg{BahzjOxV`CrpAh[@Or}@jGl@eOr@sGb@qJnAqDxAeMjQc@|Bl@|C@pa@Y~AgRM_GrTWVkPM}GbCoMdBcRvQbGdIaMnCiDgJus@~VeTxL{Kf@y@bAQfJgHzQgG_TmT",
};

function decode(s: string): [number, number][] {
  const out: [number, number][] = [];
  let i = 0, lat = 0, lng = 0;
  while (i < s.length) {
    for (const which of [0, 1]) {
      let shift = 0, result = 0, b: number;
      do {
        b = s.charCodeAt(i++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      const d = result & 1 ? ~(result >> 1) : result >> 1;
      if (which === 0) lat += d;
      else lng += d;
    }
    out.push([lat / 1e5, lng / 1e5]);
  }
  return out;
}

interface Leg { pts: [number, number][]; cum: number[]; length: number }
function leg(a: PlaceKey, b: PlaceKey): Leg {
  let pts: [number, number][];
  if (ROUTES[`${a}-${b}`]) pts = decode(ROUTES[`${a}-${b}`]);
  else if (ROUTES[`${b}-${a}`]) pts = decode(ROUTES[`${b}-${a}`]).reverse();
  else throw new Error(`No route ${a}-${b}`);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + haversine(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]));
  return { pts, cum, length: cum[cum.length - 1] };
}
function along(l: Leg, d: number): { lat: number; lng: number; bearing: number } {
  d = Math.max(0, Math.min(l.length, d));
  let i = 1;
  while (i < l.cum.length - 1 && l.cum[i] < d) i++;
  const [a, b] = [l.pts[i - 1], l.pts[i]];
  const seg = l.cum[i] - l.cum[i - 1] || 1;
  const f = (d - l.cum[i - 1]) / seg;
  const y = Math.sin(((b[1] - a[1]) * Math.PI) / 180) * Math.cos((b[0] * Math.PI) / 180);
  const x = Math.cos((a[0] * Math.PI) / 180) * Math.sin((b[0] * Math.PI) / 180) - Math.sin((a[0] * Math.PI) / 180) * Math.cos((b[0] * Math.PI) / 180) * Math.cos(((b[1] - a[1]) * Math.PI) / 180);
  const bearing = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  return { lat: a[0] + (b[0] - a[0]) * f, lng: a[1] + (b[1] - a[1]) * f, bearing };
}
/** Offset a coordinate by metres. */
function offset(lat: number, lng: number, north: number, east: number): [number, number] {
  return [lat + north / 111_320, lng + east / (111_320 * Math.cos((lat * Math.PI) / 180))];
}

/* ---------------- a simulated day of movement ---------------- */
interface Pt { t: Date; lat: number; lng: number; accuracy: number; speed: number; bearing: number | null; battery: number; moving: boolean }
interface Dwell { place: PlaceKey; from: Date; to: Date; lat: number; lng: number }

/**
 * Visit `places` in order between `from` and `to`. Dwell time is spread over the stops; with
 * `endMoving` the last leg is still under way at `to`. Points every ~35 s while moving and
 * ~3½ min while stationary (the app's adaptive intervals), with GPS-like jitter.
 */
function simulate(places: PlaceKey[], from: Date, to: Date, endMoving: boolean, battery0 = between(82, 98)): { points: Pt[]; dwells: Dwell[] } {
  const legs = places.slice(1).map((p, i) => leg(places[i], p));
  const speeds = legs.map(() => between(6.2, 8.8)); // m/s (22–32 km/h city traffic)
  const travel = legs.map((l, i) => (l.length / speeds[i]) * 1000);
  const partial = endMoving ? between(0.45, 0.7) : 1;
  const travelTotal = travel.reduce((s, x, i) => s + (i === travel.length - 1 ? x * partial : x), 0);
  const nDwell = endMoving ? places.length - 1 : places.length;
  const weights = Array.from({ length: nDwell }, (_, i) => (i === 0 ? between(0.5, 0.9) : i === places.length - 1 ? between(1.2, 1.6) : between(0.8, 1.4)));
  const wSum = weights.reduce((a, b) => a + b, 0);
  const avail = Math.max(nDwell * 4 * MIN, to.getTime() - from.getTime() - travelTotal);

  type Seg = { kind: "dwell"; place: PlaceKey; from: number; to: number; lat: number; lng: number } | { kind: "move"; leg: Leg; from: number; to: number; partial: number };
  const segs: Seg[] = [];
  let t = from.getTime();
  for (let i = 0; i < places.length; i++) {
    if (i < nDwell) {
      const len = (avail * weights[i]) / wSum;
      const [la, ln] = offset(PLACES[places[i]][0], PLACES[places[i]][1], between(-35, 35), between(-35, 35));
      segs.push({ kind: "dwell", place: places[i], from: t, to: t + len, lat: la, lng: ln });
      t += len;
    }
    if (i < legs.length) {
      const last = i === legs.length - 1;
      const dur = travel[i] * (last ? partial : 1);
      segs.push({ kind: "move", leg: legs[i], from: t, to: t + dur, partial: last ? partial : 1 });
      t += dur;
    }
  }
  const end = to.getTime();
  const points: Pt[] = [];
  let tt = from.getTime();
  let battery = battery0;
  let lastT = tt;
  for (;;) {
    const seg = segs.find((s) => tt >= s.from && tt < s.to) ?? segs[segs.length - 1];
    battery = Math.max(9, battery - ((tt - lastT) / 3_600_000) * between(4.5, 6.5));
    lastT = tt;
    if (seg.kind === "move") {
      const f = (tt - seg.from) / Math.max(1, seg.to - seg.from);
      const p = along(seg.leg, seg.leg.length * seg.partial * Math.min(1, f));
      const [la, ln] = offset(p.lat, p.lng, between(-5, 5), between(-5, 5));
      points.push({ t: new Date(tt), lat: la, lng: ln, accuracy: Math.round(between(4, 14)), speed: +between(4.5, 11).toFixed(1), bearing: Math.round(p.bearing), battery: Math.round(battery), moving: true });
    } else {
      const [la, ln] = offset(seg.lat, seg.lng, between(-7, 7), between(-7, 7));
      points.push({ t: new Date(tt), lat: la, lng: ln, accuracy: Math.round(rnd() < 0.08 ? between(30, 48) : between(7, 22)), speed: +between(0, 0.6).toFixed(1), bearing: null, battery: Math.round(battery), moving: false });
    }
    if (tt >= end) break;
    const moving = seg.kind === "move";
    tt = Math.min(end, tt + (moving ? between(28, 42) : between(170, 235)) * 1000);
  }
  const dwells: Dwell[] = segs.filter((s): s is Extract<Seg, { kind: "dwell" }> => s.kind === "dwell").map((s) => ({ place: s.place, from: new Date(s.from), to: new Date(Math.min(s.to, end)), lat: s.lat, lng: s.lng }));
  return { points, dwells };
}

/** A lunch break inside the longest stop overlapping the middle of the day. */
function lunchIn(dwells: Dwell[], dayStart: Date, minutes: number): { start: Date; end: Date; lat: number; lng: number } | null {
  const lo = addMin(dayStart, 150).getTime();
  const hi = addMin(dayStart, 330).getTime();
  let best: Dwell | null = null;
  let bestLen = 0;
  for (const d of dwells) {
    const a = Math.max(d.from.getTime(), lo);
    const b = Math.min(d.to.getTime(), hi);
    if (b - a > bestLen) { bestLen = b - a; best = d; }
  }
  if (!best || bestLen < 20 * MIN) return null;
  const a = Math.max(best.from.getTime(), lo) + 4 * MIN;
  const len = Math.min(minutes, Math.floor((bestLen - 8 * MIN) / MIN)) * MIN;
  return { start: new Date(a), end: new Date(a + len), lat: best.lat, lng: best.lng };
}

/* ---------------- people ---------------- */
type Dept = "Field Sales" | "Service Technicians" | "Delivery" | "Collections";
interface Person { code: string; name: string; dept: Dept; desig: string; phone: string; joined: string; zones: PlaceKey[]; device: [string, string, string] }
const PEOPLE: Person[] = [
  { code: "KFS001", name: "Subhashree Mohanty", dept: "Field Sales", desig: "Senior Sales Executive", phone: "+919000001001", joined: "2023-04-10", zones: ["HO", "SAHEED"], device: ["samsung", "Galaxy M34", "14"] },
  { code: "KFS002", name: "Priyanka Sahoo", dept: "Field Sales", desig: "Sales Executive", phone: "+919000001002", joined: "2024-01-08", zones: ["HO", "SAHEED"], device: ["Xiaomi", "Redmi Note 13", "14"] },
  { code: "KFS003", name: "Ananya Patnaik", dept: "Field Sales", desig: "Sales Executive", phone: "+919000001003", joined: "2025-06-02", zones: ["HO", "SAHEED"], device: ["motorola", "moto g85 5G", "15"] },
  { code: "KFS004", name: "Sourav Mishra", dept: "Field Sales", desig: "Area Sales Manager", phone: "+919000001004", joined: "2022-09-19", zones: ["HO", "SAHEED"], device: ["OnePlus", "Nord CE4", "15"] },
  { code: "KFS005", name: "Ranjit Behera", dept: "Service Technicians", desig: "Senior Service Technician", phone: "+919000001005", joined: "2022-11-14", zones: ["HO", "HUB", "SAHEED"], device: ["vivo", "T3 5G", "14"] },
  { code: "KFS006", name: "Smruti Ranjan Das", dept: "Service Technicians", desig: "Service Technician", phone: "+919000001006", joined: "2023-08-21", zones: ["HO", "HUB", "SAHEED"], device: ["realme", "Narzo 70 Pro", "14"] },
  { code: "KFS007", name: "Bikash Swain", dept: "Service Technicians", desig: "Service Technician", phone: "+919000001007", joined: "2024-03-04", zones: ["HO", "HUB", "SAHEED"], device: ["samsung", "Galaxy A15", "14"] },
  { code: "KFS008", name: "Abinash Nayak", dept: "Delivery", desig: "Delivery Associate", phone: "+919000001008", joined: "2024-07-15", zones: ["PATIA"], device: ["Xiaomi", "Redmi 13C", "14"] },
  { code: "KFS009", name: "Debasish Pradhan", dept: "Delivery", desig: "Delivery Associate", phone: "+919000001009", joined: "2024-10-01", zones: ["PATIA"], device: ["POCO", "M6 Pro", "14"] },
  { code: "KFS010", name: "Jyotirmayee Jena", dept: "Delivery", desig: "Delivery Coordinator", phone: "+919000001010", joined: "2023-02-13", zones: ["PATIA"], device: ["samsung", "Galaxy F15", "14"] },
  { code: "KFS011", name: "Manoj Kumar Sethi", dept: "Delivery", desig: "Delivery Associate", phone: "+919000001011", joined: "2025-01-20", zones: ["PATIA"], device: ["itel", "P55 5G", "14"] },
  { code: "KFS012", name: "Lipsa Rout", dept: "Collections", desig: "Collections Officer", phone: "+919000001012", joined: "2023-05-29", zones: ["HO"], device: ["OPPO", "A79 5G", "14"] },
  { code: "KFS013", name: "Satyajit Panda", dept: "Collections", desig: "Collections Officer", phone: "+919000001013", joined: "2024-05-06", zones: ["HO"], device: ["vivo", "Y28", "14"] },
  { code: "KFS014", name: "Rashmi Rekha Behera", dept: "Collections", desig: "Collections Executive", phone: "+919000001014", joined: "2025-03-17", zones: ["HO", "PATIA"], device: ["realme", "C65", "14"] },
];
const emailOf = (name: string) => {
  const parts = name.toLowerCase().split(" ");
  return `${parts[0]}.${parts[parts.length - 1]}@example.test`;
};
const PHONE_EMPLOYEE = "KFS003"; // signs in on the real phone: no consent, nothing today

/** Itineraries used for past days, by department. */
const POOLS: Record<Dept, PlaceKey[][]> = {
  "Field Sales": [["HO", "SAHEED", "VANI", "ACHARYA", "JAYDEV", "HO"], ["HO", "JAYDEV", "NAYAPALLI", "JAYDEV", "HO"], ["HO", "VANI", "SAHEED", "HO"]],
  "Service Technicians": [["HO", "HUB", "RASULGARH", "SAHEED", "HO"], ["HO", "INFOCITY", "CSPUR", "PATIA", "HO"], ["HO", "PATIA", "HUB", "HO"]],
  Delivery: [["PATIA", "CSPUR", "INFOCITY", "PATIA", "NAYAPALLI", "JAYDEV", "HO", "PATIA"], ["PATIA", "SAHEED", "ACHARYA", "JAYDEV", "HO", "PATIA"], ["PATIA", "HUB", "PATIA"]],
  Collections: [["HO"], ["HO", "PATIA", "HO"], ["HO", "VANI", "HO"]],
};

/* ---------------- main ---------------- */
async function wipe(companyId: Types.ObjectId) {
  const userIds = (await User.find({ companyId }, { _id: 1 }).lean()).map((u) => u._id);
  await RefreshSession.deleteMany({ userId: { $in: userIds } });
  await OneTimeToken.deleteMany({ userId: { $in: userIds } });
  await EmailCode.deleteMany({ userId: { $in: userIds } });
  for (const m of Object.values(mongoose.models)) {
    if (m.modelName === "Company") continue;
    if (m.schema.path("companyId")) await m.deleteMany({ companyId });
  }
  await Company.deleteOne({ _id: companyId });
}

async function main() {
  if (env.NODE_ENV === "production") throw new Error("seed-demo refuses to run with NODE_ENV=production");
  await connectDatabase(env.MONGODB_URI);

  // Refuse to take over fake phone numbers / e-mails that another company already uses.
  const existing = await Company.findOne({ email: COMPANY_EMAIL }, { _id: 1 }).lean();
  const logins = [OWNER_EMAIL, ...PEOPLE.map((p) => emailOf(p.name))];
  const phones = ["+919000000100", ...PEOPLE.map((p) => p.phone)];
  const clash = await User.findOne({ $or: [{ email: { $in: logins } }, { phone: { $in: phones } }], ...(existing ? { companyId: { $ne: existing._id } } : {}) }, { email: 1, companyId: 1 }).lean();
  if (clash) throw new Error(`A login of another company already uses a demo e-mail/phone (${clash.email ?? "phone"}). Nothing changed.`);
  if (existing) {
    await wipe(existing._id);
    console.log("✓ previous demo company removed");
  }

  /* ---- company, exactly as registration makes it ---- */
  const now = new Date();
  const today = dateIn(TZ, now);
  const nowMin = DateTime.fromJSDate(now, { zone: TZ }).hour * 60 + DateTime.fromJSDate(now, { zone: TZ }).minute;
  const startMin = Math.min(13 * 60, Math.max(7 * 60, Math.floor((nowMin - 390) / 30) * 30));
  const hhmm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  const input = registerSchema.parse({
    companyName: "Kalinga Field Services",
    companyEmail: COMPANY_EMAIL,
    companyPhone: "+919000000101",
    ownerName: "Ashutosh Mohapatra",
    ownerEmail: OWNER_EMAIL,
    ownerPhone: "+919000000100",
    password: OWNER_PASSWORD,
    confirmPassword: OWNER_PASSWORD,
    address: "Plot 112, KIIT Road, Patia",
    city: "Bhubaneswar",
    state: "Odisha",
    pin: "751024",
    industry: "Field services",
    timezone: TZ,
    shiftStart: hhmm(startMin),
    shiftEnd: hhmm(startMin + 9 * 60),
  });
  const { companyId, userId: ownerId } = await registerCompany(input);
  const verifiedAt = addMin(now, -60 * 24 * 12);
  await User.updateOne({ _id: ownerId }, { $set: { emailVerifiedAt: verifiedAt, lastLoginAt: addMin(now, -95) } });
  await Company.updateOne({ _id: companyId }, { $set: { emailVerifiedAt: verifiedAt } });
  await Company.collection.updateOne({ _id: companyId }, { $set: { createdAt: addMin(now, -60 * 24 * 14) } });
  // Breaks are opt-in; the demo uses them.
  await CompanySettings.updateOne({ companyId }, { $set: { "features.breaks": true } });
  invalidateSettings(companyId);
  const { settings } = await loadSettings(companyId);
  const shift = (await Shift.findOne({ companyId, isDefault: true }))!;
  const company = (await Company.findById(companyId).lean())!;
  console.log(`✓ company ${company.code} — shift ${shift.start}–${shift.end}`);

  /* ---- departments, designations, zones ---- */
  const depts = new Map<Dept, Types.ObjectId>();
  for (const d of ["Field Sales", "Service Technicians", "Delivery", "Collections"] as Dept[]) depts.set(d, (await Department.create({ companyId, name: d }))._id);
  const desigs = new Map<string, Types.ObjectId>();
  for (const d of [...new Set(PEOPLE.map((p) => p.desig))]) desigs.set(d, (await Designation.create({ companyId, name: d }))._id);

  const zoneDefs: { key: PlaceKey; name: string; type: string; center: [number, number]; radius: number; address: string }[] = [
    { key: "HO", name: "Head Office – KIIT Square", type: "office", center: [20.353, 85.819], radius: 200, address: "Plot 112, KIIT Road, Patia, Bhubaneswar 751024" },
    { key: "PATIA", name: "Patia Warehouse", type: "branch", center: [20.3596, 85.8274], radius: 180, address: "Patia Industrial Area, Bhubaneswar 751024" },
    { key: "SAHEED", name: "Saheed Nagar Client Site", type: "customer_location", center: [20.2862, 85.8475], radius: 150, address: "Saheed Nagar, Bhubaneswar 751007" },
    { key: "HUB", name: "Cuttack Road Service Hub", type: "branch", center: [20.3046, 85.8672], radius: 180, address: "Cuttack Road, Palasuni, Bhubaneswar 751010" },
  ];
  const zoneId = new Map<PlaceKey, Types.ObjectId>();
  for (const z of zoneDefs) {
    const doc = await Zone.create({ companyId, name: z.name, type: z.type, center: { lat: z.center[0], lng: z.center[1] }, radius: z.radius, address: z.address });
    zoneId.set(z.key, doc._id);
  }
  const zones = await Zone.find({ companyId }).lean();

  /* ---- employees: created invited, then activated with a password (the invitation flow) ---- */
  const emps = new Map<string, EmployeeDoc>();
  const userOf = new Map<string, Types.ObjectId>();
  const deviceOf = new Map<string, string>();
  const empPassword = await hashPassword(EMPLOYEE_PASSWORD);
  for (const p of PEOPLE) {
    const emp = await Employee.create({
      companyId, code: p.code, name: p.name, email: emailOf(p.name), phone: p.phone,
      // Stock portraits served by the owner portal (apps/owner-portal/public/demo-staff, see CREDITS.txt).
      photoUrl: `/demo-staff/${p.code.toLowerCase()}.jpg`,
      departmentId: depts.get(p.dept), designationId: desigs.get(p.desig), joiningDate: new Date(`${p.joined}T00:00:00+05:30`),
      // The phone employee gets no assigned zones: ChefoTrack Field 1.0.0 cannot parse a sign-in response whose
      // employee.zoneIds or shiftId are plain ids (it expects populated objects or null; the company default shift applies) — see the screenshot report.
      zoneIds: p.code === PHONE_EMPLOYEE ? [] : p.zones.map((k) => zoneId.get(k)), shiftId: p.code === PHONE_EMPLOYEE ? null : shift._id, status: "invited",
    });
    const user = await User.create({ companyId, role: "employee", name: p.name, email: emailOf(p.name), phone: p.phone, status: "invited", employeeId: emp._id });
    emp.userId = user._id;
    await emp.save();
    // Same effect as POST /employees/activate with the invitation token.
    const token = await issueOneTime("invite", user._id, companyId, 72);
    await consumeOneTime("invite", token);
    await User.updateOne({ _id: user._id }, { $set: { passwordHash: empPassword, status: "active", passwordChangedAt: addMin(now, -60 * 24 * 12), emailVerifiedAt: addMin(now, -60 * 24 * 12) } });
    emp.status = "active";
    if (p.code !== PHONE_EMPLOYEE) {
      emp.trackingConsentAt = addMin(now, -60 * 24 * 12);
      const deviceId = crypto.createHash("sha1").update(p.code).digest("hex").slice(0, 16);
      deviceOf.set(p.code, deviceId);
      await EmployeeDevice.create({
        companyId, employeeId: emp._id, userId: user._id, deviceId, manufacturer: p.device[0], model: p.device[1], osVersion: p.device[2],
        appVersion: APP_VERSION, lastSeenAt: addMin(now, -between(1, 30)),
      });
      await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: addMin(now, -60 * 24 * between(1, 9)) } });
    }
    await emp.save();
    emps.set(p.code, emp);
    userOf.set(p.code, user._id);
  }
  console.log(`✓ ${PEOPLE.length} employees`);

  /* ---- helpers that write one worked day ---- */
  const pointsBatch: Record<string, unknown>[] = [];
  const geoBatch: Record<string, unknown>[] = [];
  const ownerNotes: { at: Date; type: string; title: string; body: string; data: Record<string, unknown>; read: boolean }[] = [];
  const lastLocs = new Map<string, { p: Pt; sessionId: Types.ObjectId; states: Record<string, { inside: boolean; since: Date }>; receivedAt: Date }>();
  const zoneName = (id: Types.ObjectId | null | undefined) => zones.find((z) => String(z._id) === String(id))?.name ?? null;

  /** Server-style geofencing over a session's points (same rules as tracking.service). */
  function geofence(emp: EmployeeDoc, pts: Pt[], states: Map<string, { inside: boolean; since: Date }>) {
    const assigned = zones.filter((z) => emp.zoneIds.some((x) => String(x) === String(z._id)));
    const events: { at: Date; type: "enter" | "exit"; zone: (typeof zones)[number]; p: Pt; distance: number; duration: number | null }[] = [];
    for (const p of pts) {
      for (const z of assigned) {
        const v = circleVerdict({ lat: p.lat, lng: p.lng, accuracy: p.accuracy }, { lat: z.center!.lat, lng: z.center!.lng, radius: z.radius });
        if (v.verdict === "uncertain") continue;
        const key = String(z._id);
        const prev = states.get(key);
        const inside = v.verdict === "inside";
        if (!prev) {
          states.set(key, { inside, since: p.t });
          if (inside) events.push({ at: p.t, type: "enter", zone: z, p, distance: v.distance, duration: null });
          continue;
        }
        if (prev.inside === inside) continue;
        states.set(key, { inside, since: p.t });
        events.push({ at: p.t, type: inside ? "enter" : "exit", zone: z, p, distance: v.distance, duration: inside ? null : minutesBetween(prev.since, p.t) });
      }
    }
    for (const ev of events) {
      geoBatch.push({
        _id: new Types.ObjectId(), companyId, employeeId: emp._id, zoneId: ev.zone._id, type: ev.type, at: ev.at, source: "server",
        lat: ev.p.lat, lng: ev.p.lng, accuracy: ev.p.accuracy, distance: Math.round(ev.distance), durationMinutes: ev.duration,
        deviceReported: rnd() < 0.7, createdAt: addMin(ev.at, 0.1), updatedAt: addMin(ev.at, 0.1),
      });
    }
    return events;
  }

  interface DayPlan {
    code: string;
    date: string;
    checkIn: Date;
    places: PlaceKey[];
    /** End of movement: check-out time for closed days, or the last point for open ones. */
    until: Date;
    endMoving?: boolean;
    checkOut?: Date | null;
    lunch?: number; // minutes
    tea?: number;
    openBreak?: { type: string; start: Date };
    resume?: { checkedOutAt: Date; at: Date; reason: string; note: string };
    delayedTail?: boolean;
  }

  async function writeDay(d: DayPlan) {
    const emp = emps.get(d.code)!;
    const deviceId = deviceOf.get(d.code) ?? null;
    const win = shiftWindow(TZ, d.date, shift);
    const sim = simulate(d.places, d.checkIn, d.until, !!d.endMoving);
    const first = sim.points[0];
    const inFix = { lat: first.lat, lng: first.lng, accuracy: first.accuracy, address: ADDRESS[d.places[0]] };
    const stamp = await zoneStamp(emp, inFix);
    const att = new Attendance({ companyId, employeeId: emp._id, date: d.date }) as AttendanceDoc;
    att.shift = { shiftId: shift._id, name: shift.name, start: shift.start, end: shift.end, graceMinutes: shift.graceMinutes, startAt: win.startAt, endAt: win.endAt } as never;
    att.checkIn = {
      at: d.checkIn, deviceAt: addMin(d.checkIn, -between(0.02, 0.1)), lat: inFix.lat, lng: inFix.lng, accuracy: inFix.accuracy, address: inFix.address,
      zoneId: stamp.zoneId, zoneName: stamp.zoneName, insideZone: stamp.insideZone, source: "app",
    } as never;
    const flags: string[] = [];
    if (stamp.zoneId && stamp.insideZone === false) flags.push("outside_zone");
    att.flags = flags;

    // Breaks
    const breaks: Record<string, unknown>[] = [];
    if (d.lunch) {
      const l = lunchIn(sim.dwells, win.startAt, d.lunch);
      if (l && l.end.getTime() < d.until.getTime()) breaks.push({ type: "lunch", startAt: l.start, endAt: l.end, minutes: minutesBetween(l.start, l.end), startLat: l.lat, startLng: l.lng, endLat: l.lat, endLng: l.lng });
    }
    if (d.tea) {
      const lo = addMin(win.startAt, 330).getTime();
      const x = sim.dwells.find((w) => w.to.getTime() - Math.max(w.from.getTime(), lo) > (d.tea! + 10) * MIN);
      if (x) {
        const s = new Date(Math.max(x.from.getTime(), lo) + 5 * MIN);
        const e = addMin(s, d.tea);
        if (e.getTime() < d.until.getTime()) breaks.push({ type: "tea", startAt: s, endAt: e, minutes: d.tea, startLat: x.lat, startLng: x.lng, endLat: x.lat, endLng: x.lng });
      }
    }
    if (d.openBreak) {
      const p = sim.points[sim.points.length - 1];
      breaks.push({ type: d.openBreak.type, startAt: d.openBreak.start, endAt: null, minutes: 0, startLat: p.lat, startLng: p.lng });
    }
    if (breaks.length) await BreakRecord.insertMany(breaks.map((b) => ({ ...b, companyId, employeeId: emp._id, attendanceId: att._id })));

    // Sessions (two when the employee checked in again)
    const sessions: { id: Types.ObjectId; from: Date; to: Date | null }[] = [];
    if (d.resume) {
      sessions.push({ id: new Types.ObjectId(), from: d.checkIn, to: d.resume.checkedOutAt });
      sessions.push({ id: new Types.ObjectId(), from: d.resume.at, to: d.checkOut ?? null });
      att.resumes = [{ checkedOutAt: d.resume.checkedOutAt, at: d.resume.at, reason: d.resume.reason, note: d.resume.note, lat: first.lat, lng: first.lng, accuracy: 12 }] as never;
    } else sessions.push({ id: new Types.ObjectId(), from: d.checkIn, to: d.checkOut ?? null });
    const pts = sim.points.filter((p) => !d.resume || p.t <= d.resume.checkedOutAt || p.t >= d.resume.at);

    if (d.checkOut) {
      const p = pts[pts.length - 1];
      const placeKey = sim.dwells.length ? sim.dwells[sim.dwells.length - 1].place : d.places[d.places.length - 1];
      const outFix = { lat: p.lat, lng: p.lng, accuracy: p.accuracy, address: ADDRESS[placeKey] };
      const os = await zoneStamp(emp, outFix);
      att.checkOut = {
        at: d.checkOut, deviceAt: addMin(d.checkOut, -0.05), lat: outFix.lat, lng: outFix.lng, accuracy: outFix.accuracy, address: outFix.address,
        zoneId: os.zoneId, zoneName: os.zoneName, insideZone: os.insideZone, source: "app",
      } as never;
    }
    await recompute(att, settings as SettingsDoc);
    att.state = d.checkOut ? "closed" : d.openBreak ? "on_break" : "open";
    att.trackingSessionId = sessions[sessions.length - 1].id;
    await att.save();

    // Location records
    const sessionOf = (t: Date) => sessions.find((s) => t.getTime() >= s.from.getTime() - 1000 && (!s.to || t.getTime() <= s.to.getTime() + 1000)) ?? sessions[sessions.length - 1];
    const counts = new Map<string, number>();
    const tailFrom = d.delayedTail ? pts.length - 7 : Infinity;
    pts.forEach((p, i) => {
      const s = sessionOf(p.t);
      counts.set(String(s.id), (counts.get(String(s.id)) ?? 0) + 1);
      const delayed = i >= tailFrom;
      pointsBatch.push({
        companyId, employeeId: emp._id, sessionId: s.id, attendanceId: att._id, clientId: crypto.randomUUID(),
        loc: { type: "Point", coordinates: [+p.lng.toFixed(6), +p.lat.toFixed(6)] }, accuracy: p.accuracy, speed: p.speed, bearing: p.bearing,
        altitude: Math.round(between(38, 52)), battery: p.battery, network: rnd() < 0.85 ? "4g" : "wifi", provider: "fused", isMock: false,
        trackingState: p.moving ? "moving" : "stationary", deviceTime: p.t, receivedAt: delayed ? addMin(p.t, 0.08) : addMin(p.t, between(0.03, 0.15)), delayed: false,
      });
    });

    // Zone events: the check-in stamp first (source check_in), then the server's evaluation.
    const states = new Map<string, { inside: boolean; since: Date }>();
    if (stamp.zoneId && stamp.insideZone) {
      geoBatch.push({
        _id: new Types.ObjectId(), companyId, employeeId: emp._id, zoneId: stamp.zoneId, type: "enter", at: d.checkIn, source: "check_in",
        lat: first.lat, lng: first.lng, accuracy: first.accuracy, distance: stamp.distance, durationMinutes: null, deviceReported: false, createdAt: d.checkIn, updatedAt: d.checkIn,
      });
      states.set(String(stamp.zoneId), { inside: true, since: d.checkIn });
    }
    const evs = geofence(emp, pts.slice(1), states);

    for (const s of sessions) {
      const sp = pts.filter((p) => sessionOf(p.t).id === s.id);
      const last = sp[sp.length - 1];
      const open = !s.to;
      await TrackingSession.create({
        _id: s.id, companyId, employeeId: emp._id, attendanceId: att._id, deviceId, state: open ? "active" : "stopped",
        serviceConfirmedAt: addMin(s.from, 0.2), startedAt: s.from, stoppedAt: s.to, lastHeartbeatAt: open ? (d.delayedTail ? addMin(last.t, 0.5) : addMin(now, -between(0.2, 1.6))) : s.to,
        lastLocationAt: last?.t ?? null, pointCount: counts.get(String(s.id)) ?? 0,
        diagnostics: {
          locationPermission: "precise", backgroundPermission: true, gpsEnabled: true, batteryOptimized: false, serviceRunning: true, notificationPermission: true,
          battery: last?.battery ?? 80, network: d.delayedTail && open ? "none" : "4g", appVersion: APP_VERSION, pendingUploads: d.delayedTail && open ? 4 : 0, at: open ? addMin(now, -1) : s.to,
        },
      });
    }
    const last = pts[pts.length - 1];
    const prev = lastLocs.get(d.code);
    if (!prev || prev.p.t < last.t) {
      const st: Record<string, { inside: boolean; since: Date }> = {};
      for (const [k, v] of states) st[k] = v;
      lastLocs.set(d.code, { p: last, sessionId: sessions[sessions.length - 1].id, states: st, receivedAt: addMin(last.t, 0.06) });
    }
    return { att, evs, stamp, sim };
  }

  /* ---- history: the last ten working days ---- */
  const days: string[] = [];
  for (let d = addDays(today, -1); days.length < 10; d = addDays(d, -1)) if ((shift.workingDays ?? []).includes(weekdayOf(d))) days.unshift(d);
  let histCount = 0;
  for (const date of days) {
    const win = shiftWindow(TZ, date, shift);
    for (const p of PEOPLE) {
      if (p.code === PHONE_EMPLOYEE && date === days[days.length - 1]) continue; // phone user: yesterday off, keeps the app's history short
      const roll = rnd();
      if (roll < 0.035) continue; // absent (no record → the register shows Absent)
      const late = roll > 0.9;
      const halfDay = roll > 0.035 && roll < 0.07;
      const checkIn = addMin(win.startAt, late ? between(14, 48) : between(-22, 8));
      const checkOut = halfDay ? addMin(win.startAt, between(250, 300)) : addMin(win.endAt, between(-4, 35));
      const places = pick(POOLS[p.dept]);
      await writeDay({ code: p.code, date, checkIn, places, until: checkOut, checkOut, lunch: Math.round(between(28, 48)), tea: rnd() < 0.4 ? Math.round(between(10, 16)) : undefined });
      histCount++;
    }
  }
  console.log(`✓ ${histCount} past attendance days over ${days[0]} … ${days[days.length - 1]}`);

  /* ---- today ---- */
  const win = shiftWindow(TZ, today, shift);
  const S = win.startAt;
  const ciAt = (m: number) => new Date(Math.min(addMin(S, m).getTime(), addMin(now, -25).getTime()));
  const live = () => addMin(now, -between(0.3, 1.4));
  const todayPlans: (DayPlan & { late?: boolean })[] = [
    { code: "KFS001", date: today, checkIn: ciAt(-12), places: ["HO", "SAHEED", "VANI", "ACHARYA", "JAYDEV"], until: live(), endMoving: true, lunch: 34 },
    { code: "KFS002", date: today, checkIn: ciAt(27), places: ["HO", "JAYDEV", "NAYAPALLI"], until: live(), lunch: 30 },
    { code: "KFS004", date: today, checkIn: ciAt(-6), places: ["HO"], until: live(), lunch: 40, tea: 12 },
    { code: "KFS005", date: today, checkIn: ciAt(-18), places: ["HO", "HUB", "RASULGARH", "SAHEED"], until: live(), lunch: 38 },
    { code: "KFS006", date: today, checkIn: ciAt(2), places: ["HO", "INFOCITY", "CSPUR"], until: live(), lunch: 30, openBreak: { type: "tea", start: addMin(now, -11) } },
    { code: "KFS007", date: today, checkIn: ciAt(42), places: ["HUB"], until: live(), lunch: 35 },
    { code: "KFS008", date: today, checkIn: ciAt(-25), places: ["PATIA", "CSPUR", "INFOCITY", "PATIA", "NAYAPALLI"], until: live(), endMoving: true, lunch: 32 },
    { code: "KFS009", date: today, checkIn: ciAt(-9), places: ["PATIA", "SAHEED", "ACHARYA"], until: addMin(now, -7.4), endMoving: true, lunch: 30, delayedTail: true },
    { code: "KFS013", date: today, checkIn: ciAt(18), places: ["HO"], until: live(), lunch: 30, resume: { checkedOutAt: addMin(S, 172), at: addMin(S, 179), reason: "checked_out_by_mistake", note: "Pressed Check out instead of Break" } },
    { code: "KFS014", date: today, checkIn: ciAt(-4), places: ["PATIA"], until: addMin(now, -7.8), lunch: 36 },
    { code: "KFS012", date: today, checkIn: ciAt(-58), places: ["HO", "PATIA", "HO"], until: addMin(now, -38), checkOut: addMin(now, -38), lunch: 32 },
  ];
  const todayRes = new Map<string, Awaited<ReturnType<typeof writeDay>>>();
  for (const d of todayPlans) todayRes.set(d.code, await writeDay(d));

  /* ---- last positions (what the live map reads) ---- */
  for (const [code, l] of lastLocs) {
    const emp = emps.get(code)!;
    await LastLocation.create({
      companyId, employeeId: emp._id, sessionId: l.sessionId, lat: +l.p.lat.toFixed(6), lng: +l.p.lng.toFixed(6), accuracy: l.p.accuracy, speed: l.p.speed,
      battery: l.p.battery, network: "4g", isMock: false, deviceTime: l.p.t, receivedAt: l.receivedAt, address: null, zoneStates: l.states,
    });
  }
  for (let i = 0; i < pointsBatch.length; i += 5000) await LocationRecord.insertMany(pointsBatch.slice(i, i + 5000), { lean: true, ordered: false });
  for (let i = 0; i < geoBatch.length; i += 5000) await GeofenceEvent.collection.insertMany(geoBatch.slice(i, i + 5000));
  console.log(`✓ ${pointsBatch.length} location points, ${geoBatch.length} zone events`);

  /* ---- leave: approved (today + tomorrow), pending, rejected ---- */
  const leaveDays = (from: string, to: string) => dateRange(from, to).filter((x) => (shift.workingDays ?? []).includes(weekdayOf(x))).length;
  const nextWd = (d: string, n: number) => { let x = d; let k = 0; while (k < n) { x = addDays(x, 1); if ((shift.workingDays ?? []).includes(weekdayOf(x))) k++; } return x; };
  const jj = emps.get("KFS010")!;
  const apFrom = today;
  const apTo = nextWd(today, 1);
  const approved = await LeaveRequest.create({
    companyId, employeeId: jj._id, type: "casual", from: apFrom, to: apTo, days: leaveDays(apFrom, apTo), reason: "My sister's wedding in Cuttack.",
    status: "approved", reviewedBy: ownerId, reviewedAt: addMin(now, -60 * 24 * 3 - 200), reviewNote: "Approved. Best wishes to the family!",
  });
  for (const date of dateRange(apFrom, apTo)) {
    await Attendance.updateOne(
      { companyId, employeeId: jj._id, date, "checkIn.at": { $in: [null] } },
      { $set: { status: "on_leave", state: "closed", note: "casual leave" }, $setOnInsert: { companyId, employeeId: jj._id, date } },
      { upsert: true },
    );
  }
  const pdFrom = nextWd(today, 4);
  const pdTo = nextWd(pdFrom, 1);
  const pending = await LeaveRequest.create({
    companyId, employeeId: emps.get("KFS011")!._id, type: "casual", from: pdFrom, to: pdTo, days: leaveDays(pdFrom, pdTo),
    reason: "Family function at my village in Kendrapara.", status: "pending",
  });
  const rjFrom = nextWd(today, 7);
  const rjTo = nextWd(rjFrom, 2);
  const rejected = await LeaveRequest.create({
    companyId, employeeId: emps.get("KFS004")!._id, type: "paid", from: rjFrom, to: rjTo, days: leaveDays(rjFrom, rjTo),
    reason: "Year-end trip to Puri with family.", status: "rejected", reviewedBy: ownerId, reviewedAt: addMin(now, -60 * 5),
    reviewNote: "Year-end collections and client reviews are planned that week. Please apply for the first week of January instead.",
  });
  await LeaveRequest.collection.updateOne({ _id: approved._id }, { $set: { createdAt: addMin(now, -60 * 24 * 5), updatedAt: addMin(now, -60 * 24 * 3 - 200) } });
  await LeaveRequest.collection.updateOne({ _id: pending._id }, { $set: { createdAt: addMin(now, -150), updatedAt: addMin(now, -150) } });
  await LeaveRequest.collection.updateOne({ _id: rejected._id }, { $set: { createdAt: addMin(now, -60 * 24 * 2), updatedAt: addMin(now, -60 * 5) } });
  for (const [l, who, when] of [[approved, "KFS010", -60 * 24 * 3 - 200], [rejected, "KFS004", -60 * 5]] as const) {
    await Notification.collection.insertOne({
      companyId, userId: userOf.get(who), type: "leave_decided", title: `Leave ${l.status}`,
      body: `Your ${l.type} leave from ${l.from} to ${l.to} was ${l.status}.${l.reviewNote ? ` Note: ${l.reviewNote}` : ""}`,
      data: { leaveId: String(l._id) }, readAt: addMin(now, when + 30), createdAt: addMin(now, when), updatedAt: addMin(now, when),
    });
  }
  console.log("✓ leave requests (approved / pending / rejected)");

  /* ---- SOPs ---- */
  const sop1 = await Sop.create({
    companyId, title: "Customer visit checklist", category: "Field work", status: "published", requireAck: true, version: 1,
    publishedAt: addMin(now, -60 * 24 * 9), createdBy: ownerId, updatedBy: ownerId, audience: { all: true, departmentIds: [] },
    body: [
      "Follow these steps on every customer visit.",
      "",
      "Before you leave",
      "1. Check today's visit list and call the customer to confirm the time.",
      "2. Carry the product catalogue, order forms and your ID card.",
      "",
      "At the site",
      "3. Check in from the app only when you reach the customer — ChefoTrack records the location.",
      "4. Greet the customer, introduce yourself and Kalinga Field Services.",
      "5. Note the requirement, quantities and expected delivery date in the order form.",
      "6. Take a photo of the signed order form.",
      "",
      "Before you leave the site",
      "7. Confirm the next follow-up date with the customer.",
      "8. Update the visit status in the sales sheet the same day.",
    ].join("\n"),
  });
  const sop2 = await Sop.create({
    companyId, title: "Cash collection at delivery", category: "Finance", status: "published", requireAck: true, version: 1,
    publishedAt: addMin(now, -60 * 24 * 4), createdBy: ownerId, updatedBy: ownerId,
    audience: { all: false, departmentIds: [depts.get("Delivery"), depts.get("Collections"), depts.get("Field Sales")] },
    body: [
      "Cash and cheque payments collected from customers must be handled as below.",
      "",
      "1. Collect payment only against an invoice number. Never accept part payments without approval.",
      "2. Count the cash in front of the customer and give a signed receipt from the receipt book.",
      "3. For cheques, check the date, amount in words and signature before accepting.",
      "4. UPI payments go only to the company QR code — never to a personal number.",
      "5. Deposit the day's collection at the Head Office cash counter before 6:30 PM.",
      "6. Report any shortage or dispute to the Collections team immediately.",
    ].join("\n"),
  });
  const ack = async (sop: typeof sop1, codes: string[]) => {
    for (const c of codes) await SopAck.create({ companyId, sopId: sop._id, employeeId: emps.get(c)!._id, version: 1, at: addMin(now, -60 * between(4, 24 * 3)) });
  };
  await ack(sop1, ["KFS001", "KFS002", "KFS003", "KFS004", "KFS005", "KFS006", "KFS008", "KFS010", "KFS012", "KFS013"]);
  await ack(sop2, ["KFS001", "KFS008", "KFS009", "KFS012", "KFS013", "KFS014"]);
  for (const p of PEOPLE) {
    const sops = p.dept === "Service Technicians" ? [sop1] : [sop1, sop2];
    for (const s of sops) {
      const at = s.publishedAt!;
      await Notification.collection.insertOne({
        companyId, userId: userOf.get(p.code), type: "sop.published", title: `New SOP: ${s.title}`, body: "Please read it and confirm in ChefoTrack Field.",
        data: { sopId: String(s._id) }, readAt: s === sop2 && p.code === PHONE_EMPLOYEE ? null : addMin(at, 90), createdAt: at, updatedAt: at,
      });
    }
  }
  console.log("✓ SOPs with acknowledgements");

  /* ---- owner notifications (today) ---- */
  const fmt = (d: Date) => fmtTime(d, TZ);
  for (const d of todayPlans) {
    const r = todayRes.get(d.code)!;
    const e = emps.get(d.code)!;
    const z = r.stamp.zoneName ? (r.stamp.insideZone ? ` at ${r.stamp.zoneName}` : `, outside ${r.stamp.zoneName}`) : "";
    ownerNotes.push({ at: d.checkIn, type: "check_in", title: `${e.name} checked in`, body: `${e.name} checked in at ${fmt(d.checkIn)}${z}.`, data: { attendanceId: String(r.att._id) }, read: false });
    if (r.att.late) ownerNotes.push({ at: addMin(d.checkIn, 0.02), type: "late", title: `${e.name} is late`, body: `${e.name} checked in ${r.att.lateMinutes} min after the shift start.`, data: { attendanceId: String(r.att._id) }, read: false });
    for (const ev of r.evs) {
      ownerNotes.push({
        at: ev.at, type: ev.type === "enter" ? "zone_enter" : "zone_exit", title: `${e.name} ${ev.type === "enter" ? "entered" : "left"} ${ev.zone.name}`,
        body: `${e.name} ${ev.type === "enter" ? "entered" : "left"} ${ev.zone.name} at ${fmt(ev.at)}${ev.duration != null ? ` after ${ev.duration} min inside` : ""}.`,
        data: { zoneId: String(ev.zone._id) }, read: false,
      });
    }
    if (d.resume) {
      ownerNotes.push({ at: d.resume.checkedOutAt, type: "check_out", title: `${e.name} checked out`, body: `${e.name} checked out at ${fmt(d.resume.checkedOutAt)} after ${Math.floor(minutesBetween(d.checkIn, d.resume.checkedOutAt) / 60)}h ${minutesBetween(d.checkIn, d.resume.checkedOutAt) % 60}m.`, data: { attendanceId: String(r.att._id) }, read: false });
      ownerNotes.push({ at: d.resume.at, type: "check_in", title: `${e.name} checked in again`, body: `${e.name} checked in again at ${fmt(d.resume.at)} — checked out by mistake: "${d.resume.note}".`, data: { attendanceId: String(r.att._id) }, read: false });
    }
    if (d.checkOut) {
      const w = r.att.workedMinutes;
      ownerNotes.push({ at: d.checkOut, type: "check_out", title: `${e.name} checked out`, body: `${e.name} checked out at ${fmt(d.checkOut)} after ${Math.floor(w / 60)}h ${w % 60}m.`, data: { attendanceId: String(r.att._id) }, read: false });
    }
  }
  const mk = emps.get("KFS011")!;
  ownerNotes.push({ at: addMin(now, -150), type: "leave_request", title: `Leave request: ${mk.name}`, body: `${mk.name} requested ${pending.days} day(s) of casual leave from ${pending.from} to ${pending.to}.`, data: { leaveId: String(pending._id) }, read: false });
  await Notification.collection.insertMany(
    ownerNotes.map((n) => ({
      companyId, userId: ownerId, type: n.type, title: n.title, body: n.body, data: n.data,
      readAt: n.at.getTime() < now.getTime() - 100 * MIN ? addMin(n.at, 20) : null, createdAt: n.at, updatedAt: n.at,
    })),
  );
  console.log(`✓ ${ownerNotes.length} owner notifications`);

  /* ---- summary ---- */
  const counts = { checkedIn: 0, onBreak: 0, checkedOut: 0, late: 0 };
  for (const a of await Attendance.find({ companyId, date: today }).lean()) {
    if (!a.checkIn?.at) continue;
    if (a.state === "on_break") counts.onBreak++;
    else if (a.state === "open") counts.checkedIn++;
    else counts.checkedOut++;
    if (a.late) counts.late++;
  }
  console.log(`✓ today ${today}: ${counts.checkedIn} checked in, ${counts.onBreak} on break, ${counts.checkedOut} checked out, ${counts.late} late, 1 on leave, 2 not checked in`);
  console.log(`  owner ${OWNER_EMAIL} · employees <first>.<last>@example.test · company code ${company.code}`);
  await disconnectDatabase();
}

main().catch(async (e) => {
  console.error(e);
  await disconnectDatabase().catch(() => undefined);
  process.exit(1);
});
