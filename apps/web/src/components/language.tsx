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

const LABELS: Record<Locale, string> = { en: "EN", es: "ES", fr: "FR", ru: "RU", ar: "ع" };
/** Names in their own language, for the phone menu. */
const NAMES: Record<Locale, string> = { en: "English", es: "Español", fr: "Français", ru: "Русский", ar: "العربية" };

export function LanguageSwitch() {
  const { locale, setLocale } = useI18n();
  return (
    <>
      {/* Phones: five buttons would push the logo out, so a native menu with the current language. */}
      <label className="relative flex h-10 shrink-0 items-center gap-1 rounded-full border border-white/15 bg-ink/65 px-3 text-xs font-medium text-sand backdrop-blur-md focus-within:border-sand/60 sm:hidden">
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
      <LanguageButtons locale={locale} setLocale={setLocale} />
    </>
  );
}

function LanguageButtons({ locale, setLocale }: { locale: Locale; setLocale: (locale: Locale) => void }) {
  return (
    <div className="hidden rounded-full border border-white/15 bg-ink/65 p-0.5 backdrop-blur-md sm:flex" role="group" aria-label="Language">
      {(Object.keys(LABELS) as Locale[]).map((id) => (
        <button
          key={id}
          type="button"
          onClick={() => setLocale(id)}
          aria-pressed={locale === id}
          className={`rounded-full px-2 py-1 text-[11px] font-medium transition ${
            locale === id ? "bg-white/15 text-sand" : "text-white/55 hover:text-white"
          }`}
        >
          {LABELS[id]}
        </button>
      ))}
    </div>
  );
}
