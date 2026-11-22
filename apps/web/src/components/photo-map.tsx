"use client";

import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import { Protocol } from "pmtiles";
import { photoMidYear, photoThumb, photoYears, titleWithYears, yearColor, type ArchivePhoto } from "@/lib/archive";
import { HAS_COUNTRY_THEN, countryThenUrl, countryThenYear } from "@/lib/catalog";
import { useChromeInset } from "@/lib/chrome";
import { dirFor } from "@/lib/locale";
import { photoCopy } from "@/lib/photo-copy";
import { SATELLITE_STYLE, UAE_BOUNDS, UAE_CENTER } from "@/lib/site";
import Compass from "./compass";
import { useI18n } from "./language";

let protocolAdded = false;
let workerUrlSet = false;

function ensureMapLibreWorker() {
  if (workerUrlSet) return;
  maplibregl.setWorkerUrl(`/maplibre/maplibre-gl-worker.mjs?v=${maplibregl.getVersion()}`);
  workerUrlSet = true;
}

const M_PER_DEG = 111_320;
/** Photos up to this year can be shown on the whole-UAE Landsat layer of their time (on request). */
const THEN_UNTIL = 2003;
type GeoJSONFeature = { type: "Feature"; properties: Record<string, never>; geometry: { type: "Polygon"; coordinates: [number, number][][] } };

/** Photos as small dots with a direction tick (PastVu, Mapillary) or as thumbnails. */
export type MarkerStyle = "dots" | "thumbs";

/**
 * Which way the camera looked: the stored bearing, else the direction to the subject.
 * Orbital shots and photos with no direction get none.
 */
function lookDirection(photo: ArchivePhoto): { bearing: number; dist: number; kx: number } | null {
  if (photo.kind === "orbital") return null;
  const { lat, lng } = photo.shotFrom;
  const kx = M_PER_DEG * Math.cos((lat * Math.PI) / 180);
  const dx = (photo.subject.lng - lng) * kx;
  const dy = (photo.subject.lat - lat) * M_PER_DEG;
  const dist = Math.hypot(dx, dy);
  const bearing = photo.bearing ?? (dist > 30 ? (Math.atan2(dx, dy) * 180) / Math.PI : null);
  return bearing == null ? null : { bearing, dist, kx };
}

/** A dot's thumbnail waits in data-src until it is first shown. */
function loadPeek(el: HTMLElement) {
  const img = el.querySelector<HTMLImageElement>("img[data-src]");
  if (!img?.dataset.src) return;
  img.src = img.dataset.src;
  img.removeAttribute("data-src");
}

/** Where the camera looked, as a 50° wedge from the shot point (PastVu-style). */
function viewCone(photo: ArchivePhoto): GeoJSONFeature | null {
  const look = lookDirection(photo);
  if (!look) return null;
  const { lat, lng } = photo.shotFrom;
  const { bearing, dist, kx } = look;
  const radius = Math.min(3000, Math.max(250, dist || 400));
  const ring: [number, number][] = [[lng, lat]];
  for (let a = bearing - 25; a <= bearing + 25; a += 5) {
    const r = (a * Math.PI) / 180;
    ring.push([lng + (Math.sin(r) * radius) / kx, lat + (Math.cos(r) * radius) / M_PER_DEG]);
  }
  ring.push([lng, lat]);
  return { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [ring] } };
}

/**
 * Room for the camera → subject frame: the header and footer, plus the photo card on whichever
 * side leaves the most map free (beside it on wide screens, below it on phones).
 */
