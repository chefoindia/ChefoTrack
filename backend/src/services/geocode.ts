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

/* ---------- detailed addresses for the route timeline ---------- */

const PLUS_CODE = /^[23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,3},?\s*/i;
const detailKey = (lat: number, lng: number) => `addr:${lat.toFixed(4)},${lng.toFixed(4)}`;

/**
 * The full street address of a spot, as people write it:
 * "Mayfair Lagoon S Rd, Jayadev Vihar, Bhubaneswar, Odisha 751013".
 * Looked up once and kept in the `geocache` collection, so viewing a route again costs nothing.
 * Never throws; null when no lookup service answers.
 */
export async function addressAt(lat: number, lng: number): Promise<string | null> {
  if (env.GEOCODER === "off" || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const k = detailKey(lat, lng);
  if (cache.has(k)) return cache.get(k)!;
  const { GeoCache } = await import("../models");
  const hit = await GeoCache.findOne({ key: k }, { address: 1 }).lean().catch(() => null);
  if (hit?.address) {
    cache.set(k, hit.address);
    return hit.address;
  }
  const useGoogle = env.GEOCODER === "google" || (env.GEOCODER === "auto" && !!env.GOOGLE_MAPS_API_KEY);
  const run = () => (useGoogle ? googleDetailed(lat, lng) : osmDetailed(lat, lng));
  // Google answers in parallel; OpenStreetMap goes through the 1-a-second queue.
  const p = useGoogle ? run() : queue.then(run, run);
  if (!useGoogle) queue = p.catch(() => null);
  const out = await p.catch((e) => {
    logger.warn(`address lookup failed: ${(e as Error).message}`);
    return null;
  });
  if (out) {
    if (cache.size > 5000) cache.delete(cache.keys().next().value!);
    cache.set(k, out);
    await GeoCache.updateOne({ key: k }, { $set: { kind: "addr", address: out, createdAt: new Date() } }, { upsert: true }).catch(() => undefined);
  }
  return out;
}

async function googleDetailed(lat: number, lng: number) {
  const j = await getJson(`https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&language=en&key=${env.GOOGLE_MAPS_API_KEY}`);
  if (j.status !== "OK" || !j.results?.length) {
    if (j.status !== "ZERO_RESULTS") throw new Error(`Google: ${j.status}`);
    return null;
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const best = j.results.find((r: any) => !r.types?.includes("plus_code")) ?? j.results[0];
  const text = String(best.formatted_address).replace(PLUS_CODE, "").replace(/,\s*India$/i, "").trim();
  return text || null;
}

async function osmDetailed(lat: number, lng: number) {
  const wait = lastOsm + 1100 - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastOsm = Date.now();
  const j = await getJson(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=en`, {
    "User-Agent": "ChefoTrack/1.0 (attendance app)",
  });
  const a = j.address ?? {};
  const road = [a.house_number, a.road ?? a.pedestrian ?? a.footway].filter(Boolean).join(" ");
  const stateLine = [a.state, a.postcode].filter(Boolean).join(" ");
  const parts = [a.amenity ?? a.building ?? a.shop ?? a.office ?? a.tourism, road, a.neighbourhood ?? a.quarter, a.suburb ?? a.residential, a.city ?? a.town ?? a.village ?? a.county, stateLine];
  const seen = new Set<string>();
  const out = parts.filter((p): p is string => !!p && !seen.has(p.toLowerCase()) && !!seen.add(p.toLowerCase()));
  return out.length ? out.join(", ") : null;
}

/** Addresses for many spots at once, a few at a time. Same order as the input. */
export async function addressesAt(spots: { lat: number; lng: number }[], parallel = 6): Promise<(string | null)[]> {
  const out: (string | null)[] = new Array(spots.length).fill(null);
  let next = 0;
  const worker = async () => {
    while (next < spots.length) {
      const i = next++;
      out[i] = await addressAt(spots[i].lat, spots[i].lng);
    }
  };
  await Promise.all(Array.from({ length: Math.min(parallel, spots.length) }, worker));
  return out;
}

/* ---------- address form filling ("Use my current location") ---------- */

export interface AddressParts {
  line: string;
  city: string;
  state: string;
  pin: string;
  country: string;
}

/**
 * The parts of an address for a form (street line, city, state, PIN, country), from a GPS point the
 * person shared in their browser. Same services as above. Never throws; null when nothing answers.
 */
export async function addressPartsAt(lat: number, lng: number): Promise<AddressParts | null> {
  if (env.GEOCODER === "off" || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const useGoogle = env.GEOCODER === "google" || (env.GEOCODER === "auto" && !!env.GOOGLE_MAPS_API_KEY);
  const run = () => (useGoogle ? googleParts(lat, lng) : osmParts(lat, lng));
  const p = useGoogle ? run() : queue.then(run, run);
  if (!useGoogle) queue = p.catch(() => null);
  return p.catch((e) => {
    logger.warn(`address parts lookup failed: ${(e as Error).message}`);
    return null;
  });
}

async function googleParts(lat: number, lng: number): Promise<AddressParts | null> {
  const j = await getJson(`https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&language=en&key=${env.GOOGLE_MAPS_API_KEY}`);
  if (j.status !== "OK" || !j.results?.length) {
    if (j.status !== "ZERO_RESULTS") throw new Error(`Google: ${j.status}`);
    return null;
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const best = j.results.find((r: any) => !r.types?.includes("plus_code")) ?? j.results[0];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const comp = (t: string) => best.address_components?.find((c: any) => c.types?.includes(t))?.long_name ?? "";
  const line = [comp("premise"), comp("street_number"), comp("route"), comp("sublocality_level_2"), comp("sublocality_level_1") || comp("sublocality")]
    .filter(Boolean)
    .join(", ");
  return {
    line,
    city: comp("locality") || comp("administrative_area_level_3") || comp("administrative_area_level_2"),
    state: comp("administrative_area_level_1"),
    pin: comp("postal_code"),
    country: comp("country"),
  };
}

async function osmParts(lat: number, lng: number): Promise<AddressParts | null> {
  const wait = lastOsm + 1100 - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastOsm = Date.now();
  const j = await getJson(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=en`, {
    "User-Agent": "ChefoTrack/1.0 (attendance app)",
  });
  const a = j.address;
  if (!a) return null;
  const line = [a.amenity ?? a.building ?? a.shop ?? a.office, [a.house_number, a.road ?? a.pedestrian].filter(Boolean).join(" "), a.neighbourhood ?? a.quarter, a.suburb ?? a.residential]
    .filter(Boolean)
    .join(", ");
  return { line, city: a.city ?? a.town ?? a.village ?? a.county ?? "", state: a.state ?? "", pin: a.postcode ?? "", country: a.country ?? "" };
}
