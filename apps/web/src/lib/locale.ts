export const LOCALES = ["en", "ru", "ar"] as const;
export type Locale = (typeof LOCALES)[number];

export const LOCALE_COOKIE = "sandtocity-lang";

export function isLocale(value: string | undefined | null): value is Locale {
  return value === "en" || value === "ru" || value === "ar";
}

export function dirFor(locale: Locale): "ltr" | "rtl" {
  return locale === "ar" ? "rtl" : "ltr";
}
