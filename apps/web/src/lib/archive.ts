import archiveJson from "../../public/archive/manifest.json";

export type LatLngLabel = {
  lat: number;
  lng: number;
  label: string;
};

export type ArchivePhoto = {
  id: string;
  /** Year taken, or the first year when only a range is known (`yearTo`). */
  year: number;
  /** Last possible year when the date is a range, e.g. a snapshot from 1991–1996. */
  yearTo?: number;
  kind: string;
  title: string;
  note: string;
  shotFrom: LatLngLabel;
  subject: LatLngLabel;
  bearing: number | null;
  credit: string;
  license: string;
  sourcePage: string;
  src: string;
  emirate?: string;
  /** Photos captioned from shared words (lib/photo-places.ts): the camera's place, what it looked at, the scene. */
  place?: string;
  at?: string;
  scene?: string;
  /** The day it was taken, "2010-11-22". */
  date?: string;
  /** No GPS in the photo: the place was recognised by eye. */
  approx?: boolean;
};

export type ArchiveManifest = {
  title: string;
  description: string;
  photos: ArchivePhoto[];
};

export const ARCHIVE = archiveJson as ArchiveManifest;

const BY_ID = new Map(ARCHIVE.photos.map((p) => [p.id, p]));

export function photoById(id: string): ArchivePhoto | undefined {
  return BY_ID.get(id);
}

export function photosForEmirate(emirateId: string | "all"): ArchivePhoto[] {
  if (emirateId === "all") return ARCHIVE.photos;
  return ARCHIVE.photos.filter((p) => (p.emirate ?? "dubai") === emirateId);
}

/** 240×180 WebP for pins, chips and "Nearby" (scripts/archive-thumbs.mjs); the card shows `src`. */
export function photoThumb(photo: Pick<ArchivePhoto, "id">): string {
  return `/archive/thumb/${photo.id}.webp`;
}

/** At least 600 px WebP of the same photo: cards and prints. */
export function photoMedium(photo: Pick<ArchivePhoto, "id">): string {
  return `/archive/medium/${photo.id}.webp`;
}

/** Up to 1200 px WebP of the same photo, for the page covers (scripts/archive-thumbs.mjs). */
export function photoLarge(photo: Pick<ArchivePhoto, "id">): string {
  return `/archive/large/${photo.id}.webp`;
}

/** "1964", or a range like "1991–96" (PastVu style) when the exact year is unknown. */
export function photoYears(photo: Pick<ArchivePhoto, "year" | "yearTo">): string {
  const { year, yearTo } = photo;
  if (!yearTo || yearTo === year) return String(year);
  const short = Math.floor(year / 100) === Math.floor(yearTo / 100) ? String(yearTo).slice(2) : String(yearTo);
  return `${year}–${short}`;
}

/**
 * The same, safe inside running text (titles, screen-reader labels): a range is wrapped in a
 * left-to-right isolate so Arabic or Urdu around it cannot flip it into "96–1991".
 */
export function photoYearsText(photo: Pick<ArchivePhoto, "year" | "yearTo">): string {
  const years = photoYears(photo);
  return photo.yearTo && photo.yearTo !== photo.year ? `\u2066${years}\u2069` : years;
}

/** "Title · 1991–96", unless the title already names the year (most do, e.g. "Dubai Creek, 1964"). */
export function titleWithYears(title: string, photo: Pick<ArchivePhoto, "year" | "yearTo">, sep = " · ", rtl = false): string {
  if (title.includes(photoYears(photo)) || title.includes(String(photo.year))) return title;
  return `${title}${sep}${rtl ? photoYearsText(photo) : photoYears(photo)}`;
}

/** Middle of the date range: picks the satellite winter or country layer closest to the photo. */
export function photoMidYear(photo: Pick<ArchivePhoto, "year" | "yearTo">): number {
  return photo.yearTo ? Math.round((photo.year + photo.yearTo) / 2) : photo.year;
}

export const ARCHIVE_FIRST_YEAR = Math.min(...ARCHIVE.photos.map((p) => p.year));
export const ARCHIVE_LAST_YEAR = Math.max(...ARCHIVE.photos.map((p) => p.yearTo ?? p.year));

/** The magazine's greys: an old print's mid grey for the oldest photo, white for today. Black text reads on both. */
const THEN_RGB = [140, 140, 140];
const NOW_RGB = [255, 255, 255];

/** Pin colour by year: a straight blend from grey (oldest) to white (newest), no colour of its own. */
export function yearColor(year: number): string {
  const span = Math.max(1, ARCHIVE_LAST_YEAR - ARCHIVE_FIRST_YEAR);
  const t = Math.min(1, Math.max(0, (year - ARCHIVE_FIRST_YEAR) / span));
  const [r, g, b] = THEN_RGB.map((c, i) => Math.round(c + (NOW_RGB[i] - c) * t));
  return `rgb(${r} ${g} ${b})`;
}

/** Up to `count` other photos whose subject is closest to this one's, within `maxKm`. */
export function nearbyPhotos(photo: ArchivePhoto, count = 12, maxKm = 6): ArchivePhoto[] {
  const kx = 111.32 * Math.cos((photo.subject.lat * Math.PI) / 180);
  return ARCHIVE.photos
    .filter((p) => p.id !== photo.id)
    .map((p) => ({
      p,
      d: Math.hypot((p.subject.lng - photo.subject.lng) * kx, (p.subject.lat - photo.subject.lat) * 111.32),
    }))
    .filter(({ d }) => d <= maxKm)
    .sort((a, b) => a.d - b.d || a.p.year - b.p.year)
    .slice(0, count)
    .map(({ p }) => p);
}
