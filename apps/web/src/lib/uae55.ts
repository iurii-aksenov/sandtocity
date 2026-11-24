import { useSyncExternalStore } from "react";
import type { Locale } from "./locale";

/**
 * UAE 55: the Union was founded on 2 December 1971, so Eid Al Etihad 2026 is its 55th.
 * The badge shows until New Year in Dubai, then hides by itself; the module can
 * be deleted after that. The "Future" end of the timeline is not tied to the date.
 *
 * Texts other than en and ru were written without a native speaker (see docs/TODO.md).
 */
const UNTIL = Date.parse("2027-01-01T00:00:00+04:00");

/** Sent on `window` to open the film over the map. */
export const FILM_EVENT = "stc.film";

/** The film over the map of the whole country, year by year. */
export type FilmCopy = {
  /** Two lines while it plays: the serif one and the italic one under it. */
  title: string;
  sub: string;
  /** The same two at the last year. */
  endTitle: string;
  endSub: string;
  /** Before the first picture: why the counter starts in 1971. */
  since: string;
  /** Beside the year: how old the country is, 0 to 55. */
  age: string;
  year: string;
  explore: string;
  again: string;
};

export type Uae55Copy = {
  /** Next to the logo. */
  badge: string;
  /** The badge tooltip: 55 years, and a city grown from sand. */
  line: string;
  /** The badge as a button: opens the film (components/uae55-film.tsx). */
  show: string;
  film: FilmCopy;
  /** The dashed end of the timeline after the newest winter. */
  future: string;
  futureHint: string;
};

