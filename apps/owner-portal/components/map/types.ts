export interface LatLng {
  lat: number;
  lng: number;
}

/** A marker whose look is plain HTML (shared by the Leaflet and Google adapters). */
export interface MapMarker {
  id: string;
  position: LatLng;
  html: string;
  title?: string;
  zIndex?: number;
  onClick?: () => void;
}

export interface MapCircle {
  id: string;
  center: LatLng;
  radius: number;
  color: string;
  fillOpacity?: number;
  dashed?: boolean;
  weight?: number;
  label?: string;
}

export interface MapPolyline {
  id: string;
  path: LatLng[];
  color: string;
  weight?: number;
  opacity?: number;
  dashed?: boolean;
}

export interface MapViewProps {
  markers?: MapMarker[];
  circles?: MapCircle[];
  polylines?: MapPolyline[];
  onMapClick?: (p: LatLng) => void;
  /** Fit the view to these points whenever `key` changes. */
  fit?: { key: string; points: LatLng[] } | null;
  /** Pan/zoom to a point whenever `key` changes. */
  focus?: { key: string; position: LatLng; zoom?: number } | null;
  /** Keep this point in the middle of the view as it moves (route playback). null = stop following. */
  follow?: LatLng | null;
  defaultCenter?: LatLng;
  defaultZoom?: number;
  className?: string;
  crosshair?: boolean;
}

/** Bhubaneswar — a sensible default before there is any data. */
export const DEFAULT_CENTER: LatLng = { lat: 20.2961, lng: 85.8245 };
