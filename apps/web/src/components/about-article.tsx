"use client";

import Link from "next/link";
import { howCopy } from "@/lib/how-copy";
import { dirFor, type Locale } from "@/lib/locale";
import type { ExploreData } from "@/lib/explore-folders";
import { outletName, PRESS_ARTICLES, PRESS_POSTS, pressCopy } from "@/lib/press";
import { useI18n } from "./language";
import { CoverSub, Lede } from "./cover";
import { CardIndex, ExploreFigures, SectionHead, StepRows } from "./explore-visuals";
import PageShell, { MapButton } from "./page-shell";
import Picture from "./picture";
import PressSection, { MEDIA_ANCHOR, type PressData } from "./press-section";
import VisitorMap from "./visitor-map";
import { visitorCopy } from "@/lib/visitor-map";

const YURII_LINKEDIN = "https://www.linkedin.com/in/iurii-aksenov/";
const ARINA_LINKEDIN = "https://www.linkedin.com/in/arina-borovik/";

/** One heading style for every section and both names, so the page reads as one voice. */
const H2 = "font-display text-3xl leading-tight text-white";

/** A chapter of the page: a hairline and room above it. */
const CHAPTER = "mt-20 border-t border-white/20 pt-8 sm:mt-28 sm:pt-10";

/** Prepared by the page on the server: the two cover pictures (src, srcset), the words from the catalogues. */
export type AboutData = {
  explore: ExploreData;
  orbit: CoverPicture;
  ground: CoverPicture;
  groundTitle: string;
  why: string;
  press: PressData;
};
type CoverPicture = { src: string; srcSet?: string; avif?: string };

/** A portrait in the collage: small, grey, the narrow end of its beam. */
function Portrait({ src, className = "" }: { src: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      width={400}
      height={500}
      className={`absolute z-[1] h-[var(--h)] w-[calc(var(--h)*0.8)] bg-ink object-cover object-[50%_30%] grayscale ${className}`}
    />
  );
}

/** The picture a beam carries, with its source in the corner. */
function Beam({ picture, first = false, position, clip, credit, creditClass, className }: { picture: CoverPicture; first?: boolean; position: string; clip: string; credit: string; creditClass: string; className: string }) {
  return (
    <div className={`on-photo absolute inset-y-0 overflow-hidden bg-black ${className}`} style={{ clipPath: clip }}>
      <Picture {...picture} sizes="(min-width: 768px) 56vw, 80vw" alt="" decoding="async" fetchPriority={first ? "high" : "low"} className="cover-drift absolute inset-0 size-full object-cover" style={{ objectPosition: position }} />
      <p className={`pointer-events-none absolute z-[2] max-w-[60%] truncate bg-black/55 px-1.5 py-0.5 text-[10px] text-white/70 ${creditClass}`}>{credit}</p>
    </div>
  );
}

/** "IT" under a portrait. */
function ViewLabel({ label, className }: { label: string; className: string }) {
  return <p className={`caps absolute z-[1] whitespace-nowrap text-white/60 ${className}`}>{label}</p>;
}

/**
 * The About cover: two points of view crossing the page, each going the way its person looks in
 * the portrait. Arina looks right, from the street, through a beam of her photo of a fort wall
 * (architecture); Yurii looks left, from orbit, through a beam of the satellite frame (IT). Each
 * beam narrows to its portrait. The geometry is drawn with
 * clip-path in physical coordinates, so the collage stays left to right in every language; only
 * the title follows the language's direction.
 */
