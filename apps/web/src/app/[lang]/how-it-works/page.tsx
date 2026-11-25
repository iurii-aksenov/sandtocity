import type { Metadata } from "next";
import HowArticle, { type HowData } from "@/components/how-article";
import JsonLd from "@/components/json-ld";
import { areaById, COVERAGE, frameFor, viewSmall, viewSrcSet } from "@/lib/catalog";
import { exploreData } from "@/lib/explore-data";
import { localePath, toLocale, type Locale } from "@/lib/locale";
import { MESSAGES } from "@/lib/messages";
import { SEARCH } from "@/lib/search-copy";
import { pageMeta, SITE_OG } from "@/lib/seo";
import { SITE, withSatelliteName } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[lang]/how-it-works">): Promise<Metadata> {
  const locale = toLocale((await params).lang);
  const t = MESSAGES[locale];
  return pageMeta({
    locale,
    title: SEARCH[locale].howTitle,
    description: SEARCH[locale].howDescription,
    path: "/how-it-works",
    image: SITE_OG,
    imageAlt: t.seo.ogAlt,
  });
}

/** The page already answers these questions; FAQPage lets search and AI engines quote them. */
function structured(locale: Locale) {
  const page = MESSAGES[locale].howPage;
  const [sources, year, sharp, coverage, reuse] = MESSAGES[locale].seo.faq;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    url: `${SITE.url}${localePath(locale, "/how-it-works")}`,
    inLanguage: locale,
    isPartOf: { "@id": `${SITE.url}/#website` },
    mainEntity: [
      [sources, [page.srcLandsat, page.srcSentinel, withSatelliteName(page.srcNow), page.srcPhotos].join(" ")],
      [year, page.yearBody],
      [sharp, page.sharpBody],
      [coverage, page.coverageBody(COVERAGE.places, COVERAGE.dubai)],
      [reuse, `${withSatelliteName(page.reuseBody)} ${page.photoLicense}`],
    ].map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
}

const COVER_YEARS = [1990, 2000, 2003, 2005, 2010, 2026];

/** The cover (the Palm and the Marina in six winters, sea to city), the drawings and the counts. */
function howData(locale: Locale): HowData {
  const area = areaById("marina_palm");
  const last = frameFor(area, 2026)!;
  return {
    explore: exploreData(locale),
    cover: {
      id: area.id,
      title: area.title,
      emirate: area.emirate ?? "dubai",
      frames: COVER_YEARS.map((year) => frameFor(area, year))
        .filter((f) => f !== undefined)
        .map((f) => ({ src: viewSmall(f), srcSet: viewSrcSet(f), year: f.year })),
    },
    coverage: COVERAGE,
    pixel: { id: area.id, bbox: area.bbox, src: viewSmall(last), srcSet: viewSrcSet(last) },
  };
}

export default async function HowItWorks({ params }: PageProps<"/[lang]/how-it-works">) {
  const locale = toLocale((await params).lang);
  return (
    <>
      <JsonLd data={structured(locale)} />
      <HowArticle data={howData(locale)} />
    </>
  );
}
