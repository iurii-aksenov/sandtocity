"use client";

import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import { Protocol } from "pmtiles";
import type { ArchivePhoto } from "@/lib/archive";
import { photoCopy } from "@/lib/photo-copy";
import { SATELLITE_STYLE, UAE_BOUNDS, UAE_CENTER } from "@/lib/site";
import { useI18n } from "./language";

let protocolAdded = false;
let workerUrlSet = false;

function ensureMapLibreWorker() {
  if (workerUrlSet) return;
  maplibregl.setWorkerUrl(`/maplibre/maplibre-gl-worker.mjs?v=${maplibregl.getVersion()}`);
  workerUrlSet = true;
}

type Props = {
  photos: ArchivePhoto[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Optional fly-to when emirate changes */
  focus?: { center: [number, number]; zoom: number } | null;
  userPin?: { lng: number; lat: number; label: string } | null;
  /** When true, the camera stays on the user's pin instead of a photo. */
  frameUser?: boolean;
};

export default function PhotoMap({ photos, selectedId, onSelect, focus, userPin, frameUser }: Props) {
  const { locale, t } = useI18n();
  const shell = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const markers = useRef<maplibregl.Marker[]>([]);
  const userMarker = useRef<maplibregl.Marker | null>(null);
  const lineReady = useRef(false);
  const onSelectRef = useRef(onSelect);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    if (!shell.current) return;
    ensureMapLibreWorker();
    if (!protocolAdded) {
      maplibregl.addProtocol("pmtiles", new Protocol().tile);
      protocolAdded = true;
    }

    const m = new maplibregl.Map({
      container: shell.current,
      style: SATELLITE_STYLE as maplibregl.StyleSpecification,
      center: UAE_CENTER,
      zoom: 7.2,
      minZoom: 5.5,
      maxZoom: 19,
      scrollZoom: true,
      touchZoomRotate: true,
      doubleClickZoom: true,
      maxBounds: [
        [UAE_BOUNDS[0][0] - 0.3, UAE_BOUNDS[0][1] - 0.3],
        [UAE_BOUNDS[1][0] + 0.3, UAE_BOUNDS[1][1] + 0.3],
      ],
      attributionControl: { compact: true },
    });
    m.addControl(new maplibregl.NavigationControl({ showCompass: false, visualizePitch: false }), "top-right");
    const corner = m.getContainer().querySelector(".maplibregl-ctrl-top-right");
    if (corner instanceof HTMLElement) {
      corner.style.top = "46%";
      corner.style.right = "0.75rem";
      corner.style.transform = "translateY(-50%)";
    }
    map.current = m;

    m.on("load", () => {
      m.addSource("look-line", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      m.addLayer({
        id: "look-line",
        type: "line",
        source: "look-line",
        paint: {
          "line-color": "#e4c48a",
          "line-width": 2,
          "line-dasharray": [2, 2],
          "line-opacity": 0.85,
        },
      });
      lineReady.current = true;
    });

    requestAnimationFrame(() => m.resize());
    return () => {
      markers.current.forEach((mk) => mk.remove());
      markers.current = [];
      userMarker.current?.remove();
      userMarker.current = null;
      m.remove();
      map.current = null;
      lineReady.current = false;
    };
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m || !focus || frameUser) return;
    m.flyTo({ center: focus.center, zoom: focus.zoom, duration: 900 });
  }, [focus, frameUser]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    userMarker.current?.remove();
    userMarker.current = null;
    if (!userPin) return;
    const el = document.createElement("div");
    el.className = "user-pin";
    el.title = userPin.label;
    userMarker.current = new maplibregl.Marker({ element: el, anchor: "center" })
      .setLngLat([userPin.lng, userPin.lat])
      .addTo(m);
    if (frameUser) m.flyTo({ center: [userPin.lng, userPin.lat], zoom: 16.5, duration: 900 });
  }, [userPin, frameUser]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    markers.current.forEach((mk) => mk.remove());
    markers.current = [];

    for (const photo of photos) {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "photo-pin";
      const label = photoCopy(locale, photo.id)?.title ?? photo.title;
      el.setAttribute("aria-label", `${label}, ${photo.year}`);
      el.dataset.id = photo.id;
      el.innerHTML = `<img src="${photo.src}" alt="" draggable="false" /><span>${photo.year}</span>`;
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        onSelectRef.current(photo.id);
      });
      markers.current.push(
        new maplibregl.Marker({ element: el, anchor: "bottom" })
          .setLngLat([photo.shotFrom.lng, photo.shotFrom.lat])
          .addTo(m),
      );
    }
  }, [photos, locale]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const photo = photos.find((p) => p.id === selectedId) ?? null;

    for (const mk of markers.current) {
      mk.getElement().classList.toggle("is-active", mk.getElement().dataset.id === selectedId);
    }

    const applyLine = () => {
      const src = m.getSource("look-line") as maplibregl.GeoJSONSource | undefined;
      if (!src) return;
      if (!photo) {
        src.setData({ type: "FeatureCollection", features: [] });
        return;
      }
      src.setData({
        type: "FeatureCollection",
        features: [
          {
            type: "Feature",
            properties: {},
            geometry: {
              type: "LineString",
              coordinates: [
                [photo.shotFrom.lng, photo.shotFrom.lat],
                [photo.subject.lng, photo.subject.lat],
              ],
            },
          },
        ],
      });
    };

    if (lineReady.current) applyLine();
    else m.once("load", applyLine);

    // Only frame a pin when it belongs to the current filtered set
    if (!frameUser && photo && photos.some((p) => p.id === photo.id)) {
      const bounds = new maplibregl.LngLatBounds(
        [photo.shotFrom.lng, photo.shotFrom.lat],
        [photo.subject.lng, photo.subject.lat],
      );
      m.fitBounds(bounds, { padding: 110, maxZoom: 13.5, duration: 900 });
    }
  }, [selectedId, photos, frameUser]);

  return (
    <div className="photo-map absolute inset-0" aria-label={t.mapLabel}>
      <div ref={shell} className="h-full w-full" />
    </div>
  );
}
