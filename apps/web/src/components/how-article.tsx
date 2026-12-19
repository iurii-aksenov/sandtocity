"use client";

import type { ReactNode } from "react";
import type { ExploreData } from "@/lib/explore-folders";
import { howCopy } from "@/lib/how-copy";
import { ARINA_URL, ATTRIBUTION, DATA_LICENSE, REPO_URL, withSatelliteName } from "@/lib/site";
import { areaName, emirateName } from "@/lib/messages";
import { Cover, CoverSub, Lede, StripCover, type CoverFrame } from "./cover";
import { CardIndex, ExploreFigures, SectionHead, StepRows } from "./explore-visuals";
import { useI18n } from "./language";
import { ColorMatchChart, MedianChart, ScenesChart } from "./how-visuals";
import PageShell, { MapButton } from "./page-shell";
import { PixelHistory } from "./pixel-history";

/** A chapter of the page: a hairline and room above it, as on About. */
const CHAPTER = "mt-20 border-t border-white/20 pt-8 sm:mt-28 sm:pt-10";

/** A heading in a column of its own, the words beside it. */
function Department({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="md:grid md:grid-cols-[12rem_1fr] md:gap-8">
      <h2 className="font-display text-3xl leading-none text-white">{title}</h2>
      <div className="mt-5 max-w-none space-y-3 text-white/80 md:mt-0">{children}</div>
    </div>
  );
}

/** A column of the technical details. */
function Tech({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="font-display text-xl leading-tight text-white">{title}</h3>
      <div className="mt-2">{children}</div>
    </div>
  );
}

/** "Swipe. The left side…" into its lead word and the rest, in any of the site's scripts. */
function splitLead(text: string): [string, string] {
  const m = /^([^.।۔：]{1,24})[.।۔：]\s*/.exec(text);
  return m ? [m[1], text.slice(m[0].length)] : ["", text];
}

/** The lead word set as a small title over the rest. */
function Lead({ text }: { text: string }) {
  const [lead, rest] = splitLead(text);
  return (
    <>
      {lead && <h3 className="mb-2 font-display text-2xl leading-none text-white">{lead}</h3>}
      {rest}
    </>
  );
}

/**
 * The pipeline in its own terms, the same in every language (pipeline/sandtocity: composites.py,
 * config.py, rasterops.py, look.py). The labels are `sheetLabels` in lib/how-copy.ts.
 */
const DATA_SHEET: string[][] = [
  ["Landsat Collection 2 Level-2, Tier 1", "Sentinel-2 Level-2A"],
  ["11-01 → 03-31"],
  ["< 5 Landsat scenes: 01-01 → 12-31"],
  ["eo:cloud_cover < 40 %"],
  ["EPSG:32640 (UTM 40N), 30 m / 10 m"],
  ["Landsat QA_PIXEL: bits 0–5", "Sentinel-2 SCL: 0, 1, 3, 8, 9, 10"],
  ["red: OLI = 0.9047 × (TM, ETM+) + 0.0061", "Roy et al. 2016, RSE 185, 57–70"],
  ["sea → rgb(18, 30, 44)", "dunes → rgb(222, 196, 160)"],
  ["odc-stac, rasterio, NumPy, MapLibre GL"],
];

/** Prepared by the page on the server: the browser needs neither the catalogue nor the archive. */
export type HowData = {
  explore: ExploreData;
  cover: { id: string; title: string; emirate: string; frames: CoverFrame[] };
  coverage: { places: number; dubai: number };
  pixel: { id: string; bbox: number[]; src: string; srcSet?: string };
};

