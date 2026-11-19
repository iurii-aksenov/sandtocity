"use client";

import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import { Protocol } from "pmtiles";
import { HAS_COUNTRY_THEN, countryThenUrl, countryThenYear } from "@/lib/catalog";
import { readChromeInset, useChromeInset } from "@/lib/chrome";
import { SATELLITE_STYLE, UAE_BOUNDS } from "@/lib/site";
import { useI18n } from "./language";

let workerUrlSet = false;

function ensureMapLibreWorker() {
  if (workerUrlSet) return;
  // Two maps share the queue (old side and new side): the default 16 left tiles waiting.
  maplibregl.setMaxParallelImageRequests(32);
  maplibregl.setWorkerUrl(`/maplibre/maplibre-gl-worker.mjs?v=${maplibregl.getVersion()}`);
  if (HAS_COUNTRY_THEN) maplibregl.addProtocol("pmtiles", new Protocol().tile);
  workerUrlSet = true;
}

type Corner = [number, number, number, number];

type Props = {
  beforeSrc: string;
  afterSrc: string;
  /** Right side is the live ~0.5 m satellite instead of a winter frame. */
  sharpNow: boolean;
  bbox: Corner;
  /** Year of the left frame: picks the whole-country layer shown around it. */
  beforeYear: number;
  beforeLabel: string;
  afterLabel: string;
  pin?: { lng: number; lat: number; label: string } | null;
  /** Fly here on the live layer, including addresses with no winter frame. */
  lookAt?: { lng: number; lat: number } | null;
  /** Archive photos of this place, pinned where they were taken. */
  photos?: SwipePhoto[];
  activePhoto?: string | null;
  onPhoto?: (id: string) => void;
};

export type SwipePhoto = { id: string; lng: number; lat: number; src: string; years: string; label: string; color: string };

function corners(bbox: Corner): [[number, number], [number, number], [number, number], [number, number]] {
  const [minLng, minLat, maxLng, maxLat] = bbox;
  return [
    [minLng, maxLat],
    [maxLng, maxLat],
    [maxLng, minLat],
    [minLng, minLat],
  ];
}

/** Live imagery covers the whole country. Winter pixels only exist inside a story rectangle. */
const COUNTRY_BOUNDS: [[number, number], [number, number]] = [
  [UAE_BOUNDS[0][0] - 0.4, UAE_BOUNDS[0][1] - 0.4],
  [UAE_BOUNDS[1][0] + 0.4, UAE_BOUNDS[1][1] + 0.4],
];

/**
 * Outside a winter frame there are no old pixels. Showing today's picture there in full
 * colour reads as "1990 already had the Palm", so it is greyed and dimmed as context only.
 */
type RasterPaint = { "raster-saturation": number; "raster-opacity": number; "raster-brightness-max": number };
const CONTEXT_PAINT: RasterPaint = { "raster-saturation": -1, "raster-opacity": 0.35, "raster-brightness-max": 0.7 };
const LIVE_PAINT: RasterPaint = { "raster-saturation": 0, "raster-opacity": 1, "raster-brightness-max": 1 };

/** The live picture over a dark background; the country layer is added later by `putCountry`. */
function styleWith(paint: RasterPaint): maplibregl.StyleSpecification {
  const base = SATELLITE_STYLE as maplibregl.StyleSpecification;
  return {
    ...base,
    layers: [
      { id: "bg", type: "background", paint: { "background-color": "#0b1215" } },
      { id: "satellite", type: "raster", source: "satellite", paint },
    ],
  };
}

/**
 * The old side gets the whole-country Landsat winter over the greyed context, so outside the
 * place's frame it still shows the past (a different year, said in a caption), not today.
 * It replaces any older one and sits under the place's frame.
 */
function putCountry(map: maplibregl.Map, year: number) {
  if (!HAS_COUNTRY_THEN) return;
  if (map.getLayer("country")) map.removeLayer("country");
  if (map.getSource("country")) map.removeSource("country");
  map.addSource("country", { type: "raster", url: countryThenUrl(year), tileSize: 256 });
  map.addLayer(
    { id: "country", type: "raster", source: "country", paint: { "raster-resampling": "linear" } },
    map.getLayer("before") ? "before" : undefined,
  );
}

