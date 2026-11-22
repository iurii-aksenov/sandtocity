import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/json-ld";
import PageShell from "@/components/page-shell";
import { SplitTitle } from "@/components/split-title";
import { ARCHIVE, ARCHIVE_FIRST_YEAR, ARCHIVE_LAST_YEAR, photoThumb, photoYears, photosForEmirate, titleWithYears, yearColor } from "@/lib/archive";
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
  return (
    <PageShell current="photos" wide>
      <JsonLd data={structured} />
      <h1 className="font-display text-[2.6rem] leading-[1] sm:text-6xl">
        <SplitTitle text={title} />
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-mist">{description}</p>

      <section className="mt-6 flex flex-col gap-3 rounded-2xl border border-sand/30 bg-gradient-to-br from-sand/[0.10] to-gulf/[0.06] p-5 sm:flex-row sm:items-center sm:gap-5">
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-xl text-sand">{page.addTitle}</h2>
          <p className="mt-1 text-sm text-white/80">{page.addBody}</p>
        </div>
        <a
          href={CONTACT_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-sand px-4 py-2 text-sm font-medium text-ink hover:brightness-105 sm:self-auto"
        >
          {page.addCta} ↗
        </a>
      </section>

      <nav aria-label={t.emiratePicker} className="-mx-4 mt-6 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {groups.map((g) => (
          <a key={g.id} href={`#${g.id}`} className="shrink-0 rounded-full border border-white/12 px-3 py-1.5 text-xs text-white/80 hover:border-white/35 hover:text-white">
            {g.name} · {g.photos.length}
          </a>
        ))}
      </nav>

      {groups.map((g) => (
        <section key={g.id} id={g.id} className="mt-8 scroll-mt-20">
          <h2 className="font-display text-2xl tracking-tight">
            {g.name} <span className="text-white/40">· {g.photos.length}</span>
          </h2>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {g.photos.map((p) => {
              const c = photoCopy(locale, p.id);
              const name = c?.title ?? p.title;
              return (
                <li key={p.id}>
                  <Link
                    href={localePath(locale, `/?mode=photos&photo=${encodeURIComponent(p.id)}`)}
                    title={name}
                    className="group flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"
                  >
                    <div className="relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photoThumb(p)}
                        alt={titleWithYears(name, p, ", ", rtl)}
                        width={240}
                        height={180}
                        loading="lazy"
                        decoding="async"
                        className="aspect-[4/3] w-full bg-ink object-cover"
                      />
                      <span
                        dir="ltr"
                        className="absolute bottom-1.5 start-1.5 rounded-full px-2 py-0.5 font-mono text-[11px] font-medium text-ink"
                        style={{ background: yearColor(p.year) }}
                      >
                        {photoYears(p)}
                      </span>
                    </div>
                    {/* Every card the same height: two lines for the title, one for the place, whatever their length. */}
                    <div className="p-2.5 sm:p-3">
                      <p className="line-clamp-2 h-[2.75em] font-display text-[15px] leading-snug text-white group-hover:text-sand">{name}</p>
                      <p className="mt-1 line-clamp-1 h-[1.5em] text-xs leading-[1.5] text-white/55">{c?.at ?? p.subject.label}</p>
                      <p className="mt-1.5 text-xs text-gulf">
                        {page.onMap}{" "}
                        <span aria-hidden className="inline-block rtl:rotate-180">
                          →
                        </span>
                      </p>
                    </div>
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
