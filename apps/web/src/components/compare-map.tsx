"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import * as maplibregl from "maplibre-gl";
import { CITY_LAYERS, COUNTRY_AROUND, DETAIL, HAS_COUNTRY_THEN, cityThenTiles, cityThenYear, cityThenZooms, countryThenUrl, countryThenYear, detailUrls } from "@/lib/catalog";
import { PHOTO_CARD_ROW, readChromeInset, useChromeInset } from "@/lib/chrome";
import { SOFT, soft, softProtocol, tileProtocol } from "@/lib/map-sources";
import type { ViewBounds, ViewFeature } from "@/lib/photo-view";
import { SATELLITE_STYLE, UAE_BOUNDS } from "@/lib/site";
import { WIDE_BOX, filmSrc } from "@/lib/uae55-film";
import Compass from "./compass";
import { useI18n } from "./language";
import "./compare-map.css";

let workerUrlSet = false;

function ensureMapLibreWorker() {
  if (workerUrlSet) return;
  // Two maps share the queue (old side and new side): the default 16 left tiles waiting.
  maplibregl.setMaxParallelImageRequests(32);
  maplibregl.setWorkerUrl(`/maplibre/maplibre-gl-worker.mjs?v=${maplibregl.getVersion()}`);
  if (HAS_COUNTRY_THEN) maplibregl.addProtocol("pmtiles", tileProtocol());
  maplibregl.addProtocol(SOFT.replace("://", ""), softProtocol);
  workerUrlSet = true;
}

/** Marks the map's flights to where the visitor asked to look (see `report`). */
const ASKED = { asked: true };

type Corner = [number, number, number, number];

export type SidePick = { label: string; value: string; options: { value: string; label: string }[]; onChange: (value: string) => void };

