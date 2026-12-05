"use client";

import { useRef, useState } from "react";
import type { Locale } from "@/lib/locale";
import type { PressArticle, PressCopy, PressItem, PressLanguage, PressPost } from "@/lib/press";
import { SectionHead } from "./explore-visuals";
import Picture from "./picture";

type Frame = { year: number; src: string; srcSet?: string; avif?: string };

/** One day of the week of posts; a day with no posts keeps its place on the axis. */
export type PressDay = { iso: string; label: string; national: boolean; posts: PressPost[] };

/** Prepared by the page on the server: dates already in the page's language, covers already resolved. */
export type PressData = {
  articles: (PressArticle & { when: string; then: Frame; now: Frame })[];
  days: PressDay[];
};

/** The id the line under the About title points to. */
export const MEDIA_ANCHOR = "media";

/** Other people's words keep their own font: Persian falls back to the reader's system font, not our Latin serif. */
function voice(lang: PressLanguage, size: "quote" | "line"): string {
  if (lang === "fa") return size === "quote" ? "font-sans text-xl leading-relaxed" : "font-sans text-base leading-relaxed";
  return size === "quote" ? "font-display text-[1.7rem] leading-[1.1]" : "font-sub text-lg leading-snug";
}

/** Quotation marks as the quoted language writes them. */
function quoted(lang: PressLanguage, text: string): string {
  if (lang === "fa") return `«${text}»`;
  if (lang === "ru") return `«${text}»`;
  return `“${text}”`;
}

/** The outlet, the date and, when it differs from the page's, the language. */
function Meta({ item, when, copy, locale, prefix, noLanguage = false }: { item: PressItem; when?: string; copy: PressCopy; locale: Locale; prefix?: string; noLanguage?: boolean }) {
  const parts = [prefix, item.outlet, when, !noLanguage && item.lang !== locale ? copy.language[item.lang] : undefined].filter(Boolean);
  return (
    <p className="caps text-white/60">
      {/* Each part isolated, so a Russian name and a Latin platform keep their order on an Arabic page. */}
      {parts.map((part, i) => (
        <span key={i}>
          {i > 0 && <span aria-hidden> · </span>}
          <bdi>{part}</bdi>
        </span>
      ))}
    </p>
  );
}

const ARROW = (
  <span aria-hidden className="inline-block text-white/60 transition-transform group-hover:-translate-y-0.5">
    ↗
  </span>
);

/**
 * The site's own gesture on a card: 1986 under 2026, the line between them follows the pointer
 * (hover with a mouse, drag with a finger) and goes back to the middle when it leaves. Our frames,
 * not the outlet's pictures. Decoration: the link is the headline under it.
 */
