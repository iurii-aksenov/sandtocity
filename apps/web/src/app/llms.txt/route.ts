import { allPlaces, placeInfo } from "@/lib/seo";
import { ATTRIBUTION, SATELLITE_NAME, SITE } from "@/lib/site";

/**
 * llms.txt (llmstxt.org): a plain-text map of the site for AI assistants and answer engines,
 * built from the same catalogue as the pages so it never drifts.
 */

export function GET() {
  const places = allPlaces().map((area) => placeInfo(area));
  const body = `# Sand to City

> How the United Arab Emirates grew from sand to city, seen from space, ${places[0]?.first ?? 1990}–${places.reduce((m, p) => Math.max(m, p.last), 0)}. Free before/after comparisons and timelapses of real satellite pictures (Landsat 30 m, Copernicus Sentinel-2 10 m) for ${places.length} places in all seven emirates, plus historical photos pinned where they were taken.

- Every frame is the median of clear pictures from 1 November to 31 March. Frame year Y means November Y-1 to March Y.
- 1986–2015: Landsat 4, 5, 7 and 8 (NASA / USGS), 30 m per pixel. 2016 onward: Sentinel-2 (ESA), 10 m per pixel.
- The live "Now" layer is ${SATELLITE_NAME} and is not stored on the site.
- Frames (JPEG) and timelapse videos (MP4) can be downloaded and reposted with the credit: ${ATTRIBUTION}.
- Made by Yurii Aksenov with Arina Borovik, Dubai. Not affiliated with any government body.

## Places

${places
  .map((p) => `- [${p.title}](${SITE.url}${p.path}): ${p.emirate}. ${p.note} ${p.years.length} yearly frames: ${p.years.join(", ")}.`)
  .join("\n")}

## Deep links

- Compare two years: ${SITE.url}/?area=marina_palm&mode=swipe&year=1990&after=2026
- Play every year on the compare screen: ${SITE.url}/?area=marina_palm&mode=animate
- Photo map of all seven emirates: ${SITE.url}/?mode=photos
- Area ids: ${places.map((p) => p.area.id).join(", ")}

## Pages

- [Map](${SITE.url}/): one place, one timeline: compare two years, play every year, old photos on the map
- [All places](${SITE.url}/places)
- [All photos](${SITE.url}/photos): historical photos, each pinned where it was taken
- [How it works](${SITE.url}/how-it-works): sources, resolution, what a frame year means
- [About](${SITE.url}/about)
- Every page is also in Russian under ${SITE.url}/ru (e.g. ${SITE.url}/ru/places) and in Arabic under ${SITE.url}/ar.
`;
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=86400" },
  });
}