export default function HowArticle({ data }: { data: HowData }) {
  const { t, locale } = useI18n();
  const page = t.howPage;
  const visuals = howCopy(locale);
  // The cover: the Palm and the Marina in six winters, 1990 sea to 2026 city, side by side.
  const area = data.cover;
  const frames = area.frames;
  const name = areaName(locale, area.id, area.title);
  const cover = (
    <Cover
      kicker={name}
      title={
        <>
          {page.title}
          <CoverSub>{visuals.howSubtitle}</CoverSub>
        </>
      }
    >
      <StripCover
        frames={frames}
        position="54% 34%"
        label={t.placesPage.cardAlt(name, emirateName(locale, area.emirate, "Dubai"), frames[0].year)}
      />
    </Cover>
  );
  return (
    <PageShell current="how" cover={cover} wide>
      <Lede label={name}>{page.lede}</Lede>
      <div className="mt-8 md:ps-[14rem]">
        <MapButton label={page.open} />
      </div>

      {/* Using it: the two gestures as moving diagrams, the rest of the modes in words. */}
      <section className={CHAPTER}>
        <SectionHead kicker={visuals.exploreKicker} title={page.modesTitle} sub={visuals.exploreSub} />
        <div className="mt-10 sm:mt-14">
          <ExploreFigures data={data.explore} compare={splitLead(page.swipe)[1]} discover={splitLead(page.photos)[1]} />
        </div>
        <p className="mt-6 text-xs text-white/60">{visuals.exploreNote}</p>
        <div className="mt-10 grid gap-x-10 gap-y-6 border-t border-white/20 pt-6 text-sm leading-relaxed text-white/80 md:grid-cols-2 lg:gap-x-12">
          {[page.animate, page.around].map((item) => (
            <div key={item} className="max-w-md">
              <Lead text={item} />
            </div>
          ))}
        </div>
        <p className="mt-8 border-t border-white/20 pt-6 text-sm leading-relaxed text-white/80">{page.search}</p>
      </section>

      <section className={CHAPTER}>
        <Lede label={page.coverageTitle}>{page.coverageBody(data.coverage.places, data.coverage.dubai)}</Lede>
      </section>

      {/* The pipeline, step by step, then the three pictures that explain its choices. */}
      <section className={CHAPTER}>
        <SectionHead kicker={visuals.madeKicker} title={visuals.pipelineTitle} sub={visuals.howSubtitle} />
        <p className="mt-6 max-w-2xl text-white/80">{visuals.pipelineLede}</p>
        <div className="mt-10 grid gap-12 md:grid-cols-2 md:gap-10 lg:gap-16">
          <CardIndex prints={data.explore.prints} />
          <StepRows steps={visuals.steps} compact />
        </div>
        <div className="mt-16 grid grid-cols-1 gap-x-10 gap-y-12 lg:grid-cols-2">
          <div className="lg:col-span-2">
            <ScenesChart />
          </div>
          <MedianChart />
          <ColorMatchChart />
        </div>
        <div className="mt-16">
          <PixelHistory place={data.pixel} />
        </div>
      </section>

      <section className={CHAPTER}>
        <Department title={page.reuseTitle}>
          <p>{withSatelliteName(page.reuseBody)}</p>
          <p id="license" className="scroll-mt-24">
            {page.licenseLead}{" "}
            <a href={DATA_LICENSE} rel="license" className="text-sand underline underline-offset-2">
              CC BY 4.0
            </a>
            .
          </p>
          <p id="code" className="scroll-mt-24">
            {page.codeLead}{" "}
            <a href={REPO_URL} target="_blank" rel="noreferrer" className="text-sand underline underline-offset-2">
              GitHub
            </a>
            .
          </p>
          <p id="photo-license" className="scroll-mt-24">
            {page.photoLicense}{" "}
            <a href={ARINA_URL} target="_blank" rel="noreferrer" className="text-sand underline underline-offset-2">
              {t.photosPage.addCta}
            </a>
            .
          </p>
        </Department>
      </section>

      <section className={CHAPTER}>
        <Department title={page.techTitle}>
          <div className="grid gap-x-10 gap-y-8 text-sm text-white/75 md:grid-cols-3">
            <Tech title={page.sourcesTitle}>
              <ul className="space-y-2">
                <li>{page.srcLandsat}</li>
                <li>{page.srcSentinel}</li>
                <li>{withSatelliteName(page.srcNow)}</li>
                <li>{page.srcPhotos}</li>
              </ul>
            </Tech>
            <Tech title={page.yearTitle}>
              <p>{page.yearBody}</p>
            </Tech>
            <Tech title={page.sharpTitle}>
              <p>{page.sharpBody}</p>
            </Tech>
          </div>
        </Department>
      </section>

      {/* For enthusiasts: the numbers of the pipeline, as they stand in its code. */}
      <section className={CHAPTER}>
        <Department title={visuals.sheetTitle}>
          <p>{visuals.sheetLede}</p>
          <dl className="!mt-6 border-t border-white/20 text-sm">
            {DATA_SHEET.map((lines, i) => (
              <div key={lines[0]} className="grid gap-x-8 gap-y-1 border-b border-white/20 py-3 sm:grid-cols-[12rem_1fr]">
                <dt className="text-white/60">{visuals.sheetLabels[i]}</dt>
                <dd dir="ltr" className="text-white [font-family:var(--font-body)] leading-relaxed tabular-nums rtl:text-right">
                  {lines.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </Department>
      </section>

      <p className="mt-16 text-sm text-mist">
        {ATTRIBUTION}. {t.notAffiliated}
      </p>
    </PageShell>
  );
}
