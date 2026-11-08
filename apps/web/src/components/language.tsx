"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { dirFor, LOCALE_COOKIE, type Locale } from "@/lib/locale";
import { MESSAGES, type Messages } from "@/lib/messages";

type LanguageValue = {
  locale: Locale;
  t: Messages;
  setLocale: (locale: Locale) => void;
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
  const [locale, setLocaleState] = useState<Locale>(initial);
  const setLocale = (next: Locale) => {
    setLocaleState(next);
    persist(next);
  };
  return (
    <LanguageContext.Provider value={{ locale, t: MESSAGES[locale], setLocale }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useI18n(): LanguageValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useI18n outside LanguageProvider");
  return ctx;
}

const LABELS: Record<Locale, string> = { en: "EN", ru: "RU", ar: "ع" };

export function LanguageSwitch() {
  const { locale, setLocale } = useI18n();
  return (
    <div className="flex rounded-full border border-white/15 bg-ink/65 p-0.5 backdrop-blur-md" role="group" aria-label="Language">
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
