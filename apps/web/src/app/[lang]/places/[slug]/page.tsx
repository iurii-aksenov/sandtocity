import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Cover, SwipeCover } from "@/components/cover";
import JsonLd from "@/components/json-ld";
import PageShell, { MapButton } from "@/components/page-shell";
import PlaceHistorySection from "@/components/place-history";
import QuietLink from "@/components/quiet-link";
import { SplitTitle } from "@/components/split-title";
import { ARCHIVE, photoMedium, photoThumb, titleWithYears } from "@/lib/archive";
import { absoluteMedia, frameFor, mediaUrl, viewAvif, viewSmall, viewSrcSet } from "@/lib/catalog";
import { placeHistory } from "@/lib/history";
import { dirFor, localePath, toLocale } from "@/lib/locale";
import { MESSAGES } from "@/lib/messages";
import { photoCopy } from "@/lib/photo-copy";
import { SEARCH } from "@/lib/search-copy";
import { allPlaces, areaBySlug, DATA_LICENSE, emiratePath, LICENSE_NOTE, ogImage, pageMeta, photoHref, placeInfo, PUBLISHER } from "@/lib/seo";
import { ATTRIBUTION, SITE } from "@/lib/site";

/**
 * One indexable page per place: unique title, the first and last frame as real <img>,
 * every year as a deep link into the map. Search and AI answers land here; shares of
 * any view of this place point their canonical here.
 */

export function generateStaticParams() {
  return allPlaces().map((area) => ({ slug: placeInfo(area).slug }));
}

/**
 * The page reads `params` at the top, outside <Suspense>, so it has no instant navigation
 * shell. Every language × place pair is prerendered above, so blocking costs one static
 * fetch. Same choice as the home page and the layout.
 */
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[lang]/places/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const locale = toLocale(lang);
  const area = areaBySlug(slug);
  if (!area) return {};
  const info = placeInfo(area, locale);
  return pageMeta({
    locale,
    title: info.title,
    description: info.description,
    path: info.path,
    image: ogImage(area.id),
    imageAlt: MESSAGES[locale].seo.placeImageAlt(info.name, info.first, info.last),
  });
}

/** When the frames and the timelapses were last redrawn (VideoObject needs a date). */
const FRAMES_UPDATED = "2026-11-25T08:00:00+04:00";