function SwipeCover({ then, now }: { then: Frame; now: Frame }) {
  const box = useRef<HTMLDivElement>(null);
  const [split, setSplit] = useState(50);
  const [moving, setMoving] = useState(false);
  const follow = (clientX: number) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    setSplit(Math.round(Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100))));
  };
  const img = (frame: Frame) => (
    <Picture
      src={frame.src}
      srcSet={frame.srcSet}
      avif={frame.avif}
      sizes="(min-width: 768px) 32vw, 100vw"
      alt=""
      loading="lazy"
      decoding="async"
      draggable={false}
      className="absolute inset-0 size-full object-cover select-none"
    />
  );
  return (
    <div
      ref={box}
      dir="ltr"
      aria-hidden
      className="on-photo relative aspect-[4/3] cursor-ew-resize touch-pan-y overflow-hidden bg-black"
      onPointerMove={(e) => {
        if (e.pointerType === "mouse" || e.buttons) follow(e.clientX);
        setMoving(true);
      }}
      onPointerDown={(e) => follow(e.clientX)}
      onPointerLeave={() => {
        setMoving(false);
        setSplit(50);
      }}
    >
      {img(then)}
      <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${split}%)`, transition: moving ? "none" : "clip-path 600ms cubic-bezier(.2,.7,.2,1)" }}>
        {img(now)}
      </div>
      <div className="absolute inset-y-0 w-px bg-white" style={{ left: `${split}%`, transition: moving ? "none" : "left 600ms cubic-bezier(.2,.7,.2,1)" }}>
        <span className="absolute top-1/2 left-1/2 grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-[10px] text-black">↔</span>
      </div>
      <span className="font-num absolute bottom-2 left-2 bg-black/55 px-1.5 py-0.5 text-xs text-white">{then.year}</span>
      <span className="font-num absolute right-2 bottom-2 bg-black/55 px-1.5 py-0.5 text-xs text-white">{now.year}</span>
    </div>
  );
}

/** A post on the week: its channel, then its first line, the whole of it a link. */
function Post({ post, copy, locale }: { post: PressPost; copy: PressCopy; locale: Locale }) {
  return (
    <li className="border-t border-white/20 pt-3 first:border-t-0 first:pt-0">
      <a href={post.url} target="_blank" rel="noreferrer" className="group block">
        <Meta item={post} copy={copy} locale={locale} prefix={post.platform} noLanguage />
        <p lang={post.lang} dir="auto" className={`mt-1.5 text-white ${voice(post.lang, "line")}`}>
          {post.headline} {ARROW}
        </p>
        <span className="sr-only">· {copy.original}</span>
      </a>
    </li>
  );
}

/** The posts' languages other than the page's, said once over the week instead of on every post. */
function postLanguages(days: PressDay[], locale: Locale): PressLanguage[] {
  return [...new Set(days.flatMap((d) => d.posts.map((p) => p.lang)))].filter((lang) => lang !== locale);
}

export default function PressSection({ data, copy, locale }: { data: PressData; copy: PressCopy; locale: Locale }) {
  return (
    <>
      <SectionHead kicker={copy.kicker} title={copy.title} sub={copy.sub} />

      {/* Press: a living then-and-now cover, a line from the article in the journalist's words, the headline as the link. */}
      <h3 className="caps mt-10 text-white/60 sm:mt-14">{copy.press}</h3>
      <ul className="mt-4 grid gap-x-6 gap-y-12 md:grid-cols-3">
        {data.articles.map((a) => (
          <li key={a.url} className="flex min-w-0 flex-col">
            <SwipeCover then={a.then} now={a.now} />
            <div className="mt-4">
              <Meta item={a} when={a.when} copy={copy} locale={locale} />
            </div>
            <blockquote cite={a.url} lang={a.lang} dir="auto" className={`mt-3 text-white ${voice(a.lang, "quote")}`}>
              {quoted(a.lang, a.quote)}
            </blockquote>
            <a href={a.url} target="_blank" rel="noreferrer" dir="auto" className="group mt-4 border-t border-white/20 pt-3 text-sm leading-snug text-white/75 hover:text-white">
              <span lang={a.lang} dir="auto">
                {a.headline}
              </span>{" "}
              {ARROW}
              <span className="sr-only">· {copy.original}</span>
            </a>
          </li>
        ))}
      </ul>

      {/*
       * Channels: the week the map went round Dubai. On a wide screen the days stand side by side on
       * one axis with National Day marked; on a phone they are a feed, day by day, empty days left out.
       */}
      <h3 className="caps mt-16 text-white/60 sm:mt-20">
        {copy.posts}
        {postLanguages(data.days, locale).map((lang) => (
          <span key={lang}>
            <span aria-hidden> · </span>
            {copy.language[lang]}
          </span>
        ))}
      </h3>
      <ol className="mt-4 grid gap-8 md:mt-6 md:grid-cols-[repeat(var(--days),minmax(0,1fr))] md:gap-4" style={{ ["--days" as string]: data.days.length }}>
        {data.days.map((day) => (
          <li key={day.iso} className={`min-w-0 ${day.posts.length ? "" : "hidden md:block"}`}>
            {/* The date on the axis; National Day gets a solid line and its name under it, so every line stays level. */}
            <p className={`border-b pb-2 font-display text-2xl leading-none text-white ${day.national ? "border-white" : "border-white/20"}`}>{day.label}</p>
            {day.national && <p className="caps mt-2 text-white">{copy.nationalDay}</p>}
            {day.posts.length > 0 && (
              <ul className="mt-3 space-y-4">
                {day.posts.map((p) => (
                  <Post key={p.url} post={p} copy={copy} locale={locale} />
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </>
  );
}
