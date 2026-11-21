import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/json-ld";
import PageShell from "@/components/page-shell";
import { SplitTitle } from "@/components/split-title";
import { frameFor, mediaUrl, viewSrc } from "@/lib/catalog";
import { EMIRATES } from "@/lib/emirates";
import { localePath, toLocale, type Locale } from "@/lib/locale";
import { emirateName, MESSAGES } from "@/lib/messages";
import { allPlaces, pageMeta, placeInfo, SITE_OG } from "@/lib/seo";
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
    image: SITE_OG,
    imageAlt: MESSAGES[locale].seo.ogAlt,
  });
}

export default async function PlacesPage({ params }: PageProps<"/[lang]/places">) {
  const locale = toLocale((await params).lang);
  const t = MESSAGES[locale];
  const { places, title, description } = copy(locale);
  const groups = EMIRATES.map((e) => ({
    id: e.id,
    name: emirateName(locale, e.id, e.title),
    places: places.filter((p) => p.area.emirate === e.id),
  })).filter((g) => g.places.length);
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
    <PageShell current="places" wide>
      <JsonLd data={structured} />
      <h1 className="font-display text-[2.6rem] leading-[1] sm:text-6xl">
        <SplitTitle text={title} />
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-mist">{description}</p>
      {/* Grouped by emirate: one long list of 25 cards was hard to scan, on a phone above all. */}
      <nav aria-label={t.emiratePicker} className="-mx-4 mt-6 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {groups.map((g) => (
          <a key={g.id} href={`#${g.id}`} className="shrink-0 rounded-full border border-white/12 px-3 py-1.5 text-xs text-white/80 hover:border-white/35 hover:text-white">
            {g.name} · {g.places.length}
          </a>
        ))}
      </nav>
      {groups.map((g) => (
        <section key={g.id} id={g.id} className="mt-8 scroll-mt-20">
          <h2 className="font-display text-2xl tracking-tight">
            {g.name} <span className="text-white/40">· {g.places.length}</span>
          </h2>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {g.places.map((p) => {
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
                    <div className="p-2.5 sm:p-3">
                      <p className="font-display text-base leading-snug text-white group-hover:text-sand sm:text-lg">{p.name}</p>
                      <p className="text-xs text-white/55">
                        <span dir="ltr">{p.first}–{p.last}</span> · {t.winters(p.years.length)}
                      </p>
                      {p.note && <p className="mt-2 hidden text-sm text-white/70 sm:block">{p.note}</p>}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </PageShell>
  );
}