export default async function PlacePage({ params }: PageProps<"/[lang]/places/[slug]">) {
  const { lang, slug } = await params;
  const locale = toLocale(lang);
  const t = MESSAGES[locale];
  const page = t.placesPage;
  const area = areaBySlug(slug);
  if (!area) notFound();
  const info = placeInfo(area, locale);
  const mapHref = (query: Record<string, string | number>) => {
    const q = new URLSearchParams({ area: area.id });
    for (const [k, v] of Object.entries(query)) q.set(k, String(v));
    return localePath(locale, `/?${q.toString()}`);
  };
  const firstFrame = frameFor(area, info.first)!;
  const lastFrame = frameFor(area, info.last)!;
  const [x0, y0, x1, y1] = area.bbox;
  const lat = ((y0 + y1) / 2).toFixed(4);
  const lng = ((x0 + x1) / 2).toFixed(4);
  const landsat = area.frames.filter((f) => f.label.startsWith("Landsat")).length;
  const sentinel = area.frames.length - landsat;
  const others = allPlaces()
    .filter((a) => a.id !== area.id)
    .map((a) => placeInfo(a, locale));
  const url = `${SITE.url}${info.href}`;
  // Photos of what lies inside the frame: those with a page of their own first, then oldest first.
  const photos = ARCHIVE.photos
    .filter(({ subject: s }) => s.lng >= x0 && s.lng <= x1 && s.lat >= y0 && s.lat <= y1)
    .sort((a, b) => Number(!!a.place) - Number(!!b.place) || a.year - b.year)
    .slice(0, 8);

  const history = placeHistory(area.id, locale);

  const structured = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Dataset",
        "@id": `${url}#dataset`,
        name: info.title,
        description: `${info.description} ${info.note}`.trim(),
        url,
        inLanguage: locale,
        isPartOf: { "@id": `${SITE.url}/#website` },
        creator: PUBLISHER,
        license: DATA_LICENSE,
        isAccessibleForFree: true,
        creditText: LICENSE_NOTE,
        temporalCoverage: `${info.first}/${info.last}`,
        spatialCoverage: {
          "@type": "Place",
          name: `${info.name}, ${info.emirate}, United Arab Emirates`,
          geo: { "@type": "GeoShape", box: `${y0} ${x0} ${y1} ${x1}` },
        },
        ...(history && { citation: history.sources.map((s) => ({ "@type": "CreativeWork", name: s.label, url: s.url })) }),
        image: [absoluteMedia(firstFrame.src), absoluteMedia(lastFrame.src)],
        distribution: [
          { "@type": "DataDownload", encodingFormat: "video/mp4", contentUrl: absoluteMedia(area.video), name: "Timelapse video" },
          ...area.frames.map((f) => ({
            "@type": "DataDownload",
            encodingFormat: "image/jpeg",
            contentUrl: absoluteMedia(f.src),
            name: `Frame ${f.year} (${f.label}, ${f.metres} m)`,
          })),
        ],
      },
      {
        "@type": "VideoObject",
        "@id": `${url}#video`,
        name: `${info.name}, ${info.first}–${info.last}: ${t.downloadVideo}`,
        description: `${info.description} ${info.note}`.trim(),
        thumbnailUrl: [absoluteMedia(ogImage(area.id))],
        uploadDate: FRAMES_UPDATED,
        contentUrl: absoluteMedia(area.video),
        inLanguage: locale,
        license: DATA_LICENSE,
        creator: PUBLISHER,
        isPartOf: { "@id": `${url}#dataset` },
      },
      // The two frames on the page, with their licence: Google shows it under the picture.
      ...[firstFrame, lastFrame].map((f) => ({
        "@type": "ImageObject",
        contentUrl: absoluteMedia(f.src),
        name: page.frameAlt(info.name, info.emirate, f.year, f.label, f.metres),
        creator: { "@type": "Organization", name: "SANDTOCITY", url: SITE.url },
        creditText: LICENSE_NOTE,
        copyrightNotice: `SANDTOCITY, CC BY 4.0. ${LICENSE_NOTE}`,
        license: DATA_LICENSE,
        acquireLicensePage: `${SITE.url}${localePath(locale, "/how-it-works")}#license`,
      })),
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "SANDTOCITY", item: SITE.url },
          { "@type": "ListItem", position: 2, name: t.places, item: `${SITE.url}${localePath(locale, "/places")}` },
          { "@type": "ListItem", position: 3, name: info.emirate, item: `${SITE.url}${localePath(locale, emiratePath(area.emirate))}` },
          { "@type": "ListItem", position: 4, name: info.name, item: url },
        ],
      },
    ],
  };

  // The cover: this place in its first and last winter, cut by the drifting swipe line.
  const cover = (
    <Cover
      kicker={
        <nav aria-label="Breadcrumb">
          <Link href={localePath(locale, "/places")} prefetch={false} className="hover:text-white">
            {t.places}
          </Link>{" "}
          /{" "}
          <Link href={localePath(locale, emiratePath(area.emirate))} prefetch={false} className="hover:text-white">
            {info.emirate}
          </Link>
        </nav>
      }
      title={<SplitTitle text={page.h1(info.name, info.first, info.last)} />}
    >
      <SwipeCover
        before={{ src: viewSmall(firstFrame), srcSet: viewSrcSet(firstFrame), avif: viewAvif(firstFrame), year: info.first, alt: page.frameAlt(info.name, info.emirate, info.first, firstFrame.label, firstFrame.metres) }}
        after={{ src: viewSmall(lastFrame), srcSet: viewSrcSet(lastFrame), avif: viewAvif(lastFrame), year: info.last, alt: page.frameAlt(info.name, info.emirate, info.last, lastFrame.label, lastFrame.metres) }}
      />
    </Cover>
  );

  return (
    <PageShell current="places" cover={cover}>
      <JsonLd data={structured} />
      <p className="max-w-2xl font-display text-xl leading-snug text-white/85 sm:text-2xl">
        {info.note} {page.lede(area.frames.length, info.emirate)}
      </p>
      <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-2 text-sm">
        {[firstFrame, lastFrame].map((f) => (
          <div key={f.year} className="flex items-baseline gap-2">
            <dt className="font-display text-2xl text-white">{f.year}</dt>
            <dd className="text-white/60">
              {f.label} · {page.metres(f.metres)}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 flex flex-wrap gap-3">
        <QuietLink
          href={mapHref({ mode: "swipe", year: area.defaultBefore, after: info.last })}
          className="inline-flex items-center gap-2 rounded-none bg-sand px-5 py-2.5 caps text-ink hover:brightness-105"
        >
          {page.swipe(area.defaultBefore, info.last)}
        </QuietLink>
        <QuietLink
          href={mapHref({ mode: "animate", year: info.first })}
          className="inline-flex items-center gap-2 rounded-none border border-white/40 px-5 py-2.5 caps text-white hover:bg-white hover:text-ink"
        >
          {page.play}
        </QuietLink>
        <a
          href={mediaUrl(area.video)}
          download={`${area.id}-${info.first}-${info.last}.mp4`}
          className="inline-flex items-center gap-2 rounded-none border border-white/40 px-5 py-2.5 caps text-white hover:bg-white hover:text-ink"
        >
          {page.downloadVideo}
        </a>
      </div>

      <section className="mt-10">
        <h2 className="font-display text-3xl text-white">
          {info.name}, <span dir="ltr">{info.first}–{info.last}</span>
        </h2>
        {/* The timelapse itself on the page, not only a download: it plays here, and video search finds it. */}
        <video
          controls
          playsInline
          muted
          loop
          preload="none"
          // The cover's own file on most phones: a poster is not lazy, and a second picture would race the cover.
          poster={viewAvif(lastFrame)?.split(" ")[0] ?? viewSmall(lastFrame)}
          src={mediaUrl(area.video)}
          aria-label={`${info.name}, ${info.first}–${info.last}: ${t.downloadVideo}`}
          className="mt-4 max-h-[80vh] w-full max-w-xl bg-black object-contain"
          style={{ aspectRatio: String(((x1 - x0) * Math.cos((((y0 + y1) / 2) * Math.PI) / 180)) / (y1 - y0)) }}
        />
      </section>

      {history && (
        <PlaceHistorySection
          history={history}
          locale={locale}
          name={info.name}
          // The frame beside the newest one; the newest beside the first.
          frameHref={(year) => mapHref({ mode: "swipe", year: year === info.last ? info.first : year, after: info.last })}
        />
      )}

      <section className="mt-10">
        <h2 className="font-display text-3xl text-white">{page.everyWinter}</h2>
        <p className="mt-2 text-sm text-white/65">{page.compareWith(info.last)}</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {/* Every year but the newest: that one is what they are compared with. */}
          {info.years.filter((year) => year !== info.last).map((year) => (
            <li key={year}>
              {/* nofollow: ~40 years × every place × 8 languages are map states that all canonicalise to this
                  page; crawled, they filled Search Console with ~2 000 "crawled, not indexed" URLs. */}
              <QuietLink
                href={mapHref({ mode: "swipe", year, after: info.last })}
                rel="nofollow"
                className="inline-block rounded-none border border-white/12 px-3 py-1 font-num text-xs text-white/80 hover:bg-white/10 hover:text-white"
              >
                {year}
              </QuietLink>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-3xl text-white">{page.facts}</h2>
        <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm text-white/80 sm:grid-cols-[max-content_1fr]">
          <dt className="text-white/60">{page.emirate}</dt>
          <dd>{info.emirate}</dd>
          <dt className="text-white/60">{page.centre}</dt>
          <dd className="font-num" dir="ltr">
            {lat}, {lng}
          </dd>
          <dt className="text-white/60">{page.years}</dt>
          <dd>
            <span dir="ltr">{info.first}–{info.last}</span>, {t.winters(area.frames.length)}
          </dd>
          <dt className="text-white/60">{page.landsat}</dt>
          <dd>
            {t.winters(landsat)}, <span dir="ltr">{info.first}–2015</span>
          </dd>
          <dt className="text-white/60">{page.sentinel}</dt>
          <dd>
            {t.winters(sentinel)}, <span dir="ltr">2016–{info.last}</span>
          </dd>
          <dt className="text-white/60">{page.frameYear}</dt>
          <dd>{page.frameYearBody(info.last)}</dd>
        </dl>
      </section>

      {photos.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-3xl text-white">{SEARCH[locale].emirate.photos(info.name)}</h2>
          <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-4">
            {photos.map((p) => {
              const name = titleWithYears(photoCopy(locale, p.id)?.title ?? p.title, p, ", ", dirFor(locale) === "rtl");
              return (
                <li key={p.id}>
                  <Link href={photoHref(p, locale)} prefetch={false} className="group block">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photoThumb(p)}
                      srcSet={`${photoThumb(p)} 240w, ${photoMedium(p)} 640w`}
                      sizes="(min-width: 768px) 170px, 46vw"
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

      <section className="mt-10">
        <h2 className="font-display text-3xl text-white">{page.more}</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {others.map((o) => (
            <li key={o.slug}>
              <Link href={o.href} prefetch={false} className="block rounded-xl border border-white/10 px-3 py-2 text-sm text-white/85 hover:bg-white/[0.06]">
                {o.name} <span className="text-white/60">· {o.emirate}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-10">
        <MapButton label={page.open} to={`/?area=${area.id}&mode=swipe&year=${area.defaultBefore}`} />
      </div>
      <p className="mt-12 border-t border-white/8 pt-6 text-sm text-mist">{ATTRIBUTION}.</p>
    </PageShell>
  );
}
