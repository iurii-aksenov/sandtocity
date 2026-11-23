import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/json-ld";
import PageShell from "@/components/page-shell";
import { Carousel } from "@/components/carousel";
import { Department, Lede, RHYTHM } from "@/components/cover";
import { SplitTitle } from "@/components/split-title";
import {
  ARCHIVE,
  ARCHIVE_FIRST_YEAR,
  ARCHIVE_LAST_YEAR,
  photoById,
  photoLarge,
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
import { pageMeta, SITE_OG } from "@/lib/seo";
import { CONTACT_URL, SITE } from "@/lib/site";

function copy(locale: Locale) {
  const page = MESSAGES[locale].photosPage;
  return { title: page.title(ARCHIVE.photos.length, ARCHIVE_FIRST_YEAR, ARCHIVE_LAST_YEAR), description: page.description };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/photos">): Promise<Metadata> {
  const locale = toLocale((await params).lang);
  const { title, description } = copy(locale);
  return pageMeta({
    locale,
    title,
    description,
    path: "/photos",
    image: SITE_OG,
    imageAlt: MESSAGES[locale].seo.ogAlt,
  });
}

/** The cover carousel, oldest first: the 1959 Creek works to the Al Ain oasis. */
const COLLAGE = [
  "creek_works_1959",
  "creek_spit_1960",
  "dxb_comet_1965",
  "creek_abra_1991",
  "palm_iss_2005",
  "burj_2008b",
  "sheikh_zayed_mosque",
  "louvre_ad",
  "dxb_creek_iss_2021",
  "al_ain_oasis",
];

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
    image: ARCHIVE.photos.map((p) => ({
      "@type": "ImageObject",
      contentUrl: `${SITE.url}${p.src}`,
      name: photoCopy(locale, p.id)?.title ?? p.title,
      creditText: p.credit,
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
    <Carousel
      title={<SplitTitle text={title} />}
      prev={page.prev}
      next={page.next}
      items={collage.map((p) => ({
        id: p.id,
        href: onMap(p),
        src: photoLarge(p),
        srcSet: `${photoThumb(p)} 240w, ${photoLarge(p)} 1200w`,
        alt: titleWithYears(nameOf(p), p, ", ", rtl),
        caption: caption(p),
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

      <nav aria-label={t.emiratePicker} className="-mx-4 mt-6 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {groups.map((g) => (
          <a key={g.id} href={`#${g.id}`} className="shrink-0 rounded-none border border-white/20 px-3 py-1.5 caps text-white/80 hover:border-white hover:text-white">
            {g.name} · {g.photos.length}
          </a>
        ))}
      </nav>

      {groups.map((g, gi) => (
        <Department key={g.id} id={g.id} index={gi + 1} title={g.name} count={g.photos.length}>
          {/* Columns, not rows: pictures of different shapes, so the cards fall out of step as in a journal. */}
          <ul className="columns-2 gap-x-3 sm:columns-3 sm:gap-x-5">
            {g.photos.map((p, i) => {
              const name = nameOf(p);
              return (
                <li key={p.id} className="mb-7 break-inside-avoid sm:mb-9">
                  <Link href={onMap(p)} title={name} className="group block">
                    <div className="overflow-hidden bg-ink">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photoThumb(p)}
                        // Portrait crops of a 4:3 thumbnail blur on a wide card: the 1200 px copy covers those.
                        srcSet={`${photoThumb(p)} 240w, ${photoLarge(p)} 1200w`}
                        sizes="(min-width: 1024px) 20vw, (min-width: 640px) 30vw, 50vw"
                        alt={titleWithYears(name, p, ", ", rtl)}
                        loading="lazy"
                        decoding="async"
                        className={`${RHYTHM[i % RHYTHM.length]} w-full object-cover transition duration-700 ease-out group-hover:scale-[1.04]`}
                      />
                    </div>
                    <p className="mt-2.5 line-clamp-1 text-[13px] text-white/60 transition-colors group-hover:text-white">{caption(p)}</p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Department>
      ))}

      <p className="mt-10 text-xs text-white/45">{t.photoCredit}</p>
      {/* The cover photos have no caption card of their own, so their credits close the page. */}
      <p className="mt-2 text-[11px] leading-relaxed text-white/35">{collage.map((p) => `${p.credit} (${p.license})`).join(" · ")}</p>
    </PageShell>
  );
}
