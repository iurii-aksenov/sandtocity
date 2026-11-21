import { useSyncExternalStore } from "react";
import type { Locale } from "./locale";

/**
 * UAE 55: the Union was founded on 2 December 1971, so Eid Al Etihad 2026 is its 55th.
 * The badge and the line show until New Year in Dubai, then hides by itself; the module can
 * be deleted after that. The "Future" end of the timeline is not tied to the date.
 *
 * Texts other than en and ru were written without a native speaker (see docs/TODO.md).
 */
const UNTIL = Date.parse("2027-01-01T00:00:00+04:00");

export type Uae55Copy = {
  /** Next to the logo. */
  badge: string;
  /** One line under the header: 55 years, and a city grown from sand. */
  line: string;
  /** What tapping the line does: the old side jumps to the first winter. */
  show: string;
  hide: string;
  /** The dashed end of the timeline after the newest winter. */
  future: string;
  futureHint: string;
};

const COPY: Record<Locale, Uae55Copy> = {
  en: {
    badge: "UAE 55",
    line: "1971–2026: 55 years, and a city rose from the sand",
    show: "Show the first winter",
    hide: "Hide",
    future: "Future",
    futureHint: "What comes next, we build together",
  },
  ru: {
    badge: "ОАЭ 55",
    line: "1971–2026: 55 лет — и город вырос из песка",
    show: "Показать первую зиму",
    hide: "Скрыть",
    future: "Будущее",
    futureHint: "Дальше — строим вместе",
  },
  ar: {
    badge: "الإمارات 55",
    line: "1971–2026: 55 عامًا، ومدينة نهضت من الرمال",
    show: "اعرض أول شتاء",
    hide: "إخفاء",
    future: "المستقبل",
    futureHint: "ما سيأتي، نبنيه معًا",
  },
  es: {
    badge: "EAU 55",
    line: "1971–2026: 55 años, y una ciudad surgió de la arena",
    show: "Ver el primer invierno",
    hide: "Ocultar",
    future: "Futuro",
    futureHint: "Lo que viene, lo construimos juntos",
  },
  fr: {
    badge: "ÉAU 55",
    line: "1971–2026 : 55 ans, et une ville est sortie du sable",
    show: "Voir le premier hiver",
    hide: "Masquer",
    future: "Avenir",
    futureHint: "La suite, nous la construisons ensemble",
  },
  hi: {
    badge: "यूएई 55",
    line: "1971–2026: 55 साल, और रेत से उभरा एक शहर",
    show: "पहली सर्दी दिखाएँ",
    hide: "छिपाएँ",
    future: "भविष्य",
    futureHint: "आगे का सफ़र, हम मिलकर बनाएँगे",
  },
  ur: {
    badge: "یو اے ای 55",
    line: "1971–2026: 55 برس، اور ریت سے ابھرا ایک شہر",
    show: "پہلی سردی دکھائیں",
    hide: "چھپائیں",
    future: "مستقبل",
    futureHint: "آگے کا سفر، ہم مل کر بنائیں گے",
  },
  zh: {
    badge: "阿联酋 55",
    line: "1971–2026：55 年，一座城市从沙中崛起",
    show: "查看最早的冬季",
    hide: "隐藏",
    future: "未来",
    futureHint: "接下来，我们一起建设",
  },
};

export function uae55Copy(locale: Locale): Uae55Copy {
  return COPY[locale];
}

const CLOSED_ITEM = "sandtocity-uae55-hidden";
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

let closedHere = false;

function hidden(): boolean {
  if (closedHere) return true;
  try {
    return localStorage.getItem(CLOSED_ITEM) === "1";
  } catch {
    return false;
  }
}

/** Badge: during the jubilee. Off on the server, so a page prerendered before New Year never keeps it. */
export function useUae55(): boolean {
  return useSyncExternalStore(subscribe, () => Date.now() < UNTIL, () => false);
}

/** The line under the header: during the jubilee and until the visitor closes it. */
export function useUae55Line(): [boolean, () => void] {
  const shown = useSyncExternalStore(subscribe, () => Date.now() < UNTIL && !hidden(), () => false);
  const hide = () => {
    closedHere = true;
    try {
      localStorage.setItem(CLOSED_ITEM, "1");
    } catch {
      // Private mode: closed for this page view only.
    }
    listeners.forEach((fn) => fn());
  };
  return [shown, hide];
}
