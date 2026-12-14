"use client";

import { useRef, useState } from "react";
import type { Locale } from "@/lib/locale";
import { outletName, type PressArticle, type PressCopy, type PressItem, type PressPost, type PressPrint } from "@/lib/press";
import { SectionHead } from "./explore-visuals";
import Picture from "./picture";

type Frame = { year: number; src: string; srcSet?: string; avif?: string };

/** Prepared by the page on the server: dates already in the page's language, covers already resolved. */
export type PressData = {
  articles: (PressArticle & { when: string; printWhen?: string; then: Frame; now: Frame })[];
  posts: (PressPost & { when: string })[];
};

/** The id the line under the About title points to. */
export const MEDIA_ANCHOR = "media";

/** The outlet (after the platform, for a post) and the date, every part isolated so Latin names keep their order on Arabic pages. */
function Meta({ item, when, locale, prefix }: { item: PressItem; when: string; locale: Locale; prefix?: string }) {
  const parts = [prefix, outletName(item, locale), when].filter(Boolean);
  return (
    <p className="caps text-white/60">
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

/** The article in the paper: our photo of the printed pages, small, opening full size; the day and the pages beside it. */
function PrintRow({ print, when, copy }: { print: PressPrint; when: string; copy: PressCopy }) {
  return (
    <a href={`${print.photo}.jpg`} target="_blank" rel="noreferrer" className="group mt-4 flex items-center gap-4 border-t border-white/20 pt-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`${print.photo}-800.jpg`} alt="" width={800} height={548} loading="lazy" decoding="async" className="w-28 shrink-0 bg-black object-cover transition-opacity group-hover:opacity-85 sm:w-32" />
      <span className="min-w-0">
        <span className="caps block text-white/60">
          <bdi>{copy.inPrint}</bdi>
          <span aria-hidden> · </span>
          <bdi>{when}</bdi>
        </span>
        <span className="mt-1 block text-sm text-white/75 group-hover:text-white">
          <bdi>{copy.pages(print.pages)}</bdi> {ARROW}
        </span>
        <span className="sr-only">· {copy.printPhoto}</span>
      </span>
    </a>
  );
}

export default function PressSection({ data, copy, locale, anchor }: { data: PressData; copy: PressCopy; locale: Locale; anchor?: string }) {
  return (
    <>
      <SectionHead kicker={copy.kicker} title={copy.title} sub={copy.sub} anchor={anchor} />

      {/* Press: a living then-and-now cover, a line from the article in the page's language, the headline as the link. */}
      <h3 className="caps mt-10 text-white/60 sm:mt-14">{copy.press}</h3>
      <ul className="mt-4 grid gap-x-6 gap-y-12 md:grid-cols-3">
        {data.articles.map((a) => (
          <li key={a.url} className="flex min-w-0 flex-col">
            <SwipeCover then={a.then} now={a.now} />
            <div className="mt-4">
              <Meta item={a} when={a.when} locale={locale} />
            </div>
            <p className="mt-3 font-display text-[1.7rem] leading-[1.1] text-white">{a.line[locale]}</p>
            <a href={a.url} target="_blank" rel="noreferrer" className="group mt-4 border-t border-white/20 pt-3 text-sm leading-snug text-white/75 hover:text-white">
              {a.headline[locale]} {ARROW}
              <span className="sr-only">· {copy.original}</span>
            </a>
            {a.print && a.printWhen && <PrintRow print={a.print} when={a.printWhen} copy={copy} />}
          </li>
        ))}
      </ul>

      {/* Channels: a row each, newest first, the post's first line in the page's language. */}
      <h3 className="caps mt-16 text-white/60 sm:mt-20">{copy.posts}</h3>
      <ul className="mt-4 border-t border-white/20">
        {data.posts.map((p) => (
          <li key={p.url} className="border-b border-white/20">
            <a href={p.url} target="_blank" rel="noreferrer" className="group grid gap-1 py-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-6">
              <Meta item={p} when={p.when} locale={locale} prefix={p.platform} />
              <p className="font-sub text-lg leading-snug text-white">
                {p.headline[locale]} {ARROW}
              </p>
              <span className="sr-only">· {copy.original}</span>
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}
