"use client";

import Link from "next/link";
import { photoById, photoLarge } from "@/lib/archive";
import { howCopy } from "@/lib/how-copy";
import { photoCopy } from "@/lib/photo-copy";
import { myYearCopy } from "@/lib/my-year";
import { useI18n } from "./language";
import { PipelineSteps, ScenesChart } from "./how-visuals";
import { Cover, CoverImage, CoverTitle } from "./cover";
import PageShell from "./page-shell";

const YURII_LINKEDIN = "https://www.linkedin.com/in/iurii-aksenov/";
const ARINA_LINKEDIN = "https://www.linkedin.com/in/arina-borovik/";

function Person({
  name,
  role,
  bio,
  href,
  linkLabel,
  photo,
}: {
  name: string;
  role: string;
  bio: string;
  href: string;
  linkLabel: string;
  photo: string;
}) {
  return (
    // Both cards share one shape and stretch to the same height: two equal authors, side by side.
    <article className="reveal group flex h-full flex-col">
      <a href={href} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-2xl bg-ink" tabIndex={-1} aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo}
          alt=""
          width={400}
          height={400}
          loading="lazy"
          className="aspect-[4/5] w-full object-cover grayscale-[35%] transition duration-700 ease-out group-hover:scale-[1.04] group-hover:grayscale-0"
        />
      </a>
      <p className="caps mt-4 text-sand">{role}</p>
      <h3 className="mt-1 font-display text-3xl text-white">
        <a href={href} target="_blank" rel="noreferrer" className="hover:text-sand">
          {name}
        </a>
      </h3>
      <p className="mt-3 text-sm leading-relaxed text-white/75">{bio}</p>
      <a href={href} target="_blank" rel="noreferrer" className="mt-auto self-start pt-3 text-sm text-gulf underline underline-offset-2">
        {linkLabel}
      </a>
    </article>
  );
}

export default function AboutArticle() {
  const { t, locale, href } = useI18n();
  const page = t.aboutPage;
  const myYear = myYearCopy(locale);
  const visuals = howCopy(locale);
  // The cover: Dubai from the ISS in 2019, both Palms and The World, the city the map follows.
  const shot = photoById("dubai_iss_2019");
  const cover = shot && (
    <Cover credit={`${shot.credit} · ${shot.license}`} className="h-[72svh] min-h-[440px] sm:h-[78svh] sm:max-h-[820px]">
      <CoverImage src={photoLarge(shot)} alt={photoCopy(locale, shot.id)?.title ?? shot.title} position="40% 55%" />
      <CoverTitle>
        {page.title}
        <span className="font-sub mt-1 block text-[0.85em] leading-[1.05] text-sand">{visuals.aboutSubtitle}</span>
      </CoverTitle>
    </Cover>
  );
  return (
    <PageShell current="about" cover={cover}>
      <p className="max-w-2xl font-display text-xl leading-snug text-white/85 sm:text-2xl">{page.lede}</p>

      {/* Why: the answer to "why not just Google Earth" — a person's year, not an archive. */}
      <section className="relative mt-10 overflow-hidden rounded-3xl border border-sand/30 bg-gradient-to-br from-sand/[0.12] via-white/[0.03] to-gulf/[0.08] p-6 sm:p-8">
        <h2 className="relative font-display text-2xl tracking-tight text-sand sm:text-3xl">{page.ideaTitle}</h2>
        {myYear.aboutBody.map((para) => (
          <p key={para} className="relative mt-3 max-w-2xl text-white/85">
            {para}
          </p>
        ))}
        <Link
          href={href("/?my=1")}
          className="relative mt-5 inline-flex rounded-full bg-sand px-5 py-2.5 caps text-ink shadow-[0_0_28px_rgba(211,185,138,0.3)] hover:brightness-105"
        >
          {myYear.aboutCta}
        </Link>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-2xl tracking-tight">{page.sourcesTitle}</h2>
        <p className="mt-3 max-w-2xl text-white/80">{page.sources}</p>
      </section>

      {/* How it works, in short: the six steps and where the pictures come from; the rest on its page. */}
      <section className="mt-10">
        <h2 className="font-display text-2xl tracking-tight">{visuals.pipelineTitle}</h2>
        <p className="mt-3 max-w-2xl text-white/80">{visuals.pipelineLede}</p>
        <div className="mt-5">
          <PipelineSteps compact />
        </div>
        <div className="mt-4">
          <ScenesChart />
        </div>
        <Link href={href("/how-it-works")} className="mt-4 inline-block text-sm text-gulf underline underline-offset-2">
          {t.how}{" "}
          <span aria-hidden className="inline-block rtl:rotate-180">
            →
          </span>
        </Link>
      </section>

      <section className="mt-10 grid items-stretch gap-4 sm:grid-cols-2">
        <Person
          name={page.yuriiName}
          role={page.yuriiRole}
          bio={page.yuriiBio}
          href={YURII_LINKEDIN}
          linkLabel={page.linkedin}
          photo="/about/yurii.jpg"
        />
        <Person
          name={page.arinaName}
          role={page.arinaRole}
          bio={page.arinaBio}
          href={ARINA_LINKEDIN}
          linkLabel={page.linkedin}
          photo="/about/arina.jpg"
        />
      </section>

      <p className="mt-10 text-sm text-mist">{t.notAffiliated}</p>
    </PageShell>
  );
}
