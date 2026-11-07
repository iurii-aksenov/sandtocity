"use client";

import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import { Protocol } from "pmtiles";
import { BASEMAP_STYLE, DUBAI_BOUNDS, DUBAI_CENTER, TILES_URL } from "@/lib/site";

let protocolAdded = false;
let workerUrlSet = false;

/** Turbopack/Next rewrite import.meta.url, so MapLibre can't find its sibling worker. */
function ensureMapLibreWorker() {
  if (workerUrlSet) return;
  // Served from apps/web/public/maplibre (same-origin; self-contained in maplibre-gl ≥6.16).
  maplibregl.setWorkerUrl(`/maplibre/maplibre-gl-worker.mjs?v=${maplibregl.getVersion()}`);
  workerUrlSet = true;
}

type Props = {
  year: number;
  onPick?: (lngLat: { lng: number; lat: number }) => void;
};

/**
 * Basemap + (from week 3) one raster PMTiles layer per timeline frame:
 *   `${TILES_URL}/frames/${year}.pmtiles`
 */
export default function MapView({ year, onPick }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const onPickRef = useRef(onPick);

  useEffect(() => {
    onPickRef.current = onPick;
  }, [onPick]);

  useEffect(() => {
    if (!container.current) return;
    ensureMapLibreWorker();
    if (!protocolAdded) {
      maplibregl.addProtocol("pmtiles", new Protocol().tile);
      protocolAdded = true;
    }
    const m = new maplibregl.Map({
      container: container.current,
      style: BASEMAP_STYLE,
      center: DUBAI_CENTER,
      zoom: 9.5,
      minZoom: 8,
      maxZoom: 16,
      maxBounds: [
        [DUBAI_BOUNDS[0][0] - 0.5, DUBAI_BOUNDS[0][1] - 0.5],
        [DUBAI_BOUNDS[1][0] + 0.5, DUBAI_BOUNDS[1][1] + 0.5],
      ],
      attributionControl: { compact: true },
    });
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    m.on("click", (e) => onPickRef.current?.(e.lngLat));
    map.current = m;
    // MapLibre flips the container to position:relative; resize after layout.
    requestAnimationFrame(() => m.resize());
    return () => {
      m.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m || !TILES_URL) return; // no tiles published yet
    const apply = () => {
      const id = "frame";
      if (m.getLayer(id)) m.removeLayer(id);
      if (m.getSource(id)) m.removeSource(id);
      m.addSource(id, {
        type: "raster",
        url: `pmtiles://${TILES_URL}/frames/${year}.pmtiles`,
        tileSize: 256,
        attribution: "Copernicus Sentinel / Landsat",
      });
      m.addLayer({ id, type: "raster", source: id, paint: { "raster-fade-duration": 0 } });
    };
    if (m.isStyleLoaded()) apply();
    else m.once("load", apply);
  }, [year]);

  // Outer shell keeps absolute fill; inner gets maplibregl-map (position:relative).
  return (
    <div className="absolute inset-0" aria-label="Map of Dubai">
      <div ref={container} className="h-full w-full" />
    </div>
  );
}