function AboutCover({ title, subtitle, views, groundCredit, dir, orbit, ground }: { orbit: CoverPicture; ground: CoverPicture; title: string; subtitle: string; views: [string, string]; groundCredit: string; dir: "ltr" | "rtl" }) {
  // --H: a row's height, --h: a portrait's height, --t: how far down the row a portrait sits.
  const sizes = "[--H:11rem] [--h:6rem] sm:[--H:14rem] sm:[--h:7rem] md:[--H:18rem] md:[--h:8.5rem] lg:[--H:21rem] lg:[--h:9.5rem]";
  return (
    <section dir="ltr" className={`overflow-hidden pt-8 sm:pt-12 ${sizes}`}>
      {/* Arina: the title on the left, her portrait, and the street beam widening to the page's right edge. */}
      <div className="flex flex-col gap-6 md:flex-row md:items-center md:gap-0">
        <div dir={dir} className="shrink-0 pr-4 pl-[max(1rem,calc((100%-72rem)/2+1rem))] md:w-[44%] md:pr-8">
          <h1 className="font-display text-[2.9rem] leading-[0.95] text-white sm:text-6xl lg:text-7xl">
            {title}
            <CoverSub>{subtitle}</CoverSub>
          </h1>
        </div>
        <div className="relative ms-4 h-[var(--H)] shrink-0 [--t:calc((var(--H)-var(--h))*0.6)] md:ms-0 md:flex-1">
          <Portrait src="/about/arina.jpg" className="start-0 top-[var(--t)]" />
          <Beam
            picture={ground}
            first
            position="50% 62%"
            className="start-[calc(var(--h)*0.8)] end-0"
            clip="polygon(0 var(--t), 100% 0, 100% 90%, 0 calc(var(--t) + var(--h)))"
            credit={groundCredit}
            creditClass="end-3 bottom-[calc(10%+0.9rem)]"
          />
          <ViewLabel label={views[1]} className="start-0 top-[calc(var(--t)+var(--h)+0.5rem)]" />
        </div>
      </div>

      {/* Yurii: the orbit beam from the page's left edge narrowing to his portrait, open space after it. */}
      <div className="relative mt-6 h-[var(--H)] [--s:1rem] [--t:calc((var(--H)-var(--h))*0.4)] md:mt-4 md:[--s:30%]">
        <Beam
          picture={orbit}
          position="50% 42%"
          className="start-0 end-[calc(var(--s)+var(--h)*0.8)]"
          clip="polygon(0 10%, 100% var(--t), 100% calc(var(--t) + var(--h)), 0 100%)"
          credit="Sentinel-2 · 2026"
          creditClass="start-3 top-[calc(10%+0.9rem)]"
        />
        <Portrait src="/about/yurii.jpg" className="end-[var(--s)] top-[var(--t)]" />
        <ViewLabel label={views[0]} className="end-[var(--s)] top-[calc(var(--t)+var(--h)+0.5rem)]" />
      </div>
    </section>
  );
}

/** One line under the lede: who wrote about the map, pointing down to Media. Names set in our type, no logos. */
function FeaturedIn({ copy, locale }: { copy: ReturnType<typeof pressCopy>; locale: Locale }) {
  return (
    <a href={`#${MEDIA_ANCHOR}`} className="group mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-t border-white/20 pt-3 text-white">
      <span className="caps text-white/60">{copy.featuredIn}</span>
      {PRESS_ARTICLES.map((a, i) => (
        <span key={a.url} className="font-sub text-lg">
          {i > 0 && <span aria-hidden className="me-3 text-white/40">·</span>}
          <bdi>{outletName(a, locale)}</bdi>
        </span>
      ))}
      <span className="font-sub text-lg text-white/75">
        <span aria-hidden className="me-3 text-white/40">·</span>
        {copy.channels(PRESS_POSTS.length)}
      </span>
      <span aria-hidden className="ms-auto text-white/60 transition-transform group-hover:translate-y-0.5">
        ↓
      </span>
    </a>
  );
}

function Person({ name, role, bio, href, linkLabel }: { name: string; role: string; bio: string; href: string; linkLabel: string }) {
  return (
    <article className="min-w-0">
      <p className="caps text-white/60">{role}</p>
      <h2 className={`mt-1 ${H2}`}>{name}</h2>
      <p className="mt-3 text-sm leading-relaxed text-white/75">{bio}</p>
      <a href={href} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm text-white underline decoration-white/40 underline-offset-4 hover:decoration-white">
        {linkLabel} <span className="sr-only">· {name}</span>
      </a>
    </article>
  );
}

