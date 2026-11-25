import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/json-ld";
import PageShell from "@/components/page-shell";
import PlacesCover from "@/components/places-cover";
import { Department, Lede, RHYTHM } from "@/components/cover";
import { SplitTitle } from "@/components/split-title";
import { frameFor, thumbSources, viewSmall } from "@/lib/catalog";
import { EMIRATES } from "@/lib/emirates";
import { localePath, toLocale, type Locale } from "@/lib/locale";
import { emirateName, MESSAGES } from "@/lib/messages";
import { COVER_CUTS, coverCaption, cutName } from "@/lib/places-cover";
import { SEARCH } from "@/lib/search-copy";
import { allPlaces, emiratePath, pageMeta, placeInfo, placeSlug, SITE_OG } from "@/lib/seo";
import { SITE } from "@/lib/site";

function copy(locale: Locale) {
  const places = allPlaces().map((area) => placeInfo(area, locale));
  const first = Math.min(...places.map((p) => p.first));
  const last = Math.max(...places.map((p) => p.last));
  const page = MESSAGES[locale].placesPage;
  return { places, title: page.title(first, last), searchTitle: SEARCH[locale].placesTitle(first, last), description: page.description };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/places">): Promise<Metadata> {
  const locale = toLocale((await params).lang);
  const { searchTitle: title, description } = copy(locale);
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
  const cuts = COVER_CUTS.map((cut) => ({
    id: cut.id,
    name: cutName(locale, cut.id),
    href: localePath(locale, `/places/${placeSlug(cut.place)}`),
  }));
  const caption = coverCaption(locale);
  const cover = (
    <PlacesCover
      title={<SplitTitle text={title} />}
      cuts={cuts}
      caption={
        <div className="mx-auto max-w-6xl px-4 pt-3 text-xs leading-relaxed text-white/60">
          <p>{caption.what}</p>
          <p dir="ltr" className="rtl:text-right">
            {caption.credit}
          </p>
        </div>
      }
    />
  );
  return (
    <PageShell current="places" wide cover={cover} bleed>
      <JsonLd data={structured} />
      <Lede label={t.places}>{description}</Lede>
      {/* Grouped by emirate: one long list of cards was hard to scan, on a phone above all. */}
      <nav aria-label={t.emiratePicker} className="-mx-4 mt-6 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {groups.map((g) => (
          <a key={g.id} href={`#${g.id}`} className="shrink-0 rounded-none border border-white/20 px-3 py-1.5 caps text-white/80 hover:border-white hover:text-white">
            {g.name} · {g.places.length}
          </a>
        ))}
      </nav>
      {groups.map((g, gi) => (
        <Department key={g.id} id={g.id} index={gi + 1} title={g.name} count={g.places.length}>
          {/* Columns, not rows: pictures of different shapes, so the cards fall out of step as in a journal. */}
          <ul className="columns-2 gap-x-3 sm:gap-x-5 lg:columns-3">
            {g.places.map((p, i) => {
              const last = frameFor(p.area, p.last)!;
              return (
                <li key={p.slug} className="mb-8 break-inside-avoid sm:mb-10">
                  <Link href={p.href} prefetch={false} className="group block">
                    <div className="overflow-hidden bg-ink">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        {...(p.area.thumb ? thumbSources(p.area.thumb) : { src: viewSmall(last) })}
                        sizes="(min-width: 1152px) 290px, (min-width: 768px) 25vw, 50vw"
                        alt={t.placesPage.cardAlt(p.name, p.emirate, p.last)}
                        loading="lazy"
                        decoding="async"
                        className={`${RHYTHM[i % RHYTHM.length]} w-full object-cover transition duration-700 ease-out group-hover:scale-[1.04]`}
                      />
                    </div>
                    <p className="caps mt-3 border-t border-white/20 pt-2 text-white/60">
                      <span dir="ltr">{p.first}–{p.last}</span> · {t.winters(p.years.length)}
                    </p>
                    <p className="mt-1.5 font-display text-xl leading-tight text-white decoration-1 underline-offset-4 group-hover:underline sm:text-2xl">{p.name}</p>
                    {p.note && <p className="mt-2 hidden text-sm text-white/60 sm:line-clamp-3">{p.note}</p>}
                  </Link>
                </li>
              );
            })}
          </ul>
          <Link
            href={localePath(locale, emiratePath(g.id))}
            prefetch={false}
            className="caps inline-block text-white underline decoration-white/40 underline-offset-[6px] hover:decoration-white"
          >
            {SEARCH[locale].emirate.link(g.name)}
          </Link>
        </Department>
      ))}
    </PageShell>
  );
}
