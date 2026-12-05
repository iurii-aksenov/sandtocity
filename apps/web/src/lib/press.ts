import type { Locale } from "./locale";

/**
 * "Media" on the About page: what the press and channels wrote about SANDTOCITY. Press first, then
 * Telegram and Instagram. Each item links to the original and quotes its own headline (or the first
 * line of a post) in its own language; we do not translate other people's words. Covers are our own
 * frames of the place the article opens with, never the outlet's pictures or logos.
 */

/** The languages the coverage is written in. */
export type PressLanguage = "en" | "ru" | "fa";

export type PressItem = {
  outlet: string;
  url: string;
  /** Publication date, ISO, as the outlet shows it. */
  date: string;
  headline: string;
  lang: PressLanguage;
};

/**
 * An article in the press: a card with a then-and-now cover of `area` and one short line from the
 * article itself, quoted exactly and in its own language (journalist's words, not the makers').
 */
export type PressArticle = PressItem & { area: string; quote: string };

/** A post in a channel: shown as a row. */
export type PressPost = PressItem & { platform: "Telegram" | "Instagram" };

export const PRESS_ARTICLES: readonly PressArticle[] = [
  {
    outlet: "Gulf News",
    url: "https://gulfnews.com/uae/how-the-uae-has-changed-over-decades-through-satellite-images-1.500768781",
    date: "2026-12-02",
    headline: "Rewind to 1986: How a Dubai project maps the UAE's past through satellite imagery and archival photos",
    lang: "en",
    area: "marina_palm",
    quote: "connecting large-scale development with everyday life",
  },
  {
    outlet: "Devo Dubai",
    url: "https://devodubai.com/article/2026-12-02/sand-to-city-uae-atlas-exploration",
    date: "2026-12-02",
    headline: "Explore the UAE's changing landscapes with a Dubai-made atlas",
    lang: "en",
    area: "downtown",
    quote: "lets users compare satellite images of the UAE across decades",
  },
  {
    outlet: "Iranian UAE",
    url: "https://iranianuae.ae/a/2mqjo/",
    date: "2026-12-02",
    headline: "سفر به ۴۰ سال پیش امارات؛ با یک نقشه تعاملی، تغییرات محله‌تان را از سال ۱۹۸۶ تا امروز تماشا کنید",
    lang: "fa",
    area: "yas_island",
    quote: "امکان مشاهده تحولات شهری و طبیعی امارات طی چهار دهه گذشته",
  },
];

/** Newest first. */
export const PRESS_POSTS: readonly PressPost[] = [
  { platform: "Telegram", outlet: "Дубай Петрович", url: "https://t.me/dubai_petrovich/16442", date: "2026-12-05", headline: "Как выглядел Дубай 40 лет назад?", lang: "ru" },
  { platform: "Telegram", outlet: "Новости Дубая | Dubai Highlights", url: "https://t.me/dubaihighlights/6598", date: "2026-12-03", headline: "Что было на месте вашего дома в 1986 году?", lang: "ru" },
  { platform: "Instagram", outlet: "Dubai Highlights", url: "https://www.instagram.com/p/DgfG-HiggDg/", date: "2026-12-03", headline: "А что, если посмотреть на Дубай до того, как он стал Дубаем?", lang: "ru" },
  { platform: "Telegram", outlet: "Место под солнцем", url: "https://t.me/sasha_yartseva/785", date: "2026-12-02", headline: "ОАЭ — 55 лет!", lang: "ru" },
  { platform: "Telegram", outlet: "Дубай здорового человека", url: "https://t.me/dubai_zdorovo/7143", date: "2026-12-02", headline: "Что было на месте вашего дома в 1986 году? Скорее всего, песок", lang: "ru" },
  { platform: "Telegram", outlet: "СысоевFM в Дубае", url: "https://t.me/sysoevfmdubai/8000", date: "2026-12-01", headline: "Отличный проект к Национальному дню ОАЭ", lang: "ru" },
];

export type PressCopy = {
  kicker: string;
  title: string;
  sub: string;
  press: string;
  posts: string;
  /** "In Russian": shown when an item's language is not the page's. */
  language: Record<PressLanguage, string>;
  /** Screen readers: the link opens the original on another site. */
  original: string;
  /** 2 December, marked on the week of posts. */
  nationalDay: string;
  /** The line under the About title: "Written about in", then the outlets, then "6 channels". */
  featuredIn: string;
  channels: (n: number) => string;
};

