"use client";

import { useEffect, useSyncExternalStore } from "react";
import { HEADER_ICON, HEADER_ROUND } from "@/lib/chrome";
import type { Locale } from "@/lib/locale";
import { MoonIcon, SunIcon } from "./icons";
import { useI18n } from "./language";

export type Theme = "light" | "dark";

/** Where the choice is kept; without one the site is paper (light), whatever the system theme. */
const KEY = "stc.theme";

/**
 * Runs in <head> before the first paint, so a visitor who chose dark never sees the paper page flash.
 * A stored choice wins; otherwise light (paper).
 */
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${KEY}");if(t!=="dark")t="light";document.documentElement.dataset.theme=t}catch(e){}`;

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
    document.documentElement.dataset.theme = stored === "dark" ? "dark" : "light";
  } catch {
    // Storage blocked: the page stays on the paper :root default.
  }
  listeners.forEach((fn) => fn());
}

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const read = (): Theme => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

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
  // The server renders the paper default; the client reads what the head script set.
  const theme = useSyncExternalStore(subscribe, read, () => "light" as Theme);
  useEffect(ensureTheme, []);
  const next: Theme = theme === "light" ? "dark" : "light";
  const label = LABELS[locale][next];
  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={label}
      title={label}
      className={HEADER_ROUND}
    >
      {next === "light" ? <SunIcon size={HEADER_ICON} /> : <MoonIcon size={HEADER_ICON} />}
    </button>
  );
}
