import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/json-ld";
import PageShell from "@/components/page-shell";
import { Cover, CoverTitle, SectionHead, SwipeCover } from "@/components/cover";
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
  // The cover: the Palm and the Marina, sea in the first winter and a city in the last.
  const hero = places.find((p) => p.area.id === "marina_palm") ?? places[0];
  const heroBefore = frameFor(hero.area, hero.first)!;
  const heroAfter = frameFor(hero.area, hero.last)!;
  const cover = (
    <Cover className="h-[72svh] min-h-[440px] sm:h-[78svh] sm:max-h-[820px]">
      <SwipeCover
        position="54% 39%"
        before={{ src: mediaUrl(heroBefore.src), year: hero.first, alt: t.placesPage.cardAlt(hero.name, hero.emirate, hero.first) }}
        after={{ src: mediaUrl(heroAfter.src), year: hero.last, alt: t.placesPage.cardAlt(hero.name, hero.emirate, hero.last) }}
      />
      <CoverTitle kicker={hero.name}>
        <SplitTitle text={title} />
      </CoverTitle>
    </Cover>
  );
  return (
    <PageShell current="places" wide cover={cover}>
      <JsonLd data={structured} />
      <p className="max-w-3xl font-display text-xl leading-snug text-white/85 sm:text-2xl">{description}</p>
      {/* Grouped by emirate: one long list of 25 cards was hard to scan, on a phone above all. */}
      <nav aria-label={t.emiratePicker} className="-mx-4 mt-6 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {groups.map((g) => (
          <a key={g.id} href={`#${g.id}`} className="shrink-0 rounded-full border border-white/12 px-3 py-1.5 caps text-white/80 hover:border-white/35 hover:text-white">
            {g.name} · {g.places.length}
          </a>
        ))}
      </nav>
      {groups.map((g, gi) => (
        <section key={g.id} id={g.id} className="mt-14 scroll-mt-20">
          <SectionHead index={gi + 1} title={g.name} count={g.places.length} />
          <ul className="mt-5 grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 sm:gap-y-10 lg:grid-cols-3">
            {g.places.map((p, i) => {
              const last = frameFor(p.area, p.last)!;
              // A magazine spread, not a spreadsheet: the first place of each emirate runs wide.
              const lead = i === 0 && g.places.length > 2;
              return (
                <li key={p.slug} className={`reveal ${lead ? "col-span-2" : ""}`}>
                  <Link href={p.href} className="group block h-full">
                    <div className="overflow-hidden rounded-2xl bg-ink">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.area.thumb ? mediaUrl(p.area.thumb) : viewSrc(last)}
                        alt={t.placesPage.cardAlt(p.name, p.emirate, p.last)}
                        loading="lazy"
                        decoding="async"
                        className={`w-full object-cover transition duration-700 ease-out group-hover:scale-[1.04] ${lead ? "aspect-[4/3] sm:aspect-[16/10]" : "aspect-[4/3]"}`}
                      />
                    </div>
                    <p className="caps mt-3 text-white/50">
                      <span dir="ltr">{p.first}–{p.last}</span> · {t.winters(p.years.length)}
                    </p>
                    <p className={`mt-1 font-display leading-tight text-white transition-colors group-hover:text-sand ${lead ? "text-2xl sm:text-3xl" : "text-lg sm:text-xl"}`}>
                      {p.name}
                    </p>
                    {p.note && <p className={`mt-2 hidden text-sm text-white/65 sm:block ${lead ? "max-w-xl" : ""}`}>{p.note}</p>}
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
