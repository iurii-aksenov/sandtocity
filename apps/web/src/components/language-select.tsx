"use client";

import { HEADER_ICON } from "@/lib/chrome";
import type { Locale } from "@/lib/locale";
import { GlobeIcon } from "./icons";
import { LANGUAGE_NAMES, useI18n } from "./language";

/** Texts other than en and ru were written without a native speaker. */
const LABELS: Record<Locale, string> = {
  en: "Language",
  ru: "Язык",
  ar: "اللغة",
  es: "Idioma",
  fr: "Langue",
  hi: "भाषा",
  ur: "زبان",
  zh: "语言",
};

/** The language switch: a globe and the code of the current language, over the system's own list. */
export default function LanguageSelect({ className = "" }: { className?: string }) {
  const { locale, setLocale } = useI18n();
  return (
    <label
      title={LABELS[locale]}
      className={`relative flex h-9 cursor-pointer items-center gap-1.5 px-1 caps text-white/70 transition focus-within:bg-white/[0.07] hover:bg-white/[0.07] hover:text-white min-[360px]:px-2 ${className}`}
    >
      <GlobeIcon size={HEADER_ICON} />
      {/* The narrowest phones have no room for the code beside four sections. */}
      <span aria-hidden className="hidden min-[375px]:inline">
        {locale}
      </span>
      <select
        value={locale}
        onChange={(e) => setLocale(e.target.value as Locale)}
        aria-label={LABELS[locale]}
        className="absolute inset-0 w-full cursor-pointer appearance-none opacity-0"
      >
        {(Object.keys(LANGUAGE_NAMES) as Locale[]).map((id) => (
          <option key={id} value={id} lang={id}>
            {LANGUAGE_NAMES[id]}
          </option>
        ))}
      </select>
    </label>
  );
}
