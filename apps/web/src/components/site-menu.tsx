"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { HEADER_ICON, ICON_BUTTON } from "@/lib/chrome";
import type { Locale } from "@/lib/locale";
import { ChevronIcon, CloseIcon, GlobeIcon, MenuIcon } from "./icons";
import { LANGUAGE_NAMES, useI18n } from "./language";
import { useThemeToggle } from "./theme";

/** Texts other than en and ru were written without a native speaker. */
const LABELS: Record<Locale, { menu: string; language: string }> = {
  en: { menu: "Menu", language: "Language" },
  ru: { menu: "Меню", language: "Язык" },
  ar: { menu: "القائمة", language: "اللغة" },
  es: { menu: "Menú", language: "Idioma" },
  fr: { menu: "Menu", language: "Langue" },
  hi: { menu: "मेनू", language: "भाषा" },
  ur: { menu: "مینو", language: "زبان" },
  zh: { menu: "菜单", language: "语言" },
};

export type MenuLink = { href: string; label: string; current?: boolean };

const ROW = "flex h-11 w-full items-center gap-3 px-4 text-start caps transition hover:bg-white/[0.06]";

/**
 * The burger at the end of a header bar: theme and language, and on phones the sections the bar
 * has no room for (`links`, hidden from `sm` up where the bar shows them itself).
 * The panel hangs from the bottom edge of the nearest positioned ancestor: the bar.
 */
export default function SiteMenu({ links = [] }: { links?: MenuLink[] }) {
  const { locale, setLocale, href } = useI18n();
  const theme = useThemeToggle();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const label = LABELS[locale];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={box} className="contents">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="site-menu"
        aria-label={label.menu}
        title={label.menu}
        className={`${ICON_BUTTON} ${open ? "bg-white/[0.07] text-white" : ""}`}
      >
        {open ? <CloseIcon size={HEADER_ICON} /> : <MenuIcon size={HEADER_ICON} />}
      </button>
      {open && (
        <div
          id="site-menu"
          className="pointer-events-auto absolute end-0 top-full z-40 w-full border-b border-white/12 bg-ink py-1.5 text-white shadow-[0_18px_40px_rgba(0,0,0,0.18)] animate-fade sm:end-3 sm:w-64 sm:border-x"
        >
          {links.length > 0 && (
            <nav className="border-b border-white/10 pb-1.5 mb-1.5 sm:hidden">
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={href(l.href)}
                  aria-current={l.current ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className={`${ROW} ${l.current ? "text-white" : "text-white/70"}`}
                >
                  {l.label}
                </Link>
              ))}
            </nav>
          )}
          <button type="button" onClick={theme.toggle} className={`${ROW} text-white/70 hover:text-white`}>
            <span className="text-white/55">{theme.icon}</span>
            {theme.label}
          </button>
          <label className={`${ROW} relative cursor-pointer text-white/70 hover:text-white`}>
            <GlobeIcon size={HEADER_ICON} className="shrink-0 text-white/55" />
            <span className="sr-only">{label.language}</span>
            <span lang={locale} className="flex-1 normal-case tracking-normal">
              {LANGUAGE_NAMES[locale]}
            </span>
            <ChevronIcon size={14} className="shrink-0 text-white/45" />
            <select
              value={locale}
              onChange={(e) => setLocale(e.target.value as Locale)}
              aria-label={label.language}
              className="absolute inset-0 cursor-pointer appearance-none opacity-0"
            >
              {(Object.keys(LANGUAGE_NAMES) as Locale[]).map((id) => (
                <option key={id} value={id} lang={id}>
                  {LANGUAGE_NAMES[id]}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
    </div>
  );
}
