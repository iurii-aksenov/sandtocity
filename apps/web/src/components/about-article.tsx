"use client";

import Link from "next/link";
import { photoById, photoLarge } from "@/lib/archive";
import { howCopy } from "@/lib/how-copy";
import { photoCopy } from "@/lib/photo-copy";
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
    // Both cards share one shape and stretch to the same height: two equal authors, side by side.
    <article className="group flex h-full flex-col">
      <a href={href} target="_blank" rel="noreferrer" className="block w-full max-w-60 overflow-hidden rounded-2xl bg-ink" tabIndex={-1} aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo}
          alt=""
          width={400}
          height={400}
          loading="lazy"
          className="aspect-square w-full object-cover object-[50%_30%] grayscale transition duration-700 ease-out group-hover:scale-[1.04] group-hover:grayscale-0"
        />
      </a>
      <p className="caps mt-4 text-white/55">{role}</p>
      <h3 className={`mt-1 ${H2}`}>
        <a href={href} target="_blank" rel="noreferrer" className="hover:underline hover:decoration-1 hover:underline-offset-4">
          {name}
        </a>
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-white/75">{bio}</p>
      <a href={href} target="_blank" rel="noreferrer" className="mt-auto self-start pt-3 text-sm text-white underline decoration-white/40 underline-offset-4 hover:decoration-white">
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
    <Cover
      credit={`${shot.credit} · ${shot.license}`}
      title={
        <>
          {page.title}
          <CoverSub>{visuals.aboutSubtitle}</CoverSub>
        </>
      }
    >
      <CoverImage src={photoLarge(shot)} alt={photoCopy(locale, shot.id)?.title ?? shot.title} position="40% 55%" />
    </Cover>
  );
  return (
    <PageShell current="about" cover={cover}>
      {/* Who first: the cover promises "two people", so the two people come straight after it. */}
      <p className="max-w-2xl text-lg leading-snug text-white/85 sm:text-xl">{page.lede}</p>
      <section className="mt-6 grid items-stretch gap-6 sm:grid-cols-2 sm:gap-4">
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
