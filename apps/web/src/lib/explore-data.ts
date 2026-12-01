import { photoById, photoMedium, titleWithYears } from "./archive";
import { areaById, frameFor, viewSmall } from "./catalog";
import { FOLDERS, SWIPE_YEARS, type ExploreData } from "./explore-folders";
import { dirFor, type Locale } from "./locale";
import { areaName } from "./messages";
import { photoCopy } from "./photo-copy";
import { sensorFor } from "./site";

/** Desert with two roads in 2001, the whole circle of streets by 2026. */
const SWIPE_AREA = areaById("jvc");
const VIEW_AREA = areaById("dubai_creek");
/** Public domain dedication (CC0); taken from the Bur Dubai abra station in November 1991. */
const VIEW_PHOTO = "creek_abra_1991";

const frameSrc = (area: typeof SWIPE_AREA, year: number) => {
  const frame = frameFor(area, year);
  return frame ? viewSmall(frame) : "";
};

/** The pictures and captions of explore-visuals.tsx. For server components: the archive and the catalogue stay there. */
export function exploreData(locale: Locale): ExploreData {
  const view = photoById(VIEW_PHOTO);
  return {
    swipe: [frameSrc(SWIPE_AREA, SWIPE_YEARS[0]), frameSrc(SWIPE_AREA, SWIPE_YEARS[1])],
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
