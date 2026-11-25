import type { MetadataRoute } from "next";
import { languageAlternates, localePath, LOCALES } from "@/lib/locale";
import { ARCHIVE } from "@/lib/archive";
import { absoluteMedia } from "@/lib/catalog";
import { EMIRATES } from "@/lib/emirates";
import { allPlaces, emiratePath, ogImage, photoPath, placeInfo, STORY_PHOTOS } from "@/lib/seo";
import { SITE } from "@/lib/site";

/** Bump when frames or texts change, so search engines re-crawl. */
const UPDATED = new Date("2026-11-25");
/** The place pages: the histories were added later that day. */
const PLACES_UPDATED = new Date("2026-11-25T13:00:00Z");

/** Next writes these texts into the XML as they are. */
const xml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");

type Entry = MetadataRoute.Sitemap[number];

export default function sitemap(): MetadataRoute.Sitemap {
  const at = (path: string) => `${SITE.url}${path}`;
  // Every page in every language, each listing the others as hreflang alternates.
  const page = (path: string, extra: Omit<Entry, "url" | "alternates">): Entry[] => {
    const languages = Object.fromEntries(Object.entries(languageAlternates(path)).map(([lang, href]) => [lang, at(href)]));
    // Pictures and videos once, on the English page: the same files in all eight languages made the sitemap 3 MB.
    const { images, videos, ...rest } = extra;
    return LOCALES.map((locale) => ({ url: at(localePath(locale, path)), lastModified: UPDATED, alternates: { languages }, ...rest, ...(locale === "en" ? { images, videos } : {}) }));
  };
  return [
    ...page("/", { changeFrequency: "monthly", priority: 1 }),
    ...page("/places", { changeFrequency: "monthly", priority: 0.9 }),
    ...EMIRATES.flatMap((e) => page(emiratePath(e.id), { changeFrequency: "monthly", priority: 0.9 })),
    ...allPlaces().flatMap((area) =>
      page(placeInfo(area).path, {
        lastModified: PLACES_UPDATED,
        changeFrequency: "yearly",
        priority: 0.8,
        // Image sitemap: the frames can show up in Google Images, linking back here.
        images: [absoluteMedia(ogImage(area.id)), ...area.frames.map((f) => absoluteMedia(f.src))],
        // Video sitemap: the timelapse that plays on the page.
        videos: [
          {
            title: xml(`${placeInfo(area).name}, ${placeInfo(area).first}–${placeInfo(area).last}: timelapse from space`),
            thumbnail_loc: absoluteMedia(ogImage(area.id)),
            description: xml(`${placeInfo(area).description} ${placeInfo(area).note}`.trim()),
            content_loc: absoluteMedia(area.video),
          },
        ],
      }),
    ),
    ...page("/photos", {
      changeFrequency: "monthly",
      priority: 0.7,
      images: ARCHIVE.photos.map((p) => at(p.src)),
    }),
    ...STORY_PHOTOS.flatMap((p) => page(photoPath(p.id), { changeFrequency: "yearly", priority: 0.6, images: [at(p.src)] })),
    ...page("/how-it-works", { changeFrequency: "yearly", priority: 0.5 }),
    ...page("/about", { changeFrequency: "yearly", priority: 0.4 }),
  ];
}
