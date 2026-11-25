import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import Script from "next/script";
import {
  Amiri,
  Cormorant_Garamond,
  IBM_Plex_Sans_Arabic,
  Instrument_Serif,
  Inter_Tight,
  Noto_Nastaliq_Urdu,
  Noto_Sans_Devanagari,
} from "next/font/google";
import "../globals.css";
import { LanguageProvider } from "@/components/language";
import { THEME_SCRIPT } from "@/components/theme";
import { ENTERED_SCRIPT } from "@/lib/welcome";
import { dirFor, isLocale, LOCALES } from "@/lib/locale";
import { MESSAGES } from "@/lib/messages";
import { SEARCH } from "@/lib/search-copy";
import { KEYWORDS, pageMeta, SITE_OG } from "@/lib/seo";
import { SATELLITE_TILES, SITE } from "@/lib/site";

// Brand book v1: titles and interface in Inter Tight (Latin + Cyrillic), the line under a title in Instrument Serif Italic.
const body = Inter_Tight({
  // Picks what is preloaded, nothing else: the Cyrillic file is in the CSS all the same and comes when a page needs it.
  subsets: ["latin"],
  variable: "--font-body",
  weight: ["400", "500", "600"],
});

const serif = Instrument_Serif({
  subsets: ["latin"],
  variable: "--font-serif",
  weight: "400",
  style: ["normal", "italic"],
  // No generated fallback (metric-matched Times): it would catch Cyrillic before Cormorant Garamond gets
  // to it. Turbopack ignores adjustFontFallback: false, so the list is emptied as well.
  adjustFontFallback: false,
  fallback: [],
});

// Russian titles and subtitles: Instrument Serif has no Cyrillic. Loaded only on Russian pages.
const serifCyr = Cormorant_Garamond({
  subsets: ["cyrillic"],
  variable: "--font-serif-cyr",
  weight: ["500"],
  style: ["normal", "italic"],
  preload: false,
});

const arabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  variable: "--font-ar",
  weight: ["400", "500", "600", "700"],
  // Not preloaded: four files, 140 KB ahead of the cover picture on every page in every language.
  preload: false,
});

// The Arabic greeting on the welcome page: a book Naskh beside the serif titles. Fetched only where it is used.
const naskh = Amiri({
  subsets: ["arabic"],
  variable: "--font-naskh",
  weight: ["400"],
  preload: false,
});

/** Cloudflare Web Analytics site token, public. Empty: no analytics script. */
const BEACON_TOKEN = process.env.NEXT_PUBLIC_CF_BEACON_TOKEN ?? "";

// Loaded only on pages in that language (not preloaded everywhere).
const devanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  variable: "--font-deva",
  weight: ["400", "500", "600"],
  preload: false,
  // The generated metric-matched fallback would also catch Latin (the logo) and draw it oversized.
  adjustFontFallback: false,
});

const urdu = Noto_Nastaliq_Urdu({
  subsets: ["arabic"],
  variable: "--font-urdu",
  weight: ["400", "500", "600"],
  preload: false,
  adjustFontFallback: false,
});

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : "en";
  const seo = MESSAGES[locale].seo;
  const search = SEARCH[locale];
  return {
    metadataBase: new URL(SITE.url),
    description: search.siteDescription,
    applicationName: "SANDTOCITY",
    keywords: KEYWORDS,
    authors: [{ name: "Yurii Aksenov", url: "/about" }, { name: "Arina Borovik", url: "/about" }],
    creator: "Yurii Aksenov",
    category: "maps",
    // Large previews in Google Search / Discover: the frames are the point of the site.
    robots: { index: true, follow: true, googleBot: { "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
    ...pageMeta({
      locale,
      title: search.siteTitle,
      description: search.siteDescription,
      path: "/",
      image: SITE_OG,
      imageAlt: seo.ogAlt,
      absoluteTitle: true,
    }),
    // Canonical is per page; inheriting "/" here would point every page at the home page.
    alternates: undefined,
    // After the spread: pageMeta's `{ absolute }` title would drop the template for every page.
    title: { default: search.siteTitle, template: `%s · ${SITE.name}` },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Draw under the notch / home indicator; header and panel pad themselves with env(safe-area-inset-*).
  viewportFit: "cover",
  // The site is paper unless the visitor picks dark; the server does not know that choice.
  themeColor: "#ffffff",
};

/**
 * The language comes from the URL: /ru/*, /ar/*, or English at the root. Unprefixed URLs are
 * rewritten to /en, /ru or /ar by the language cookie or the browser's language (next.config.ts), so this layout never
 * reads cookies and every language prerenders.
 */
/** Hosts the map pulls from on the first screen: open their connections while the page loads. */
const PRECONNECT = [process.env.NEXT_PUBLIC_MEDIA_URL, SATELLITE_TILES]
  .map((u) => {
    try {
      return u ? new URL(u.replace(/\{[^}]+\}/g, "0")).origin : null;
    } catch {
      return null;
    }
  })
  .filter((o): o is string => Boolean(o));

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale = lang;
  return (
    <html
      lang={locale}
      dir={dirFor(locale)}
      // The head script sets data-theme before React hydrates.
      suppressHydrationWarning
      className={`h-full antialiased ${body.variable} ${serif.variable} ${serifCyr.variable} ${arabic.variable} ${naskh.variable} ${devanagari.variable} ${urdu.variable}`}
    >
      <head>
        {/* Inline and blocking, before the first paint: the stored or system theme, so the page never flashes the other one.
            next/script beforeInteractive is not enough here: Next 16 queues it until its runtime loads. */}
        <script id="theme" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        {/* Its own tag: in development THEME_SCRIPT arrives as a client reference, and one broken script must not take this one down. */}
        <script id="entered" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: ENTERED_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        {/* React hoists these into <head>. */}
        {PRECONNECT.map((origin) => (
          <link key={origin} rel="preconnect" href={origin} crossOrigin="anonymous" />
        ))}
        <LanguageProvider initial={locale}>{children}</LanguageProvider>
        {BEACON_TOKEN && (
          // Cloudflare Web Analytics: no cookies, no personal data; pages, countries, devices.
          <Script
            src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={JSON.stringify({ token: BEACON_TOKEN })}
            strategy="afterInteractive"
          />
        )}
      </body>
    </html>
  );
}
