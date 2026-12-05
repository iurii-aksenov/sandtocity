import type { Metadata } from "next";
import AboutArticle, { type AboutData } from "@/components/about-article";
import JsonLd from "@/components/json-ld";
import { photoById, photoLarge, photoMedium } from "@/lib/archive";
import { areaById, frameFor, viewAvif, viewSmall, viewSrcSet } from "@/lib/catalog";
import { exploreData } from "@/lib/explore-data";
import { localePath, toLocale, type Locale } from "@/lib/locale";
import { MESSAGES } from "@/lib/messages";
import { myYearCopy } from "@/lib/my-year";
import { photoCopy } from "@/lib/photo-copy";
import { NATIONAL_DAY, PRESS_ARTICLES, PRESS_POSTS, pressDate, pressDay, pressStructured } from "@/lib/press";
import { SEARCH } from "@/lib/search-copy";
import { pageMeta, SITE_OG } from "@/lib/seo";
import { SITE } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[lang]/about">): Promise<Metadata> {
  const locale = toLocale((await params).lang);
  const t = MESSAGES[locale];
  return pageMeta({
    locale,
    title: SEARCH[locale].aboutTitle,
    description: SEARCH[locale].aboutDescription,
    path: "/about",
    image: SITE_OG,
    imageAlt: t.seo.ogAlt,
  });
}

/** Who made it: authorship signals for search (E-E-A-T) and AI answers. */
function structured(locale: Locale) {
  const page = MESSAGES[locale].aboutPage;
  return {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    url: `${SITE.url}${localePath(locale, "/about")}`,
    inLanguage: locale,
    name: `${page.title} · SANDTOCITY`,
    description: page.lede,
    isPartOf: { "@id": `${SITE.url}/#website` },
    mainEntity: [
      {
        "@type": "Person",
        name: page.yuriiName,
        jobTitle: "CTO",
        worksFor: { "@type": "Organization", name: "Startup Studio" },
        homeLocation: { "@type": "Place", name: "Dubai, United Arab Emirates" },
        image: `${SITE.url}/about/yurii.jpg`,
        description: page.yuriiBio,
        sameAs: ["https://www.linkedin.com/in/iurii-aksenov/", "https://github.com/iurii-aksenov"],
      },
      {
        "@type": "Person",
        name: page.arinaName,
        jobTitle: "Architecture Specialist",
        worksFor: { "@type": "Organization", name: "LOCI Architecture & Design" },
        homeLocation: { "@type": "Place", name: "Dubai, United Arab Emirates" },
        image: `${SITE.url}/about/arina.jpg`,
        description: page.arinaBio,
        sameAs: ["https://www.linkedin.com/in/arina-borovik/"],
      },
    ],
  };
}

/** The cover's two pictures and the words that come from the catalogues, so the browser needs neither. */
function aboutData(locale: Locale): AboutData {
  const orbit = frameFor(areaById("dubai_creek"), 2026)!;
  const ground = photoById("arina_al_jahili_wall")!;
  return {
    explore: exploreData(locale),
    orbit: { src: viewSmall(orbit), srcSet: viewSrcSet(orbit), avif: viewAvif(orbit) },
    ground: { src: photoMedium(ground), srcSet: `${photoMedium(ground)} 800w, ${photoLarge(ground)} 1200w` },
    groundTitle: photoCopy(locale, ground.id)?.title ?? ground.title,
    why: myYearCopy(locale).aboutWhy,
    press: pressData(locale),
  };
}

/** Media: dates in the page's language, and each article's cover as its place's first and last frames. */
function pressData(locale: Locale) {
  const frame = (area: string, year: number) => {
    const f = frameFor(areaById(area), year)!;
    return { year, src: viewSmall(f), srcSet: viewSrcSet(f), avif: viewAvif(f) };
  };
  return {
    articles: PRESS_ARTICLES.map((a) => ({ ...a, when: pressDate(locale, a.date), then: frame(a.area, 1986), now: frame(a.area, 2026) })),
    days: pressWeek(locale),
  };
}

/** Every day from the first post to the last, oldest first, each with its posts. */
function pressWeek(locale: Locale) {
  const dates = PRESS_POSTS.map((p) => p.date).sort();
  const days = [];
  for (let d = new Date(`${dates[0]}T00:00:00Z`); d <= new Date(`${dates.at(-1)}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) {
    const iso = d.toISOString().slice(0, 10);
    days.push({ iso, label: pressDay(locale, iso), national: iso === NATIONAL_DAY, posts: PRESS_POSTS.filter((p) => p.date === iso) });
  }
  return days;
}

export default async function AboutPage({ params }: PageProps<"/[lang]/about">) {
  const locale = toLocale((await params).lang);
  return (
    <>
      <JsonLd data={structured(locale)} />
      <JsonLd data={pressStructured(SITE.url)} />
      <AboutArticle data={aboutData(locale)} />
    </>
  );
}
