import catalogJson from "../../public/samples/catalog.json";
import { EMIRATES } from "./emirates";
import { absoluteMedia, MEDIA_URL, mediaUrl, ogUrl } from "./media";

export { absoluteMedia, mediaUrl, ogUrl };

export type FrameMeta = {
  year: number;
  label: string;
  metres: number;
  /** JPEG: downloads, link previews, search engines. */
  src: string;
  /** WebP of the same frame, about 40 % lighter: what the page shows. Older exports lack it. */
  webp?: string;
  /** Short hash of the picture: added to its URL so a browser drops a cached older frame. */
  v?: string;
};

export type AreaSample = {
  id: string;
  title: string;
  emirate: string;
  bbox: number[];
  /** H.264 MP4 timelapse with captions, for downloading and posting. */
  video: string;
  /** Small WebP of the newest winter for the card on /places. */
  thumb?: string;
  defaultBefore: number;
  defaultAfter: number;
  frames: FrameMeta[];
};

export type SampleCatalog = {
  region: string;
  areas: AreaSample[];
};

export const CATALOG = catalogJson as SampleCatalog;

/**
 * Whole-country Landsat winter (pipeline/scripts/country_layer.py), raster PMTiles in R2. Shown
 * around a place's frame on the old side of the swipe. Too big for the Worker, so without R2 it
 * exists only on `next dev` from public/tiles.
 */
const COUNTRY_THEN_BASE = MEDIA_URL
  ? `pmtiles://${MEDIA_URL}/tiles`
  : process.env.NODE_ENV === "development"
    ? "pmtiles:///tiles"
    : "";
export const HAS_COUNTRY_THEN = COUNTRY_THEN_BASE !== "";

/**
 * The whole-country layers (1990, 2000) around frames on the swipe map. Off: at 30 m with one
 * stretch they look blurry and green next to the frames. Dubai has its own layer for every year,
 * drawn with the same look as its frames (`--look`); elsewhere the map shows today's picture
 * in colour, and the frames are windows into the past. The photo map keeps its own "map of 1990".
 */
export const COUNTRY_AROUND = false;

/** The country layer nearest to a frame's year: up to 1995 the 1990 one, from 1996 the 2000 one. */
export function countryThenYear(frameYear: number): number {
  return frameYear <= 1995 ? 1990 : 2000;
}

export function countryThenUrl(layerYear: number): string {
  return HAS_COUNTRY_THEN ? `${COUNTRY_THEN_BASE}/uae_${layerYear}.pmtiles` : "";
}

/**
 * Regional layers for every winter (`country_layer.py <year> --region <id>`), drawn with the same
 * look as the frames inside them, so around a frame the old side shows the same year. Bottom to
 * top: Dubai is last, so it is drawn over its neighbours where the boxes overlap. `version`: bump
 * on every rebuild of that region's layers, since browsers keep the files for a day (max-age) and
 * a cached old layer around new frames looks like a patchwork.
 */
/** `last`: the last winter built for that region, when it stops before CITY_THEN_LAST. */
type CityLayer = {
  id: string;
  bbox: readonly [number, number, number, number];
  version: string;
  last?: number;
  /** Winters drawn with AVNIR-2 (10 m), one zoom closer, first and last. */
  fine?: readonly [number, number];
};
export const CITY_LAYERS: readonly CityLayer[] = [
  { id: "abu_dhabi", bbox: [51.55, 22.6, 56.0, 24.95], version: "2026-11-26b", fine: [2007, 2011] },
  { id: "east", bbox: [56.0, 24.65, 56.45, 25.65], version: "2026-11-26c", fine: [2007, 2011] },
  { id: "north", bbox: [55.45, 25.45, 56.2, 26.1], version: "2026-11-26c", fine: [2007, 2011] },
  { id: "dubai", bbox: [54.85, 24.75, 56.05, 25.45], version: "2026-11-26c", fine: [2007, 2011] },
];
const CITY_THEN_FIRST = 1986;
const CITY_THEN_LAST = 2026;

/** The regional layers' year for a frame year, or null when that winter is not built. */
export function cityThenYear(frameYear: number): number | null {
  if (!HAS_COUNTRY_THEN || frameYear < CITY_THEN_FIRST || frameYear > CITY_THEN_LAST) return null;
  return frameYear;
}

/** Zooms a regional layer is built for, as in its file header: Sentinel-2 and AVNIR-2 winters go one closer. */
export function cityThenZooms(layer: CityLayer, year: number): { minzoom: number; maxzoom: number } {
  const fine = layer.fine != null && year >= layer.fine[0] && year <= layer.fine[1];
  return { minzoom: 6, maxzoom: year >= 2016 || fine ? 14 : 13 };
}

/**
 * The layer's tiles. Its box and zooms are known here, so the map asks for the file's header only
 * when a tile is in view: opened by `url`, all four regions cost a read each, wherever the map was.
 */
