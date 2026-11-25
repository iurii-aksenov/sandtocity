import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Cover, SwipeCover, ZIGZAG_CARD, ZIGZAG_GRID_4, ZIGZAG_LG, ZIGZAG_PICTURE, zigzag } from "@/components/cover";
import JsonLd from "@/components/json-ld";
import PageShell, { MapButton } from "@/components/page-shell";
import { SplitTitle } from "@/components/split-title";
import { photoMedium, photosForEmirate, photoThumb, titleWithYears, type ArchivePhoto } from "@/lib/archive";
import { frameFor, thumbSources, viewSmall, viewSrcSet } from "@/lib/catalog";
import { EMIRATES } from "@/lib/emirates";
import { dirFor, localePath, toLocale, type Locale } from "@/lib/locale";
import { emirateName, MESSAGES } from "@/lib/messages";
import { photoCopy } from "@/lib/photo-copy";
import { SEARCH } from "@/lib/search-copy";
import { absoluteMedia } from "@/lib/media";
import { emiratePath, emirateSlug, EMIRATE_WIKI, ogImage, pageMeta, placesOf } from "@/lib/seo";
import { ATTRIBUTION, SITE } from "@/lib/site";

/**
 * One page per emirate: what a search for "Dubai then and now" or "Abu Dhabi before and after" looks for.
 * Its places with what changed in each, some of its old photos, and the way to both on the map.
 */
export function generateStaticParams() {
  return EMIRATES.map((e) => ({ slug: emirateSlug(e.id) }));
}

/** As the place pages: `params` are read at the top, every page is prerendered. */
export const instant = false;

const PHOTOS = 8;

/** Spread over the years, the oldest and the newest included. */
function pick(photos: ArchivePhoto[]): ArchivePhoto[] {
  const sorted = photos.slice().sort((a, b) => a.year - b.year);
  if (sorted.length <= PHOTOS) return sorted;
  return Array.from({ length: PHOTOS }, (_, i) => sorted[Math.round((i * (sorted.length - 1)) / (PHOTOS - 1))]);
}

function read(locale: Locale, slug: string) {
  const emirate = EMIRATES.find((e) => emirateSlug(e.id) === slug);
  if (!emirate) return null;
  const places = placesOf(emirate.id, locale);
  if (!places.length) return null;
  const name = emirateName(locale, emirate.id, emirate.title);
  return { emirate, places, name, first: Math.min(...places.map((p) => p.first)), last: Math.max(...places.map((p) => p.last)) };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/emirates/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const locale = toLocale(lang);
  const data = read(locale, slug);
  if (!data) return {};
  const { emirate, places, name, first, last } = data;
  const copy = SEARCH[locale].emirate;
  const list = places.slice(0, 3).map((p) => p.name);
  return pageMeta({
    locale,
    title: copy.title(name, first, last),
    description: copy.description(name, first, last, new Intl.ListFormat(locale, { type: "unit" }).format(list)),
    path: emiratePath(emirate.id),
    image: ogImage(places[0].area.id),
    imageAlt: MESSAGES[locale].seo.placeImageAlt(places[0].name, places[0].first, places[0].last),
  });
}

