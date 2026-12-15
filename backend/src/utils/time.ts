import { DateTime } from "luxon";

/* All attendance arithmetic happens in the COMPANY's time zone, from SERVER
   timestamps. A device clock is recorded for reference and never decides. */

export const now = () => new Date();

/** "HH:mm" → minutes after midnight. */
export function hm(s: string): number {
  const [h, m] = s.split(":").map(Number);
  return h * 60 + (m || 0);
}

/** Calendar date (YYYY-MM-DD) of an instant in a time zone. */
export function dateIn(tz: string, at: Date = new Date()): string {
  return DateTime.fromJSDate(at, { zone: tz }).toISODate()!;
}

/** The instant a wall-clock time happens on a given date in a time zone. */
export function instantAt(tz: string, date: string, time: string): Date {
  return DateTime.fromISO(`${date}T${time}`, { zone: tz }).toJSDate();
}

/** ISO weekday 1 (Mon) … 7 (Sun) of a calendar date. */
export function weekdayOf(date: string): number {
  return DateTime.fromISO(date).weekday;
}

export function addDays(date: string, n: number): string {
  return DateTime.fromISO(date).plus({ days: n }).toISODate()!;
}

export function minutesBetween(a: Date, b: Date): number {
  return Math.max(0, Math.round((b.getTime() - a.getTime()) / 60000));
}

/** Every date from `from` to `to`, inclusive. Bounded to 400 days. */
export function dateRange(from: string, to: string): string[] {
  const out: string[] = [];
  let d = DateTime.fromISO(from);
  const end = DateTime.fromISO(to);
  while (d <= end && out.length < 400) {
    out.push(d.toISODate()!);
    d = d.plus({ days: 1 });
  }
  return out;
}

export function fmtTime(at: Date | null | undefined, tz: string): string {
  return at ? DateTime.fromJSDate(at, { zone: tz }).toFormat("hh:mm a") : "";
}
