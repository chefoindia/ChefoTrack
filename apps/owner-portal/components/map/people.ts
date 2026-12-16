import type { Freshness, LiveEmployee } from "@chefotrack/shared-types";
import { BAD_TRACKING, freshness as freshnessMeta } from "@/lib/labels";
import { ageLabel } from "@/lib/live";
import { initials } from "@/lib/utils";
import { personMarkerHtml } from "./markers";
import type { MapCircle, MapMarker } from "./types";

type Row = LiveEmployee & { eff: Freshness };

const stateWord: Record<LiveEmployee["attendanceState"], string | null> = {
  checked_in: null,
  on_break: "On break",
  checked_out: "Checked out",
  not_checked_in: "Not checked in",
};

/** People on the map: a name-tagged pin per person, plus a GPS accuracy ring for live/selected ones. */
export function peopleOnMap(rows: Row[], now: number, opts: { selectedId?: string | null; onSelect?: (r: Row) => void } = {}) {
  const shown = rows.filter((r) => r.location && r.eff !== "none");
  const crowded = shown.length > 12;
  const markers: MapMarker[] = shown.map((r) => {
    const loc = r.location!;
    const selected = r.employeeId === opts.selectedId;
    const bad = !!r.trackingState && BAD_TRACKING.includes(r.trackingState);
    const status = r.eff === "live" ? stateWord[r.attendanceState] ?? "Live now" : ageLabel(loc.deviceTime, now);
    const detail = bad ? "tracking problem" : loc.battery != null && r.eff === "live" ? `${Math.round(loc.battery)}% battery` : null;
    return {
      id: r.employeeId,
      position: { lat: loc.lat, lng: loc.lng },
      title: `${r.name} (${r.code}) · ${freshnessMeta[r.eff].label}${r.eff !== "live" ? ` · ${ageLabel(loc.deviceTime, now)}` : ""}`,
      zIndex: selected ? 1000 : r.eff === "live" ? 500 : r.eff === "delayed" ? 300 : 100,
      html: personMarkerHtml({
        name: r.name,
        initials: initials(r.name),
        photoUrl: r.photoUrl,
        color: freshnessMeta[r.eff].color,
        status,
        detail,
        live: r.eff === "live",
        problem: bad,
        selected,
        stale: r.eff === "last_known",
        compact: crowded && r.eff === "last_known",
      }),
      onClick: opts.onSelect ? () => opts.onSelect!(r) : undefined,
    };
  });
  const circles: MapCircle[] = shown
    .filter((r) => r.location!.accuracy != null && (r.eff === "live" || r.employeeId === opts.selectedId))
    .map((r) => ({
      id: `acc-${r.employeeId}`,
      center: { lat: r.location!.lat, lng: r.location!.lng },
      radius: Math.min(Math.max(r.location!.accuracy!, 10), 500),
      color: freshnessMeta[r.eff].color,
      fillOpacity: 0.12,
      weight: 1,
    }));
  return { markers, circles };
}
