import type { NextConfig } from "next";
import { LOCALE_COOKIE } from "./src/lib/locale";

/** Any path that does not already start with a locale segment. */
const UNPREFIXED = "/:path((?!(?:en|ru|ar|es|fr)(?:/|$)).+)";

const nextConfig: NextConfig = {
  /* config options here */
  // Serve image files as stored. The optimizer recompresses JPEGs and leaves black blocks.
  images: { unoptimized: true },
  cacheComponents: true,
  partialPrefetching: true,
  // Put <head> tags in the first bytes for every client. Telegram, Snapchat, Viber and AI crawlers
  // are not in the default bot list and would miss streamed metadata, so the link preview breaks.
  htmlLimitedBots: /.*/,
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  // Pages live under app/[lang]. English has no prefix: /en/* would be a duplicate of /*.
  async redirects() {
    return [
      { source: "/en", destination: "/", permanent: true },
      { source: "/en/:path*", destination: "/:path*", permanent: true },
    ];
  },
  // Unprefixed URLs keep the old behaviour: the language cookie picks ru/ar/es/fr, English otherwise.
  // afterFiles runs after public files, API and metadata routes, so only pages are rewritten.
  async rewrites() {
    const byCookie = (locale: "ru" | "ar" | "es" | "fr") => [
      { source: "/", has: [{ type: "cookie" as const, key: LOCALE_COOKIE, value: locale }], destination: `/${locale}` },
      { source: UNPREFIXED, has: [{ type: "cookie" as const, key: LOCALE_COOKIE, value: locale }], destination: `/${locale}/:path` },
    ];
    return {
      beforeFiles: [],
      afterFiles: [
        ...byCookie("ru"),
        ...byCookie("ar"),
        ...byCookie("es"),
        ...byCookie("fr"),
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
