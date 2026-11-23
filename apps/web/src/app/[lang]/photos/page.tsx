import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/json-ld";
import PageShell from "@/components/page-shell";
import { Collage, Department, Lede, RHYTHM } from "@/components/cover";
import { SplitTitle } from "@/components/split-title";
import {
  ARCHIVE,
  ARCHIVE_FIRST_YEAR,
  ARCHIVE_LAST_YEAR,
  photoById,
  photoLarge,
  photoThumb,
  photoYears,
  photosForEmirate,
  titleWithYears,
  yearColor,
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

/** The cover collage, oldest on the left: the 1959 Creek works to the Al Ain oasis, the Burj in 2008 in the middle. */
const COLLAGE = [
  "creek_works_1959",
  "creek_spit_1960",
  "dxb_comet_1965",
  "creek_abra_1991",
  "palm_iss_2005",
  "burj_2008b",
  "dubai_night_2009",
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
  const collage = COLLAGE.map((id) => photoById(id))
    .filter((p) => p !== undefined)
    .sort((a, b) => a.year - b.year);
  const cover = (
    <Collage
      title={<SplitTitle text={title} />}
      items={collage.map((p) => ({
        id: p.id,
        href: onMap(p),
        src: photoLarge(p),
        srcSet: `${photoThumb(p)} 240w, ${photoLarge(p)} 1200w`,
        alt: titleWithYears(nameOf(p), p, ", ", rtl),
        years: photoYears(p),
      }))}
    />
  );
  return (
    <PageShell current="photos" wide cover={cover} bleed>
      <JsonLd data={structured} />
      <Lede label={t.modes.photos} note={collage.map((p) => `${p.credit} (${p.license})`).join(" · ")}>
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
              const c = photoCopy(locale, p.id);
              const name = c?.title ?? p.title;
              return (
                <li key={p.id} className="mb-8 break-inside-avoid sm:mb-10">
                  <Link href={onMap(p)} title={name} className="group flex flex-col">
                    <div className="relative overflow-hidden bg-ink">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photoThumb(p)}
                        // Portrait crops of a 4:3 thumbnail blur on a wide card: the 1200 px copy covers those.
                        srcSet={`${photoThumb(p)} 240w, ${photoLarge(p)} 1200w`}
                        sizes="(min-width: 1024px) 20vw, (min-width: 640px) 30vw, 50vw"
                        alt={titleWithYears(name, p, ", ", rtl)}
                        loading="lazy"
                        decoding="async"
                        className={`${RHYTHM[i % RHYTHM.length]} w-full object-cover transition duration-700 ease-out group-hover:scale-[1.05]`}
                      />
                      <span
                        dir="ltr"
                        className="absolute bottom-0 start-0 px-1.5 py-0.5 font-num text-[11px] font-medium text-black"
                        style={{ background: yearColor(p.year) }}
                      >
                        {photoYears(p)}
                      </span>
                    </div>
                                        <p className="caps mt-3 line-clamp-1 border-t border-white/20 pt-2 text-white/50">{c?.at ?? p.subject.label}</p>
                    <p className="mt-1.5 line-clamp-2 font-display text-lg leading-[1.25] text-white decoration-1 underline-offset-4 group-hover:underline sm:text-xl">{name}</p>
                    <p className="caps mt-2 text-white/60 transition-colors group-hover:text-white">
                      {page.onMap}{" "}
                      <span aria-hidden className="inline-block rtl:rotate-180">
                        →
                      </span>
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Department>
      ))}

      <p className="mt-10 text-xs text-white/45">{t.photoCredit}</p>
    </PageShell>
  );
}
