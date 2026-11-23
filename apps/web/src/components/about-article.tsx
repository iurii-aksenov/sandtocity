"use client";

import Link from "next/link";
import { howCopy } from "@/lib/how-copy";
import { myYearCopy } from "@/lib/my-year";
import { useI18n } from "./language";
import { Cover, CoverImage, CoverSub } from "./cover";
import PageShell from "./page-shell";

const YURII_LINKEDIN = "https://www.linkedin.com/in/iurii-aksenov/";
const ARINA_LINKEDIN = "https://www.linkedin.com/in/arina-borovik/";

/** One heading style for every section and both names, so the page reads as one voice. */
const H2 = "font-display text-3xl leading-tight text-white";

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
    // One author per row, the portrait small on the left and the words beside it, as a book's flap reads.
    <article className="grid grid-cols-[5.5rem_1fr] gap-5 border-t border-white/20 py-6 sm:grid-cols-[8.5rem_1fr] sm:gap-8 sm:py-8">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo} alt="" width={400} height={500} loading="lazy" className="aspect-[4/5] w-full bg-ink object-cover object-[50%_30%] grayscale" />
      <div className="min-w-0">
        <p className="caps text-white/55">{role}</p>
        <h3 className={`mt-1 ${H2}`}>{name}</h3>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/75">{bio}</p>
        <a href={href} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm text-white underline decoration-white/40 underline-offset-4 hover:decoration-white">
          {linkLabel}
        </a>
      </div>
    </article>
  );
}

export default function AboutArticle() {
  const { t, locale, href } = useI18n();
  const page = t.aboutPage;
  const myYear = myYearCopy(locale);
  const visuals = howCopy(locale);
  // The cover: two people bent over a paper map on a table, hands on it. Unsplash License, credit kept anyway.
  const cover = (
    <Cover
      credit="Drew Walker · Unsplash"
      title={
        <>
          {page.title}
          <CoverSub>{visuals.aboutSubtitle}</CoverSub>
        </>
      }
    >
      <CoverImage src="/about/maps.jpg" alt="" position="50% 55%" />
    </Cover>
  );
  return (
    <PageShell current="about" cover={cover}>
      {/* Who first: the cover promises "two people", so the two people come straight after it. */}
      <p className="max-w-2xl text-lg leading-snug text-white/85 sm:text-xl">{page.lede}</p>
      <section className="mt-8 border-b border-white/20">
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

      {/* Why: the answer to "why not just Google Earth" — a story, not an archive. */}
      <section className="mt-12">
        <h2 className={H2}>{page.ideaTitle}</h2>
        <p className="mt-3 max-w-2xl text-white/80">{myYear.aboutWhy}</p>
      </section>

      {/* What it is made of; the pipeline itself lives on How it works. */}
      <section className="mt-10">
        <h2 className={H2}>{page.sourcesTitle}</h2>
        <p className="mt-3 max-w-2xl text-white/80">{page.sources}</p>
        <Link href={href("/how-it-works")} className="mt-3 inline-block text-sm text-white underline decoration-white/40 underline-offset-4 hover:decoration-white">
          {t.how}{" "}
          <span aria-hidden className="inline-block rtl:rotate-180">
            →
          </span>
        </Link>
      </section>

      <p className="mt-12 text-sm text-mist">{t.notAffiliated}</p>
    </PageShell>
  );
}