/** Winter frame on the left, live satellite (or another winter) on the right. Both zoom together. */
export default function CompareMap({
  beforeSrc,
  afterSrc,
  sharpNow,
  bbox,
  beforeYear,
  beforeLabel,
  afterLabel,
  pin,
  lookAt,
  photos = [],
  activePhoto = null,
  onPhoto,
}: Props) {
  const countryYear = countryThenYear(beforeYear);
  const { t } = useI18n();
  const inset = useChromeInset();
  const backRef = useRef<HTMLDivElement>(null);
  const frontRef = useRef<HTMLDivElement>(null);
  const back = useRef<maplibregl.Map | null>(null);
  const front = useRef<maplibregl.Map | null>(null);
  const beforeUrl = useRef(beforeSrc);
  const afterUrl = useRef(afterSrc);
  const sharpRef = useRef(sharpNow);
  const countryYearRef = useRef(countryYear);
  const bboxKey = `${bbox[0]}:${bbox[1]}:${bbox[2]}:${bbox[3]}`;
  const [pctKey, setPctKey] = useState(bboxKey);
  const [pct, setPct] = useState(50);
  const [touched, setTouched] = useState(false);
  if (pctKey !== bboxKey) {
    setPctKey(bboxKey);
    setPct(50);
  }
  const dragging = useRef(false);
  const holdView = useRef(false);

  // The frames are the point of the screen. MapLibre queues image sources behind the tiles
  // (16 requests at a time), so on a phone the old winter appeared last: start them right away.
  useEffect(() => {
    for (const src of [beforeSrc, sharpNow ? "" : afterSrc]) {
      if (!src) continue;
      // Same CORS mode as MapLibre's own request, so it is served from this download.
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = src;
    }
  }, [beforeSrc, afterSrc, sharpNow]);

  useEffect(() => {
    beforeUrl.current = beforeSrc;
    afterUrl.current = afterSrc;
    sharpRef.current = sharpNow;
  }, [beforeSrc, afterSrc, sharpNow]);

  useEffect(() => {
    const backEl = backRef.current;
    const frontEl = frontRef.current;
    if (!backEl || !frontEl) return;
    ensureMapLibreWorker();
    holdView.current = false;

    const center: [number, number] = [(bbox[0] + bbox[2]) / 2, (bbox[1] + bbox[3]) / 2];
    const shared = {
      center,
      zoom: 12,
      minZoom: 6,
      maxZoom: 19,
      maxBounds: COUNTRY_BOUNDS,
      attributionControl: false as const,
      scrollZoom: true,
      touchZoomRotate: true,
      doubleClickZoom: true,
      dragRotate: false,
      pitchWithRotate: false,
    };

    const backMap = new maplibregl.Map({
      ...shared,
      container: backEl,
      style: styleWith(sharpRef.current ? LIVE_PAINT : CONTEXT_PAINT),
    });
    const frontMap = new maplibregl.Map({
      ...shared,
      container: frontEl,
      // The country layer comes once the map has drawn: its first PMTiles reads are slow on a cold
      // edge and should not hold back the place's own frame.
      style: styleWith(CONTEXT_PAINT),
    });
    back.current = backMap;
    front.current = frontMap;

    backMap.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    const corner = backMap.getContainer().querySelector(".maplibregl-ctrl-top-right");
    if (corner instanceof HTMLElement) {
      corner.style.top = "46%";
      corner.style.right = "0.75rem";
      corner.style.transform = "translateY(-50%)";
    }

    const placeImage = (map: maplibregl.Map, id: string, url: string) => {
      const add = () => {
        if (map.getSource(id)) return;
        map.addSource(id, { type: "image", url, coordinates: corners(bbox) });
        map.addLayer({ id, type: "raster", source: id });
      };
      if (map.isStyleLoaded()) add();
      else map.once("load", add);
    };

    placeImage(frontMap, "before", beforeUrl.current);
    frontMap.once("idle", () => putCountry(frontMap, countryYearRef.current));
    if (!sharpRef.current) placeImage(backMap, "after", afterUrl.current);

    const sync = () => {
      frontMap.jumpTo({
        center: backMap.getCenter(),
        zoom: backMap.getZoom(),
        bearing: backMap.getBearing(),
      });
    };
    const fit = () => {
      if (holdView.current) return;
      const inset = readChromeInset();
      const h = backMap.getContainer().clientHeight || 800;
      const narrow = (backMap.getContainer().clientWidth || 1024) < 640;
      const box = new maplibregl.LngLatBounds([bbox[0], bbox[1]], [bbox[2], bbox[3]]);
      backMap.fitBounds(box, {
        padding: {
          top: Math.min(inset.top, h * 0.42),
          bottom: Math.min(inset.bottom, h * 0.42),
          left: narrow ? 16 : 56,
          right: narrow ? 56 : 88,
        },
        duration: 0,
      });
      sync();
    };
    if (backMap.isStyleLoaded()) fit();
    else backMap.once("load", fit);
    frontMap.once("load", sync);
    backMap.once("idle", sync);

    backMap.on("move", sync);
    backMap.on("dragstart", () => {
      holdView.current = true;
    });
    backMap.on("zoomstart", (event) => {
      if (event.originalEvent) holdView.current = true;
    });
    const ro = new ResizeObserver(() => fit());
    const header = document.querySelector("header");
    const footer = document.querySelector("footer");
    if (header) ro.observe(header);
    if (footer) ro.observe(footer);

    requestAnimationFrame(() => {
      backMap.resize();
      frontMap.resize();
      sync();
    });

    return () => {
      ro.disconnect();
      backMap.remove();
      frontMap.remove();
      back.current = null;
      front.current = null;
    };
    // bbox identity changes with the area; src swaps are handled below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bbox[0], bbox[1], bbox[2], bbox[3]]);

  useEffect(() => {
    const map = back.current;
    if (!map || !lookAt) return;
    holdView.current = true;
    // Zoom 15: a 30 m winter pixel is still readable. The point sits above the handle,
    // so the knob does not cover it.
    const go = () => map.flyTo({ center: [lookAt.lng, lookAt.lat], zoom: 15, offset: [0, -90], duration: 800 });
    if (map.isStyleLoaded()) go();
    else map.once("load", go);
  }, [lookAt]);

  useEffect(() => {
    const map = front.current;
    if (!map || !HAS_COUNTRY_THEN || countryYearRef.current === countryYear) return;
    countryYearRef.current = countryYear;
    const apply = () => putCountry(map, countryYear);
    if (map.isStyleLoaded()) apply();
    else map.once("load", apply);
  }, [countryYear]);

  useEffect(() => {
    const map = front.current;
    if (!map) return;
    const apply = () => {
      const src = map.getSource("before") as maplibregl.ImageSource | undefined;
      if (!src) return;
      src.updateImage({ url: beforeSrc, coordinates: corners(bbox) });
    };
    if (map.isStyleLoaded() && map.getSource("before")) apply();
    else map.once("idle", apply);
  }, [beforeSrc, bbox]);

  useEffect(() => {
    const map = back.current;
    if (!map) return;
    const apply = () => {
      if (map.getLayer("after")) map.removeLayer("after");
      if (map.getSource("after")) map.removeSource("after");
      const paint = sharpNow ? LIVE_PAINT : CONTEXT_PAINT;
      for (const key of Object.keys(paint) as (keyof RasterPaint)[]) {
        map.setPaintProperty("satellite", key, paint[key]);
      }
      if (sharpNow) return;
      map.addSource("after", { type: "image", url: afterSrc, coordinates: corners(bbox) });
      map.addLayer({ id: "after", type: "raster", source: "after" });
    };
    if (map.isStyleLoaded()) apply();
    else map.once("load", apply);
  }, [afterSrc, sharpNow, bbox]);

  useEffect(() => {
    if (!pin) return;
    // One marker per map: the left map is clipped over the right one, so a single marker
    // would vanish whenever the place is on the old-winter side.
    const markers = [back.current, front.current].flatMap((map) => {
      if (!map) return [];
      const el = document.createElement("div");
      el.className = "user-pin";
      el.title = pin.label;
      return [new maplibregl.Marker({ element: el, anchor: "center" }).setLngLat([pin.lng, pin.lat]).addTo(map)];
    });
    return () => {
      for (const marker of markers) marker.remove();
    };
  }, [pin]);

  const onPhotoRef = useRef(onPhoto);
  useEffect(() => {
    onPhotoRef.current = onPhoto;
  }, [onPhoto]);
  const photosKey = photos.map((p) => p.id).join(",");

  // Same pins as on the Photos map, one set per map for the same reason as the place pin.
  useEffect(() => {
    if (photos.length === 0) return;
    const markers = [back.current, front.current].flatMap((map) => {
      if (!map) return [];
      return photos.map((p) => {
        const el = document.createElement("button");
        el.type = "button";
        el.className = "photo-pin";
        el.dataset.id = p.id;
        el.setAttribute("aria-label", p.label);
        el.style.setProperty("--pin", p.color);
        const img = document.createElement("img");
        img.src = p.src;
        img.alt = "";
        img.draggable = false;
        const span = document.createElement("span");
        span.dir = "ltr";
        span.textContent = p.years;
        el.append(img, span);
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          onPhotoRef.current?.(p.id);
        });
        return new maplibregl.Marker({ element: el, anchor: "bottom" }).setLngLat([p.lng, p.lat]).addTo(map);
      });
    });
    return () => {
      for (const marker of markers) marker.remove();
    };
    // photosKey stands for the list; the objects are rebuilt on every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photosKey, bboxKey]);

  useEffect(() => {
    for (const map of [back.current, front.current]) {
      map?.getContainer().querySelectorAll<HTMLElement>(".photo-pin").forEach((el) => {
        el.classList.toggle("is-active", el.dataset.id === activePhoto);
      });
    }
  }, [activePhoto, photosKey, bboxKey]);

  const setFromClientX = (clientX: number) => {
    const el = backRef.current?.parentElement;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setPct(Math.min(96, Math.max(4, ((clientX - r.left) / r.width) * 100)));
  };

  return (
    <div dir="ltr" className="compare-map absolute inset-0" aria-label={t.compare}>
      <div className="absolute inset-0">
        <div ref={backRef} className="h-full w-full" />
      </div>
      <div
        className="pointer-events-none absolute inset-0"
        style={{ clipPath: `inset(0 ${100 - pct}% 0 0)` }}
      >
        <div ref={frontRef} className="h-full w-full" />
      </div>
      <div
        data-swipe-handle
        role="slider"
        tabIndex={0}
        aria-label={t.compare}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        aria-valuetext={`${beforeLabel} | ${sharpNow ? t.now : afterLabel}`}
        className="absolute inset-y-0 z-10 w-14 -translate-x-1/2 cursor-col-resize touch-none outline-none [&:focus-visible_.knob]:ring-2 [&:focus-visible_.knob]:ring-sand"
        style={{ left: `${pct}%` }}
        onPointerDown={(e) => {
          dragging.current = true;
          setTouched(true);
          e.currentTarget.setPointerCapture(e.pointerId);
          e.preventDefault();
          e.stopPropagation();
          setFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (dragging.current) setFromClientX(e.clientX);
        }}
        onPointerUp={() => {
          dragging.current = false;
        }}
        onPointerCancel={() => {
          dragging.current = false;
        }}
        onKeyDown={(e) => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
          e.preventDefault();
          setTouched(true);
          const step = e.key === "ArrowLeft" ? -4 : 4;
          setPct((p) => Math.min(96, Math.max(4, p + step)));
        }}
      >
        <div className="pointer-events-none absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_18px_rgba(0,0,0,0.55)]" />
        <div
          className="pointer-events-none absolute left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2"
          style={{ top: `calc(${inset.top}px + (100% - ${inset.top + inset.bottom}px) / 2)` }}
        >
          <span className="rounded-full bg-ink/80 px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums text-sand shadow-lg backdrop-blur-md">
            {beforeLabel}
          </span>
          <span className="knob grid size-11 place-items-center rounded-full border-2 border-white bg-ink/80 text-white shadow-xl backdrop-blur-md">
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m9 7-5 5 5 5M15 7l5 5-5 5" />
            </svg>
          </span>
          <span className="rounded-full bg-ink/80 px-2.5 py-1 font-mono text-[11px] font-medium uppercase tabular-nums text-gulf shadow-lg backdrop-blur-md">
            {sharpNow ? t.now : afterLabel}
          </span>
        </div>
        {HAS_COUNTRY_THEN && (
          <span
            className="pointer-events-none absolute right-full mr-3 max-w-[40vw] truncate rounded-full bg-ink/70 px-2.5 py-0.5 text-[11px] text-white/80 backdrop-blur-md"
            style={{ bottom: `calc(${inset.bottom}px + 12px)` }}
          >
            {t.countryThen(countryYear)}
          </span>
        )}
        {!touched && (
          <span
            className="pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-ink/70 px-2.5 py-0.5 text-[11px] text-white/80 backdrop-blur-md motion-safe:animate-pulse"
            style={{ top: `calc(${inset.top}px + (100% - ${inset.top + inset.bottom}px) / 2 + 34px)` }}
          >
            {t.dragHint}
          </span>
        )}
      </div>
    </div>
  );
}
