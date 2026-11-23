import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/json-ld";
import PageShell from "@/components/page-shell";
import { Cover, Department, Lede, MapMosaic, RHYTHM } from "@/components/cover";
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

/**
 * The cover: the map cut into nine squares, the places that read best from above. Row by row:
 * islands, mangroves, a heart; a circle of streets, the Palm in the middle, a track; a beach,
 * towers, the second palm. The two palms sit apart, on the diagonal.
 */
const MOSAIC: { id: string; position?: string }[] = [
  { id: "jumeirah_world", position: "28% 50%" },
  { id: "uaq_creek", position: "50% 50%" },
  { id: "rak_marjan", position: "45% 40%" },
  { id: "jvc", position: "50% 50%" },
  { id: "marina_palm", position: "50% 30%" },
  { id: "yas_island", position: "50% 50%" },
  { id: "saadiyat", position: "50% 50%" },
  { id: "downtown", position: "40% 60%" },
  { id: "palm_jebel_ali", position: "45% 45%" },
];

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
  const cover = (
    <Cover title={<SplitTitle text={title} />}>
      <MapMosaic
        tiles={MOSAIC.flatMap(({ id, position }) => {
          const p = places.find((x) => x.area.id === id);
          const frame = p && frameFor(p.area, p.last);
          if (!p || !frame) return [];
          // The card thumbnail where there is one: the same last winter, half the bytes, and cached for the cards below.
          return [{ href: p.href, src: p.area.thumb ? mediaUrl(p.area.thumb) : viewSrc(frame), alt: t.placesPage.cardAlt(p.name, p.emirate, p.last), name: p.name, position }];
        })}
      />
    </Cover>
  );
  return (
    <PageShell current="places" wide cover={cover}>
      <JsonLd data={structured} />
      <Lede label={t.places}>{description}</Lede>
      {/* Grouped by emirate: one long list of 25 cards was hard to scan, on a phone above all. */}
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
                  <Link href={p.href} className="group block">
                    <div className="overflow-hidden bg-ink">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.area.thumb ? mediaUrl(p.area.thumb) : viewSrc(last)}
                        alt={t.placesPage.cardAlt(p.name, p.emirate, p.last)}
                        loading="lazy"
                        decoding="async"
                        className={`${RHYTHM[i % RHYTHM.length]} w-full object-cover transition duration-700 ease-out group-hover:scale-[1.04]`}
                      />
                    </div>
                    <p className="caps mt-3 border-t border-white/20 pt-2 text-white/50">
                      <span dir="ltr">{p.first}–{p.last}</span> · {t.winters(p.years.length)}
                    </p>
                    <p className="mt-1.5 font-display text-xl leading-tight text-white decoration-1 underline-offset-4 group-hover:underline sm:text-2xl">{p.name}</p>
                    {p.note && <p className="mt-2 hidden text-sm text-white/60 sm:line-clamp-3">{p.note}</p>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </Department>
      ))}
    </PageShell>
  );
}
