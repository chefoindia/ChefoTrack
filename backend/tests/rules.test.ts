import { describe, expect, it } from "vitest";
import { circleVerdict, haversine, routeDistance } from "../src/utils/geo";
import { shiftDateFor, shiftWindow, finalStatus } from "../src/modules/attendance/attendance.service";
import { stateFromDiagnostics, freshness } from "../src/modules/tracking/tracking.service";
import { instantAt } from "../src/utils/time";

const TZ = "Asia/Kolkata";
const rules = { fullDayMinutes: 480, halfDayMinutes: 240, minWorkingMinutes: 120 } as never;

describe("geofence maths", () => {
  const zone = { lat: 20.3534, lng: 85.8195, radius: 200 };
  it("haversine is right to a metre over 1 km", () => {
    expect(Math.round(haversine(20.3534, 85.8195, 20.3624, 85.8195))).toBe(1001);
  });
  it("inside / outside / uncertain honours GPS accuracy", () => {
    expect(circleVerdict({ ...zone, accuracy: 10 }, zone).verdict).toBe("inside");
    expect(circleVerdict({ lat: 20.3714, lng: 85.8195, accuracy: 10 }, zone).verdict).toBe("outside");
    // 190 m out with ±60 m: could be either side — never flips state
    expect(circleVerdict({ lat: 20.3534 + 0.00171, lng: 85.8195, accuracy: 60 }, zone).verdict).toBe("uncertain");
    // the same spot with a tight fix is decidable
    expect(circleVerdict({ lat: 20.3534 + 0.00171, lng: 85.8195, accuracy: 5 }, zone).verdict).toBe("inside");
  });
  it("route distance ignores impossible jumps", () => {
    const t = 1_700_000_000_000;
    const d = routeDistance([
      { lat: 20.35, lng: 85.81, t },
      { lat: 20.36, lng: 85.81, t: t + 600_000 }, // 1.1 km in 10 min
      { lat: 21.36, lng: 85.81, t: t + 610_000 }, // 111 km in 10 s — glitch
    ]);
    expect(Math.round(d / 100)).toBe(11);
  });
});

describe("shift rules", () => {
  const night = { start: "22:00", end: "06:00" };
  it("an overnight shift's early-morning hours belong to the previous date", () => {
    expect(shiftDateFor(TZ, instantAt(TZ, "2026-12-15", "02:30"), night)).toBe("2026-12-14");
    expect(shiftDateFor(TZ, instantAt(TZ, "2026-12-15", "21:50"), night)).toBe("2026-12-15");
    expect(shiftDateFor(TZ, instantAt(TZ, "2026-12-15", "02:30"), { start: "09:00", end: "18:00" })).toBe("2026-12-15");
  });
  it("an overnight window ends the next morning", () => {
    const w = shiftWindow(TZ, "2026-12-14", night);
    expect((w.endAt.getTime() - w.startAt.getTime()) / 3600_000).toBe(8);
  });
  it("final status follows the thresholds", () => {
    expect(finalStatus({ workedMinutes: 500, late: false }, rules)).toBe("present");
    expect(finalStatus({ workedMinutes: 500, late: true }, rules)).toBe("late");
    expect(finalStatus({ workedMinutes: 300, late: false }, rules)).toBe("half_day");
    expect(finalStatus({ workedMinutes: 150, late: false }, rules)).toBe("half_day");
    expect(finalStatus({ workedMinutes: 30, late: false }, rules)).toBe("absent");
  });
});

describe("tracking honesty", () => {
  it("diagnostics map to an explicit state with a reason", () => {
    expect(stateFromDiagnostics({ locationPermission: "denied" })).toEqual({ state: "permission_lost", reason: "location_permission_revoked" });
    expect(stateFromDiagnostics({ locationPermission: "precise", backgroundPermission: true, gpsEnabled: false })).toEqual({ state: "gps_off", reason: "gps_disabled" });
    expect(stateFromDiagnostics({ serviceRunning: false }).state).toBe("interrupted");
    expect(stateFromDiagnostics({ locationPermission: "precise", backgroundPermission: true, gpsEnabled: true, serviceRunning: true }).state).toBe("active");
  });
  it("an old location is never 'live'", () => {
    const tracking = { stationaryIntervalSec: 240, staleAfterMinutes: 10 } as never;
    const ago = (m: number) => ({ deviceTime: new Date(Date.now() - m * 60_000) });
    expect(freshness(ago(1), true, "active", tracking)).toBe("live");
    expect(freshness(ago(1), true, "interrupted", tracking)).toBe("delayed");
    expect(freshness(ago(8), true, "active", tracking)).toBe("delayed");
    expect(freshness(ago(30), true, "active", tracking)).toBe("last_known");
    expect(freshness(ago(1), false, null, tracking)).toBe("last_known");
    expect(freshness(null, true, "active", tracking)).toBe("none");
  });
});