function framePadding(m: maplibregl.Map, inset: { top: number; bottom: number }) {
  const gap = 40;
  const box = m.getContainer().getBoundingClientRect();
  const base = { top: inset.top, bottom: inset.bottom, left: gap, right: gap };
  // The photo list on wide screens is always there at one side: keep the frame clear of it.
  const list = document.querySelector("[data-photo-list]")?.getBoundingClientRect();
  if (list && list.width > 0) {
    if (list.left - box.left > box.width / 2) base.right = box.right - list.left + gap;
    else base.left = list.right - box.left + gap;
  }
  const card = document.querySelector("[data-photo-card]")?.getBoundingClientRect();
  if (!card || card.width === 0) return base;
  const options = [
    { ...base, left: Math.max(base.left, card.right - box.left + gap) },
    { ...base, right: Math.max(base.right, box.right - card.left + gap) },
    { ...base, top: Math.max(base.top, card.bottom - box.top + gap) },
    { ...base, bottom: Math.max(base.bottom, box.bottom - card.top + gap) },
  ];
  // The side whose free rectangle is the least cramped.
  const fit = (p: typeof base) => Math.min(box.width - p.left - p.right, box.height - p.top - p.bottom);
  const best = options.reduce((a, b) => (fit(b) > fit(a) ? b : a));
  // fitBounds ignores the call when padding leaves no room; then at least clear the header and footer.
  return fit(best) >= 80 ? best : fit(base) >= 80 ? base : { top: gap, bottom: gap, left: gap, right: gap };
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
  /** False while the photo card is hidden: the selected spot then shows its thumbnail on the map. */
  cardOpen?: boolean;
  /** Tapping the selected photo again while its card is hidden brings the card back. */
  onOpenCard?: () => void;
  /** Dots or thumbnails; the switch is on the bottom panel. */
  markerStyle?: MarkerStyle;
};

