"use client";

import { useEffect, useRef } from "react";
import { AdvancedMarker, APIProvider, Map, useMap } from "@vis.gl/react-google-maps";
import { cn } from "@/lib/utils";
import { DEFAULT_CENTER, type MapCircle, type MapPolyline, type MapViewProps } from "./types";

/* Google Maps adapter, used only when NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is set. Same props as the
   Leaflet map; circles and polylines are drawn imperatively (the library has no components for them). */

const KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";
const MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID";

function Shapes({ circles, polylines }: { circles: MapCircle[]; polylines: MapPolyline[] }) {
  const map = useMap();
  const drawn = useRef<(google.maps.Circle | google.maps.Polyline)[]>([]);
  useEffect(() => {
    if (!map) return;
    drawn.current.forEach((s) => s.setMap(null));
    drawn.current = [
      ...circles.map(
        (c) =>
          new google.maps.Circle({
            map,
            center: c.center,
            radius: c.radius,
            strokeColor: c.color,
            strokeWeight: c.weight ?? 2,
            strokeOpacity: c.dashed ? 0.6 : 0.9,
            fillColor: c.color,
            fillOpacity: c.fillOpacity ?? 0.12,
            clickable: false,
          }),
      ),
      ...polylines.map(
        (p) =>
          new google.maps.Polyline({
            map,
            path: p.path,
            strokeColor: p.color,
            strokeWeight: p.weight ?? 4,
            strokeOpacity: p.dashed ? 0 : (p.opacity ?? 0.9),
            icons: p.dashed ? [{ icon: { path: "M 0,-1 0,1", strokeOpacity: 1, scale: 3 }, offset: "0", repeat: "12px" }] : undefined,
            clickable: false,
          }),
      ),
    ];
    return () => {
      drawn.current.forEach((s) => s.setMap(null));
      drawn.current = [];
    };
  }, [map, circles, polylines]);
  return null;
}

function Controller({ fit, focus, follow }: Pick<MapViewProps, "fit" | "focus" | "follow">) {
  const map = useMap();
  /* Follow a moving point like a camera: zoom in to street level when following starts, then glide
     the map along with it (at most a few pans a second, so playback stays smooth). */
  const followed = useRef(false);
  const lastPan = useRef(0);
  useEffect(() => {
    if (!map) return;
    if (!follow) {
      followed.current = false;
      return;
    }
    if (!followed.current) {
      followed.current = true;
      map.setZoom(Math.max(map.getZoom() ?? 12, 16));
      map.panTo(follow);
      lastPan.current = Date.now();
      return;
    }
    if (Date.now() - lastPan.current < 250) return;
    lastPan.current = Date.now();
    map.panTo(follow);
  }, [map, follow]);
  const fitKey = fit?.key;
  useEffect(() => {
    if (!map || !fit || !fit.points.length) return;
    if (fit.points.length === 1) {
      map.setCenter(fit.points[0]);
      map.setZoom(Math.max(map.getZoom() ?? 12, 15));
    } else {
      const b = new google.maps.LatLngBounds();
      fit.points.forEach((p) => b.extend(p));
      map.fitBounds(b, 48);
      // A tiny route (someone who stayed at their desk) would zoom past street level, where
      // the map has no detail left to show. Stop at the same level Leaflet does.
      google.maps.event.addListenerOnce(map, "idle", () => {
        if ((map.getZoom() ?? 0) > 17) map.setZoom(17);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, fitKey]);
  const focusKey = focus?.key;
  useEffect(() => {
    if (!map || !focus) return;
    map.panTo(focus.position);
    map.setZoom(focus.zoom ?? Math.max(map.getZoom() ?? 12, 15));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, focusKey]);
  return null;
}

export default function GoogleMapView({ markers = [], circles = [], polylines = [], onMapClick, fit, focus, follow, defaultCenter, defaultZoom = 12, className, crosshair }: MapViewProps) {
  return (
    <APIProvider apiKey={KEY}>
      <Map
        className={cn("size-full", className)}
        defaultCenter={defaultCenter ?? DEFAULT_CENTER}
        defaultZoom={defaultZoom}
        mapId={MAP_ID}
        gestureHandling="greedy"
        clickableIcons={false}
        draggableCursor={crosshair ? "crosshair" : undefined}
        onClick={(e) => {
          const p = e.detail.latLng;
          if (p) onMapClick?.({ lat: p.lat, lng: p.lng });
        }}
      >
        {markers.map((m) => (
          <AdvancedMarker key={m.id} position={m.position} title={m.title} zIndex={m.zIndex} onClick={m.onClick}>
            <div style={{ position: "relative", width: 0, height: 0 }} dangerouslySetInnerHTML={{ __html: m.html }} />
          </AdvancedMarker>
        ))}
        <Shapes circles={circles} polylines={polylines} />
        <Controller fit={fit} focus={focus} follow={follow} />
      </Map>
    </APIProvider>
  );
}
