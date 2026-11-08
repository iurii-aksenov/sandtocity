import archiveJson from "../../public/archive/manifest.json";

export type LatLngLabel = {
  lat: number;
  lng: number;
  label: string;
};

export type ArchivePhoto = {
  id: string;
  year: number;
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
