import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import type { NextConfig } from "next";
import { LOCALE_COOKIE, LOCALES, type Locale } from "./src/lib/locale";

/** Any path that does not already start with a locale segment. */
const UNPREFIXED = "/:path((?!(?:en|ru|ar|es|fr|hi|ur|zh)(?:/|$)).+)";

/**
 * Accept-Language whose first language of ours is `locale`: "uk,ru;q=0.9,en;q=0.8" is Russian, "de,en;q=0.9" English.
 * Browsers list languages in order of preference, so the q-values need no reading.
 */
const prefers = (locale: Locale) => `(?:(?!(?:${LOCALES.join("|")})(?:[-,;]|$))[^,]*,\\s*)*${locale}(?:[-,;].*)?`;
/** Crawlers keep English on the unprefixed URLs: YandexBot and Baiduspider ask for their own language everywhere. */
const CRAWLER = ".*(?:[Bb]ot|[Ss]pider|[Cc]rawl|facebookexternalhit|WhatsApp|Lighthouse).*";

// Version of the site link-preview card (public/og/site.jpg in R2). Its URL never changes otherwise,
// so messengers keep showing the old picture after it is redrawn. The hash of the uploaded file is
// written to og-site.version by `scripts/media.sh r2`, so a CI build, which has no media, knows it too.
const ogSiteVersion = existsSync("og-site.version") ? readFileSync("og-site.version", "utf8").trim() : "";
// The look of every other card (place pairs, "My year", photos) comes from the script that draws them:
// a new look gets new URLs, so messengers drop the cached old pictures.
const ogStyleVersion = createHash("md5").update(readFileSync("scripts/og-images.mjs")).digest("hex").slice(0, 8);

const nextConfig: NextConfig = {
  /* config options here */
  // Serve image files as stored. The optimizer recompresses JPEGs and leaves black blocks.
  images: { unoptimized: true },
  // Year of the build for the copyright line in prerendered HTML; the browser updates it after load.
  env: { NEXT_PUBLIC_BUILD_YEAR: String(new Date().getFullYear()), NEXT_PUBLIC_OG_SITE_V: ogSiteVersion, NEXT_PUBLIC_OG_V: ogStyleVersion },
  cacheComponents: true,
  partialPrefetching: true,
  // Put <head> tags in the first bytes for every client. Telegram, Snapchat, Viber and AI crawlers
  // are not in the default bot list and would miss streamed metadata, so the link preview breaks.
  htmlLimitedBots: /.*/,
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  // Do not advertise the framework in every response.
  poweredByHeader: false,
  // Browser hardening for every page and API answer. No script-src policy: Next's inline
  // bootstrap scripts would need per-request nonces, which turns off the static page cache.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // HTTPS only for a year, so a café Wi-Fi cannot downgrade a visit to plain HTTP.
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // No other site may frame ours (clickjacking); no plugins; no <base> or form hijacking.
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
        ],
      },
    ];
  },
  // Pages live under app/[lang]. English has no prefix: /en/* would be a duplicate of /*.
  async redirects() {
    return [
      { source: "/en", destination: "/", permanent: true },
      { source: "/en/:path*", destination: "/:path*", permanent: true },
    ];
  },
  // Unprefixed URLs: the language the visitor picked (cookie), else the browser's, else English.
  // afterFiles runs after public files, API and metadata routes, so only pages are rewritten.
  async rewrites() {
    const byCookie = (locale: Exclude<Locale, "en">) => [
      { source: "/", has: [{ type: "cookie" as const, key: LOCALE_COOKIE, value: locale }], destination: `/${locale}` },
      { source: UNPREFIXED, has: [{ type: "cookie" as const, key: LOCALE_COOKIE, value: locale }], destination: `/${locale}/:path` },
    ];
    const byBrowser = (locale: Exclude<Locale, "en">) => {
      const has = [{ type: "header" as const, key: "accept-language", value: prefers(locale) }];
      const missing = [
        { type: "cookie" as const, key: LOCALE_COOKIE },
        { type: "header" as const, key: "user-agent", value: CRAWLER },
      ];
      return [
        { source: "/", has, missing, destination: `/${locale}` },
        { source: UNPREFIXED, has, missing, destination: `/${locale}/:path` },
      ];
    };
    const others = LOCALES.filter((locale) => locale !== "en");
    return {
      beforeFiles: [],
      afterFiles: [
        ...others.flatMap((locale) => byCookie(locale)),
        ...others.flatMap((locale) => byBrowser(locale)),
        { source: "/", destination: "/en" },
        { source: UNPREFIXED, destination: "/en/:path" },
      ],
      fallback: [],
    };
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
