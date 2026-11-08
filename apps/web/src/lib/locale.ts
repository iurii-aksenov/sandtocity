export const LOCALES = ["en", "ru", "ar"] as const;
export type Locale = (typeof LOCALES)[number];

export const LOCALE_COOKIE = "sandtocity-lang";

export function isLocale(value: string | undefined | null): value is Locale {
  return value === "en" || value === "ru" || value === "ar";
}

export function dirFor(locale: Locale): "ltr" | "rtl" {
  return locale === "ar" ? "rtl" : "ltr";
}

/** Open Graph wants language_TERRITORY. */
export const OG_LOCALE: Record<Locale, string> = { en: "en_US", ru: "ru_RU", ar: "ar_AE" };

/**
 * Public URL of a page in one language. English is the unprefixed URL, Russian and Arabic
 * live under /ru and /ar so crawlers (no cookie) can reach them. On unprefixed URLs the
 * language cookie still picks the language (rewrites in next.config.ts).
 */
export function localePath(locale: Locale, path: string): string {
  if (locale === "en") return path;
  if (path === "/") return `/${locale}`;
  if (path.startsWith("/?")) return `/${locale}${path.slice(1)}`;
  return `/${locale}${path}`;
}

/** "/ru/places" → "/places", "/ar" → "/". */
export function stripLocale(pathname: string): string {
  const match = /^\/(en|ru|ar)(?=\/|$)/.exec(pathname);
  if (!match) return pathname;
  return pathname.slice(match[0].length) || "/";
}

/** hreflang map for `alternates.languages` and the sitemap. */
export function languageAlternates(path: string): Record<Locale | "x-default", string> {
  return {
    en: path,
    ru: localePath("ru", path),
    ar: localePath("ar", path),
    "x-default": path,
  };
}

/** Route param → Locale. The root layout already 404s anything else. */
export function toLocale(value: string): Locale {
  return isLocale(value) ? value : "en";
}
