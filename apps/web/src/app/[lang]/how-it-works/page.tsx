import type { Metadata } from "next";
import HowArticle from "@/components/how-article";
import JsonLd from "@/components/json-ld";
import { COVERAGE } from "@/lib/catalog";
import { localePath, toLocale, type Locale } from "@/lib/locale";
import { MESSAGES } from "@/lib/messages";
import { pageMeta, SITE_OG } from "@/lib/seo";
import { SITE, withSatelliteName } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[lang]/how-it-works">): Promise<Metadata> {
  const locale = toLocale((await params).lang);
  const t = MESSAGES[locale];
  return pageMeta({
    locale,
    title: t.howPage.title,
    description: t.seo.howDescription,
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

export default async function HowItWorks({ params }: PageProps<"/[lang]/how-it-works">) {
  const locale = toLocale((await params).lang);
  return (
    <>
      <JsonLd data={structured(locale)} />
      <HowArticle />
    </>
  );
}
