"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useRef } from "react";
import L from "leaflet";
import { Circle, MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap, useMapEvents } from "react-leaflet";
import { cn } from "@/lib/utils";
import { DEFAULT_CENTER, type MapViewProps } from "./types";

/* Leaflet + OpenStreetMap: works with no API key. Markers are divIcons built from HTML, which also
   avoids Leaflet's broken default marker images under bundlers. */

const iconCache = new Map<string, L.DivIcon>();
function iconFor(html: string): L.DivIcon {
  let i = iconCache.get(html);
  if (!i) {
    i = L.divIcon({ html, className: "ct-divicon", iconSize: [0, 0], iconAnchor: [0, 0] });
    if (iconCache.size > 2000) iconCache.clear();
    iconCache.set(html, i);
  }
  return i;
}

function Controller({ onMapClick, fit, focus, follow }: Pick<MapViewProps, "onMapClick" | "fit" | "focus" | "follow">) {
  const map = useMap();
  const followed = useRef(false);
  const lastPan = useRef(0);
  useEffect(() => {
    if (!follow) {
      followed.current = false;
      return;
    }
    if (!followed.current) {
      followed.current = true;
      map.setView([follow.lat, follow.lng], Math.max(map.getZoom(), 16));
      lastPan.current = Date.now();
      return;
    }
    if (Date.now() - lastPan.current < 250) return;
    lastPan.current = Date.now();
    map.panTo([follow.lat, follow.lng], { animate: true, duration: 0.25 });
  }, [follow, map]);
  const clickRef = useRef(onMapClick);
  clickRef.current = onMapClick;
  useMapEvents({
    click: (e) => clickRef.current?.({ lat: e.latlng.lat, lng: e.latlng.lng }),
  });

  const fitKey = fit?.key;
  useEffect(() => {
    if (!fit || !fit.points.length) return;
    if (fit.points.length === 1) map.setView([fit.points[0].lat, fit.points[0].lng], Math.max(map.getZoom(), 15));
    else map.fitBounds(L.latLngBounds(fit.points.map((p) => [p.lat, p.lng] as [number, number])), { padding: [40, 40], maxZoom: 16 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, map]);

  const focusKey = focus?.key;
  useEffect(() => {
    if (!focus) return;
    map.flyTo([focus.position.lat, focus.position.lng], focus.zoom ?? Math.max(map.getZoom(), 15), { duration: 0.6 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey, map]);

  // Keep tiles correct when the container changes size (drawers, tabs, sidebar).
  useEffect(() => {
    const el = map.getContainer();
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(el);
    return () => ro.disconnect();
  }, [map]);
  return null;
}

export default function LeafletMap({ markers = [], circles = [], polylines = [], onMapClick, fit, focus, follow, defaultCenter, defaultZoom = 12, className, crosshair }: MapViewProps) {
  const center = useMemo(() => defaultCenter ?? DEFAULT_CENTER, [defaultCenter]);
  return (
    <MapContainer
      center={[center.lat, center.lng]}
      zoom={defaultZoom}
      scrollWheelZoom
      className={cn("isolate size-full", crosshair && "[&_.leaflet-container]:cursor-crosshair", className)}
      style={crosshair ? { cursor: "crosshair" } : undefined}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        maxZoom={19}
      />
      {circles.map((c) => (
        <Circle
          key={c.id}
          center={[c.center.lat, c.center.lng]}
          radius={c.radius}
          pathOptions={{ color: c.color, fillColor: c.color, fillOpacity: c.fillOpacity ?? 0.12, weight: c.weight ?? 2, dashArray: c.dashed ? "6 6" : undefined }}
        >
          {c.label && <Tooltip direction="top">{c.label}</Tooltip>}
        </Circle>
      ))}
      {polylines.map((p) => (
        <Polyline
          key={p.id}
          positions={p.path.map((x) => [x.lat, x.lng] as [number, number])}
          pathOptions={{ color: p.color, weight: p.weight ?? 4, opacity: p.opacity ?? 0.9, dashArray: p.dashed ? "4 8" : undefined, lineCap: "round", lineJoin: "round" }}
        />
      ))}
      {markers.map((m) => (
        <Marker
          key={m.id}
          position={[m.position.lat, m.position.lng]}
          icon={iconFor(m.html)}
          zIndexOffset={m.zIndex ?? 0}
          title={m.title}
          keyboard={!!m.onClick}
          eventHandlers={m.onClick ? { click: () => m.onClick?.() } : undefined}
          bubblingMouseEvents={false}
        />
      ))}
      <Controller onMapClick={onMapClick} fit={fit} focus={focus} follow={follow} />
    </MapContainer>
  );
}
