import type { Metadata } from "next";
import { ARCHIVE, type ArchivePhoto } from "./archive";
import { CATALOG, mediaUrl, nearestFrame, ogUrl, withEmirate, type AreaSample } from "./catalog";
import { languageAlternates, localePath, LOCALES, OG_LOCALE, type Locale } from "./locale";
import { areaName, emirateName, MESSAGES, placeNote } from "./messages";
import { DATA_LICENSE, SITE } from "./site";

export { DATA_LICENSE };

/**
 * Search, AI-answer and link-preview helpers. Every page exists in English (no prefix) and
 * under /ru, /ar, /es and /fr; pageMeta emits canonical + hreflang for all of them.
 */

export const KEYWORDS = [
  "Dubai",
  "Abu Dhabi",
  "UAE",
  "United Arab Emirates",
  "Dubai then and now",
  "Abu Dhabi before and after",
  "old photos of Dubai",
  "Dubai satellite view",
  "Dubai history",
  "UAE from space",
  "Dubai before and after",
  "Dubai satellite timelapse",
  "Palm Jumeirah from space",
  "Deira and Old Dubai from space",
  "Dubai Creek Harbour",
  "Jumeirah Village Circle",
  "Yas Island",
  "Saadiyat Island",
  "Al Ain",
  "Dubai 1990 vs 2026",
  "UAE satellite images by year",
  "Landsat",
  "Sentinel-2",
  "Sharjah",
  "Ajman",
  "Umm Al Quwain",
  "Ras Al Khaimah",
  "Fujairah",
];

export function placeSlug(areaId: string): string {
  return areaId.replace(/_/g, "-");
}

export function areaBySlug(slug: string): AreaSample | undefined {
  const area = CATALOG.areas.find((a) => placeSlug(a.id) === slug);
  return area ? withEmirate(area) : undefined;
}

export function allPlaces(): AreaSample[] {
  return CATALOG.areas.map(withEmirate);
}

/** "/emirates/abu-dhabi": one page per emirate. */
export function emirateSlug(id: string): string {
  return id.replace(/_/g, "-");
}
export function emiratePath(id: string): string {
  return `/emirates/${emirateSlug(id)}`;
}
export function placesOf(emirateId: string, locale: Locale): PlaceInfo[] {
  return allPlaces()
    .filter((a) => a.emirate === emirateId)
    .map((a) => placeInfo(a, locale));
}

/** Tells search engines which Dubai, Sharjah… a page is about. */
export const EMIRATE_WIKI: Record<string, string> = {
  dubai: "https://en.wikipedia.org/wiki/Dubai",
  abu_dhabi: "https://en.wikipedia.org/wiki/Emirate_of_Abu_Dhabi",
  sharjah: "https://en.wikipedia.org/wiki/Emirate_of_Sharjah",
  ajman: "https://en.wikipedia.org/wiki/Emirate_of_Ajman",
  umm_al_quwain: "https://en.wikipedia.org/wiki/Emirate_of_Umm_Al_Quwain",
  ras_al_khaimah: "https://en.wikipedia.org/wiki/Emirate_of_Ras_Al_Khaimah",
  fujairah: "https://en.wikipedia.org/wiki/Emirate_of_Fujairah",
};

/** Photos with words of their own: each has a page, /photos/<slug>. */
export const STORY_PHOTOS = ARCHIVE.photos.filter((p) => !p.place);
const STORY_BY_SLUG = new Map(STORY_PHOTOS.map((p) => [photoSlug(p.id), p]));
export function photoSlug(id: string): string {
  return id.replace(/_/g, "-");
}
export function photoBySlug(slug: string): ArchivePhoto | undefined {
  return STORY_BY_SLUG.get(slug);
}
export function photoPath(id: string): string {
  return `/photos/${photoSlug(id)}`;
}
/** A photo's own page, or the photo on the map when it has none. */
export function photoHref(photo: ArchivePhoto, locale: Locale): string {
  return localePath(locale, photo.place ? `/?mode=photos&photo=${encodeURIComponent(photo.id)}` : photoPath(photo.id));
}

export type PlaceInfo = {
  area: AreaSample;
  slug: string;
  /** Unprefixed path: canonical base for pageMeta and the sitemap. */
  path: string;
  /** Link to this place in the page's language. */
  href: string;
  name: string;
  emirate: string;
  first: number;
  last: number;
  years: number[];
  note: string;
  title: string;
  description: string;
};

export function placeInfo(area: AreaSample, locale: Locale = "en"): PlaceInfo {
  const years = area.frames.map((f) => f.year).sort((a, b) => a - b);
  const first = years[0];
  const last = years[years.length - 1];
  const name = areaName(locale, area.id, area.title);
  const emirate = emirateName(locale, area.emirate, area.emirate);
  const slug = placeSlug(area.id);
  const seo = MESSAGES[locale].seo;
  const path = `/places/${slug}`;
  return {
    area,
    slug,
    path,
    href: localePath(locale, path),
    name,
    emirate,
    first,
    last,
    years,
    note: placeNote(locale, area.id),
    title: seo.placeTitle(name, first, last),
    description: seo.placeDescription(name, emirate, years.length, first, last),
  };
}

/** Archive photo preview, 1200×630, drawn by scripts/og-images.mjs. */
export function ogPhoto(photoId: string): string {
  return ogUrl(`/og/photos/${photoId}.jpg`);
}

/**
 * Link-preview picture: an old winter next to the newest one, drawn at build time by
 * scripts/og-images.mjs (one JPEG per frame year). Unknown input falls back to the default place.
 */
export const DEFAULT_OG_AREA = "marina_palm";
export const DEFAULT_OG_ALT = MESSAGES.en.seo.ogAlt;

