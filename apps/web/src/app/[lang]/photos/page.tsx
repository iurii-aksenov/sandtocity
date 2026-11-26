import type { Metadata } from "next";
import Link from "next/link";
import EmirateBar from "@/components/emirate-bar";
import JsonLd from "@/components/json-ld";
import "@/components/photo-grid.css";
import PageShell from "@/components/page-shell";
import { CollageLoop, Department, Lede, ZIGZAG_GRID, zigzag } from "@/components/cover";
import { SplitTitle } from "@/components/split-title";
import {
  ARCHIVE,
  ARCHIVE_FIRST_YEAR,
  ARCHIVE_LAST_YEAR,
  photoById,
  photoLarge,
  photoMedium,
  photoThumb,
  photoYears,
  photoYearsText,
  photosForEmirate,
  titleWithYears,
  type ArchivePhoto,
} from "@/lib/archive";
import { EMIRATES } from "@/lib/emirates";
import { dirFor, localePath, toLocale, type Locale } from "@/lib/locale";
import { emirateName, MESSAGES } from "@/lib/messages";
import { photoCopy } from "@/lib/photo-copy";
import { SEARCH } from "@/lib/search-copy";
import { emiratePath, pageMeta, photoPath, photoRights, SITE_OG, STORY_PHOTOS } from "@/lib/seo";
import { CONTACT_URL, SITE } from "@/lib/site";

function copy(locale: Locale) {
  const page = MESSAGES[locale].photosPage;
  return { title: page.title(ARCHIVE.photos.length, ARCHIVE_FIRST_YEAR, ARCHIVE_LAST_YEAR), description: page.description };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/photos">): Promise<Metadata> {
  const locale = toLocale((await params).lang);
  const { description } = copy(locale);
  const title = SEARCH[locale].photosTitle(ARCHIVE_FIRST_YEAR, ARCHIVE_LAST_YEAR);
  return pageMeta({
    locale,
    title,
    description,
    path: "/photos",
    image: SITE_OG,
    imageAlt: MESSAGES[locale].seo.ogAlt,
  });
}

/** The cover collage, oldest first: the 1959 Creek works to the Al Ain oasis, then round again. */
const COLLAGE = [
  "creek_works_1959",
  "creek_spit_1960",
  "dxb_comet_1965",
  "creek_abra_1991",
  "palm_iss_2005",
  "burj_2008b",
  "sheikh_zayed_mosque",
  "dxb_creek_iss_2021",
  "al_ain_oasis",
];

/** The zigzag repeats after 18 cards (2, 3 columns × 3 heights): classes, not an inline style on each of 680 cards. */
const ZIGZAGS = 18;
const ZIGZAG_CSS = Array.from({ length: ZIGZAGS }, (_, i) => `.zz${i}{${Object.entries(zigzag(i)).map(([k, v]) => `${k}:${v}`).join(";")}}`).join("");

/** An emirate with more photos than FOLD_OVER shows FOLD_TO of them until asked: by position, not a class on each card. */
const FOLD_OVER = 30;
const FOLD_TO = 24;
const FOLD_CSS = `ul:has(+.pg-show>:not(:checked))>li:nth-child(n+${FOLD_TO + 1}){display:none}`;

