import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import Explorer from "@/components/explorer";
import JsonLd from "@/components/json-ld";
import { photoById, titleWithYears } from "@/lib/archive";
import { CATALOG, withEmirate } from "@/lib/catalog";
import { LOCALES, toLocale } from "@/lib/locale";
import { MESSAGES } from "@/lib/messages";
import { myYearCopy, ogMine } from "@/lib/my-year";
import { allPlaces, LICENSE_NOTE, ogPair, ogPhoto, ORGANIZATION, pageMeta, placeInfo, PUBLISHER, SITE_OG } from "@/lib/seo";
import { readShareParams } from "@/lib/share-link";
import { FIRST_YEAR, LAST_YEAR, SITE } from "@/lib/site";

/** Metadata reads the share query; the map itself is client-side. Blocking, like the layout. */
export const instant = false;

/**
 * A shared link (`/?area=…&mode=swipe&year=1990&after=2026`) unfurls in WhatsApp, Telegram, X…
 * with its own title and the two frames it compares, not the generic site card.
 */
export async function generateMetadata({ params, searchParams }: PageProps<"/[lang]">): Promise<Metadata> {
  const locale = toLocale((await params).lang);
  const seo = MESSAGES[locale].seo;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (typeof value === "string") query.set(key, value);
  }
  const shared = readShareParams(query.toString());

  if (shared.mode === "photos" && shared.photo) {
    const photo = photoById(shared.photo);
    if (photo) {
      // Photo titles and notes are English catalogue data.
      return pageMeta({
        locale,
        title: titleWithYears(photo.title, photo, ", "),
        description: `${photo.note} Pinned on the map where it was taken. Credit: ${photo.credit}, ${photo.license}.`,
        path: "/",
        image: ogPhoto(photo.id),
        imageAlt: photo.title,
      });
    }
  }

  const raw = shared.area ? CATALOG.areas.find((a) => a.id === shared.area) : undefined;
  if (raw) {
    const info = placeInfo(withEmirate(raw), locale);
    // The preview always pairs the shared year with the newest winter (one JPEG per year).
    const { path: image, before } = ogPair(info.area.id, shared.year);
    // "My year" link: the preview speaks in the first person.
    const mine = shared.mode === "swipe" && shared.since ? myYearCopy(locale) : null;
    return pageMeta({
      locale,
      title: mine ? mine.shareTitle(info.name, shared.since!) : seo.placeTitle(info.name, before, info.last),
      description: mine
        ? mine.shareDescription(info.name, shared.since!)
        : seo.shareDescription(info.name, info.emirate, before, info.last, info.first),
      // Every share-link variant points search engines at the one page for this place.
      path: info.path,
      image: (mine && ogMine(info.area.id, shared.since!)) || image,
      imageAlt: seo.placeImageAlt(info.name, before, info.last),
    });
  }

  return pageMeta({
    locale,
    title: seo.siteTitle,
    description: seo.siteDescription,
    path: "/",
    image: SITE_OG,
    imageAlt: seo.ogAlt,
    absoluteTitle: true,
  });
}

const STRUCTURED = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE.url}/#website`,
      name: "Sand to City",
      alternateName: SITE.name,
      url: SITE.url,
      description: SITE.description,
      inLanguage: [...LOCALES],
      publisher: { "@id": ORGANIZATION["@id"] },
    },
    ORGANIZATION,
    {
      "@type": "WebApplication",
      name: "Sand to City",
      url: SITE.url,
      applicationCategory: "ReferenceApplication",
      operatingSystem: "Any (web browser)",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      description:
        "Swipe between two winters, play a timelapse of every winter since 1990, or open historical photos pinned where they were taken. All seven emirates of the UAE.",
    },
    {
      "@type": "Dataset",
      name: "UAE winter satellite composites, 1990–2026",
      description: `Cloud-free winter (1 Nov – 31 Mar) median composites for ${allPlaces().length} places across all seven emirates of the United Arab Emirates. Landsat 5/7/8 at 30 m for ${FIRST_YEAR}–2015 and Copernicus Sentinel-2 at 10 m for 2016–${LAST_YEAR}.`,
      url: SITE.url,
      creator: PUBLISHER,
      isAccessibleForFree: true,
      creditText: LICENSE_NOTE,
      temporalCoverage: `1990/${LAST_YEAR}`,
      spatialCoverage: {
        "@type": "Place",
        name: "United Arab Emirates",
        geo: { "@type": "GeoShape", box: "22.6 51.5 26.15 56.45" },
      },
      keywords: ["satellite imagery", "Landsat", "Sentinel-2", "urban growth", "UAE", "Dubai", "timelapse"],
      hasPart: allPlaces().map((area) => {
        const info = placeInfo(area);
        // Google rejects a Dataset without a description, even a nested one.
        const url = `${SITE.url}${info.path}`;
        return { "@type": "Dataset", "@id": `${url}#dataset`, name: info.title, description: info.description, url };
      }),
    },
  ],
};

/**
 * The head depends on the share query, so this page renders per request. Without this marker
 * the body prerenders and the build rejects metadata that reads `searchParams`.
 */
async function PerRequest() {
  await connection();
  return null;
}

export default function Home() {
  return (
    <main className="relative flex-1">
      <Suspense>
        <PerRequest />
      </Suspense>
      <JsonLd data={STRUCTURED} />
      <Explorer />
    </main>
  );
}
