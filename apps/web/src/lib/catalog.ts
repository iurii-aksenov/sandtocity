import catalogJson from "../../public/samples/catalog.json";
import { EMIRATES } from "./emirates";

export type FrameMeta = {
  year: number;
  label: string;
  metres: number;
  src: string;
};

export type AreaSample = {
  id: string;
  title: string;
  emirate: string;
  bbox: number[];
  gif: string;
  defaultBefore: number;
  defaultAfter: number;
  frames: FrameMeta[];
};

export type SampleCatalog = {
  region: string;
  areas: AreaSample[];
};

export const CATALOG = catalogJson as SampleCatalog;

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