const COPY: Record<Locale, PressCopy> = {
  en: {
    kicker: "Media",
    title: "Written about us",
    sub: "the press and channels on SANDTOCITY",
    press: "Press",
    posts: "Telegram and Instagram",
    language: { en: "In English", ru: "In Russian", fa: "In Persian" },
    original: "opens the original",
    nationalDay: "UAE National Day",
    featuredIn: "Written about in",
    channels: (n: number) => `${n} channels`,
  },
  ru: {
    kicker: "Медиа",
    title: "О нас пишут",
    sub: "пресса и каналы о SANDTOCITY",
    press: "Пресса",
    posts: "Telegram и Instagram",
    language: { en: "На английском", ru: "На русском", fa: "На фарси" },
    original: "откроется оригинал",
    nationalDay: "Национальный день ОАЭ",
    featuredIn: "О нас писали",
    channels: (n: number) => `${n} каналов`,
  },
  ar: {
    kicker: "الإعلام",
    title: "كُتب عنّا",
    sub: "الصحافة والقنوات عن SANDTOCITY",
    press: "الصحافة",
    posts: "تيليغرام وإنستغرام",
    language: { en: "بالإنجليزية", ru: "بالروسية", fa: "بالفارسية" },
    original: "يفتح المقال الأصلي",
    nationalDay: "عيد الاتحاد",
    featuredIn: "كتبت عنّا",
    channels: (n: number) => `${n} قنوات`,
  },
  es: {
    kicker: "Medios",
    title: "Hablan de nosotros",
    sub: "la prensa y los canales sobre SANDTOCITY",
    press: "Prensa",
    posts: "Telegram e Instagram",
    language: { en: "En inglés", ru: "En ruso", fa: "En persa" },
    original: "abre el original",
    nationalDay: "Día Nacional de los EAU",
    featuredIn: "Hablaron de nosotros",
    channels: (n: number) => `${n} canales`,
  },
  fr: {
    kicker: "Médias",
    title: "Ils parlent de nous",
    sub: "la presse et les chaînes sur SANDTOCITY",
    press: "Presse",
    posts: "Telegram et Instagram",
    language: { en: "En anglais", ru: "En russe", fa: "En persan" },
    original: "ouvre l'original",
    nationalDay: "Fête nationale des EAU",
    featuredIn: "Ils en ont parlé",
    channels: (n: number) => `${n} chaînes`,
  },
  hi: {
    kicker: "मीडिया",
    title: "हमारे बारे में लिखा गया",
    sub: "SANDTOCITY पर प्रेस और चैनल",
    press: "प्रेस",
    posts: "टेलीग्राम और इंस्टाग्राम",
    language: { en: "अंग्रेज़ी में", ru: "रूसी में", fa: "फ़ारसी में" },
    original: "मूल लेख खुलेगा",
    nationalDay: "यूएई राष्ट्रीय दिवस",
    featuredIn: "हमारे बारे में लिखा",
    channels: (n: number) => `${n} चैनल`,
  },
  ur: {
    kicker: "میڈیا",
    title: "ہمارے بارے میں لکھا گیا",
    sub: "SANDTOCITY پر پریس اور چینلز",
    press: "پریس",
    posts: "ٹیلی گرام اور انسٹاگرام",
    language: { en: "انگریزی میں", ru: "روسی میں", fa: "فارسی میں" },
    original: "اصل مضمون کھلے گا",
    nationalDay: "یو اے ای قومی دن",
    featuredIn: "ہمارے بارے میں لکھا",
    channels: (n: number) => `${n} چینلز`,
  },
  zh: {
    kicker: "媒体",
    title: "媒体报道",
    sub: "报刊与频道谈 SANDTOCITY",
    press: "报刊",
    posts: "Telegram 与 Instagram",
    language: { en: "英文", ru: "俄文", fa: "波斯文" },
    original: "打开原文",
    nationalDay: "阿联酋国庆日",
    featuredIn: "报道过我们的有",
    channels: (n: number) => `${n} 个频道`,
  },
};

export function pressCopy(locale: Locale): PressCopy {
  return COPY[locale];
}

/** "2 Dec" in the page's language, for the days of the week of posts. */
export function pressDay(locale: Locale, iso: string): string {
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
}

/** UAE National Day: the posts cluster around it. */
export const NATIONAL_DAY = "2026-12-02";

/** "2 Dec 2026" in the page's language, made on the server so the browser renders the same text. */
export function pressDate(locale: Locale, iso: string): string {
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
}

/** schema.org: the coverage as works about the website (merged into the site's node by its @id). */
export function pressStructured(siteUrl: string) {
  const work = (item: PressItem, type: string) => ({
    "@type": type,
    headline: item.headline,
    url: item.url,
    datePublished: item.date,
    inLanguage: item.lang,
    publisher: { "@type": "Organization", name: item.outlet },
  });
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    url: siteUrl,
    subjectOf: [...PRESS_ARTICLES.map((a) => work(a, "NewsArticle")), ...PRESS_POSTS.map((p) => work(p, "SocialMediaPosting"))],
  };
}
