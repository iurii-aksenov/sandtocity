export const SITE = {
  name: "sandtocity",
  title: "Sand to City — how Dubai grew, seen from space",
  description:
    "Find your neighbourhood and watch it turn from desert into city, 1985–2026, on free Landsat and Copernicus Sentinel satellite data.",
  domain: "sandtocity.com",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://sandtocity.com",
  repo: "https://github.com/iurii-aksenov/sandtocity",
} as const;

export const ATTRIBUTION =
  "Contains modified Copernicus Sentinel data 2015–2026 · Landsat imagery courtesy of NASA / USGS · © OpenStreetMap contributors";

/** Timeline: yearly Landsat frames until 2015, then Sentinel-2. */
export const FIRST_YEAR = 1985;
export const LAST_YEAR = 2026;

export function sensorFor(year: number): { name: string; metres: number } {
  return year >= 2016 ? { name: "Sentinel-2", metres: 10 } : { name: "Landsat", metres: 30 };
}

/** Public tiles base URL; empty until week 3 (no tiles published yet). */
export const TILES_URL = process.env.NEXT_PUBLIC_TILES_URL ?? "";

export const DUBAI_CENTER: [number, number] = [55.27, 25.15];
export const DUBAI_BOUNDS: [[number, number], [number, number]] = [
  [54.85, 24.6],
  [55.65, 25.4],
];

/** Keyless vector basemap. */
export const BASEMAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";