export default function PhotoMap({ photos, selectedId, onSelect, focus, userPin, frameUser, cardOpen = true, onOpenCard, markerStyle = "dots" }: Props) {
  const { locale, t } = useI18n();
  const shell = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  /** The same map as state, for the compass. */
  const [mapState, setMapState] = useState<maplibregl.Map | null>(null);
  const markers = useRef<maplibregl.Marker[]>([]);
  const userMarker = useRef<maplibregl.Marker | null>(null);
  const lineReady = useRef(false);
  // Today's picture by default, so it is clear where a photo is; the old layer is one tap away.
  const [thenFor, setThenFor] = useState<string | null>(null);
  const inset = useChromeInset();
  const insetRef = useRef(inset);
  const selected = photos.find((p) => p.id === selectedId) ?? null;
  const thenYear =
    HAS_COUNTRY_THEN && selected && photoMidYear(selected) <= THEN_UNTIL ? countryThenYear(photoMidYear(selected)) : null;
  const showThen = thenYear != null && thenFor === selectedId;
  const onSelectRef = useRef(onSelect);
  const onOpenCardRef = useRef(onOpenCard);
  const selectedRef = useRef(selectedId);
  const cardOpenRef = useRef(cardOpen);
  /** The selection and card state the camera last framed, so restyling pins does not move it. */
  const framed = useRef<{ id: string | null; open: boolean }>({ id: null, open: false });
  /** False until this map has seen its first emirate focus. */
  const focusSeen = useRef(false);
  /** The map opened on a photo (a link to it), not on the whole UAE. */
  const opensOnPhoto = useRef(photos.some((p) => p.id === selectedId));

  useEffect(() => {
    onSelectRef.current = onSelect;
    onOpenCardRef.current = onOpenCard;
    selectedRef.current = selectedId;
    cardOpenRef.current = cardOpen;
  }, [onSelect, onOpenCard, selectedId, cardOpen]);

  useEffect(() => {
    insetRef.current = inset;
  }, [inset]);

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
      // The panel at the bottom already carries the full credit line, Esri included.
      attributionControl: false,
    });
    m.addControl(new maplibregl.NavigationControl({ showCompass: false, visualizePitch: false }), "top-right");
    // Direction ticks on the dots point at the ground, so they turn with the map.
    const container = m.getContainer();
    m.on("rotate", () => container.style.setProperty("--map-bearing", `${m.getBearing()}deg`));
    const corner = m.getContainer().querySelector(".maplibregl-ctrl-top-right");
    if (corner instanceof HTMLElement) {
      corner.style.top = "46%";
      corner.style.transform = "translateY(-50%)";
      // The photo list (wide screens) sits at the inline end, which is this right side in left-to-right languages.
      if (document.documentElement.dir !== "rtl") corner.style.setProperty("right", "calc(0.75rem + var(--photo-list-room, 0px))", "important");
    }
    map.current = m;
    // A new map has framed nothing yet (React may build it twice in development).
    framed.current = { id: null, open: false };
    focusSeen.current = false;

    m.on("load", () => {
      m.addSource("look-line", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      m.addSource("look-cone", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      m.addLayer({
        id: "look-cone",
        type: "fill",
        source: "look-cone",
        paint: { "fill-color": "#d3b98a", "fill-opacity": 0.4 },
      });
      // A dark halo under a bright edge, so the wedge stays sharp on any satellite picture.
      m.addLayer({
        id: "look-cone-halo",
        type: "line",
        source: "look-cone",
        layout: { "line-join": "round" },
        paint: { "line-color": "#07100b", "line-width": 4.5, "line-opacity": 0.6 },
      });
      m.addLayer({
        id: "look-cone-edge",
        type: "line",
        source: "look-cone",
        layout: { "line-join": "round" },
        paint: { "line-color": "#efebe2", "line-width": 2 },
      });
      m.addLayer({
        id: "look-line",
        type: "line",
        source: "look-line",
        paint: {
          "line-color": "#d3b98a",
          "line-width": 2,
          "line-dasharray": [2, 2],
          "line-opacity": 0.85,
        },
      });
      lineReady.current = true;
    });

    requestAnimationFrame(() => m.resize());
    setMapState(m);
    return () => {
      setMapState(null);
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
    const first = !focusSeen.current;
    focusSeen.current = true;
    // A link to one photo opens the map already framed on it: flying to its emirate would cut that short.
    if (first && opensOnPhoto.current) return;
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

    const dots = markerStyle === "dots";
    for (const photo of photos) {
      const el = document.createElement("button");
      el.type = "button";
      const label = photoCopy(locale, photo.id)?.title ?? photo.title;
      el.setAttribute("aria-label", titleWithYears(label, photo, ", ", true));
      el.style.setProperty("--pin", yearColor(photo.year));
      el.dataset.id = photo.id;
      const thumb = `<img ${dots ? "data-src" : "src"}="${photoThumb(photo)}" alt="" draggable="false" /><span dir="ltr">${photoYears(photo)}</span>`;
      if (dots) {
        // A coloured dot, a tick for the camera's direction, and the thumbnail on hover or when picked.
        const look = lookDirection(photo);
        el.className = "photo-dot";
        if (look) el.style.setProperty("--bearing", `${look.bearing}deg`);
        // The thumbnail goes on the side away from the view wedge, so it does not hide where it starts.
        if (look && Math.cos((look.bearing * Math.PI) / 180) > 0) el.classList.add("peek-below");
        el.innerHTML = `${look ? '<i class="photo-dot-tick"></i>' : ""}<b class="photo-dot-core"></b><span class="photo-dot-peek">${thumb}</span>`;
        // Load the thumbnail only once someone looks at it: 44 pictures for one hover is waste.
        el.addEventListener("pointerenter", () => loadPeek(el), { once: true });
      } else {
        el.className = "photo-pin";
        el.innerHTML = thumb;
      }
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        if (photo.id === selectedRef.current && !cardOpenRef.current) onOpenCardRef.current?.();
        else onSelectRef.current(photo.id);
      });
      markers.current.push(
        new maplibregl.Marker({ element: el, anchor: dots ? "center" : "bottom" })
          .setLngLat([photo.shotFrom.lng, photo.shotFrom.lat])
          .addTo(m),
      );
    }
  }, [photos, locale, markerStyle]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const photo = photos.find((p) => p.id === selectedId) ?? null;

    for (const mk of markers.current) {
      const el = mk.getElement();
      const active = el.dataset.id === selectedId;
      el.classList.toggle("is-active", active);
      // With the card hidden, the picked dot shows its picture; a tap on it brings the card back.
      el.classList.toggle("is-peek", active && !cardOpen);
      if (active && !cardOpen) loadPeek(el);
    }

    const applyLine = () => {
      const src = m.getSource("look-line") as maplibregl.GeoJSONSource | undefined;
      if (!src) return;
      const cone = photo ? viewCone(photo) : null;
      (m.getSource("look-cone") as maplibregl.GeoJSONSource | undefined)?.setData({
        type: "FeatureCollection",
        features: cone ? [cone] : [],
      });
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

    // Frame a new pick, or the same one when its card comes or goes; restyling the pins leaves
    // the camera alone.
    const last = framed.current;
    const reframe = last.id !== selectedId || cardOpen !== last.open;
    framed.current = { id: selectedId, open: cardOpen };
    // Only frame a pin when it belongs to the current filtered set
    if (reframe && !frameUser && photo && photos.some((p) => p.id === photo.id)) {
      const from: [number, number] = [photo.shotFrom.lng, photo.shotFrom.lat];
      const to: [number, number] = [photo.subject.lng, photo.subject.lat];
      // Not LngLatBounds(from, to): that reads them as south-west and north-east, so a camera east
      // of its subject makes a box the long way round the globe and the map zooms out to the UAE.
      const bounds = new maplibregl.LngLatBounds(from, from).extend(to);
      const view = m.getBounds();
      // Card hidden: someone is looking around, so keep their view unless the shot is off screen.
      if (!cardOpen && view.contains(from) && view.contains(to)) return;
      // Wait a frame so the photo card is laid out, then frame the shot beside it, not under it.
      requestAnimationFrame(() => m.fitBounds(bounds, { padding: framePadding(m, insetRef.current), maxZoom: 13.5, duration: 900 }));
    }
  }, [selectedId, photos, frameUser, cardOpen, markerStyle]);

  // On request, under a photo from before 2004: the whole-UAE winter of 1990 or 2000 instead of today.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const apply = () => {
      if (m.getLayer("country")) m.removeLayer("country");
      if (m.getSource("country")) m.removeSource("country");
      if (!showThen || thenYear == null) return;
      m.addSource("country", { type: "raster", url: countryThenUrl(thenYear), tileSize: 256 });
      m.addLayer(
        { id: "country", type: "raster", source: "country", paint: { "raster-resampling": "linear" } },
        m.getLayer("look-cone") ? "look-cone" : undefined,
      );
    };
    if (lineReady.current) apply();
    else m.once("load", apply);
  }, [showThen, thenYear]);

  return (
    <div className="photo-map absolute inset-0" aria-label={t.mapLabel}>
      <div ref={shell} className="h-full w-full" />
      {/* Above the zoom buttons, which move aside for the photo list in left-to-right languages. */}
      <Compass
        map={mapState}
        label={t.north}
        style={{ top: "calc(46% - 5.25rem)", right: dirFor(locale) === "rtl" ? "0.75rem" : "calc(0.75rem + var(--photo-list-room, 0px))" }}
      />
      {thenYear != null && selectedId && (
        <button
          type="button"
          onClick={() => setThenFor(showThen ? null : selectedId)}
          aria-pressed={showThen}
          // Just under the header, on the side away from the photo card (which sits at the start).
          // Beside the photo list when it is open (wide screens).
          style={{ top: inset.top - 4, insetInlineEnd: "calc(0.75rem + var(--photo-list-room, 0px))" }}
          className="absolute z-10 rounded-full border border-white/20 bg-ink/75 px-3 py-1 text-[11px] text-white/85 shadow-lg backdrop-blur-md hover:bg-ink"
        >
          {showThen ? t.photoMapThen(thenYear) : t.photoMapToday(thenYear)}
        </button>
      )}
    </div>
  );
}
