export const LOCALES = ["en", "ru", "ar", "es", "fr", "hi", "ur", "zh"] as const;
export type Locale = (typeof LOCALES)[number];

export const LOCALE_COOKIE = "sandtocity-lang";

export function isLocale(value: string | undefined | null): value is Locale {
  return (LOCALES as readonly string[]).includes(value ?? "");
}

export function dirFor(locale: Locale): "ltr" | "rtl" {
  return locale === "ar" || locale === "ur" ? "rtl" : "ltr";
}

/** Open Graph wants language_TERRITORY. */
export const OG_LOCALE: Record<Locale, string> = {
  en: "en_US",
  ru: "ru_RU",
  ar: "ar_AE",
  es: "es_ES",
  fr: "fr_FR",
  hi: "hi_IN",
  ur: "ur_PK",
  zh: "zh_CN",
};

/**
 * Public URL of a page in one language. English is the unprefixed URL, every other language
 * lives under its own prefix (/ru, /ar, /es, /fr, /hi, /ur, /zh) so crawlers (no cookie) can reach them. On unprefixed URLs the
 * language cookie, then the browser's language, still picks the language (rewrites in next.config.ts).
 */
export function localePath(locale: Locale, path: string): string {
  if (locale === "en") return path;
  if (path === "/") return `/${locale}`;
  if (path.startsWith("/?")) return `/${locale}${path.slice(1)}`;
  return `/${locale}${path}`;
}

/** "/ru/places" → "/places", "/ar" → "/". */
export function stripLocale(pathname: string): string {
  const match = /^\/(en|ru|ar|es|fr|hi|ur|zh)(?=\/|$)/.exec(pathname);
  if (!match) return pathname;
  return pathname.slice(match[0].length) || "/";
}

/** hreflang map for `alternates.languages` and the sitemap. */
export function languageAlternates(path: string): Record<Locale | "x-default", string> {
  const languages = Object.fromEntries(LOCALES.map((locale) => [locale, localePath(locale, path)]));
  return { ...languages, "x-default": path } as Record<Locale | "x-default", string>;
}

/** Route param → Locale. The root layout already 404s anything else. */
export function toLocale(value: string): Locale {
  return isLocale(value) ? value : "en";
}