/** A year label that is also a native year menu (phones show their own list). Taps never start a drag. */
function YearLabel({ pick, className, children }: { pick?: SidePick; className: string; children: ReactNode }) {
  if (!pick) return <span className={className}>{children}</span>;
  return (
    <label className={`pointer-events-auto relative inline-flex cursor-pointer items-center gap-1 transition hover:bg-white/[0.06] ${className}`}>
      <span className="sr-only">{pick.label}</span>
      <span aria-hidden>{children}</span>
      <svg width="10" height="10" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="opacity-70">
        <path d="m7 10 5 5 5-5" />
      </svg>
      <select
        value={pick.value}
        onChange={(e) => pick.onChange(e.target.value)}
        onPointerDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
        className="absolute inset-0 cursor-pointer appearance-none opacity-0"
      >
        {pick.options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

type Props = {
  beforeSrc: string;
  afterSrc: string;
  /** Right side is the live ~0.5 m satellite instead of a winter frame. */
  sharpNow: boolean;
  bbox: Corner;
  /** Year of the left frame: picks the whole-country layer shown around it. */
  beforeYear: number;
  /** Year of the right frame: around it the regional layers of that year, unless `sharpNow`. */
  afterYear: number;
  beforeLabel: string;
  afterLabel: string;
  /** The labels beside the line open a year menu: the left winter, and "now" or a winter on the right. */
  beforePick?: SidePick;
  afterPick?: SidePick;
  pin?: { lng: number; lat: number; label: string } | null;
  /**
   * Fly here on the live layer, including addresses with no winter frame. `zoom`: this exact view at
   * once, with no flight (the film over the map ends on it). A `box`: an open photo's view, framed
   * beside its card.
   */
  lookAt?: LookAt | null;
  /** Archive photos of this place, pinned where they were taken. */
  photos?: SwipePhoto[];
  activePhoto?: string | null;
  /** The active photo's wedge and camera → subject line, drawn on both sides. */
  photoView?: PhotoView;
  onPhoto?: (id: string) => void;
  /** The other places: outlined on both sides, their winter of the same year on the old side. */
  neighbours?: Neighbour[];
  /** A neighbour's outline was tapped: make it the main place. */
  onPickPlace?: (id: string) => void;
  /** The map centre moved over another place: it becomes the open one, the view stays where it is. */
  onEnterPlace?: (id: string) => void;
  /** The winter that plays next: loaded ahead, unseen. Null when nothing plays. */
  nextYear?: number | null;
  /** The old side has everything of this year (and of `nextYear`) on screen. */
  onSettled?: (year: number) => void;
};


export type LookAt = { lng: number; lat: number; zoom?: number } | ViewBounds;

/** Dashed outlines of the neighbouring places. Off for now: they read as seams. */
const SHOW_OUTLINES = false;
/** `src` is empty when the place has no winter near this year: then only its outline shows. */
export type Neighbour = { id: string; bbox: Corner; src: string; name: string };

/**
 * A photo as a dot on the camera spot (PastVu, Mapillary): a tick for the way it looked, its thumbnail
 * on hover. `peekBelow`: the thumbnail goes on the side away from the view wedge.
 */
export type SwipePhoto = {
  id: string;
  lng: number;
  lat: number;
  src: string;
  label: string;
  color: string;
  bearing: number | null;
  peekBelow: boolean;
};

/** Two photo dots closer than this (pixels) would cover each other: only one is drawn. */
const DOT_GAP = 18;

/** The open photo's view: a wedge from the camera and a dashed line to what it shows. */
export type PhotoView = { cone: ViewFeature | null; line: ViewFeature } | null;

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
 * The live picture in full colour over a dark background, on both sides: the map is never greyed
 * or dimmed. Around a winter frame the regional layers of that year (`putCity`) cover it.
 */
function liveStyle(): maplibregl.StyleSpecification {
  const base = SATELLITE_STYLE as maplibregl.StyleSpecification;
  return {
    ...base,
    layers: [
      { id: "bg", type: "background", paint: { "background-color": "#0a0a0a" } },
      { id: "satellite", type: "raster", source: "satellite" },
    ],
  };
}

/**
 * The old side gets the whole-country Landsat winter over the live picture, so outside the
 * place's frame it still shows the past (a different year, said in a caption), not today.
 * It replaces any older one and sits under the place's frame.
 */
function putCountry(map: maplibregl.Map, year: number) {
  if (!HAS_COUNTRY_THEN || !COUNTRY_AROUND) return;
  if (map.getLayer("country")) map.removeLayer("country");
  if (map.getSource("country")) map.removeSource("country");
  map.addSource("country", { type: "raster", url: countryThenUrl(year), tileSize: 256 });
  // Under the neighbours' frames, their outlines and the place's own frame.
  map.addLayer(
    { id: "country", type: "raster", source: "country", paint: { "raster-resampling": "linear" } },
    firstAbove(map, "country"),
  );
}

/** The first layer drawn over the given then-layer: the city layer over the country, frames over both. */
function firstAbove(map: maplibregl.Map, kind: "country" | "city"): string | undefined {
  return map
    .getStyle()
    .layers.find(
      (l) =>
        (kind === "country" && l.id.startsWith("city-")) ||
        l.id.startsWith("nbimg-") ||
        l.id === "nb-fill" ||
        l.id === "before" ||
        l.id === "after",
    )?.id;
}

/**
 * The whole country in that winter, one small picture (30 KB, from the UAE 55 film), under everything
 * else of an old side. Until the regional layers come in it is what shows there: today's picture under
 * the label "1986" turned every slow load into squares of the past over the city of now. With it on,
 * the live tiles are not drawn or loaded on that side. `year` null: the side shows today.
 */
function putBase(map: maplibregl.Map, year: number | null) {
  // Without the regional layers the blur would be all there is around a frame.
  if (!HAS_COUNTRY_THEN) return;
  map.setLayoutProperty("satellite", "visibility", year == null ? "visible" : "none");
  if (year == null) {
    if (map.getLayer("base")) map.removeLayer("base");
    if (map.getSource("base")) map.removeSource("base");
    return;
  }
  const url = filmSrc("wide", year, true);
  const src = map.getSource("base") as maplibregl.ImageSource | undefined;
  if (src) {
    if (src.url !== url) src.updateImage({ url, coordinates: corners(WIDE_BOX) });
    return;
  }
  map.addSource("base", { type: "image", url, coordinates: corners(WIDE_BOX) });
  const order = map.getStyle().layers.map((l) => l.id);
  map.addLayer({ id: "base", type: "raster", source: "base" }, order[order.indexOf("satellite") + 1]);
}

/** City layers whose tiles have come in once: the one on screen while the next year loads. */
const shownCityByMap = new WeakMap<maplibregl.Map, Set<string>>();

/**
 * The regional layers (Dubai, Abu Dhabi, ...) of the frame's own year, over the country layer.
 * A new year is added over the old one, which goes only once the new tiles are in, so playing the
 * timeline does not flash. A year that never finished loading goes at once: kept, playback piled up
 * a dozen 20 MB layers loading side by side, and the burst of tile requests hit the media rate limit.
 * Layers go in CITY_LAYERS order, so Dubai ends up on top. `next`: the year that plays after this
 * one, loaded ahead at no opacity.
 */
function putCity(map: maplibregl.Map, year: number | null, next: number | null = null) {
  if (!HAS_COUNTRY_THEN) return;
  const shownCity = shownCityByMap.get(map) ?? new Set<string>();
  shownCityByMap.set(map, shownCity);
  for (const [i, layer] of CITY_LAYERS.entries()) {
    const prefix = `city-${layer.id}-`;
    // Under the layers of the regions after it, so a new Abu Dhabi year never covers Dubai.
    const later = CITY_LAYERS.slice(i + 1).map((l) => `city-${l.id}-`);
    const under =
      map.getStyle().layers.find((l) => later.some((p) => l.id.startsWith(p)))?.id ?? firstAbove(map, "city");
    const old = map.getStyle().layers.filter((l) => l.id.startsWith(prefix)).map((l) => l.id);
    const has = (y: number | null): y is number => y != null && (layer.last == null || y <= layer.last);
    const id = has(year) ? `${prefix}${year}` : null;
    const ahead = has(next) && next !== year ? `${prefix}${next}` : null;
    const remove = (other: string) => {
      shownCity.delete(other);
      if (map.getLayer(other)) map.removeLayer(other);
      if (map.getSource(other)) map.removeSource(other);
    };
    const add = (newId: string, y: number, opacity: number) => {
      map.addSource(newId, {
        type: "raster",
        tiles: [cityThenTiles(layer, y)],
        tileSize: 256,
        bounds: [...layer.bbox],
        ...cityThenZooms(layer, y),
      });
      map.addLayer(
        {
          id: newId,
          type: "raster",
          source: newId,
          paint: { "raster-resampling": "linear", "raster-opacity": opacity, "raster-opacity-transition": { duration: 0, delay: 0 } },
        },
        under,
      );
    };
    // Unseen layers of years that no longer come next, and years passed before they came in.
    for (const other of old) if (other !== id && other !== ahead && (id == null || !shownCity.has(other))) remove(other);
    if (id != null && has(year)) {
      const stale = old.filter((other) => other !== id && other !== ahead && shownCity.has(other));
      if (map.getLayer(id)) {
        map.setPaintProperty(id, "raster-opacity", 1);
        // A year kept from before may sit under the one shown since.
        map.moveLayer(id, under);
      } else {
        add(id, year, 1);
      }
      const done = () => {
        shownCity.add(id);
        for (const other of stale) remove(other);
      };
      if (map.isSourceLoaded(id)) {
        done();
      } else {
        const ready = (e: maplibregl.MapSourceDataEvent) => {
          if (e.sourceId !== id) return;
          // Dropped before its tiles came in: stop listening.
          if (!map.getSource(id)) return void map.off("sourcedata", ready);
          if (!map.isSourceLoaded(id)) return;
          map.off("sourcedata", ready);
          done();
        };
        map.on("sourcedata", ready);
      }
    }
    if (ahead != null && has(next) && !map.getLayer(ahead)) add(ahead, next, 0);
  }
}

/**
 * The 1 m picture over the frame of its winter. Called again whenever a frame is put back, which
 * lands on top: the layer moves above it, and stays under the open photo's view (`look-`).
 */
function putDetail(map: maplibregl.Map, urls: readonly string[]) {
  const under = map.getStyle().layers.find((l) => l.id.startsWith("look-"))?.id;
  for (const i of [0, 1]) {
    const id = `detail-${i}`;
    const url = urls[i];
    if (!url) {
      if (map.getLayer(id)) map.removeLayer(id);
      if (map.getSource(id)) map.removeSource(id);
    } else if (map.getLayer(id)) {
      map.moveLayer(id, under);
    } else {
      map.addSource(id, { type: "raster", url, tileSize: 256 });
      map.addLayer({ id, type: "raster", source: id, minzoom: DETAIL.minZoom }, under);
    }
  }
}

/**
 * Neighbour frames load only when this close. Farther out the regional layers show the same winter just
 * as sharp, and the frames were dozens of pictures (up to 17 MB), each popping up as a square.
 */
const NEIGHBOUR_MIN_ZOOM = 11;

function intersects(a: Corner, b: maplibregl.LngLatBounds): boolean {
  return a[0] <= b.getEast() && a[2] >= b.getWest() && a[1] <= b.getNorth() && a[3] >= b.getSouth();
}

/**
 * Maps that take sources and layers. Not "load": that one waits for every tile on screen, and on a
 * phone line the old winter came last. `isStyleLoaded()` is false again while any tile or image loads.
 */
const loadedMaps = new WeakSet<maplibregl.Map>();

function whenLoaded(map: maplibregl.Map, fn: () => void) {
  if (loadedMaps.has(map)) fn();
  else map.once("style.load", fn);
}

/**
 * An open photo's wedge and line, whole, in the part of the map its card leaves free: above the folded
 * row on phones, beside the column on wide screens. A closer view of the visitor's own is kept if it fits.
 */
function frameView(map: maplibregl.Map, { box, maxZoom }: ViewBounds) {
  const inset = readChromeInset();
  const h = map.getContainer().clientHeight;
  const wide = window.matchMedia("(min-width: 640px)").matches;
  const rtl = document.documentElement.dir === "rtl";
  // The card's column (24rem from the edge, photo-card.tsx) and the zoom buttons.
  const [start, end] = wide ? [428, 88] : [24, 24];
  // Under the year menus in the top corners.
  const top = inset.top + 44;
  const bottom = inset.bottom + (wide ? 12 : PHOTO_CARD_ROW + 24);
  map.fitBounds(
    box,
    {
      padding: {
        top,
        // A phone on its side has little height: with no room left at all the map would not move.
        bottom: Math.min(bottom, Math.max(0, h - top - 40)),
        left: rtl ? end : start,
        right: rtl ? start : end,
      },
      maxZoom: Math.max(maxZoom, map.getZoom()),
      bearing: map.getBearing(),
      duration: 900,
    },
    ASKED,
  );
}

/** Winter frame on the left, live satellite (or another winter) on the right. Both zoom together. */
export default function CompareMap({
  beforeSrc,
  afterSrc,
  sharpNow,
  bbox,
  beforeYear,
  afterYear,
  beforeLabel,
  afterLabel,
  beforePick,
  afterPick,
  pin,
  lookAt,
  photos = [],
  activePhoto = null,
  photoView = null,
  onPhoto,
  neighbours = [],
  onPickPlace,
  onEnterPlace,
  nextYear = null,
  onSettled,
}: Props) {
  const countryYear = countryThenYear(beforeYear);
  // Drawn wherever it has tiles, whatever the place.
  const cityYear = cityThenYear(beforeYear);
  // The right side around its winter frame: the same year's regional layers; live picture for "now".
  const afterCityYear = sharpNow ? null : cityThenYear(afterYear);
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
  const nextCityYear = nextYear == null ? null : cityThenYear(nextYear);
  const bboxKey = `${bbox[0]}:${bbox[1]}:${bbox[2]}:${bbox[3]}`;
  const bboxRef = useRef(bbox);
  // The swipe line stays where it is when another place opens: panning onto a place opens it.
  const [pct, setPct] = useState(50);
  const [touched, setTouched] = useState(false);
  /** The back map, for the compass (it takes the pointer events and leads the front one). */
  const [lead, setLead] = useState<maplibregl.Map | null>(null);
  /** Frames the open place; set by the map effect. */
  const fitRef = useRef<() => void>(() => {});
  /** The place last framed, so a new place is framed once. */
  const framedKey = useRef(bboxKey);
  /** A place opened by panning onto it: the view stays, no framing. */
  const enteredKey = useRef<string | null>(null);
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

    const bbox = bboxRef.current;
    framedKey.current = `${bbox[0]}:${bbox[1]}:${bbox[2]}:${bbox[3]}`;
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
      style: liveStyle(),
    });
    const frontMap = new maplibregl.Map({
      ...shared,
      container: frontEl,
      style: liveStyle(),
    });
    back.current = backMap;
    front.current = frontMap;
    // Registered before any other "style.load" handler, so whenLoaded sees the flag inside them.
    for (const map of [backMap, frontMap]) map.once("style.load", () => loadedMaps.add(map));

    backMap.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    const corner = backMap.getContainer().querySelector(".maplibregl-ctrl-top-right");
    if (corner instanceof HTMLElement) {
      corner.style.top = "46%";
      corner.style.right = "0.75rem";
      corner.style.transform = "translateY(-50%)";
    }

    // The old side's own frame. The country, the regions and the right side: effects below.
    whenLoaded(frontMap, () => {
      frontMap.addSource("before", { type: "image", url: soft(beforeUrl.current), coordinates: corners(bboxRef.current) });
      frontMap.addLayer({ id: "before", type: "raster", source: "before" });
      putCountry(frontMap, countryYearRef.current);
    });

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
      const b = bboxRef.current;
      const box = new maplibregl.LngLatBounds([b[0], b[1]], [b[2], b[3]]);
      backMap.fitBounds(box, {
        padding: {
          top: Math.min(inset.fitTop, h * 0.42),
          bottom: Math.min(inset.bottom, h * 0.42),
          left: narrow ? 16 : 56,
          right: narrow ? 56 : 88,
        },
        duration: 0,
      });
      sync();
    };
    fitRef.current = fit;
    // At once, not on "load": that came after the tiles of a view nobody asked for.
    fit();
    whenLoaded(backMap, fit);
    backMap.once("idle", sync);

    backMap.on("move", sync);
    backMap.on("dragstart", () => {
      holdView.current = true;
    });
    backMap.on("zoomstart", (event) => {
      if (!event.originalEvent) return;
      holdView.current = true;
    });
    // MapLibre learns a new window size a moment after the bars do: the frame fitted in between is off.
    backMap.on("resize", fit);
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
    setLead(backMap);

    return () => {
      ro.disconnect();
      backMap.remove();
      frontMap.remove();
      back.current = null;
      front.current = null;
      setLead(null);
    };
    // Built once: another place moves the frames (effects below) instead of rebuilding both maps,
    // so panning onto a neighbour can open it without a blink.
  }, []);

  // Another place: frame it, unless the visitor panned onto it, then the view stays.
  useEffect(() => {
    bboxRef.current = bbox;
    if (framedKey.current === bboxKey) return;
    framedKey.current = bboxKey;
    if (enteredKey.current === bboxKey) {
      enteredKey.current = null;
      return;
    }
    holdView.current = false;
    const map = back.current;
    if (map) whenLoaded(map, () => fitRef.current());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- bboxKey stands for bbox
  }, [bboxKey]);

  useEffect(() => {
    const map = back.current;
    if (!map || !lookAt) return;
    holdView.current = true;
    // Zoom 15: a 30 m winter pixel is still readable. The point sits above the handle,
    // so the knob does not cover it.
    const go = () => {
      if ("box" in lookAt) return frameView(map, lookAt);
      if (lookAt.zoom != null) return void map.jumpTo({ center: [lookAt.lng, lookAt.lat], zoom: lookAt.zoom }, ASKED);
      map.flyTo({ center: [lookAt.lng, lookAt.lat], zoom: 15, offset: [0, -90], duration: 800 }, ASKED);
    };
    whenLoaded(map, go);
  }, [lookAt]);

  useEffect(() => {
    const map = front.current;
    if (!map || !HAS_COUNTRY_THEN || countryYearRef.current === countryYear) return;
    countryYearRef.current = countryYear;
    whenLoaded(map, () => putCountry(map, countryYear));
  }, [countryYear]);

  useEffect(() => {
    const map = front.current;
    if (map) whenLoaded(map, () => putBase(map, cityYear));
  }, [cityYear]);

  useEffect(() => {
    const map = front.current;
    if (map) whenLoaded(map, () => putCity(map, cityYear, nextCityYear));
  }, [cityYear, nextCityYear]);

  // The country picture of this winter ahead of the rest (the welcome page's frames may still be
  // loading), and of the next one, so the old side never waits for it while playing.
  useEffect(() => {
    for (const year of [cityYear, nextCityYear]) {
      if (year == null) continue;
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.fetchPriority = year === cityYear ? "high" : "auto";
      img.src = filmSrc("wide", year, true);
    }
  }, [cityYear, nextCityYear]);

  useEffect(() => {
    const map = back.current;
    if (!map) return;
    whenLoaded(map, () => {
      putBase(map, afterCityYear);
      putCity(map, afterCityYear);
    });
  }, [afterCityYear]);

  useEffect(() => {
    const map = front.current;
    if (!map) return;
    const apply = () => {
      const src = map.getSource("before") as maplibregl.ImageSource | undefined;
      if (!src) return;
      // Already coming in (the first render): asked again, it would be loaded twice.
      if (src.url === soft(beforeSrc)) return;
      src.updateImage({ url: soft(beforeSrc), coordinates: corners(bboxRef.current) });
    };
    // Not on "idle": while tiles kept coming, the label moved on and the picture stayed behind.
    whenLoaded(map, apply);
  }, [beforeSrc, bboxKey]);

  useEffect(() => {
    const map = back.current;
    if (!map) return;
    const apply = () => {
      if (map.getLayer("after")) map.removeLayer("after");
      if (map.getSource("after")) map.removeSource("after");
      if (sharpNow) return;
      map.addSource("after", { type: "image", url: soft(afterSrc), coordinates: corners(bboxRef.current) });
      // Under the photo pins and outlines, over the live picture.
      map.addLayer({ id: "after", type: "raster", source: "after" }, ["nb-fill"].find((l) => map.getLayer(l)));
    };
    // The map outlives places now: "load" has fired long ago, and isStyleLoaded() is false while tiles load.
    whenLoaded(map, apply);
  }, [afterSrc, sharpNow, bboxKey]);

  // After the effects that put the frames, so it ends up over them.
  const beforeDetail = detailUrls(beforeYear);
  const afterDetail = detailUrls(sharpNow ? 0 : afterYear);
  useEffect(() => {
    const map = front.current;
    if (map) whenLoaded(map, () => putDetail(map, beforeDetail));
  }, [beforeDetail, beforeSrc, bboxKey]);
  useEffect(() => {
    const map = back.current;
    if (map) whenLoaded(map, () => putDetail(map, afterDetail));
  }, [afterDetail, afterSrc, bboxKey]);

  // After everything that loads for a year. "idle": nothing is loading and all of it is drawn.
  const onSettledRef = useRef(onSettled);
  useEffect(() => {
    onSettledRef.current = onSettled;
  });
  useEffect(() => {
    const map = front.current;
    if (!map) return;
    const settled = () => onSettledRef.current?.(beforeYear);
    map.once("idle", settled);
    return () => {
      map.off("idle", settled);
    };
  }, [beforeYear, beforeSrc, nextYear, bboxKey]);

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

  const onPickRef = useRef(onPickPlace);
  const onEnterRef = useRef(onEnterPlace);
  const neighboursRef = useRef(neighbours);
  useEffect(() => {
    onPickRef.current = onPickPlace;
    onEnterRef.current = onEnterPlace;
    neighboursRef.current = neighbours;
  });
  const outlineKey = neighbours.map((n) => n.id).join(",");
  const framesKey = neighbours.map((n) => n.src).join(",");

  // Outlines of the other places on both sides, like regions on a game map: tap one to open it.
  // Hidden for now (SHOW_OUTLINES): the dashed boxes read as seams in the old picture. A tap
  // still opens a place: the fill stays, transparent.
  useEffect(() => {
    const list = neighboursRef.current;
    if (list.length === 0) return;
    const data: Parameters<maplibregl.GeoJSONSource["setData"]>[0] = {
      type: "FeatureCollection",
      features: list.map((n) => ({
        type: "Feature",
        properties: { id: n.id },
        geometry: { type: "Polygon", coordinates: [[...corners(n.bbox), corners(n.bbox)[0]]] },
      })),
    };
    const cleanups: (() => void)[] = [];
    for (const map of [back.current, front.current]) {
      if (!map) continue;
      whenLoaded(map, () => {
        const source = map.getSource("nb-outline") as maplibregl.GeoJSONSource | undefined;
        if (source) {
          source.setData(data);
          return;
        }
        map.addSource("nb-outline", { type: "geojson", data });
        // Under the open place's own frame, so outlines of overlapping places do not cross it.
        const own = ["before", "after"].find((l) => map.getLayer(l));
        map.addLayer(
          { id: "nb-fill", type: "fill", source: "nb-outline", paint: { "fill-color": "#ffffff", "fill-opacity": SHOW_OUTLINES ? 0.04 : 0 } },
          own,
        );
        // A dark casing under the dashes: sand on desert imagery alone is invisible.
        map.addLayer(
          {
            id: "nb-casing",
            type: "line",
            source: "nb-outline",
            paint: { "line-color": "#0a0a0a", "line-opacity": SHOW_OUTLINES ? 0.55 : 0, "line-width": 3.5 },
          },
          own,
        );
        map.addLayer(
          {
            id: "nb-line",
            type: "line",
            source: "nb-outline",
            paint: {
              "line-color": "#ffffff",
              "line-opacity": SHOW_OUTLINES ? 0.95 : 0,
              "line-width": 1.5,
              "line-dasharray": [2, 2],
            },
          },
          own,
        );
      });
    }
    // Only the back map takes pointer events; the front one is drawn over it, clipped by the swipe.
    const map = back.current;
    if (map) {
      const onClick = (e: maplibregl.MapLayerMouseEvent) => {
        // Places overlap: a tap inside the open place stays with it.
        const own = bboxRef.current;
        const { lng, lat } = e.lngLat;
        if (lng >= own[0] && lng <= own[2] && lat >= own[1] && lat <= own[3]) return;
        const id = e.features?.[0]?.properties?.id;
        if (typeof id === "string") onPickRef.current?.(id);
      };
      const onEnter = () => (map.getCanvas().style.cursor = "pointer");
      const onLeave = () => (map.getCanvas().style.cursor = "");
      map.on("click", "nb-fill", onClick);
      map.on("mouseenter", "nb-fill", onEnter);
      map.on("mouseleave", "nb-fill", onLeave);
      cleanups.push(() => {
        map.off("click", "nb-fill", onClick);
        map.off("mouseenter", "nb-fill", onEnter);
        map.off("mouseleave", "nb-fill", onLeave);
      });
    }
    return () => cleanups.forEach((c) => c());
  }, [outlineKey, bboxKey]);

  // The old side shows every neighbour's winter of (nearly) the same year, so the timeline moves
  // the whole visible map, not one rectangle. Loaded lazily, when a frame comes into view.
  useEffect(() => {
    const map = front.current;
    if (!map) return;
    const refresh = () => {
      if (!loadedMaps.has(map)) return;
      const bounds = map.getBounds();
      const close = map.getZoom() >= NEIGHBOUR_MIN_ZOOM;
      // The open place's picture first: five neighbours beside it, each as heavy, made it wait on a slow line.
      const ownIn = !map.getSource("before") || map.isSourceLoaded("before");
      // The place that just opened is no neighbour now: its own frame takes over.
      const ids = new Set(neighboursRef.current.map((n) => `nbimg-${n.id}`));
      for (const layer of map.getStyle().layers) {
        if (!layer.id.startsWith("nbimg-") || ids.has(layer.id)) continue;
        map.removeLayer(layer.id);
        if (map.getSource(layer.id)) map.removeSource(layer.id);
      }
      for (const n of neighboursRef.current) {
        const id = `nbimg-${n.id}`;
        const src = map.getSource(id) as maplibregl.ImageSource | undefined;
        if (!n.src) {
          if (src) {
            map.removeLayer(id);
            map.removeSource(id);
          }
        } else if (src) {
          if (src.url !== soft(n.src)) src.updateImage({ url: soft(n.src), coordinates: corners(n.bbox) });
        } else if (close && ownIn && intersects(n.bbox, bounds)) {
          map.addSource(id, { type: "image", url: soft(n.src), coordinates: corners(n.bbox) });
          // Under the outlines and the open place's frame.
          map.addLayer({ id, type: "raster", source: id }, ["nb-fill", "before"].find((l) => map.getLayer(l)));
        }
      }
    };
    const onOwn = (e: maplibregl.MapSourceDataEvent) => {
      if (e.sourceId !== "before" || !map.isSourceLoaded("before")) return;
      map.off("sourcedata", onOwn);
      refresh();
    };
    whenLoaded(map, refresh);
    map.on("moveend", refresh);
    map.on("sourcedata", onOwn);
    return () => {
      map.off("moveend", refresh);
      map.off("sourcedata", onOwn);
    };
  }, [framesKey, bboxKey]);

  // Panned onto another place: it becomes the open one (the header shows it), the view stays.
  // Places overlap; while the centre is still inside the open one, that one stays.
  useEffect(() => {
    const map = lead;
    if (!map) return;
    const report = (event: { originalEvent?: unknown; asked?: boolean }) => {
      // Only the visitor's own move, or a flight they asked for. Building, framing and resizing the map
      // also end in a moveend, and in a window still opening its centre can lie over another place.
      if (!event.originalEvent && !event.asked) return;
      const c = map.getCenter();
      const inside = (b: Corner) => c.lng >= b[0] && c.lng <= b[2] && c.lat >= b[1] && c.lat <= b[3];
      if (inside(bboxRef.current)) return;
      const other = neighboursRef.current.find((n) => inside(n.bbox));
      if (!other) return;
      enteredKey.current = `${other.bbox[0]}:${other.bbox[1]}:${other.bbox[2]}:${other.bbox[3]}`;
      holdView.current = true;
      onEnterRef.current?.(other.id);
    };
    map.on("moveend", report);
    return () => {
      map.off("moveend", report);
    };
  }, [lead]);

  const onPhotoRef = useRef(onPhoto);
  useEffect(() => {
    onPhotoRef.current = onPhoto;
  }, [onPhoto]);
  const photosKey = photos.map((p) => p.id).join(",");
  const activePhotoRef = useRef(activePhoto);
  const updateDotsRef = useRef<(() => void) | null>(null);

  // Photo dots, one set per map for the same reason as the place pin. Only the back map takes the
  // pointer: hovering a dot there shows the thumbnail on its twin on the front map too, which is the
  // one seen on the old side.
  useEffect(() => {
    if (photos.length === 0) return;
    const lead = back.current;
    const frontEl = front.current?.getContainer();
    const twin = (id: string) => frontEl?.querySelector<HTMLElement>(`.photo-dot[data-id="${CSS.escape(id)}"]`);
    const dot = (p: SwipePhoto, map: maplibregl.Map) => {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "photo-dot";
      if (p.peekBelow) el.classList.add("peek-below");
      el.dataset.id = p.id;
      el.classList.toggle("is-active", p.id === activePhotoRef.current);
      el.setAttribute("aria-label", p.label);
      el.style.setProperty("--pin", p.color);
      if (p.bearing != null) {
        el.style.setProperty("--bearing", `${p.bearing}deg`);
        const tick = document.createElement("i");
        tick.className = "photo-dot-tick";
        el.append(tick);
      }
      const core = document.createElement("b");
      core.className = "photo-dot-core";
      const peek = document.createElement("span");
      peek.className = "photo-dot-peek";
      const img = document.createElement("img");
      img.alt = "";
      img.draggable = false;
      // The thumbnail loads once someone looks at it: a picture per dot for one hover is waste.
      img.dataset.src = p.src;
      peek.append(img);
      el.append(core, peek);
      const load = (node: HTMLElement | null | undefined) => {
        const pic = node?.querySelector<HTMLImageElement>("img[data-src]");
        if (pic?.dataset.src) {
          pic.src = pic.dataset.src;
          pic.removeAttribute("data-src");
        }
      };
      if (map === back.current) {
        el.addEventListener("pointerenter", () => {
          load(el);
          load(twin(p.id));
          twin(p.id)?.classList.add("is-hover");
        });
        el.addEventListener("pointerleave", () => twin(p.id)?.classList.remove("is-hover"));
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          onPhotoRef.current?.(p.id);
        });
      }
      return new maplibregl.Marker({ element: el, anchor: "center" }).setLngLat([p.lng, p.lat]).addTo(map);
    };
    const markers = new Map<string, maplibregl.Marker[]>();
    // Hundreds of photos: a dot only where it does not sit on another one, and only near the screen.
    // Zooming in opens the rest; the picked photo always has its dot. The list order (oldest first)
    // decides who stays. The photos of one spot are also in the card's "Nearby".
    const update = () => {
      if (!lead) return;
      const { width, height } = lead.getCanvas().getBoundingClientRect();
      const kept: { x: number; y: number }[] = [];
      const shown = new Set<string>();
      const active = activePhotoRef.current;
      const ordered = active ? [...photos].sort((a, b) => Number(b.id === active) - Number(a.id === active)) : photos;
      for (const p of ordered) {
        const { x, y } = lead.project([p.lng, p.lat]);
        if (p.id !== active) {
          if (x < -width / 2 || y < -height / 2 || x > width * 1.5 || y > height * 1.5) continue;
          if (kept.some((k) => Math.abs(k.x - x) < DOT_GAP && Math.abs(k.y - y) < DOT_GAP)) continue;
        }
        kept.push({ x, y });
        shown.add(p.id);
        if (!markers.has(p.id)) {
          markers.set(p.id, [back.current, front.current].flatMap((map) => (map ? [dot(p, map)] : [])));
        }
      }
      for (const [id, pair] of markers) {
        if (shown.has(id)) continue;
        for (const marker of pair) marker.remove();
        markers.delete(id);
      }
    };
    update();
    updateDotsRef.current = update;
    lead?.on("moveend", update);
    lead?.on("resize", update);
    return () => {
      lead?.off("moveend", update);
      lead?.off("resize", update);
      updateDotsRef.current = null;
      for (const pair of markers.values()) for (const marker of pair) marker.remove();
    };
    // photosKey stands for the list; the objects are rebuilt on every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photosKey]);

  useEffect(() => {
    activePhotoRef.current = activePhoto;
    updateDotsRef.current?.();
    for (const map of [back.current, front.current]) {
      map?.getContainer().querySelectorAll<HTMLElement>(".photo-dot").forEach((el) => {
        el.classList.toggle("is-active", el.dataset.id === activePhoto);
      });
    }
  }, [activePhoto, photosKey]);

  // The open photo's view on both sides: a white wedge from the camera and a dashed line to the subject.
  useEffect(() => {
    const cone = photoView?.cone;
    const line = photoView?.line;
    for (const map of [back.current, front.current]) {
      if (!map) continue;
      whenLoaded(map, () => {
        const coneData = { type: "FeatureCollection" as const, features: cone ? [cone] : [] };
        const lineData = { type: "FeatureCollection" as const, features: line ? [line] : [] };
        const coneSrc = map.getSource("look-cone") as maplibregl.GeoJSONSource | undefined;
        if (coneSrc) {
          coneSrc.setData(coneData);
          (map.getSource("look-line") as maplibregl.GeoJSONSource | undefined)?.setData(lineData);
          return;
        }
        if (!cone && !line) return;
        map.addSource("look-cone", { type: "geojson", data: coneData });
        map.addSource("look-line", { type: "geojson", data: lineData });
        map.addLayer({ id: "look-cone", type: "fill", source: "look-cone", paint: { "fill-color": "#ffffff", "fill-opacity": 0.4 } });
        // A dark halo under a bright edge, so the wedge stays sharp on any picture.
        map.addLayer({
          id: "look-cone-halo",
          type: "line",
          source: "look-cone",
          layout: { "line-join": "round" },
          paint: { "line-color": "#0a0a0a", "line-width": 4.5, "line-opacity": 0.6 },
        });
        map.addLayer({
          id: "look-cone-edge",
          type: "line",
          source: "look-cone",
          layout: { "line-join": "round" },
          paint: { "line-color": "#ffffff", "line-width": 2 },
        });
        map.addLayer({
          id: "look-line-halo",
          type: "line",
          source: "look-line",
          // Half the dash of a line half as wide: the dashes coincide.
          paint: { "line-color": "#0a0a0a", "line-width": 4, "line-dasharray": [1, 1], "line-opacity": 0.6 },
        });
        map.addLayer({
          id: "look-line",
          type: "line",
          source: "look-line",
          paint: { "line-color": "#ffffff", "line-width": 2, "line-dasharray": [2, 2], "line-opacity": 0.85 },
        });
      });
    }
  }, [photoView]);

  const setFromClientX = (clientX: number) => {
    const el = backRef.current?.parentElement;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setPct(Math.min(96, Math.max(4, ((clientX - r.left) / r.width) * 100)));
  };

  return (
    <div dir="ltr" className="compare-map absolute inset-0" aria-label={t.compare}>
      {/* Under the zoom buttons, in their column (phones have no zoom buttons: they pinch). */}
      <Compass map={lead} label={t.north} />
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
        // A narrow strip along the line, so photo pins beside it stay tappable; the ball is the big grip.
        className="absolute inset-y-0 z-10 w-5 -translate-x-1/2 cursor-col-resize touch-none outline-none [&:focus-visible_.knob]:ring-2 [&:focus-visible_.knob]:ring-sand"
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
        <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-[#fff] shadow-[0_0_6px_rgba(0,0,0,0.45)]" />
        {/* A plain white ball on the line; the years sit in the top corners, one per side. */}
        <span
          className="knob absolute left-1/2 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#fff] text-[#0a0a0a] shadow-[0_2px_12px_rgba(0,0,0,0.4)]"
          style={{ top: `calc(${inset.top}px + (100% - ${inset.top + inset.bottom}px) / 2)` }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m9 7-5 5 5 5M15 7l5 5-5 5" />
          </svg>
        </span>
        {!touched && (
          <span
            className="pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap bg-ink px-1.5 py-px text-[10px] text-white/60"
            style={{ top: `calc(${inset.top}px + (100% - ${inset.top + inset.bottom}px) / 2 + 26px)` }}
          >
            {t.dragHint}
          </span>
        )}
      </div>
      {/* The year of each side in its top corner, under the header: each one is that side's year menu. */}
      <div className="pointer-events-none absolute inset-x-0 z-10 flex justify-between gap-3 px-3 sm:px-5" style={{ top: inset.top - 4 }}>
        <YearLabel pick={beforePick} className="bg-ink px-2.5 py-1 font-num text-[13px] font-medium tabular-nums text-white">
          {beforeLabel}
        </YearLabel>
        <YearLabel pick={afterPick} className="bg-ink px-2.5 py-1 font-num text-[13px] font-medium uppercase tabular-nums text-white">
          {sharpNow ? t.now : afterLabel}
        </YearLabel>
      </div>
    </div>
  );
}
