import { photoById, photoMedium, titleWithYears } from "./archive";
import { areaById, frameFor, viewSmall } from "./catalog";
import { FOLDERS, type ExploreData } from "./explore-folders";
import { dirFor, type Locale } from "./locale";
import { areaName } from "./messages";
import { photoCopy } from "./photo-copy";
import { sensorFor } from "./site";

/**
 * Jumeirah Village Circle: desert with two roads in 2001, the whole circle of streets in 2022.
 * Both are the same 5:3 cut of the place's box (full width, 19.2–73.5% down), 1600 × 960, kept
 * with the author photos in /about (R2). 2001 is the place's Landsat frame enlarged; 2022 is
 * Satellogic EarthView at 1 m from the map's own tiles (zoom 17), its uncovered western fifth
 * filled from the 2026 Sentinel-2 frame, a strip the 2001 half covers.
 */
const SWIPE_PICTURES: ExploreData["swipe"] = ["/about/jvc-2001.jpg", "/about/jvc-2022.jpg"];
const VIEW_AREA = areaById("dubai_creek");
/** Public domain dedication (CC0); taken from the Bur Dubai abra station in November 1991. */
const VIEW_PHOTO = "creek_abra_1991";

const frameSrc = (area: typeof VIEW_AREA, year: number) => {
  const frame = frameFor(area, year);
  return frame ? viewSmall(frame) : "";
};

/** The pictures and captions of explore-visuals.tsx. For server components: the archive and the catalogue stay there. */
export function exploreData(locale: Locale): ExploreData {
  const view = photoById(VIEW_PHOTO);
  return {
    swipe: SWIPE_PICTURES,
    view: {
      frame: frameSrc(VIEW_AREA, 1991),
      photo: view ? photoMedium(view) : "",
      title: photoCopy(locale, VIEW_PHOTO)?.title ?? view?.title ?? "",
      year: view?.year,
    },
    prints: FOLDERS.map((f) => {
      const photo = f.photo ? photoById(f.photo) : undefined;
      if (photo) {
        const title = titleWithYears(photoCopy(locale, photo.id)?.title ?? photo.title, photo, " · ", dirFor(locale) === "rtl");
        const credit = photo.license.startsWith("CC") ? `${photo.credit}, ${photo.license}` : photo.credit;
        return { src: photoMedium(photo), caption: `${title} · ${credit}` };
      }
      return { src: frameSrc(VIEW_AREA, f.year), caption: `${areaName(locale, VIEW_AREA.id, VIEW_AREA.title)}, ${f.year} · ${sensorFor(f.year).name}` };
    }),
  };
}
