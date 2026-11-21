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

export type Uae55Copy = {
  /** Next to the logo. */
  badge: string;
  /** The badge tooltip: 55 years, and a city grown from sand. */
  line: string;
  /** The badge as a button: plays every winter from the first one, sand to city. */
  show: string;
  /** The dashed end of the timeline after the newest winter. */
  future: string;
  futureHint: string;
};

const COPY: Record<Locale, Uae55Copy> = {
  en: {
    badge: "UAE 55",
    line: "1971–2026: 55 years, and a city rose from the sand",
    show: "Watch",
    future: "Future",
    futureHint: "What comes next, we build together",
  },
  ru: {
    badge: "ОАЭ 55",
    line: "1971–2026: 55 лет — и город вырос из песка",
    show: "Смотреть",
    future: "Будущее",
    futureHint: "Дальше — строим вместе",
  },
  ar: {
    badge: "الإمارات 55",
    line: "1971–2026: 55 عامًا، ومدينة نهضت من الرمال",
    show: "شاهد",
    future: "المستقبل",
    futureHint: "ما سيأتي، نبنيه معًا",
  },
  es: {
    badge: "EAU 55",
    line: "1971–2026: 55 años, y una ciudad surgió de la arena",
    show: "Ver",
    future: "Futuro",
    futureHint: "Lo que viene, lo construimos juntos",
  },
  fr: {
    badge: "ÉAU 55",
    line: "1971–2026 : 55 ans, et une ville est sortie du sable",
    show: "Voir",
    future: "Avenir",
    futureHint: "La suite, nous la construisons ensemble",
  },
  hi: {
    badge: "यूएई 55",
    line: "1971–2026: 55 साल, और रेत से उभरा एक शहर",
    show: "देखें",
    future: "भविष्य",
    futureHint: "आगे का सफ़र, हम मिलकर बनाएँगे",
  },
  ur: {
    badge: "یو اے ای 55",
    line: "1971–2026: 55 برس، اور ریت سے ابھرا ایک شہر",
    show: "دیکھیں",
    future: "مستقبل",
    futureHint: "آگے کا سفر، ہم مل کر بنائیں گے",
  },
  zh: {
    badge: "阿联酋 55",
    line: "1971–2026：55 年，一座城市从沙中崛起",
    show: "观看",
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

