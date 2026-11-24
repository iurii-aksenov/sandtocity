"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { barLink, HEADER_ICON, ICON_BUTTON } from "@/lib/chrome";
import type { Locale } from "@/lib/locale";
import { CloseIcon, GlobeIcon, MenuIcon } from "./icons";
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

/** Where "the menu is open" is kept: for the visit, so a language change (a full page load) keeps it too. */
const KEY = "stc.menu";
let pinned: boolean | null = null;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
function readPinned() {
  if (pinned === null) {
    try {
      pinned = sessionStorage.getItem(KEY) !== null;
    } catch {
      pinned = false;
    }
  }
  return pinned;
}
function setPinned(next: boolean) {
  pinned = next;
  try {
    if (next) sessionStorage.setItem(KEY, "1");
    else sessionStorage.removeItem(KEY);
  } catch {
    // Storage blocked: the menu stays open until the next full page load.
  }
  listeners.forEach((fn) => fn());
}

/**
 * The burger at the end of a header bar, and what it opens: the sections the bar has no room for on
 * phones (`links`, hidden from `sm` up where the bar shows them itself), then theme and language.
 * Below `md` that is a second row of the bar, from `md` up it sits in the bar before the burger.
 * Once open it stays, from page to page, until the burger closes it.
 * The bar is a wrapping flex row, positioned, with its bottom padding in `--bar-pb`: the row takes
 * that padding above itself instead of below, so it adds exactly its own height (chrome.ts counts on it).
 */
export default function SiteMenu({ links = [] }: { links?: MenuLink[] }) {
  const { locale, setLocale, href } = useI18n();
  const theme = useThemeToggle();
  const open = useSyncExternalStore(subscribe, readPinned, () => false);
  /**
   * Roll out only for a click here, not on every page the open menu follows the visitor to. Cleared once
   * it has run: Next keeps visited pages hidden, and a page shown again would play it again.
   */
  const [clicked, setClicked] = useState(false);
  const label = LABELS[locale];

  return (
    <>
      {open && (
        <div
          id="site-menu"
          onAnimationEnd={() => setClicked(false)}
          className={`flex h-11 min-w-0 shrink-0 basis-full items-center gap-2 overflow-hidden min-[360px]:gap-3 min-[390px]:gap-4 max-md:order-last max-md:-mb-(--bar-pb) max-md:mt-(--bar-pb) max-md:before:absolute max-md:before:inset-x-0 max-md:before:h-px max-md:before:self-start max-md:before:bg-white/12 md:h-9 md:basis-auto ${clicked ? "menu-row" : ""}`}
        >
          {links.length > 0 && (
            <nav className="flex h-full min-w-0 flex-1 items-center gap-2 overflow-x-auto [scrollbar-width:none] min-[360px]:gap-3 min-[390px]:gap-4 sm:hidden [&::-webkit-scrollbar]:hidden">
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={href(l.href)}
                  aria-current={l.current ? "page" : undefined}
                  className={`flex h-full shrink-0 items-center ${barLink(l.current ?? false)}`}
                >
                  {l.label}
                </Link>
              ))}
            </nav>
          )}
          <div className="ms-auto flex shrink-0 items-center">
            <button type="button" onClick={theme.toggle} aria-label={theme.label} title={theme.label} className={ICON_BUTTON}>
              {theme.icon}
            </button>
            <label
              title={label.language}
              className="relative flex h-9 cursor-pointer items-center gap-1.5 px-1 caps text-white/70 transition focus-within:bg-white/[0.07] hover:bg-white/[0.07] hover:text-white min-[360px]:px-2"
            >
              <GlobeIcon size={HEADER_ICON} />
              {/* The narrowest phones have no room for the code beside four sections. */}
              <span aria-hidden className="hidden min-[375px]:inline">
                {locale}
              </span>
              <select
                value={locale}
                onChange={(e) => setLocale(e.target.value as Locale)}
                aria-label={label.language}
                className="absolute inset-0 w-full cursor-pointer appearance-none opacity-0"
              >
                {(Object.keys(LANGUAGE_NAMES) as Locale[]).map((id) => (
                  <option key={id} value={id} lang={id}>
                    {LANGUAGE_NAMES[id]}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={() => {
          setClicked(true);
          setPinned(!open);
        }}
        aria-expanded={open}
        aria-controls="site-menu"
        aria-label={label.menu}
        title={label.menu}
        className={`${ICON_BUTTON} ${open ? "bg-white/[0.07] text-white" : ""}`}
      >
        {open ? <CloseIcon size={HEADER_ICON} /> : <MenuIcon size={HEADER_ICON} />}
      </button>
    </>
  );
}
