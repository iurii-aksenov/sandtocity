import type { ViewMode } from "./site";

export type ShareParams = {
  area?: string;
  mode?: ViewMode;
  year?: number;
  after?: number;
  photo?: string;
  lat?: number;
  lng?: number;
  label?: string;
  /** "My year": the year the visitor arrived in the UAE or was born there. */
  since?: number;
};

export type SharePlace = { lat: number; lng: number; label: string };

function yearOf(value: string | null): number | undefined {
  const year = Number(value);
  if (!Number.isFinite(year) || year < 1900 || year > 2100) return undefined;
  return year;
}

export function readShareParams(search: string): ShareParams {
  const params = new URLSearchParams(search);
  const mode = params.get("mode");
  const lat = Number(params.get("lat"));
  const lng = Number(params.get("lng"));
  const out: ShareParams = {};
  const area = params.get("area");
  if (area) out.area = area;
  if (mode === "swipe" || mode === "animate" || mode === "photos") out.mode = mode;
  const year = yearOf(params.get("year"));
  const after = yearOf(params.get("after"));
  if (year) out.year = year;
  if (after) out.after = after;
  const since = yearOf(params.get("since"));
  if (since) out.since = since;
  const photo = params.get("photo");
  if (photo) out.photo = photo;
  if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= 22 && lat <= 27 && lng >= 51 && lng <= 57) {
    out.lat = lat;
    out.lng = lng;
    out.label = params.get("label") ?? "";
  }
  return out;
}

export function buildShareUrl(
  href: string,
  state: {
    areaId: string;
    mode: ViewMode;
    year?: number;
    after?: number;
    photoId?: string | null;
    place?: SharePlace | null;
    since?: number | null;
  },
): string {
  const url = new URL(href);
  const next = new URLSearchParams();
  if (state.areaId) next.set("area", state.areaId);
  next.set("mode", state.mode);
  if (state.mode === "photos") {
    if (state.photoId) next.set("photo", state.photoId);
  } else if (state.year) {
    next.set("year", String(state.year));
    if (state.mode === "swipe" && state.after) next.set("after", String(state.after));
    if (state.mode === "swipe" && state.since) next.set("since", String(state.since));
  }
  if (state.place) {
    next.set("lat", state.place.lat.toFixed(5));
    next.set("lng", state.place.lng.toFixed(5));
    if (state.place.label) next.set("label", state.place.label);
  }
  url.search = next.toString();
  url.hash = "";
  return url.toString();
}
