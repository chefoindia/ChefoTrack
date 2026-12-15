"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";
import type { MapViewProps } from "./types";

/* The one map component pages use. Leaflet + OpenStreetMap by default (no key needed); Google Maps
   when NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is set. Both are client-only. */

const Loading = () => <Skeleton className="size-full rounded-none" />;

const LeafletMap = dynamic(() => import("./leaflet-map"), { ssr: false, loading: Loading });
const GoogleMap = dynamic(() => import("./google-map"), { ssr: false, loading: Loading });

export const MAP_PROVIDER: "google" | "leaflet" = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ? "google" : "leaflet";

export function MapView(props: MapViewProps) {
  return MAP_PROVIDER === "google" ? <GoogleMap {...props} /> : <LeafletMap {...props} />;
}

export type { MapViewProps, MapMarker, MapCircle, MapPolyline, LatLng } from "./types";
export { DEFAULT_CENTER } from "./types";