export default async function EmiratePage({ params }: PageProps<"/[lang]/emirates/[slug]">) {
  const { lang, slug } = await params;
  const locale = toLocale(lang);
  const data = read(locale, slug);
  if (!data) notFound();
  const { emirate, places, name, first, last } = data;
  const t = MESSAGES[locale];
  const copy = SEARCH[locale].emirate;
  const rtl = dirFor(locale) === "rtl";
  const url = `${SITE.url}${localePath(locale, emiratePath(emirate.id))}`;
  const photos = pick(photosForEmirate(emirate.id));
  const photoName = (p: ArchivePhoto) => titleWithYears(photoCopy(locale, p.id)?.title ?? p.title, p, ", ", rtl);

  const structured = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": url,
        url,
        name: copy.title(name, first, last),
        description: copy.lede(name, first, last),
        inLanguage: locale,
        isPartOf: { "@id": `${SITE.url}/#website` },
        about: { "@type": "Place", name, sameAs: EMIRATE_WIKI[emirate.id], containedInPlace: { "@type": "Country", name: "United Arab Emirates" } },
        mainEntity: {
          "@type": "ItemList",
          itemListElement: places.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.title, url: `${SITE.url}${p.href}` })),
        },
        primaryImageOfPage: absoluteMedia(ogImage(places[0].area.id)),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "SANDTOCITY", item: SITE.url },
          { "@type": "ListItem", position: 2, name: t.places, item: `${SITE.url}${localePath(locale, "/places")}` },
          { "@type": "ListItem", position: 3, name, item: url },
        ],
      },
    ],
  };

  const lead = places[0];
  const a = frameFor(lead.area, lead.first)!;
  const b = frameFor(lead.area, lead.last)!;
  const page = t.placesPage;
  const cover = (
    <Cover
      kicker={
        <nav aria-label="Breadcrumb">
          <Link href={localePath(locale, "/places")} prefetch={false} className="hover:text-white">
            {t.places}
          </Link>{" "}
          / {name}
        </nav>
      }
      title={<SplitTitle text={copy.h1(name, first, last)} />}
      credit={lead.name}
    >
      <SwipeCover
        before={{ src: viewSmall(a), srcSet: viewSrcSet(a), year: lead.first, alt: page.frameAlt(lead.name, name, lead.first, a.label, a.metres) }}
        after={{ src: viewSmall(b), srcSet: viewSrcSet(b), year: lead.last, alt: page.frameAlt(lead.name, name, lead.last, b.label, b.metres) }}
      />
    </Cover>
  );

  return (
    <PageShell current="places" wide cover={cover}>
      <JsonLd data={structured} />
      <p className="max-w-3xl font-display text-xl leading-snug text-white/85 sm:text-2xl">{copy.lede(name, first, last)}</p>

      <section className="mt-10">
        <h2 className="font-display text-3xl text-white">{copy.places(name)}</h2>
        <ul className={`mt-5 ${ZIGZAG_LG.grid}`}>
          {places.map((p, i) => (
            <li key={p.slug} className={ZIGZAG_LG.card} style={zigzag(i)}>
              <Link href={p.href} prefetch={false} className="group block">
                <div className="overflow-hidden bg-ink">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    {...(p.area.thumb ? thumbSources(p.area.thumb) : { src: viewSmall(frameFor(p.area, p.last)!) })}
                    sizes="(min-width: 1152px) 350px, 46vw"
                    alt={page.cardAlt(p.name, p.emirate, p.last)}
                    loading="lazy"
                    decoding="async"
                    className={`${ZIGZAG_LG.picture} w-full object-cover transition duration-700 ease-out group-hover:scale-[1.04]`}
                  />
                </div>
                <p className="caps mt-3 border-t border-white/20 pt-2 text-white/60">
                  <span dir="ltr">
                    {p.first}–{p.last}
                  </span>{" "}
                  · {t.winters(p.years.length)}
                </p>
                <h3 className="mt-1.5 font-display text-xl leading-tight text-white decoration-1 underline-offset-4 group-hover:underline sm:text-2xl">{p.name}</h3>
                {p.note && <p className="mt-2 text-sm text-white/70">{p.note}</p>}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {photos.length > 0 && (
        // Less than the other sections: the zigzag above already ends in its own padding.
        <section className="mt-6">
          <h2 className="font-display text-3xl text-white">{copy.photos(name)}</h2>
          {/* The zigzag of the Photos page: out of step, but read across the years only go up. */}
          <ul className={`mt-5 ${ZIGZAG_GRID_4}`}>
            {photos.map((p, i) => (
              <li key={p.id} className={ZIGZAG_CARD} style={zigzag(i, 4)}>
                <Link href={localePath(locale, `/?mode=photos&photo=${encodeURIComponent(p.id)}`)} prefetch={false} className="group block">
                  <div className="overflow-hidden bg-ink">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photoThumb(p)}
                      srcSet={`${photoThumb(p)} 240w, ${photoMedium(p)} 640w`}
                      sizes="(min-width: 1152px) 260px, (min-width: 640px) 24vw, 46vw"
                      alt={`${photoName(p)}, ${name}`}
                      loading="lazy"
                      decoding="async"
                      className={`${ZIGZAG_PICTURE} w-full object-cover transition duration-700 ease-out group-hover:scale-[1.04]`}
                    />
                  </div>
                  <p className="mt-2.5 line-clamp-2 text-[13px] text-white/70 transition-colors group-hover:text-white">{photoName(p)}</p>
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href={`${localePath(locale, "/photos")}#${emirate.id}`}
            prefetch={false}
            className="caps mt-4 inline-block text-white underline decoration-white/40 underline-offset-[6px] hover:decoration-white"
          >
            {copy.allPhotos}
          </Link>
        </section>
      )}

      <section className="mt-14">
        <h2 className="font-display text-3xl text-white">{copy.others}</h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {EMIRATES.filter((e) => e.id !== emirate.id).map((e) => (
            <li key={e.id}>
              <Link
                href={localePath(locale, emiratePath(e.id))}
                prefetch={false}
                className="inline-block border border-white/20 px-3 py-1.5 text-sm text-white/85 hover:border-white hover:text-white"
              >
                {emirateName(locale, e.id, e.title)}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-12">
        <MapButton label={page.open} to={`/?area=${lead.area.id}&mode=swipe&year=${lead.first}`} />
      </div>
      <p className="mt-12 border-t border-white/8 pt-6 text-sm text-mist">{ATTRIBUTION}.</p>
    </PageShell>
  );
}