export function ogPair(areaId: string = DEFAULT_OG_AREA, before?: number): { path: string; before: number; last: number } {
  const raw = CATALOG.areas.find((a) => a.id === areaId) ?? CATALOG.areas.find((a) => a.id === DEFAULT_OG_AREA)!;
  const area = withEmirate(raw);
  const years = area.frames.map((f) => f.year).sort((a, b) => a - b);
  const last = years[years.length - 1];
  let year = before != null ? nearestFrame(area, before).year : years[0];
  if (year === last) year = years[0];
  return { path: ogUrl(`/og/${area.id}/${year}-${last}.jpg`), before: year, last };
}

/** Card for pages that are not one place (home, /places, /about, /how-it-works); drawn by scripts/og-images.mjs. */
// ?v= is the card's content hash (next.config.ts): a redrawn card gets a new URL, so messengers fetch it again.
const SITE_OG_V = process.env.NEXT_PUBLIC_OG_SITE_V;
export const SITE_OG = mediaUrl("/og/site.jpg") + (SITE_OG_V ? `?v=${SITE_OG_V}` : "");

export function ogImage(areaId?: string, before?: number): string {
  return ogPair(areaId, before).path;
}

/**
 * Next merges metadata shallowly: a page that sets `openGraph` replaces the parent's,
 * images included. So every page builds the whole block here.
 */
export function pageMeta({
  locale = "en",
  title,
  description,
  path,
  image,
  imageAlt,
  absoluteTitle = false,
}: {
  locale?: Locale;
  title: string;
  description: string;
  /** Unprefixed path; the locale prefix is added here. */
  path: string;
  image: string;
  imageAlt: string;
  absoluteTitle?: boolean;
}): Metadata {
  const images = [{ url: image, width: 1200, height: 630, alt: imageAlt }];
  // <title> gets the "· sandtocity" template; link previews need the brand spelled out too.
  const shareTitle = absoluteTitle ? title : `${title} · SANDTOCITY`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: localePath(locale, path), languages: languageAlternates(path) },
    openGraph: {
      type: "website",
      siteName: "SANDTOCITY",
      locale: OG_LOCALE[locale],
      alternateLocale: LOCALES.filter((l) => l !== locale).map((l) => OG_LOCALE[l]),
      url: localePath(locale, path),
      title: shareTitle,
      description,
      images,
    },
    twitter: { card: "summary_large_image", title: shareTitle, description, images },
  };
}

export const PUBLISHER = {
  "@type": "Person",
  name: "Yurii Aksenov",
  url: `${SITE.url}/about`,
};

/**
 * The project as an entity: Google takes the site's logo and knowledge-panel facts from here.
 * When the project gets its own public profiles (X, Instagram, Wikidata…), list them in `sameAs`.
 */
export const ORGANIZATION = {
  "@type": "Organization",
  "@id": `${SITE.url}/#organization`,
  name: "SANDTOCITY",
  alternateName: SITE.name,
  url: SITE.url,
  logo: { "@type": "ImageObject", url: `${SITE.url}/icon-512.png`, width: 512, height: 512 },
  description: SITE.description,
  founder: [
    {
      "@type": "Person",
      name: "Yurii Aksenov",
      sameAs: ["https://www.linkedin.com/in/iurii-aksenov/", "https://github.com/iurii-aksenov"],
    },
    { "@type": "Person", name: "Arina Borovik", sameAs: ["https://www.linkedin.com/in/arina-borovik/"] },
  ],
};

export const LICENSE_NOTE =
  "Landsat imagery courtesy of NASA / USGS (public domain). Contains modified Copernicus Sentinel data (free and open).";

/** The page with a photo's terms: its open licence, or ours for Arina's photos (all rights reserved). */
function photoLicenseUrl({ credit, license }: ArchivePhoto, locale: Locale): string | undefined {
  if (credit === "Arina Borovik") return `${SITE.url}${localePath(locale, "/how-it-works")}#photo-license`;
  const cc = /^CC (BY(?:-SA)?) (\d\.\d)(?: ([a-z]{2}))?$/.exec(license);
  if (cc) return `https://creativecommons.org/licenses/${cc[1].toLowerCase()}/${cc[2]}/${cc[3] ? `${cc[3]}/` : ""}`;
  return {
    CC0: "https://creativecommons.org/publicdomain/zero/1.0/",
    "Public domain": "https://creativecommons.org/publicdomain/mark/1.0/",
    "No known copyright restrictions": "https://www.flickr.com/commons/usage/",
    GFDL: "https://www.gnu.org/copyleft/fdl.html",
  }[license];
}

/** Nobody claims these, so the notice says so instead of "© author". */
const UNCLAIMED = ["CC0", "Public domain", "No known copyright restrictions"];

/**
 * Who made a photo and how it may be used, as schema.org ImageObject fields. Google reads them all for image results:
 * https://developers.google.com/search/docs/appearance/structured-data/image-license-metadata
 */
export function photoRights(photo: ArchivePhoto, locale: Locale) {
  const { credit, license, sourcePage } = photo;
  const agency = /^(NASA|The National Archives)\b/.test(credit);
  return {
    creator: { "@type": agency ? "Organization" : "Person", name: credit },
    creditText: credit,
    copyrightNotice: UNCLAIMED.includes(license) ? license : `© ${credit}`,
    license: photoLicenseUrl(photo, locale),
    // The photo's own page at Commons, Flickr or NASA; our authors are on About, with their contacts.
    acquireLicensePage: sourcePage.startsWith("https://") ? sourcePage : `${SITE.url}${localePath(locale, "/about")}`,
  };
}
