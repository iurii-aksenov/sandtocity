import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import JsonLd from "@/components/json-ld";
import PageShell from "@/components/page-shell";
import PhotoLicense from "@/components/photo-license";
import QuietLink from "@/components/quiet-link";
import { nearbyPhotos, photoLarge, photoMedium, photoThumb, photoYears, photoYearsText, titleWithYears, type ArchivePhoto } from "@/lib/archive";
import { EMIRATES } from "@/lib/emirates";
import { dirFor, localePath, toLocale, type Locale } from "@/lib/locale";
import { emirateName, MESSAGES } from "@/lib/messages";
import { photoCopy } from "@/lib/photo-copy";
import { emiratePath, ogPhoto, pageMeta, photoBySlug, photoHref, photoPath, photoRights, photoSlug, STORY_PHOTOS } from "@/lib/seo";
import { SITE } from "@/lib/site";

/**
 * One page per photo that has its own words (title, note, the spot it was taken from): a search for "Dubai Creek 1964"
 * has a page to land on. Photos captioned from shared words ("Jumeirah Beach: beach") have none: hundreds of
 * near-equal pages would help nobody; they stay on /photos and on the map.
 */
export function generateStaticParams() {
  return STORY_PHOTOS.map((p) => ({ slug: photoSlug(p.id) }));
}

/** As the place pages: `params` are read at the top, every page is prerendered. */
export const instant = false;

function words(photo: ArchivePhoto, locale: Locale) {
  const copy = photoCopy(locale, photo.id);
  const id = photo.emirate ?? "dubai";
  const emirate = EMIRATES.find((e) => e.id === id)!;
  return {
    title: titleWithYears(copy?.title ?? photo.title, photo, ", ", dirFor(locale) === "rtl"),
    note: copy?.note ?? photo.note,
    from: copy?.from ?? photo.shotFrom.label,
    at: copy?.at ?? photo.subject.label,
    emirate: emirateName(locale, id, emirate.title),
    emirateId: id,
  };
}

/** The emirate after the title, unless the title already names it. */
const withPlace = (w: ReturnType<typeof words>, locale: Locale) =>
  w.title.includes(w.emirate) ? w.title : `${w.title}${locale === "ar" || locale === "ur" ? "، " : locale === "zh" ? "，" : ", "}${w.emirate}`;

export async function generateMetadata({ params }: PageProps<"/[lang]/photos/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const locale = toLocale(lang);
  const photo = photoBySlug(slug);
  if (!photo) return {};
  const w = words(photo, locale);
  const t = MESSAGES[locale];
  return pageMeta({
    locale,
    title: withPlace(w, locale),
    description: `${w.note} ${t.shotFrom}: ${w.from}. ${t.lookingAt}: ${w.at}. ${t.credit}: ${photo.credit}.`,
    path: photoPath(photo.id),
    image: ogPhoto(photo.id),
    imageAlt: w.title,
  });
}

