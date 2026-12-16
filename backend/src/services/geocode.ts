import { env } from "../config/env";
import { logger } from "../config/logger";

/* Street address for a GPS point ("Janata Maidan Road, Jayadev Vihar, Bhubaneswar").
   Google Geocoding when GOOGLE_MAPS_API_KEY is set (needs the Geocoding API enabled on that key),
   otherwise OpenStreetMap Nominatim (free; their policy allows at most 1 request a second, so calls
   are queued and cached). Never throws: a lookup that fails just leaves the address empty. */

const cache = new Map<string, string | null>();
const key = (lat: number, lng: number) => `${lat.toFixed(4)},${lng.toFixed(4)}`; // ~11 m
let queue: Promise<unknown> = Promise.resolve();
let lastOsm = 0;

export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  if (env.GEOCODER === "off" || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const k = key(lat, lng);
  if (cache.has(k)) return cache.get(k)!;
  const useGoogle = env.GEOCODER === "google" || (env.GEOCODER === "auto" && !!env.GOOGLE_MAPS_API_KEY);
  const run = () => (useGoogle ? google(lat, lng) : osm(lat, lng));
  const p = queue.then(run, run);
  queue = p.catch(() => null);
  const out = await p.catch((e) => {
    logger.warn(`reverse geocode failed: ${(e as Error).message}`);
    return null;
  });
  if (cache.size > 5000) cache.delete(cache.keys().next().value!);
  if (out) cache.set(k, out);
  return out;
}

async function getJson(url: string, headers: Record<string, string> = {}) {
  const r = await fetch(url, { headers, signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json() as Promise<any>; // eslint-disable-line @typescript-eslint/no-explicit-any
}

async function google(lat: number, lng: number) {
  const j = await getJson(`https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&language=en&result_type=street_address|route|premise|sublocality&key=${env.GOOGLE_MAPS_API_KEY}`);
  if (j.status !== "OK" || !j.results?.length) {
    if (j.status !== "ZERO_RESULTS") throw new Error(`Google: ${j.status}`);
    return null;
  }
  // Drop the ", Odisha 751022, India" tail — the street and area are what people recognise.
  return shorten(String(j.results[0].formatted_address).split(", ").filter((p: string) => !/^India$/i.test(p) && !/\d{6}/.test(p)));
}

async function osm(lat: number, lng: number) {
  const wait = lastOsm + 1100 - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastOsm = Date.now();
  const j = await getJson(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=en`, {
    "User-Agent": "ChefoTrack/1.0 (attendance app)",
  });
  const a = j.address ?? {};
  const parts = [
    a.amenity ?? a.building ?? a.shop ?? a.office ?? a.tourism,
    a.road ?? a.pedestrian ?? a.footway,
    a.neighbourhood ?? a.suburb ?? a.quarter ?? a.residential,
    a.city ?? a.town ?? a.village ?? a.county,
  ];
  return shorten(parts);
}

function shorten(parts: (string | undefined | null)[]) {
  const seen = new Set<string>();
  const clean = parts.map((p) =>
    p
      ?.replace(/\s+(Municipal Corporation|Municipality|Nagar Nigam)$/i, "")
      .trim(),
  ).filter((p) => !p || !/^ward\s*(no\.?\s*)?\d+$/i.test(p));
  const out = clean.filter((p): p is string => !!p && !seen.has(p.toLowerCase()) && !!seen.add(p.toLowerCase())).slice(0, 4);
  return out.length ? out.join(", ") : null;
}
