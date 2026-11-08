import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Bricolage_Grotesque, Figtree, IBM_Plex_Mono, IBM_Plex_Sans, IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/components/language";
import { dirFor, isLocale, LOCALE_COOKIE } from "@/lib/locale";
import { SITE } from "@/lib/site";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["500", "600", "700"],
});

const body = Figtree({
  subsets: ["latin"],
  variable: "--font-body",
  weight: ["400", "500", "600"],
});

const mono = IBM_Plex_Mono({
  subsets: ["latin", "cyrillic"],
  variable: "--font-mono",
  weight: ["400", "500"],
});

const cyr = IBM_Plex_Sans({
  subsets: ["latin", "cyrillic"],
  variable: "--font-cyr",
  weight: ["400", "500", "600"],
});

const arabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  variable: "--font-ar",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: SITE.title, template: `%s · ${SITE.name}` },
  description: SITE.description,
  openGraph: { title: SITE.title, description: SITE.description, url: "/", siteName: SITE.name },
  twitter: { card: "summary_large_image" },
};

/** Cookie decides the language, so the shell cannot be a static prerender. */
export const instant = false;

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Draw under the notch / home indicator; header and panel pad themselves with env(safe-area-inset-*).
  viewportFit: "cover",
  themeColor: "#0b1215",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const jar = await cookies();
  const raw = jar.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(raw) ? raw : "en";
  return (
    <html
      lang={locale}
      dir={dirFor(locale)}
      className={`h-full antialiased ${display.variable} ${body.variable} ${mono.variable} ${cyr.variable} ${arabic.variable}`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <LanguageProvider initial={locale}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
