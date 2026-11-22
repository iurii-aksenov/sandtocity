"use client";

import type { ReactNode } from "react";
import { areaById, COVERAGE, frameFor, mediaUrl } from "@/lib/catalog";
import { howCopy } from "@/lib/how-copy";
import { ATTRIBUTION, DATA_LICENSE, withSatelliteName } from "@/lib/site";
import { areaName, emirateName } from "@/lib/messages";
import { Cover, CoverTitle, StripCover } from "./cover";
import { useI18n } from "./language";
import { ColorMatchChart, MedianChart, PipelineSteps, ScenesChart } from "./how-visuals";
import PageShell, { MapButton } from "./page-shell";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="font-display text-2xl tracking-tight text-white">{title}</h2>
      <div className="mt-3 space-y-3 text-white/80">{children}</div>
    </section>
  );
}

/** A smaller sub-section inside the technical details block. */
function Tech({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-4">
      <h3 className="font-medium text-white/90">{title}</h3>
      <div className="mt-1">{children}</div>
    </div>
  );
}

/** Splits "Swipe. The left side…" into a bold lead word and the rest. */
function Lead({ text }: { text: string }) {
  const dot = text.indexOf(". ");
  if (dot < 0 || dot > 24) return <>{text}</>;
  return (
    <>
      <strong className="font-semibold text-sand">{text.slice(0, dot)}.</strong> {text.slice(dot + 2)}
    </>
  );
}

const COVER_YEARS = [1990, 2000, 2003, 2005, 2010, 2026];

export default function HowArticle() {
  const { t, locale } = useI18n();
  const page = t.howPage;
  const visuals = howCopy(locale);
  // The cover: the Palm and the Marina in six winters, 1990 sea to 2026 city, side by side.
  const area = areaById("marina_palm");
  const frames = COVER_YEARS.map((year) => frameFor(area, year))
    .filter((f) => f !== undefined)
    .map((f) => ({ src: mediaUrl(f.src), year: f.year }));
  const name = areaName(locale, area.id, area.title);
  const cover = (
    <Cover className="h-[72svh] min-h-[440px] sm:h-[78svh] sm:max-h-[820px]">
      <StripCover
        frames={frames}
        position="54% 34%"
        label={t.placesPage.cardAlt(name, emirateName(locale, area.emirate ?? "dubai", "Dubai"), frames[0].year)}
      />
      <CoverTitle kicker={name}>
        {page.title}
        <span className="font-sub mt-1 block text-[0.85em] leading-[1.05] text-sand">{visuals.howSubtitle}</span>
      </CoverTitle>
    </Cover>
  );
  return (
    <PageShell current="how" cover={cover}>
      <p className="max-w-2xl font-display text-xl leading-snug text-white/85 sm:text-2xl">{page.lede}</p>
      <div className="mt-6">
        <MapButton label={page.open} />
      </div>

      <Section title={page.modesTitle}>
        <ul className="grid gap-3 sm:grid-cols-2">
          {[page.swipe, page.animate, page.photos, page.around].map((item) => (
            <li key={item} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm">
              <Lead text={item} />
            </li>
          ))}
        </ul>
        <p className="text-sm text-white/65">{page.search}</p>
      </Section>

      <Section title={page.coverageTitle}>
        <p>{page.coverageBody(COVERAGE.places, COVERAGE.dubai)}</p>
      </Section>

      {/* The pipeline, step by step, then the three pictures that explain its choices. */}
      <section className="mt-12">
        <h2 className="font-display text-2xl tracking-tight text-white">{visuals.pipelineTitle}</h2>
        <p className="mt-3 max-w-2xl text-white/80">{visuals.pipelineLede}</p>
        <div className="mt-5">
          <PipelineSteps />
        </div>
        <div className="mt-4 space-y-4">
          <ScenesChart />
          <MedianChart />
          <ColorMatchChart />
        </div>
      </section>

      <Section title={page.reuseTitle}>
        <p>{withSatelliteName(page.reuseBody)}</p>
        <p id="license" className="scroll-mt-24">
          {page.licenseLead}{" "}
          <a href={DATA_LICENSE} rel="license" className="text-sand underline underline-offset-2">
            CC BY 4.0
          </a>
          .
        </p>
      </Section>

      <section className="mt-12 rounded-2xl border border-white/10 bg-white/[0.02] p-5 text-sm text-white/70">
        <h2 className="font-display text-lg tracking-tight text-white">{page.techTitle}</h2>
        <Tech title={page.sourcesTitle}>
          <ul className="space-y-1 ps-5 [list-style:disc]">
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
      </section>

      <p className="mt-12 border-t border-white/8 pt-6 text-sm text-mist">
        {ATTRIBUTION}. {t.notAffiliated}
      </p>
    </PageShell>
  );
}
