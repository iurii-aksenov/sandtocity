"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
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

/**
 * The burger at the end of a header bar. It rolls out one row from under the bar: on phones the
 * sections the bar has no room for (`links`, hidden from `sm` up where the bar shows them itself),
 * then theme and language. The sections scroll sideways if a language is too long for the screen.
 * The row hangs from the bottom edge of the nearest positioned ancestor: the bar.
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
        <div className="pointer-events-none absolute end-0 top-full z-40 mt-px w-full overflow-hidden sm:w-auto">
          <div
            id="site-menu"
            className="menu-row pointer-events-auto flex h-11 items-center gap-4 border-b border-white/12 bg-ink ps-[max(1rem,env(safe-area-inset-left))] pe-[max(0.5rem,env(safe-area-inset-right))] text-white sm:border-s sm:ps-2 sm:pe-3"
          >
            {links.length > 0 && (
              <nav className="flex h-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden min-w-0 flex-1 items-center gap-4 overflow-x-auto sm:hidden">
                {links.map((l) => (
                  <Link
                    key={l.href}
                    href={href(l.href)}
                    aria-current={l.current ? "page" : undefined}
                    onClick={() => setOpen(false)}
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
                className="relative flex h-9 cursor-pointer items-center gap-1.5 px-2 caps text-white/70 transition focus-within:bg-white/[0.07] hover:bg-white/[0.07] hover:text-white"
              >
                <GlobeIcon size={HEADER_ICON} />
                <span aria-hidden>{locale}</span>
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
        </div>
      )}
    </div>
  );
}
