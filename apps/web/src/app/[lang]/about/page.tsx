import type { Metadata } from "next";
import AboutArticle from "@/components/about-article";
import JsonLd from "@/components/json-ld";
import { localePath, toLocale, type Locale } from "@/lib/locale";
import { MESSAGES } from "@/lib/messages";
import { ogImage, pageMeta } from "@/lib/seo";
import { SITE } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[lang]/about">): Promise<Metadata> {
  const locale = toLocale((await params).lang);
  const t = MESSAGES[locale];
  return pageMeta({
    locale,
    title: t.aboutPage.title,
    description: t.seo.aboutDescription,
    path: "/about",
    image: ogImage(),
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
    name: `${page.title} · Sand to City`,
    description: page.lede,
    isPartOf: { "@id": `${SITE.url}/#website` },
    mainEntity: [
      {
        "@type": "Person",
        name: page.yuriiName,
        jobTitle: "Acting CTO",
        worksFor: { "@type": "Organization", name: "Emex DWC" },
        homeLocation: { "@type": "Place", name: "Dubai, United Arab Emirates" },
        image: `${SITE.url}/about/yurii.jpg`,
        description: page.yuriiBio,
        sameAs: ["https://www.linkedin.com/in/iurii-aksenov/", "https://github.com/iurii-aksenov"],
      },
      {
        "@type": "Person",
        name: page.arinaName,
        jobTitle: "Architecture Specialist",
        worksFor: { "@type": "Organization", name: "Loci architecture + design" },
        homeLocation: { "@type": "Place", name: "Dubai, United Arab Emirates" },
        image: `${SITE.url}/about/arina.jpg`,
        description: page.arinaBio,
        sameAs: ["https://www.linkedin.com/in/arina-borovik/"],
      },
    ],
  };
}

export default async function AboutPage({ params }: PageProps<"/[lang]/about">) {
  const locale = toLocale((await params).lang);
  return (
    <>
      <JsonLd data={structured(locale)} />
      <AboutArticle />
    </>
  );
}
