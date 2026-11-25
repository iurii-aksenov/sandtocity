import type { Locale } from "./locale";

/** Set for the rest of the tab's session once the visitor has walked in from the welcome page. */
export const ENTERED_KEY = "stc.entered";

/**
 * Runs in <head> before the first paint (layout.tsx): a visitor who already walked in this session
 * never sees the welcome flash on a reload. CSS hides `.welcome` while `data-entered` is set.
 * A plain module, not welcome.tsx: a server file importing from a client module gets a reference, not the string.
 */
export const ENTERED_SCRIPT = `try{if(sessionStorage.getItem("${ENTERED_KEY}"))document.documentElement.dataset.entered="1"}catch(e){}`;

export type WelcomeCopy = { title: string; sub: string; enter: string; film: string };

/** Texts other than en and ru were written without a native speaker (see docs/TODO.md). */
export const WELCOME: Record<Locale, WelcomeCopy> = {
  en: { title: "Welcome", sub: "explore how the sand became a city", enter: "Enter", film: "55 years in half a minute" },
  // Not "Войти", which reads as signing in.
  ru: { title: "Добро пожаловать", sub: "посмотрите, как песок стал городом", enter: "Открыть карту", film: "55 лет за полминуты" },
  ar: { title: "أهلاً وسهلاً", sub: "اكتشف كيف تحوّلت الرمال إلى مدينة", enter: "ادخل", film: "55 عامًا في نصف دقيقة" },
  es: { title: "Bienvenidos", sub: "descubre cómo la arena se convirtió en ciudad", enter: "Entrar", film: "55 años en medio minuto" },
  fr: { title: "Bienvenue", sub: "découvrez comment le sable est devenu une ville", enter: "Entrer", film: "55 ans en une demi-minute" },
  hi: { title: "स्वागत है", sub: "देखिए, रेत कैसे शहर बन गई", enter: "प्रवेश करें", film: "आधे मिनट में 55 साल" },
  ur: { title: "خوش آمدید", sub: "دیکھیے، ریت کیسے شہر بن گئی", enter: "داخل ہوں", film: "آدھے منٹ میں 55 برس" },
  zh: { title: "欢迎", sub: "看黄沙如何变成城市", enter: "进入", film: "半分钟看 55 年" },
};