/** Every archive photo by emirate, oldest first; each card opens that photo on the map. */
export default async function PhotosPage({ params }: PageProps<"/[lang]/photos">) {
  const locale = toLocale((await params).lang);
  const t = MESSAGES[locale];
  const page = t.photosPage;
  const rtl = dirFor(locale) === "rtl";
  const { title, description } = copy(locale);
  const groups = EMIRATES.map((e) => ({
    id: e.id,
    name: emirateName(locale, e.id, e.title),
    photos: photosForEmirate(e.id).slice().sort((a, b) => a.year - b.year),
  })).filter((g) => g.photos.length);
  const structured = {
    "@context": "https://schema.org",
    "@type": "ImageGallery",
    name: title,
    description,
    url: `${SITE.url}${localePath(locale, "/photos")}`,
    inLanguage: locale,
    // Not the photos captioned from shared words: hundreds of near-equal names would double the page. The sitemap lists every image.
    image: STORY_PHOTOS.map((p) => ({
      "@type": "ImageObject",
      url: `${SITE.url}${localePath(locale, photoPath(p.id))}`,
      contentUrl: `${SITE.url}${p.src}`,
      name: photoCopy(locale, p.id)?.title ?? p.title,
      ...photoRights(p, locale),
    })),
  };
  const onMap = (p: ArchivePhoto) => localePath(locale, `/?mode=photos&photo=${encodeURIComponent(p.id)}`);
  const nameOf = (p: ArchivePhoto) => photoCopy(locale, p.id)?.title ?? p.title;
  // A museum label: what is in the picture, a comma, the year. No date in the words, no badge on the photo.
  const caption = (p: ArchivePhoto) => `${photoCopy(locale, p.id)?.at ?? p.subject.label}, ${rtl ? photoYearsText(p) : photoYears(p)}`;
  const collage = COLLAGE.map((id) => photoById(id))
    .filter((p) => p !== undefined)
    .sort((a, b) => a.year - b.year);
  const cover = (
    <CollageLoop
      title={<SplitTitle text={title} />}
      items={collage.map((p) => ({
        id: p.id,
        href: onMap(p),
        src: photoMedium(p),
        srcSet: `${photoThumb(p)} 240w, ${photoMedium(p)} 640w, ${photoLarge(p)} 1200w`,
        alt: titleWithYears(nameOf(p), p, ", ", rtl),
      }))}
    />
  );
  return (
    <PageShell current="photos" wide cover={cover} bleed>
      <JsonLd data={structured} />
      <Lede label={t.modes.photos}>
        {description}
      </Lede>

      <section className="mt-6 flex flex-col gap-3 border border-white/25 p-5 sm:flex-row sm:items-center sm:gap-5">
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-2xl text-white">{page.addTitle}</h2>
          <p className="mt-1 text-sm text-white/80">{page.addBody}</p>
        </div>
        <a
          href={CONTACT_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex shrink-0 items-center gap-2 self-start rounded-none bg-sand px-4 py-2 caps text-ink hover:brightness-105 sm:self-auto"
        >
          {page.addCta} ↗
        </a>
      </section>

      <EmirateBar label={t.emiratePicker} items={groups.map((g) => ({ id: g.id, name: g.name, count: g.photos.length }))} />

      <style>{ZIGZAG_CSS + FOLD_CSS}</style>
      {groups.map((g, gi) => (
        <Department
          key={g.id}
          id={g.id}
          underBar
          index={gi + 1}
          title={g.name}
          count={g.photos.length}
          link={{ href: localePath(locale, emiratePath(g.id)), label: SEARCH[locale].emirate.link(g.name) }}
        >
          {/* Out of step as in a journal, but still rows: read across, the years only go up. */}
          <ul className={ZIGZAG_GRID}>
            {g.photos.map((p, i) => (
              <li key={p.id} className={`pg-card zz${i % ZIGZAGS}`}>
                {/* No prefetch: scrolling past hundreds of cards would render hundreds of map pages on the Worker. */}
                <Link href={onMap(p)} prefetch={false}>
                  <div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photoThumb(p)}
                      // Portrait crops of a 4:3 thumbnail blur on a wide card: the 600 px copy covers those.
                      srcSet={`${photoThumb(p)} 240w, ${photoMedium(p)} 640w`}
                      sizes="(min-width:1024px) 18vw,(min-width:640px) 30vw,48vw"
                      alt={titleWithYears(nameOf(p), p, ", ", rtl)}
                      loading="lazy"
                    />
                  </div>
                  <p>{caption(p)}</p>
                </Link>
              </li>
            ))}
          </ul>
          {/* A long emirate shows its first FOLD_TO and a button for the rest, so the next one is a few screens on,
              not fifty. A checkbox, not a script: the rest is in the page all along, for search engines, and the
              lazy pictures of hidden cards do not load until it is ticked. The box is inside the button, not
              before the grid: ticking it focuses it, and the page would jump up to wherever it stood. */}
          {g.photos.length > FOLD_OVER && (
            <label className="pg-show caps">
              <input type="checkbox" className="sr-only" />
              {page.showAll(g.photos.length)}
            </label>
          )}
        </Department>
      ))}

      {/* The photos with a story of their own, oldest first: each opens its page. */}
      <section className="mt-14 border-t border-white/25 pt-4">
        <h2 className="font-display text-3xl leading-none text-white">{SEARCH[locale].photoStories}</h2>
        <ul className="mt-5 gap-x-8 text-sm sm:columns-2 lg:columns-3">
          {STORY_PHOTOS.slice()
            .sort((x, y) => x.year - y.year)
            .map((p) => (
              <li key={p.id} className="mb-1.5 break-inside-avoid">
                <Link href={localePath(locale, photoPath(p.id))} prefetch={false} className="text-white/80 underline-offset-4 hover:text-white hover:underline">
                  {titleWithYears(nameOf(p), p, ", ", rtl)}
                </Link>
              </li>
            ))}
        </ul>
      </section>

      <p className="mt-10 text-xs text-white/60">{t.photoCredit}</p>
      {/* The cover photos have no caption card of their own, so their credits close the page. */}
      <p className="mt-2 text-[11px] leading-relaxed text-white/60">{collage.map((p) => `${p.credit} (${p.license})`).join(" · ")}</p>
    </PageShell>
  );
}
