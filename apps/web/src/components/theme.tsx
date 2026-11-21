"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { Locale } from "@/lib/locale";
import { MoonIcon, SunIcon } from "./icons";
import { useI18n } from "./language";

export type Theme = "light" | "dark";

/** Where the choice is kept; without one the system theme decides (see THEME_SCRIPT). */
const KEY = "stc.theme";

/**
 * Runs in <head> before the first paint, so a light-theme visitor never sees the dark page flash.
 * A stored choice wins; otherwise the system preference.
 */
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${KEY}");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";document.documentElement.dataset.theme=t}catch(e){}`;

/** The button names the theme it switches to. Texts other than en and ru were written without a native speaker. */
const LABELS: Record<Locale, Record<Theme, string>> = {
  en: { light: "Light theme", dark: "Dark theme" },
  ru: { light: "Светлая тема", dark: "Тёмная тема" },
  ar: { light: "المظهر الفاتح", dark: "المظهر الداكن" },
  es: { light: "Tema claro", dark: "Tema oscuro" },
  fr: { light: "Thème clair", dark: "Thème sombre" },
  hi: { light: "लाइट थीम", dark: "डार्क थीम" },
  ur: { light: "لائٹ تھیم", dark: "ڈارک تھیم" },
  zh: { light: "浅色模式", dark: "深色模式" },
};

/**
 * Pages that React draws on the client (the "not found" page in development) never run the head
 * script, and that render rewrites <html> attributes: apply the same choice again once mounted.
 */
function ensureTheme() {
  if (document.documentElement.dataset.theme) return;
  try {
    const stored = localStorage.getItem(KEY);
    document.documentElement.dataset.theme =
      stored === "light" || stored === "dark" ? stored : matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  } catch {
    // Storage blocked: the CSS follows the system theme on its own.
  }
  listeners.forEach((fn) => fn());
}

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const read = (): Theme => (document.documentElement.dataset.theme === "light" ? "light" : "dark");

function setTheme(next: Theme) {
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // Private mode: the theme lasts for this page view.
  }
  listeners.forEach((fn) => fn());
}

/** Sun in the dark theme, moon in the light one: a tap switches. Same round button as search and info. */
export function ThemeSwitch() {
  const { locale } = useI18n();
  // The server renders the dark default; the client reads what the head script set.
  const theme = useSyncExternalStore(subscribe, read, () => "dark" as Theme);
  useEffect(ensureTheme, []);
  const next: Theme = theme === "light" ? "dark" : "light";
  const label = LABELS[locale][next];
  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={label}
      title={label}
      className="grid size-9 shrink-0 place-items-center rounded-full border border-white/15 bg-ink/60 text-white/85 backdrop-blur-md transition hover:border-white/30 hover:text-white"
    >
      {next === "light" ? <SunIcon size={16} /> : <MoonIcon size={16} />}
    </button>
  );
}
