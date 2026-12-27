import type { Types } from "mongoose";
import { env } from "../../config/env";
import { LastLocation } from "../../models";
import { addressAt } from "../../services/geocode";
import { haversine } from "../../utils/geo";

/** The live map's street address is looked up again only once the person has moved this far from where it was found. */
export const LIVE_ADDRESS_REFRESH_METERS = 50;

export interface AddressedSpot {
  address?: string | null;
  addressLat?: number | null;
  addressLng?: number | null;
}

/**
 * Whether the address already on the live row still describes a new position.
 * Kept when it exists and the position is within 50 m of the spot it was looked up for;
 * otherwise the row's address is cleared and looked up again.
 */
export function keepLiveAddress(prev: AddressedSpot | null | undefined, lat: number, lng: number): boolean {
  if (!prev?.address || prev.addressLat == null || prev.addressLng == null) return false;
  return haversine(prev.addressLat, prev.addressLng, lat, lng) <= LIVE_ADDRESS_REFRESH_METERS;
}

/** True when a lookup service is configured at all (GEOCODER=off turns every lookup off). */
export function liveAddressLookupsOn() {
  return env.GEOCODER !== "off";
}

/**
 * Looks up the street address of the latest position in the background (cached in `geocache`).
 * Never awaited by the upload or check-in it came from. Written only if that position is still the
 * latest one and still has no address, so a slow answer never lands on a newer position.
 */
export function fillLiveAddress(employeeId: Types.ObjectId | string, deviceTime: Date, lat: number, lng: number) {
  if (!liveAddressLookupsOn() || !Number.isFinite(lat) || !Number.isFinite(lng)) return;
  void addressAt(lat, lng)
    .then((address) => {
      if (!address) return;
      return LastLocation.updateOne(
        { employeeId, deviceTime, address: null },
        { $set: { address, addressLat: lat, addressLng: lng } },
      );
    })
    .catch(() => undefined);
}
