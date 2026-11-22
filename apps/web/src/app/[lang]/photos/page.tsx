import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/json-ld";
import PageShell from "@/components/page-shell";
import { Cover, CoverTitle, SectionHead } from "@/components/cover";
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

/** The cover collage, oldest first: the big one carries the title; 1965 airport to the 2018 Marina. */
const COVER_LEAD = "burj_2008b";
const COVER_TILES = ["dxb_comet_1965", "creek_abra_1991", "palm_iss_2005", "marina_night_2018"];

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
  const lead = photoById(COVER_LEAD)!;
  const tiles = COVER_TILES.map((id) => photoById(id)!);
  const cover = (
    <Cover>
      <div className="grid grid-cols-4 gap-1 sm:h-[78svh] sm:max-h-[820px] sm:min-h-[520px] sm:grid-rows-2">
        <div className="relative col-span-4 h-[64svh] min-h-[400px] overflow-hidden sm:col-span-2 sm:row-span-2 sm:h-auto sm:min-h-0">
          <Link href={onMap(lead)} aria-label={titleWithYears(nameOf(lead), lead, ", ", rtl)} className="group absolute inset-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photoLarge(lead)}
              alt={titleWithYears(nameOf(lead), lead, ", ", rtl)}
              fetchPriority="high"
              className="cover-drift absolute inset-0 size-full object-cover"
            />
          </Link>
          <CoverTitle kicker={nameOf(lead)}>
            <SplitTitle text={title} />
          </CoverTitle>
        </div>
        {tiles.map((p) => (
          <Link key={p.id} href={onMap(p)} title={nameOf(p)} className="group relative aspect-square overflow-hidden sm:aspect-auto">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photoLarge(p)}
              // A phone shows these as a 90 px strip: the 240 px thumbnail is plenty there.
              srcSet={`${photoThumb(p)} 240w, ${photoLarge(p)} 1600w`}
              sizes="(min-width: 640px) 28vw, 80px"
              alt={titleWithYears(nameOf(p), p, ", ", rtl)}
              decoding="async"
              className="absolute inset-0 size-full object-cover transition duration-700 ease-out group-hover:scale-[1.05]"
            />
            <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-80 transition group-hover:opacity-100" />
            <span
              dir="ltr"
              className="font-num absolute bottom-1.5 start-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-medium text-[#07100b] sm:bottom-3 sm:start-3 sm:px-2 sm:text-xs"
              style={{ background: yearColor(p.year) }}
            >
              {photoYears(p)}
            </span>
            <span className="absolute inset-x-3 bottom-3 hidden translate-y-1 ps-14 text-sm leading-snug text-white opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100 sm:line-clamp-2">
              {nameOf(p)}
            </span>
          </Link>
        ))}
      </div>
    </Cover>
  );
  return (
    <PageShell current="photos" wide cover={cover}>
      <JsonLd data={structured} />
      <p className="max-w-3xl font-display text-xl leading-snug text-white/85 sm:text-2xl">{description}</p>
      <p className="mt-3 text-[11px] text-white/40">
        {[lead, ...tiles].map((p) => `${p.credit} (${p.license})`).join(" · ")}
      </p>

      <section className="mt-6 flex flex-col gap-3 rounded-2xl border border-sand/30 bg-gradient-to-br from-sand/[0.10] to-gulf/[0.06] p-5 sm:flex-row sm:items-center sm:gap-5">
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-xl text-sand">{page.addTitle}</h2>
          <p className="mt-1 text-sm text-white/80">{page.addBody}</p>
        </div>
        <a
          href={CONTACT_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-sand px-4 py-2 caps text-ink hover:brightness-105 sm:self-auto"
        >
          {page.addCta} ↗
        </a>
      </section>

      <nav aria-label={t.emiratePicker} className="-mx-4 mt-6 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {groups.map((g) => (
          <a key={g.id} href={`#${g.id}`} className="shrink-0 rounded-full border border-white/12 px-3 py-1.5 caps text-white/80 hover:border-white/35 hover:text-white">
            {g.name} · {g.photos.length}
          </a>
        ))}
      </nav>

      {groups.map((g, gi) => (
        <section key={g.id} id={g.id} className="mt-14 scroll-mt-20">
          <SectionHead index={gi + 1} title={g.name} count={g.photos.length} />
          <ul className="mt-5 grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-10 lg:grid-cols-4">
            {g.photos.map((p) => {
              const c = photoCopy(locale, p.id);
              const name = c?.title ?? p.title;
              return (
                <li key={p.id} className="reveal">
                  <Link href={onMap(p)} title={name} className="group flex h-full flex-col">
                    <div className="relative overflow-hidden rounded-2xl bg-ink">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photoThumb(p)}
                        alt={titleWithYears(name, p, ", ", rtl)}
                        width={240}
                        height={180}
                        loading="lazy"
                        decoding="async"
                        className="aspect-[4/3] w-full object-cover transition duration-700 ease-out group-hover:scale-[1.05]"
                      />
                      <span
                        dir="ltr"
                        className="absolute bottom-2 start-2 rounded-full px-2 py-0.5 font-num text-[11px] font-medium text-ink"
                        style={{ background: yearColor(p.year) }}
                      >
                        {photoYears(p)}
                      </span>
                    </div>
                    {/* Every card the same height: two lines for the title, one for the place, whatever their length. */}
                    <p className="caps mt-3 line-clamp-1 text-white/50">{c?.at ?? p.subject.label}</p>
                    <p className="mt-1 line-clamp-2 h-[2.6em] font-display text-base leading-[1.3] text-white transition-colors group-hover:text-sand sm:text-lg">{name}</p>
                    <p className="mt-1.5 text-xs text-gulf opacity-80 transition-opacity group-hover:opacity-100">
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
        </section>
      ))}

      <p className="mt-10 text-xs text-white/45">{t.photoCredit}</p>
    </PageShell>
  );
}
