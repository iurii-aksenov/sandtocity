"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { SITE } from "@/lib/site";
import Copyright from "./copyright";
import { useI18n } from "./language";
import SiteMenu from "./site-menu";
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
  const link = (href: string, id: "how" | "about" | "places" | "photos" | "map", label: string) => (
    <Link
      href={to(href)}
      aria-current={current === id ? "page" : undefined}
      className={`caps whitespace-nowrap px-3 py-1.5 underline-offset-[6px] transition ${
        current === id ? "text-white underline decoration-1" : "text-white/60 hover:text-white"
      }`}
    >
      {label}
    </Link>
  );
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b border-white/20 bg-background/90 backdrop-blur-md">
        <div className={`relative mx-auto flex ${cover ? "max-w-6xl" : width} flex-wrap items-center gap-x-2 gap-y-1 px-4 py-3`}>
          <Link href={to("/")} aria-label={SITE.title} className="me-auto flex flex-col items-start gap-[0.3em] text-xl leading-none text-foreground">
            <Wordmark />
            {/* Under the name, past the mark and its gap (1.15em + 0.5em in the wordmark's size). */}
            <span className="ps-[1.65em] empty:hidden">
              <Uae55Badge />
            </span>
          </Link>
          <nav className="order-last -ms-3 flex w-full items-center gap-0.5 sm:order-none sm:ms-0 sm:w-auto">
            {link("/", "map", t.map)}
            {link("/places", "places", t.places)}
            {link("/photos", "photos", t.modes.photos)}
            {link("/about", current === "how" ? "how" : "about", t.about)}
          </nav>
          <SiteMenu />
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

/** The two arcs of the brand mark "Meet" (brand book v1), on a 64 × 64 grid. Also in src/app/icon.svg. */
const MARK_PATHS = [
  "M10 10A22 22 0 0 1 10 54V44A12 12 0 0 0 10 20Z",
  "M54 10A22 22 0 0 0 54 54V44A12 12 0 0 1 54 20Z",
];

/**
 * The mark: two arcs back to back, desert on the left and city on the right, touching at one point,
 * the swipe line. Drawn in currentColor; never mirrored in right-to-left languages.
 */
export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="8 8 48 48" aria-hidden className={`shrink-0 ${className}`}>
      {MARK_PATHS.map((d) => (
        <path key={d} d={d} fill="currentColor" />
      ))}
    </svg>
  );
}

/** SAND TO CITY: the mark, then the name in Inter Tight capitals, both in the colour of the text around them. Never translated. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span dir="ltr" translate="no" className={`font-brand inline-flex items-center gap-[0.5em] whitespace-nowrap leading-none ${className}`}>
      <BrandMark className="size-[1.15em]" />
      <span className="uppercase">Sand to City</span>
    </span>
  );
}

export function MapButton({ label }: { label: string }) {
  const { href } = useI18n();
  return (
    <Link
      href={href("/")}
      className="caps inline-flex items-center gap-2 rounded-none bg-sand py-3 ps-4 pe-5 text-ink transition hover:opacity-85"
    >
      <span aria-hidden className="size-2 bg-ink" />
      {label}
      <span aria-hidden className="inline-block rtl:rotate-180">
        →
      </span>
    </Link>
  );
}
