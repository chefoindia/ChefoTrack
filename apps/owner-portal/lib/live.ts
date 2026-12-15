import { useEffect, useState } from "react";
import type { Freshness, LiveEmployee } from "@chefotrack/shared-types";

/* The server decides freshness when it answers; a page left open keeps ageing. These rules mirror the
   server's (tracking.service `freshness`) so a point is downgraded on screen as soon as it would be on
   the server — a delayed or last-known point is never shown as live. */
export interface FreshnessConfig {
  stationaryIntervalSec: number;
  staleAfterMinutes: number;
}

export const DEFAULT_FRESHNESS: FreshnessConfig = { stationaryIntervalSec: 240, staleAfterMinutes: 10 };

export function effectiveFreshness(row: LiveEmployee, now: number, cfg: FreshnessConfig): Freshness {
  if (!row.location || row.freshness === "none") return "none";
  const t = Date.parse(row.location.deviceTime);
  if (Number.isNaN(t)) return row.freshness;
  const age = now - t;
  const liveWindow = cfg.stationaryIntervalSec * 1500 + 60_000;
  const rank: Record<Freshness, number> = { live: 0, delayed: 1, last_known: 2, none: 3 };
  let f: Freshness = row.freshness;
  if (f === "live" && age > liveWindow) f = "delayed";
  if (f === "delayed" && age > cfg.staleAfterMinutes * 60_000) f = "last_known";
  // Only ever downgrade what the server said.
  return rank[f] >= rank[row.freshness] ? f : row.freshness;
}

/** A clock that ticks, so ages ("3 min ago") stay current without refetching. */
export function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

export function ageLabel(iso: string | undefined | null, now: number): string {
  if (!iso) return "";
  const mins = Math.max(0, Math.round((now - Date.parse(iso)) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? "1 day ago" : `${d} days ago`;
}
