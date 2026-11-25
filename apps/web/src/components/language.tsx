"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, useState, type ReactNode } from "react";
import { dirFor, LOCALE_COOKIE, localePath, stripLocale, type Locale } from "@/lib/locale";
import { MESSAGES, type Messages } from "@/lib/messages";

type LanguageValue = {
  locale: Locale;
  t: Messages;
  setLocale: (locale: Locale) => void;
  /** Same page in the current language: "/about" → "/ru/about". */
  href: (path: string) => string;
};

const LanguageContext = createContext<LanguageValue | null>(null);

function persist(locale: Locale) {
  document.documentElement.lang = locale;
  document.documentElement.dir = dirFor(locale);
  document.cookie = `${LOCALE_COOKIE}=${locale};path=/;max-age=31536000;samesite=lax`;
}

export function LanguageProvider({
  initial,
  children,
}: {
  initial: Locale;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [locale, setLocaleState] = useState<Locale>(initial);
  // The server decides the language (URL, then cookie); follow it after a navigation or refresh.
  const [served, setServed] = useState<Locale>(initial);
  if (served !== initial) {
    setServed(initial);
    setLocaleState(initial);
  }
  const setLocale = (next: Locale) => {
    if (next === locale) return;
    setLocaleState(next);
    persist(next);
    // Move to the URL of that language so it can be shared and indexed. The map keeps its
    // state in the query string, so carry it over. Unprefixed URL already showing another
    // language (cookie, browser) → same URL, loaded again with the new cookie: router.refresh()
    // would keep the old language's page, map and all, hidden beside the new one.
    const target = localePath(next, stripLocale(pathname));
    if (target === pathname) window.location.reload();
    // Hard navigation on purpose: the client router may hold pages rendered under the old cookie.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    else window.location.assign(`${target}${window.location.search}`);
  };
  const href = (path: string) => localePath(locale, path);
  return (
    <LanguageContext.Provider value={{ locale, t: MESSAGES[locale], setLocale, href }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useI18n(): LanguageValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useI18n outside LanguageProvider");
  return ctx;
}

/** Names in their own language, in the site menu. */
export const LANGUAGE_NAMES: Record<Locale, string> = {
  en: "English",
  ar: "العربية",
  hi: "हिन्दी",
  ur: "اردو",
  ru: "Русский",
  zh: "中文",
  es: "Español",
  fr: "Français",
};
