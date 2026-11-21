"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { SITE } from "@/lib/site";
import { LanguageSwitch, useI18n } from "./language";
import { ThemeSwitch } from "./theme";
import { Uae55Badge } from "./uae55";

/**
 * Header for the text pages: the same sections as the map's header (Places, Photos, About; How it
 * works is linked from About). `wide` gives the card grids of Places and Photos more room.
 */
export default function PageShell({
  current,
  wide = false,
  children,
}: {
  /** The section to mark in the nav; none on the "not found" page. */
  current?: "how" | "about" | "places" | "photos" | "map";
  wide?: boolean;
  children: ReactNode;
}) {
  const width = wide ? "max-w-6xl" : "max-w-3xl";
  const { t, href: to } = useI18n();
  const link = (href: string, id: "how" | "about" | "places" | "photos" | "map", label: string) => (
    <Link
      href={to(href)}
      aria-current={current === id ? "page" : undefined}
      className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs transition ${
        current === id ? "bg-white/10 text-sand" : "text-white/70 hover:bg-white/10 hover:text-white"
      }`}
    >
      {label}
    </Link>
  );
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b border-white/8 bg-background/85 backdrop-blur-md">
        <div className={`mx-auto flex ${width} flex-wrap items-center gap-x-2 gap-y-1 px-4 py-3`}>
          <Link href={to("/")} className="font-brand me-auto flex items-center gap-2 text-xl tracking-tight text-sand">
            {SITE.name}
            <Uae55Badge />
          </Link>
          <nav className="order-last -ms-3 flex w-full items-center gap-0.5 sm:order-none sm:ms-0 sm:w-auto">
            {link("/", "map", t.map)}
            {link("/places", "places", t.places)}
            {link("/photos", "photos", t.modes.photos)}
            {link("/about", current === "how" ? "how" : "about", t.about)}
          </nav>
          <ThemeSwitch />
          <LanguageSwitch />
        </div>
      </header>
      <main className={`mx-auto ${width} px-4 pb-16 pt-10 leading-relaxed`}>{children}</main>
    </div>
  );
}

export function MapButton({ label }: { label: string }) {
  const { href } = useI18n();
  return (
    <Link
      href={href("/")}
      className="inline-flex items-center gap-2 rounded-full bg-sand px-5 py-2.5 text-sm font-medium text-ink hover:brightness-105"
    >
      {label}
      <span aria-hidden className="inline-block rtl:rotate-180">
        →
      </span>
    </Link>
  );
}
