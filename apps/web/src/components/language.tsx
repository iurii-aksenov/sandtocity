"use client";

import { usePathname, useRouter } from "next/navigation";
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
  const router = useRouter();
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
    // language by cookie → same URL, the server re-renders with the new cookie.
    const target = localePath(next, stripLocale(pathname));
    if (target === pathname) router.refresh();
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

/** Short label on the closed menu. */
const LABELS: Record<Locale, string> = {
  en: "EN",
  ar: "ع",
  hi: "हि",
  ur: "اردو",
  ru: "RU",
  zh: "中文",
  es: "ES",
  fr: "FR",
};
/** Names in their own language, in the open menu. */
const NAMES: Record<Locale, string> = {
  en: "English",
  ar: "العربية",
  hi: "हिन्दी",
  ur: "اردو",
  ru: "Русский",
  zh: "中文",
  es: "Español",
  fr: "Français",
};

/** Eight buttons do not fit next to the logo on any screen, so a native menu with the current language. */
export function LanguageSwitch() {
  const { locale, setLocale } = useI18n();
  return (
    <label className="relative flex h-10 shrink-0 items-center gap-1 rounded-full border border-white/15 bg-ink/65 px-3 text-xs font-medium text-sand backdrop-blur-md focus-within:border-sand/60 hover:border-white/30 sm:h-9">
      <span aria-hidden>{LABELS[locale]}</span>
      <span className="text-[9px] text-white/55" aria-hidden>
        ▾
      </span>
      <select
        value={locale}
        onChange={(event) => setLocale(event.target.value as Locale)}
        aria-label="Language"
        className="absolute inset-0 cursor-pointer appearance-none rounded-full opacity-0"
      >
        {(Object.keys(LABELS) as Locale[]).map((id) => (
          <option key={id} value={id} lang={id}>
            {NAMES[id]}
          </option>
        ))}
      </select>
    </label>
  );
}
