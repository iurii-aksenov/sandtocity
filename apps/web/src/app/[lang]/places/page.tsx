import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/json-ld";
import PageShell from "@/components/page-shell";
import { frameFor, mediaUrl, viewSrc } from "@/lib/catalog";
import { localePath, toLocale, type Locale } from "@/lib/locale";
import { MESSAGES } from "@/lib/messages";
import { allPlaces, ogImage, pageMeta, placeInfo } from "@/lib/seo";
import { SITE } from "@/lib/site";

function copy(locale: Locale) {
  const places = allPlaces().map((area) => placeInfo(area, locale));
  const first = Math.min(...places.map((p) => p.first));
  const last = Math.max(...places.map((p) => p.last));
  const page = MESSAGES[locale].placesPage;
  return { places, title: page.title(places.length, first, last), description: page.description };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/places">): Promise<Metadata> {
  const locale = toLocale((await params).lang);
  const { title, description } = copy(locale);
  return pageMeta({
    locale,
    title,
    description,
    path: "/places",
    image: ogImage(),
    imageAlt: MESSAGES[locale].seo.ogAlt,
  });
}

export default async function PlacesPage({ params }: PageProps<"/[lang]/places">) {
  const locale = toLocale((await params).lang);
  const t = MESSAGES[locale];
  const { places, title, description } = copy(locale);
  const structured = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: title,
    url: `${SITE.url}${localePath(locale, "/places")}`,
    inLanguage: locale,
    itemListElement: places.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: p.title,
      url: `${SITE.url}${p.href}`,
    })),
  };
  return (
    <PageShell current="places">
      <JsonLd data={structured} />
      <h1 className="font-display text-4xl tracking-tight sm:text-5xl">{title}</h1>
      <p className="mt-4 max-w-2xl text-lg text-mist">{description}</p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {places.map((p) => {
          const last = frameFor(p.area, p.last)!;
          return (
            <li key={p.slug}>
              <Link href={p.href} className="group block overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.06]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p.area.thumb ? mediaUrl(p.area.thumb) : viewSrc(last)}
                  alt={t.placesPage.cardAlt(p.name, p.emirate, p.last)}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[4/3] w-full bg-ink object-cover"
                />
                <div className="p-3">
                  <p className="font-display text-lg text-white group-hover:text-sand">{p.name}</p>
                  <p className="text-xs text-white/55">
                    {p.emirate} · <span dir="ltr">{p.first}–{p.last}</span> · {t.winters(p.years.length)}
                  </p>
                  {p.note && <p className="mt-2 text-sm text-white/70">{p.note}</p>}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </PageShell>
  );
}