export default function AboutArticle({ data }: { data: AboutData }) {
  const { t, locale, href } = useI18n();
  const page = t.aboutPage;
  const visuals = howCopy(locale);
  const press = pressCopy(locale);
  const visitors = visitorCopy(locale);
  const cover = (
    <AboutCover
      title={page.title}
      subtitle={visuals.aboutSubtitle}
      views={visuals.aboutViews}
      orbit={data.orbit}
      ground={data.ground}
      groundCredit={`${data.groundTitle} · ${page.arinaName}`}
      dir={dirFor(locale)}
    />
  );
  return (
    <PageShell current="about" cover={cover} bleed wide>
      {/* The two people under the cover: a line in the serif, a hairline, then one column each. */}
      <p className="font-display text-2xl leading-snug text-white sm:text-[1.75rem]">{page.lede}</p>
      <FeaturedIn copy={press} locale={locale} />
      <section id="team" className="mt-8 grid scroll-mt-20 gap-10 border-t border-white/20 pt-8 sm:grid-cols-2 sm:gap-12">
        {/* Arina first, as on the cover above. */}
        <Person name={page.arinaName} role={page.arinaRole} bio={page.arinaBio} href={ARINA_LINKEDIN} linkLabel={page.linkedin} />
        <Person name={page.yuriiName} role={page.yuriiRole} bio={page.yuriiBio} href={YURII_LINKEDIN} linkLabel={page.linkedin} />
      </section>

      {/* Why: the answer to "why not just Google Earth" — a story, not an archive. */}
      <section id="idea" className={`${CHAPTER} scroll-mt-20`}>
        <Lede label={page.ideaTitle} note={page.sources} anchor="idea">
          {data.why}
        </Lede>
      </section>

      {/* How the map is made: the card index beside four steps. The pipeline itself lives on How it works. */}
      <section id="made" className={`${CHAPTER} scroll-mt-20`}>
        <SectionHead kicker={visuals.madeKicker} title={visuals.madeTitle} sub={visuals.madeSub} anchor="made" />
        <div className="mt-10 grid gap-12 sm:mt-14 md:grid-cols-2 md:gap-10 lg:gap-16">
          <CardIndex prints={data.explore.prints} />
          <div className="md:pt-2">
            <StepRows steps={visuals.madeSteps} />
            <Link href={href("/how-it-works")} className="caps mt-6 inline-block text-white underline decoration-white/40 underline-offset-[6px] hover:decoration-white">
              {visuals.madeMore}{" "}
              <span aria-hidden className="inline-block rtl:rotate-180">
                →
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* How to use it: the two gestures of the map, moving, then the way in. */}
      <section id="explore" className={`${CHAPTER} scroll-mt-20`}>
        <SectionHead kicker={visuals.exploreKicker} title={visuals.exploreTitle} sub={visuals.exploreSub} anchor="explore" />
        <div className="mt-10 sm:mt-14">
          <ExploreFigures data={data.explore} />
        </div>
        <div className="mt-12 flex flex-wrap items-center justify-between gap-x-8 gap-y-5 border-t border-white/20 pt-5">
          <div>
            <p className="font-sub text-3xl leading-tight text-white sm:text-4xl">{visuals.exploreStart}</p>
            <p className="mt-1 text-xs text-white/60">{visuals.exploreNote}</p>
          </div>
          <MapButton label={t.howPage.open} />
        </div>
      </section>

      {/* Media: what others wrote, press first, then channels. Each item opens the original. */}
      <section id={MEDIA_ANCHOR} className={`${CHAPTER} scroll-mt-20`}>
        <PressSection data={data.press} copy={press} locale={locale} anchor={MEDIA_ANCHOR} />
      </section>

      {/* Visitors: the countries the site was opened from, as dots on a borderless world. The Media
          list above already ends on a hairline, so this chapter adds none and keeps a shorter gap. */}
      <section id="visitors" className="mt-16 scroll-mt-20 sm:mt-20">
        <SectionHead kicker={visitors.kicker} title={visitors.title} sub={visitors.sub} anchor="visitors" />
        <VisitorMap copy={visitors} />
      </section>

      <p className="mt-12 text-sm text-mist">{t.notAffiliated}</p>
    </PageShell>
  );
}
