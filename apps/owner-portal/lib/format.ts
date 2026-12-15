import { DateTime, Duration } from "luxon";

/* Every date and time on screen is shown in the COMPANY time zone (company.timezone),
   whatever the browser's own zone is. Calendar days from the API are already
   company-zone "YYYY-MM-DD" strings and are never shifted. */

export const DEFAULT_TZ = "Asia/Kolkata";

const parse = (v: string | Date, tz: string) =>
  (typeof v === "string" ? DateTime.fromISO(v, { zone: "utc" }) : DateTime.fromJSDate(v)).setZone(tz);

export function makeFormatter(tz: string = DEFAULT_TZ) {
  const ok = (v?: string | Date | null) => v != null && v !== "" && parse(v, tz).isValid;
  return {
    tz,
    time: (v?: string | Date | null) => (ok(v) ? parse(v!, tz).toFormat("h:mm a") : "—"),
    timeSec: (v?: string | Date | null) => (ok(v) ? parse(v!, tz).toFormat("h:mm:ss a") : "—"),
    dateTime: (v?: string | Date | null) => (ok(v) ? parse(v!, tz).toFormat("d LLL yyyy, h:mm a") : "—"),
    shortDateTime: (v?: string | Date | null) => (ok(v) ? parse(v!, tz).toFormat("d LLL, h:mm a") : "—"),
    date: (v?: string | Date | null) => (ok(v) ? parse(v!, tz).toFormat("d LLL yyyy") : "—"),
    /** A calendar day string (YYYY-MM-DD) as a readable date — no zone shift. */
    day: (d?: string | null, fmt = "EEE, d LLL yyyy") => (d ? DateTime.fromISO(d).toFormat(fmt) : "—"),
    /** "3 min ago" relative to now. */
    ago: (v?: string | Date | null) => (ok(v) ? relative(parse(v!, tz)) : "never"),
    /** Today in the company zone, as YYYY-MM-DD. */
    today: () => DateTime.now().setZone(tz).toISODate()!,
    /** A company-zone day + "HH:mm" → ISO instant (for manual entries). */
    instant: (day: string, hhmm: string) => DateTime.fromISO(`${day}T${hhmm}`, { zone: tz }).toUTC().toISO()!,
    /** ISO instant → "HH:mm" in the company zone (for time inputs). */
    hhmm: (v?: string | null) => (ok(v) ? parse(v!, tz).toFormat("HH:mm") : ""),
    minutesAgo: (v?: string | Date | null) => (ok(v) ? Math.max(0, Math.round(-parse(v!, tz).diffNow("minutes").minutes)) : null),
  };
}

export type Formatter = ReturnType<typeof makeFormatter>;

function relative(dt: DateTime): string {
  const mins = -dt.diffNow("minutes").minutes;
  if (mins < 1) return "just now";
  if (mins < 60) return `${Math.floor(mins)} min ago`;
  const hrs = mins / 60;
  if (hrs < 24) return `${Math.floor(hrs)} h ${Math.floor(mins % 60)} min ago`;
  const days = Math.floor(hrs / 24);
  return days === 1 ? "yesterday" : `${days} days ago`;
}

/** 135 → "2h 15m". */
export function minutes(m?: number | null): string {
  if (m == null || Number.isNaN(m)) return "—";
  const d = Duration.fromObject({ minutes: Math.round(m) }).shiftTo("hours", "minutes");
  if (d.hours === 0) return `${d.minutes}m`;
  return `${d.hours}h ${String(Math.round(d.minutes)).padStart(2, "0")}m`;
}

export const km = (meters?: number | null) => (meters == null ? "—" : `${(meters / 1000).toFixed(meters < 10000 ? 2 : 1)} km`);

export const isoDay = (d: Date = new Date()) => DateTime.fromJSDate(d).toISODate()!;
export const addDays = (day: string, n: number) => DateTime.fromISO(day).plus({ days: n }).toISODate()!;
export const monthStart = (day: string) => DateTime.fromISO(day).startOf("month").toISODate()!;
export const monthEnd = (day: string) => DateTime.fromISO(day).endOf("month").toISODate()!;

export const WEEKDAYS = [
  { n: 1, short: "Mon" },
  { n: 2, short: "Tue" },
  { n: 3, short: "Wed" },
  { n: 4, short: "Thu" },
  { n: 5, short: "Fri" },
  { n: 6, short: "Sat" },
  { n: 7, short: "Sun" },
];

export const TIMEZONES = [
  "Asia/Kolkata",
  "Asia/Dubai",
  "Asia/Singapore",
  "Asia/Dhaka",
  "Asia/Kathmandu",
  "Asia/Colombo",
  "Europe/London",
  "Europe/Berlin",
  "America/New_York",
  "America/Los_Angeles",
  "Australia/Sydney",
  "UTC",
];