const COPY: Record<Locale, Uae55Copy> = {
  en: {
    badge: "UAE 55",
    line: "1971–2026: 55 years, and a city rose from the sand",
    show: "Watch",
    film: {
      title: "Look how fast",
      sub: "in one human lifetime a country rose and its landscape changed",
      endTitle: "The same land",
      endSub: "one human lifetime later",
      since: "2 December 1971: the Union is founded. Pictures from space here begin in 1986.",
      age: "Age of the country",
      year: "Year",
      explore: "Explore the map",
      again: "Watch again",
    },
    future: "Future",
    futureHint: "What comes next, we build together",
  },
  ru: {
    badge: "ОАЭ 55",
    line: "1971–2026: 55 лет — и город вырос из песка",
    show: "Смотреть",
    film: {
      title: "Смотрите, как быстро",
      sub: "за одну человеческую жизнь выросла страна и сменился ландшафт",
      endTitle: "Та же земля",
      endSub: "спустя одну человеческую жизнь",
      since: "2 декабря 1971 года создан Союз. Снимки из космоса здесь начинаются с 1986-го.",
      age: "Возраст страны",
      year: "Год",
      explore: "Открыть карту",
      again: "Ещё раз",
    },
    future: "Будущее",
    futureHint: "Дальше — строим вместе",
  },
  ar: {
    badge: "الإمارات 55",
    line: "1971–2026: 55 عامًا، ومدينة نهضت من الرمال",
    show: "شاهد",
    film: {
      title: "انظر كم كان ذلك سريعًا",
      sub: "في عمر إنسان واحد نهضت دولة وتغيّر وجه الأرض",
      endTitle: "الأرض نفسها",
      endSub: "بعد عمر إنسان واحد",
      since: "2 ديسمبر 1971: قيام الاتحاد. صور الفضاء هنا تبدأ من عام 1986.",
      age: "عمر الدولة",
      year: "السنة",
      explore: "استكشف الخريطة",
      again: "شاهد مرة أخرى",
    },
    future: "المستقبل",
    futureHint: "ما سيأتي، نبنيه معًا",
  },
  es: {
    badge: "EAU 55",
    line: "1971–2026: 55 años, y una ciudad surgió de la arena",
    show: "Ver",
    film: {
      title: "Mira qué rápido",
      sub: "en una sola vida humana creció un país y cambió su paisaje",
      endTitle: "La misma tierra",
      endSub: "una vida humana después",
      since: "2 de diciembre de 1971: nace la Unión. Aquí las imágenes desde el espacio empiezan en 1986.",
      age: "Edad del país",
      year: "Año",
      explore: "Explorar el mapa",
      again: "Ver otra vez",
    },
    future: "Futuro",
    futureHint: "Lo que viene, lo construimos juntos",
  },
  fr: {
    badge: "ÉAU 55",
    line: "1971–2026 : 55 ans, et une ville est sortie du sable",
    show: "Voir",
    film: {
      title: "Voyez comme c’est allé vite",
      sub: "en une seule vie humaine, un pays a grandi et son paysage a changé",
      endTitle: "La même terre",
      endSub: "une vie humaine plus tard",
      since: "2 décembre 1971 : naissance de l’Union. Ici, les images de l’espace commencent en 1986.",
      age: "Âge du pays",
      year: "Année",
      explore: "Explorer la carte",
      again: "Revoir",
    },
    future: "Avenir",
    futureHint: "La suite, nous la construisons ensemble",
  },
  hi: {
    badge: "यूएई 55",
    line: "1971–2026: 55 साल, और रेत से उभरा एक शहर",
    show: "देखें",
    film: {
      title: "देखिए, कितनी तेज़ी से",
      sub: "एक ही मानव जीवन में एक देश खड़ा हुआ और धरती का रूप बदल गया",
      endTitle: "वही धरती",
      endSub: "एक मानव जीवन बाद",
      since: "2 दिसंबर 1971: संघ की स्थापना। यहाँ अंतरिक्ष से ली गई तस्वीरें 1986 से शुरू होती हैं।",
      age: "देश की आयु",
      year: "साल",
      explore: "नक्शा देखें",
      again: "फिर से देखें",
    },
    future: "भविष्य",
    futureHint: "आगे का सफ़र, हम मिलकर बनाएँगे",
  },
  ur: {
    badge: "یو اے ای 55",
    line: "1971–2026: 55 برس، اور ریت سے ابھرا ایک شہر",
    show: "دیکھیں",
    film: {
      title: "دیکھیے، کتنی تیزی سے",
      sub: "ایک ہی انسانی زندگی میں ایک ملک ابھرا اور زمین کا منظر بدل گیا",
      endTitle: "وہی زمین",
      endSub: "ایک انسانی زندگی کے بعد",
      since: "2 دسمبر 1971: اتحاد کا قیام۔ یہاں خلا سے لی گئی تصویریں 1986 سے شروع ہوتی ہیں۔",
      age: "ملک کی عمر",
      year: "سال",
      explore: "نقشہ دیکھیں",
      again: "دوبارہ دیکھیں",
    },
    future: "مستقبل",
    futureHint: "آگے کا سفر، ہم مل کر بنائیں گے",
  },
  zh: {
    badge: "阿联酋 55",
    line: "1971–2026：55 年，一座城市从沙中崛起",
    show: "观看",
    film: {
      title: "看，变化多快",
      sub: "一个人的一生之间，一个国家崛起，大地换了模样",
      endTitle: "同一片土地",
      endSub: "一个人的一生之后",
      since: "1971年12月2日：联邦成立。这里的太空影像始于1986年。",
      age: "建国年数",
      year: "年份",
      explore: "探索地图",
      again: "再看一遍",
    },
    future: "未来",
    futureHint: "接下来，我们一起建设",
  },
};

export function uae55Copy(locale: Locale): Uae55Copy {
  return COPY[locale];
}

// Nothing to listen to: the date is read once per render.
const subscribe = () => () => {};

/** Badge: during the jubilee. Off on the server, so a page prerendered before New Year never keeps it. */
export function useUae55(): boolean {
  return useSyncExternalStore(subscribe, () => Date.now() < UNTIL, () => false);
}

