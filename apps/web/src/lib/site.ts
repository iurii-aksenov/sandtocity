export const SITE = {
  name: "sandtocity",
  title: "SANDTOCITY — all 7 Emirates from space",
  description:
    "Watch the UAE grow from desert to city, year by year since 1986. Swipe between then and now, play the timelapse, and find old photos on the map where they were taken.",
  domain: "sandtocity.ae",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://sandtocity.ae",
} as const;

/** Where to write to us (old photos to add, corrections): Yurii's LinkedIn. */
export const CONTACT_URL = "https://www.linkedin.com/in/iurii-aksenov/";

/** Where to ask to use a photo by Arina: LinkedIn. */
export const ARINA_URL = "https://www.linkedin.com/in/arina-borovik/";

export const ATTRIBUTION =
  "Contains modified Copernicus Sentinel data 2015–2026 · Landsat imagery courtesy of NASA / USGS · AVNIR-2 data is from Japan Aerospace Exploration Agency (JAXA) · © OpenStreetMap contributors";

/** One line under the map; the full ATTRIBUTION opens from the info button next to it. */
export const ATTRIBUTION_SHORT = "NASA / USGS · Copernicus · JAXA · © OpenStreetMap";

/** Shown while the 1 m layer is on the map (catalog.ts `DETAIL`). CC BY asks to say what was changed. */
export const DETAIL_ATTRIBUTION = "Satellogic EarthView 2022, CC BY 4.0, colours matched to Sentinel-2";
export const DETAIL_ATTRIBUTION_SHORT = "Satellogic";

export const FIRST_YEAR = 1985;
export const LAST_YEAR = 2026;

export function sensorFor(year: number): { name: string; metres: number } {
  return year >= 2016 ? { name: "Sentinel-2", metres: 10 } : { name: "Landsat", metres: 30 };
}

export const TILES_URL = process.env.NEXT_PUBLIC_TILES_URL ?? "";

/** Whole UAE framing (matches pipeline `uae` bbox). */
export const UAE_CENTER: [number, number] = [54.5, 24.4];
export const UAE_BOUNDS: [[number, number], [number, number]] = [
  [51.5, 22.6],
  [56.45, 26.15],
];

export const DUBAI_CENTER: [number, number] = [55.27, 25.15];
export const DUBAI_BOUNDS: [[number, number], [number, number]] = [
  [54.85, 24.6],
  [55.65, 25.4],
];

export const BASEMAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";

/**
 * Esri World Imagery, shown live (not copied onto our server).
 * About 0.5 m in UAE cities. Winter frames stay Landsat 30 m / Sentinel-2 10 m.
 * Attribution must stay visible: https://www.esri.com/en-us/legal/terms/data-attributions
 */
const ARCGIS_KEY = process.env.NEXT_PUBLIC_ARCGIS_KEY ?? "";

/**
 * With an ArcGIS Location Platform key (public by design: the browser sends it, so it is
 * restricted to the site's addresses in the ArcGIS dashboard) the same World Imagery comes
 * from the licensed basemap endpoint. Without one, the open URL, fine for local work only.
 */
const ESRI_TILES = ARCGIS_KEY
  ? `https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token=${encodeURIComponent(ARCGIS_KEY)}`
  : "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";

/**
 * Fallback for when the Esri free quota runs out: Mapbox Satellite. The switch is the whole
 * picture at once (`NEXT_PUBLIC_SATELLITE_PROVIDER=mapbox`, then redeploy), never a mix of the
 * two: the quotas do not add up and the pictures are from different days. The token is public
 * by design and restricted to the site's addresses in the Mapbox dashboard. Without a token the
 * switch is ignored and Esri stays.
 */
const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? "";
export const SATELLITE_PROVIDER: "esri" | "mapbox" =
  process.env.NEXT_PUBLIC_SATELLITE_PROVIDER === "mapbox" && MAPBOX_TOKEN ? "mapbox" : "esri";
const MAPBOX = SATELLITE_PROVIDER === "mapbox";

/** Provider name for the explainer texts, which say "Esri" in every language. */
export const SATELLITE_NAME = MAPBOX ? "Mapbox Satellite" : "Esri World Imagery";
export function withSatelliteName(text: string): string {
  return MAPBOX ? text.replaceAll("Esri World Imagery", SATELLITE_NAME).replaceAll("Esri", "Mapbox") : text;
}

/**
 * 512 px tiles (@2x) for Mapbox: Raster Tiles API bills per tile request, and one 512 px tile
 * covers what four 256 px ones would. WebP, not jpg90: Mapbox answers 403 to `@2x.jpg90` above
 * zoom 9 (checked 18 Nov 2026), while `@2x.webp` works at every zoom.
 */
export const SATELLITE_TILES = MAPBOX
  ? `https://api.mapbox.com/v4/mapbox.satellite/{z}/{x}/{y}@2x.webp?access_token=${encodeURIComponent(MAPBOX_TOKEN)}`
  : ESRI_TILES;

/** Plain-text credit for the footer and share captions. */
export const SATELLITE_ATTRIBUTION = MAPBOX
  ? "Imagery © Mapbox © Maxar"
  : "Imagery © Esri, Maxar, Earthstar Geographics, and the GIS User Community";

/** The provider of the visible imagery stays named on the map, also when the full credit is folded. */
export const SATELLITE_ATTRIBUTION_SHORT = MAPBOX ? "© Mapbox © Maxar" : "© Esri, Maxar, Earthstar Geographics";

/**
 * Mapbox terms for other map libraries: the Mapbox wordmark plus linked "© Mapbox", "© Maxar"
 * and "Improve this map" (https://docs.mapbox.com/help/dive-deeper/attribution/).
 */
export const MAPBOX_LINKS = [
  { label: "© Mapbox", href: "https://www.mapbox.com/about/maps/" },
  { label: "© Maxar", href: "https://www.maxar.com/" },
  { label: "Improve this map", href: "https://apps.mapbox.com/feedback/" },
] as const;

const SOURCE_ATTRIBUTION = MAPBOX
  ? MAPBOX_LINKS.map((l) => `<a href="${l.href}" target="_blank" rel="noopener">${l.label}</a>`).join(" ")
  : SATELLITE_ATTRIBUTION;

export const SATELLITE_STYLE = {
  version: 8,
  sources: {
    satellite: {
      type: "raster",
      tiles: [SATELLITE_TILES],
      tileSize: MAPBOX ? 512 : 256,
      attribution: SOURCE_ATTRIBUTION,
      maxzoom: 19,
    },
  },
  layers: [{ id: "satellite", type: "raster" as const, source: "satellite" }],
};

/** Landsat Explorer / Wayback naming: swipe + animate + photo map. */
export type ViewMode = "swipe" | "animate" | "photos";

/**
 * License of the derived composites (Google's Dataset rich result wants a URL). The site already lets
 * anyone download and republish frames as long as the credit line stays, which is CC BY 4.0;
 * shown at /how-it-works#license. The sources allow it: Landsat is public domain, Copernicus Sentinel data is free and open.
 */
export const DATA_LICENSE = "https://creativecommons.org/licenses/by/4.0/";

/** Public copy of the code (MIT): the site and the image pipeline. Linked from the footers and /how-it-works#code. */
export const REPO_URL = "https://github.com/iurii-aksenov/sandtocity";
