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
};

export type ArchiveManifest = {
  title: string;
  description: string;
  photos: ArchivePhoto[];
};

export const ARCHIVE = archiveJson as ArchiveManifest;

export function photoById(id: string): ArchivePhoto | undefined {
  return ARCHIVE.photos.find((p) => p.id === id);
}

export function photosForEmirate(emirateId: string | "all"): ArchivePhoto[] {
  if (emirateId === "all") return ARCHIVE.photos;
  return ARCHIVE.photos.filter((p) => (p.emirate ?? "dubai") === emirateId);
}

/** "1964", or a range like "1991–96" (PastVu style) when the exact year is unknown. */
export function photoYears(photo: Pick<ArchivePhoto, "year" | "yearTo">): string {
  const { year, yearTo } = photo;
  if (!yearTo || yearTo === year) return String(year);
  const short = Math.floor(year / 100) === Math.floor(yearTo / 100) ? String(yearTo).slice(2) : String(yearTo);
  return `${year}–${short}`;
}

/** Middle of the date range: picks the satellite winter or country layer closest to the photo. */
export function photoMidYear(photo: Pick<ArchivePhoto, "year" | "yearTo">): number {
  return photo.yearTo ? Math.round((photo.year + photo.yearTo) / 2) : photo.year;
}

/**
 * Pin colour by year, like PastVu's rainbow scale: violet for the 1960s through blue, green and
 * yellow to red for today. `t` runs 0..1 over [ARCHIVE_FIRST_YEAR, ARCHIVE_LAST_YEAR].
 */
export const ARCHIVE_FIRST_YEAR = Math.min(...ARCHIVE.photos.map((p) => p.year));
export const ARCHIVE_LAST_YEAR = Math.max(...ARCHIVE.photos.map((p) => p.yearTo ?? p.year));

export function yearColor(year: number): string {
  const span = Math.max(1, ARCHIVE_LAST_YEAR - ARCHIVE_FIRST_YEAR);
  const t = Math.min(1, Math.max(0, (year - ARCHIVE_FIRST_YEAR) / span));
  return `hsl(${Math.round(270 - 270 * t)} 85% 62%)`;
}

/** Up to `count` other photos whose subject is closest to this one's, within `maxKm`. */
export function nearbyPhotos(photo: ArchivePhoto, count = 4, maxKm = 6): ArchivePhoto[] {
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
