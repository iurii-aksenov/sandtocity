"use client";

import { SITE } from "@/lib/site";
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
  photo?: { src: string; alt: string };
}) {
  const initials = name
    .split(" ")
    .map((part) => part[0])
    .join("");
  return (
    <article className="flex gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo.src} alt={photo.alt} width={96} height={96} className="size-20 shrink-0 rounded-2xl object-cover sm:size-24" />
      ) : (
        <span className="font-display grid size-20 shrink-0 place-items-center rounded-2xl bg-sand/15 text-2xl text-sand sm:size-24" aria-hidden>
          {initials}
        </span>
      )}
      <div className="min-w-0">
        <h3 className="font-display text-xl text-white">{name}</h3>
        <p className="mt-0.5 text-sm text-sand">{role}</p>
        <p className="mt-2 text-sm text-white/75">{bio}</p>
        <a href={href} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm text-gulf underline underline-offset-2">
          {linkLabel}
        </a>
      </div>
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
      </section>

      <section className="mt-10 grid gap-4">
        <Person
          name={page.yuriiName}
          role={page.yuriiRole}
          bio={page.yuriiBio}
          href={YURII_LINKEDIN}
          linkLabel={page.linkedin}
          photo={{ src: "/about/yurii.jpg", alt: page.photoAlt }}
        />
        <Person name={page.arinaName} role={page.arinaRole} bio={page.arinaBio} href={ARINA_LINKEDIN} linkLabel={page.linkedin} />
      </section>

      <div className="mt-10 flex flex-wrap items-center gap-4">
        <MapButton label={page.open} />
        <a href={SITE.repo} target="_blank" rel="noreferrer" className="text-sm text-mist underline hover:text-white">
          {t.code}
        </a>
      </div>
      <p className="mt-8 text-sm text-mist">{t.notAffiliated}</p>
    </PageShell>
  );
}
