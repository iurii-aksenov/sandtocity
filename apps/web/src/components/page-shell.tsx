"use client";

import type { ReactNode } from "react";
import { SITE } from "@/lib/site";
import Copyright from "./copyright";
import { useI18n } from "./language";
import SiteMenu from "./site-menu";
import QuietLink from "./quiet-link";
import { Uae55Badge } from "./uae55";

/**
 * Header for the text pages: the same sections as the map's header (Places, Photos, About; How it
 * works is linked from About). `wide` gives the card grids of Places and Photos more room.
 */
export default function PageShell({
  current,
  wide = false,
  cover,
  bleed = false,
  children,
}: {
  /** The section to mark in the nav; none on the "not found" page. */
  current?: "how" | "about" | "places" | "photos" | "map";
  wide?: boolean;
  /** A magazine cover (cover.tsx) above the text: edge to edge on a phone, as wide as the grids on a desktop. */
  cover?: ReactNode;
  /** The cover runs edge to edge (the Photos collage) instead of sitting in the grid's width. */
  bleed?: boolean;
  children: ReactNode;
}) {
  const width = wide ? "max-w-6xl" : "max-w-3xl";
  const { t, href: to } = useI18n();
  const sections = [
    { href: "/", label: t.map, current: current === "map" },
    { href: "/places", label: t.places, current: current === "places" },
    { href: "/photos", label: t.modes.photos, current: current === "photos" },
    { href: "/about", label: t.about, current: current === "about" || current === "how" },
  ];
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b border-white/20 bg-background/90 backdrop-blur-md">
        <div className={`relative mx-auto flex ${cover ? "max-w-6xl" : width} flex-wrap items-center gap-x-2 px-4 pb-(--bar-pb) pt-3 [--bar-pb:0.75rem]`}>
          {/* One name, no mark: SAND TO CITY / UAE 55, as on the map. */}
          <div className="me-auto flex items-center gap-2 text-xl leading-none text-foreground">
            <QuietLink href={to("/")} aria-label={SITE.title}>
              <Wordmark />
            </QuietLink>
            <Uae55Badge slash />
          </div>
          {/* Phones: the sections are in the menu. */}
          <nav className="hidden items-center gap-0.5 sm:flex">
            {sections.map((l) => (
              <QuietLink
                key={l.href}
                href={to(l.href)}
                aria-current={l.current ? "page" : undefined}
                className={`caps whitespace-nowrap px-3 py-1.5 underline-offset-[6px] transition ${
                  l.current ? "text-white underline decoration-1" : "text-white/60 hover:text-white"
                }`}
              >
                {l.label}
              </QuietLink>
            ))}
          </nav>
          <SiteMenu links={sections} />
        </div>
      </header>
      {cover && (bleed ? cover : <div className="mx-auto max-w-6xl sm:px-4 sm:pt-4">{cover}</div>)}
      <main className={`mx-auto ${width} px-4 pb-10 ${cover ? "pt-8 sm:pt-12" : "pt-10"} leading-relaxed`}>{children}</main>
      <footer className={`mx-auto ${width} border-t border-white/20 px-4 pb-10 pt-6`}>
        <Copyright className="text-sm text-mist" />
      </footer>
    </div>
  );
}

/**
 * SANDTOCITY: the name alone, one word, in Instrument Serif capitals, in the colour of the text around it. No mark
 * beside it on the pages (the mark "S|C", src/app/icon.svg, is the favicon and app icon only). Never translated.
 */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span dir="ltr" translate="no" className={`font-brand inline-flex items-center gap-[0.5em] whitespace-nowrap leading-none ${className}`}>
      <span className="uppercase">SandToCity</span>
    </span>
  );
}

/** `to`: the map at one place or view (an unprefixed path with its query); the plain map without it. */
export function MapButton({ label, to = "/" }: { label: string; to?: string }) {
  const { href } = useI18n();
  return (
    <QuietLink
      href={href(to)}
      className="caps inline-flex items-center gap-2 rounded-none bg-sand py-3 ps-4 pe-5 text-ink transition hover:opacity-85"
    >
      <span aria-hidden className="size-2 bg-ink" />
      {label}
      <span aria-hidden className="inline-block rtl:rotate-180">
        →
      </span>
    </QuietLink>
  );
}