export function cityThenTiles(layer: CityLayer, year: number): string {
  return `${COUNTRY_THEN_BASE}/${layer.id}_${year}.pmtiles?v=${layer.version}/{z}/{x}/{y}`;
}

/**
 * Satellogic EarthView, 1 m (pipeline/scripts/satellogic_layer.py): parts of
 * Dubai, Abu Dhabi and the east coast, photographed July to December 2022, so it shows on the winter of 2023,
 * over the frame, once the map is close enough to need it. Holes show the frame underneath.
 * `version`: bump on every rebuild, as above.
 */
export const DETAIL = { year: 2023, minZoom: 12.5, version: "2026-11-26b" } as const;

/** The 1 m layer's files for a frame year (two: R2 takes up to 300 MB a file), or none. */
export function detailUrls(frameYear: number): readonly string[] {
  return HAS_COUNTRY_THEN && frameYear === DETAIL.year ? DETAIL_URLS : NO_URLS;
}
const NO_URLS: readonly string[] = [];
const DETAIL_URLS: readonly string[] = ["west", "east"].map(
  (part) => `${COUNTRY_THEN_BASE}/satellogic_2022_${part}.pmtiles?v=${DETAIL.version}`,
);

/** The picture shown on screen: WebP when the export has it. */
export function viewSrc(frame: FrameMeta): string {
  const url = mediaUrl(frame.webp ?? frame.src);
  return frame.v ? `${url}?v=${frame.v}` : url;
}

/** The same picture 760 px wide (scripts/small-images.mjs): phones and small boxes. */
export function viewSmall(frame: FrameMeta): string {
  return frame.webp ? viewSrc(frame).replace(".webp", "-s.webp") : viewSrc(frame);
}

/** Both sizes for an <img srcset>. Frames are about 1360 px wide. */
export function viewSrcSet(frame: FrameMeta): string | undefined {
  return frame.webp ? `${viewSmall(frame)} 760w, ${viewSrc(frame)} 1360w` : undefined;
}

/** The same two sizes in AVIF, a third lighter. Only a place's first and last frames have them (small-images.mjs). */
export function viewAvif(frame: FrameMeta): string | undefined {
  return viewSrcSet(frame)?.replaceAll(".webp", ".avif");
}

/** The card of a place's newest winter: 400 px for phones, the 726 px one for sharp screens. */
export function thumbSources(thumb: string) {
  const src = mediaUrl(thumb);
  const small = src.replace(".webp", "-s.webp");
  const srcSet = `${small} 400w, ${src} 726w`;
  return { src: small, srcSet, avif: srcSet.replaceAll(".webp", ".avif") };
}

/** Places on the site and how many are in Dubai, for the "What it covers" text. */
export const COVERAGE = {
  places: CATALOG.areas.length,
  dubai: CATALOG.areas.filter((area) => withEmirate(area).emirate === "dubai").length,
};

/** Ensure every area has an emirate (older catalog exports may omit it). */
export function withEmirate(area: AreaSample): AreaSample {
  if (area.emirate) return area;
  return { ...area, emirate: "dubai" };
}

export function areaById(id: string): AreaSample {
  const a = CATALOG.areas.find((x) => x.id === id);
  if (!a) throw new Error(`Unknown sample area: ${id}`);
  return withEmirate(a);
}

export function areasForEmirate(emirateId: string): AreaSample[] {
  return CATALOG.areas.map(withEmirate).filter((a) => a.emirate === emirateId);
}

export function emiratesWithSatellite(): string[] {
  const ids = new Set(CATALOG.areas.map((a) => withEmirate(a).emirate));
  return EMIRATES.map((e) => e.id).filter((id) => ids.has(id));
}

export function areaAt(lng: number, lat: number): AreaSample | undefined {
  return CATALOG.areas.map(withEmirate).find((a) => {
    const [x0, y0, x1, y1] = a.bbox;
    return lng >= x0 && lng <= x1 && lat >= y0 && lat <= y1;
  });
}

export function nearestArea(lng: number, lat: number): AreaSample {
  const areas = CATALOG.areas.map(withEmirate);
  return areas.reduce((best, a) => {
    const [x0, y0, x1, y1] = a.bbox;
    const dx = lng - (x0 + x1) / 2;
    const dy = lat - (y0 + y1) / 2;
    const [bx0, by0, bx1, by1] = best.bbox;
    const bx = lng - (bx0 + bx1) / 2;
    const by = lat - (by0 + by1) / 2;
    return dx * dx + dy * dy < bx * bx + by * by ? a : best;
  });
}

export function frameFor(area: AreaSample, year: number): FrameMeta | undefined {
  return area.frames.find((f) => f.year === year);
}

export function nearestFrame(area: AreaSample, year: number): FrameMeta {
  return area.frames.reduce((best, f) =>
    Math.abs(f.year - year) < Math.abs(best.year - year) ? f : best,
  );
}
