"use client";

import type { ReactNode } from "react";
import { ATTRIBUTION, SITE } from "@/lib/site";
import { useI18n } from "./language";
import PageShell, { MapButton } from "./page-shell";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="font-display text-2xl tracking-tight text-white">{title}</h2>
      <div className="mt-3 space-y-3 text-white/80">{children}</div>
    </section>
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

export default function HowArticle() {
  const { t } = useI18n();
  const page = t.howPage;
  return (
    <PageShell current="how">
      <h1 className="font-display text-4xl tracking-tight sm:text-5xl">{page.title}</h1>
      <p className="mt-4 max-w-2xl text-lg text-mist">{page.lede}</p>
      <div className="mt-6">
        <MapButton label={page.open} />
      </div>

      <Section title={page.modesTitle}>
        <ul className="grid gap-3 sm:grid-cols-3">
          {[page.swipe, page.animate, page.photos].map((item) => (
            <li key={item} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm">
              <Lead text={item} />
            </li>
          ))}
        </ul>
        <p className="text-sm text-white/65">{page.search}</p>
      </Section>

      <Section title={page.sourcesTitle}>
        <ul className="space-y-2 ps-5 [list-style:disc]">
          <li>{page.srcLandsat}</li>
          <li>{page.srcSentinel}</li>
          <li>{page.srcNow}</li>
          <li>{page.srcPhotos}</li>
        </ul>
      </Section>

      <Section title={page.yearTitle}>
        <p>{page.yearBody}</p>
      </Section>

      <Section title={page.sharpTitle}>
        <p>{page.sharpBody}</p>
      </Section>

      <Section title={page.coverageTitle}>
        <p>{page.coverageBody}</p>
      </Section>

      <Section title={page.reuseTitle}>
        <p>{page.reuseBody}</p>
      </Section>

      <p className="mt-12 border-t border-white/8 pt-6 text-sm text-mist">
        {ATTRIBUTION}. {t.notAffiliated}{" "}
        <a href={SITE.repo} target="_blank" rel="noreferrer" className="underline hover:text-white">
          {t.code}
        </a>
      </p>
    </PageShell>
  );
}
