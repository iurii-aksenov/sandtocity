"use client";

import { useI18n } from "./language";
import PageShell, { MapButton } from "./page-shell";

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
    <article className="flex h-full flex-col rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="flex items-center gap-4">
        <a href={href} target="_blank" rel="noreferrer" className="shrink-0" tabIndex={-1} aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt="" width={96} height={96} className="size-20 rounded-2xl object-cover sm:size-24" />
        </a>
        <div className="min-w-0">
          <h3 className="font-display text-xl text-white">
            <a href={href} target="_blank" rel="noreferrer" className="hover:underline">
              {name}
            </a>
          </h3>
          <p className="mt-0.5 text-sm text-sand">{role}</p>
        </div>
      </div>
      <p className="mt-4 text-sm leading-relaxed text-white/75">{bio}</p>
      <a href={href} target="_blank" rel="noreferrer" className="mt-auto self-start pt-3 text-sm text-gulf underline underline-offset-2">
        {linkLabel}
      </a>
    </article>
  );
}

export default function AboutArticle() {
  const { t } = useI18n();
  const page = t.aboutPage;
  return (
    <PageShell current="about">
      <h1 className="font-display text-4xl tracking-tight sm:text-5xl">{page.title}</h1>
      <p className="mt-4 max-w-2xl text-lg text-mist">{page.lede}</p>

      <section className="mt-10">
        <h2 className="font-display text-2xl tracking-tight">{page.ideaTitle}</h2>
        <p className="mt-3 text-white/80">{page.idea}</p>
        <p className="mt-3 text-white/80">{page.languages}</p>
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

      <div className="mt-10 flex flex-wrap items-center gap-4">
        <MapButton label={page.open} />
      </div>
      <p className="mt-8 text-sm text-mist">{t.notAffiliated}</p>
    </PageShell>
  );
}