export default async function PhotoPage({ params }: PageProps<"/[lang]/photos/[slug]">) {
  const { lang, slug } = await params;
  const locale = toLocale(lang);
  const photo = photoBySlug(slug);
  if (!photo) notFound();
  const t = MESSAGES[locale];
  const w = words(photo, locale);
  const rtl = dirFor(locale) === "rtl";
  const url = `${SITE.url}${localePath(locale, photoPath(photo.id))}`;
  // Of the closest photos, those with a page of their own first.
  const nearby = nearbyPhotos(photo, 40)
    .sort((a, b) => Number(!!a.place) - Number(!!b.place))
    .slice(0, 8);
  const external = photo.sourcePage.startsWith("https://");

  const structured = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ImageObject",
        "@id": `${url}#photo`,
        url,
        contentUrl: `${SITE.url}${photo.src}`,
        thumbnailUrl: `${SITE.url}${photoMedium(photo)}`,
        name: w.title,
        description: w.note,
        inLanguage: locale,
        representativeOfPage: true,
        temporalCoverage: photo.date ?? (photo.yearTo && photo.yearTo !== photo.year ? `${photo.year}/${photo.yearTo}` : String(photo.year)),
        contentLocation: {
          "@type": "Place",
          name: `${w.at}, ${w.emirate}`,
          geo: { "@type": "GeoCoordinates", latitude: photo.subject.lat, longitude: photo.subject.lng },
        },
        isPartOf: { "@id": `${SITE.url}/#website` },
        ...photoRights(photo, locale),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "SANDTOCITY", item: SITE.url },
          { "@type": "ListItem", position: 2, name: t.modes.photos, item: `${SITE.url}${localePath(locale, "/photos")}` },
          { "@type": "ListItem", position: 3, name: w.title, item: url },
        ],
      },
    ],
  };

  return (
    <PageShell current="photos" wide>
      <JsonLd data={structured} />
      <nav aria-label="Breadcrumb" className="caps text-white/60">
        <Link href={localePath(locale, "/photos")} prefetch={false} className="hover:text-white">
          {t.modes.photos}
        </Link>{" "}
        /{" "}
        <Link href={localePath(locale, emiratePath(w.emirateId))} prefetch={false} className="hover:text-white">
          {w.emirate}
        </Link>
      </nav>
      <h1 className="mt-4 max-w-4xl font-display text-[2.4rem] leading-[1] text-white sm:text-6xl">{w.title}</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-12">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photoMedium(photo)}
          srcSet={`${photoMedium(photo)} 640w, ${photoLarge(photo)} 1200w`}
          sizes="(min-width: 1152px) 720px, (min-width: 1024px) 62vw, 100vw"
          alt={withPlace(w, locale)}
          fetchPriority="high"
          className="aspect-[4/3] w-full bg-black object-contain"
        />
        <div>
          <p className="font-display text-xl leading-snug text-white/85 sm:text-2xl">{w.note}</p>
          <dl className="mt-6 grid grid-cols-[max-content_1fr] gap-x-5 gap-y-2 text-sm text-white/80">
            <dt className="text-white/60">{t.shotFrom}</dt>
            <dd>{w.from}</dd>
            <dt className="text-white/60">{t.lookingAt}</dt>
            <dd>{w.at}</dd>
            <dt className="text-white/60">{t.placesPage.years}</dt>
            <dd>{rtl ? photoYearsText(photo) : photoYears(photo)}</dd>
            <dt className="text-white/60">{t.placesPage.emirate}</dt>
            <dd>{w.emirate}</dd>
            <dt className="text-white/60">{t.credit}</dt>
            <dd>
              {photo.credit} · <PhotoLicense photo={photo} className="underline decoration-white/40 underline-offset-4 hover:decoration-white" />
              {external && (
                <>
                  {" · "}
                  <a href={photo.sourcePage} rel="noreferrer" target="_blank" dir="ltr" className="underline decoration-white/40 underline-offset-4 hover:decoration-white">
                    {new URL(photo.sourcePage).host.replace(/^www\./, "")}
                  </a>
                </>
              )}
            </dd>
          </dl>
          <QuietLink
            href={localePath(locale, `/?mode=photos&photo=${encodeURIComponent(photo.id)}`)}
            className="caps mt-7 inline-block bg-sand px-5 py-3 text-ink transition hover:opacity-85"
          >
            {t.placesPage.open}
          </QuietLink>
        </div>
      </div>

      {nearby.length > 0 && (
        <section className="mt-14">
          <h2 className="font-display text-3xl text-white">{t.nearby}</h2>
          <ul className="mt-5 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-4 sm:gap-x-5">
            {nearby.map((p) => {
              const name = titleWithYears(photoCopy(locale, p.id)?.title ?? p.title, p, ", ", rtl);
              return (
                <li key={p.id}>
                  <Link href={photoHref(p, locale)} prefetch={false} className="group block">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photoThumb(p)}
                      srcSet={`${photoThumb(p)} 240w, ${photoMedium(p)} 640w`}
                      sizes="(min-width: 640px) 24vw, 46vw"
                      alt={name}
                      loading="lazy"
                      className="aspect-[4/3] w-full bg-ink object-cover"
                    />
                    <p className="mt-2 line-clamp-2 text-[13px] text-white/70 group-hover:text-white">{name}</p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </PageShell>
  );
}
