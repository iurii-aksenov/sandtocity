import type { Locale } from "./locale";

/**
 * "Media" on the About page: what the press and channels wrote about SANDTOCITY. Press first, then
 * Telegram and Instagram. Everything a reader sees is in the page's language: headlines, the line from
 * each article and each post's first line are translated (not quoted, so no quotation marks), and the
 * channels' names are in Latin except on the Russian page. The original headline and its language stay
 * for the structured data. Covers are our own frames of the place the article opens with, never the
 * outlet's pictures or logos.
 */

type Text = Record<Locale, string>;

export type PressItem = {
  /** The outlet's name on the Russian page and on every other one. */
  outlet: { ru: string; other: string };
  url: string;
  /** Publication date, ISO, as the outlet shows it. */
  date: string;
  headline: Text;
  /** For schema.org: the headline as published, and its language. */
  original: { headline: string; lang: "en" | "ru" | "fa" | "pt" };
};

/** The same article in the paper: the day it was printed, its pages and our photo of them (/about/*.jpg, with a -800 copy). */
export type PressPrint = { date: string; pages: string; photo: string };

/** An article in the press: a card with a then-and-now cover of `area` and one line from the article, translated. */
export type PressArticle = PressItem & { area: string; line: Text; print?: PressPrint };

/** A post in a channel: a row with its first line, translated. */
export type PressPost = PressItem & { platform: "Telegram" | "Instagram" };

const same = (name: string) => ({ ru: name, other: name });

export const PRESS_ARTICLES: readonly PressArticle[] = [
  {
    outlet: same("Gulf News"),
    url: "https://gulfnews.com/uae/how-the-uae-has-changed-over-decades-through-satellite-images-1.500768781",
    date: "2026-12-02",
    area: "marina_palm",
    print: { date: "2026-12-14", pages: "8–9", photo: "/about/gulf-news-print" },
    original: { headline: "Rewind to 1986: How a Dubai project maps the UAE's past through satellite imagery and archival photos", lang: "en" },
    headline: {
      en: "Rewind to 1986: How a Dubai project maps the UAE's past through satellite imagery and archival photos",
      ru: "Назад в 1986-й: как дубайский проект показывает прошлое ОАЭ на спутниковых снимках и архивных фото",
      ar: "العودة إلى 1986: كيف يرسم مشروع من دبي ماضي الإمارات بصور الأقمار الصناعية والصور الأرشيفية",
      es: "Rebobinar a 1986: cómo un proyecto de Dubái cartografía el pasado de los EAU con imágenes de satélite y fotos de archivo",
      fr: "Retour en 1986 : comment un projet de Dubaï cartographie le passé des EAU par images satellite et photos d'archives",
      hi: "1986 में वापसी: दुबई का एक प्रोजेक्ट उपग्रह चित्रों और पुरानी तस्वीरों से यूएई के अतीत का नक्शा कैसे बनाता है",
      ur: "1986 کی طرف واپسی: دبئی کا ایک منصوبہ سیٹلائٹ تصاویر اور پرانی تصویروں سے متحدہ عرب امارات کے ماضی کا نقشہ کیسے بناتا ہے",
      zh: "回到1986年：迪拜的一个项目如何用卫星影像和档案照片描绘阿联酋的过去",
    },
    line: {
      en: "Connecting large-scale development with everyday life",
      ru: "Связывает масштабное строительство с повседневной жизнью",
      ar: "يربط التطوير العمراني الواسع بالحياة اليومية",
      es: "Conecta el desarrollo a gran escala con la vida cotidiana",
      fr: "Relie le développement à grande échelle à la vie quotidienne",
      hi: "बड़े पैमाने के विकास को रोज़मर्रा की ज़िंदगी से जोड़ता है",
      ur: "بڑے پیمانے کی ترقی کو روزمرہ زندگی سے جوڑتا ہے",
      zh: "把大规模的城市发展与日常生活联系起来",
    },
  },
  {
    outlet: same("Devo Dubai"),
    url: "https://devodubai.com/article/2026-12-02/sand-to-city-uae-atlas-exploration",
    date: "2026-12-02",
    area: "downtown",
    original: { headline: "Explore the UAE's changing landscapes with a Dubai-made atlas", lang: "en" },
    headline: {
      en: "Explore the UAE's changing landscapes with a Dubai-made atlas",
      ru: "Как менялись ландшафты ОАЭ: атлас, сделанный в Дубае",
      ar: "استكشف تغيّر مشاهد الإمارات مع أطلس صُنع في دبي",
      es: "Explora los paisajes cambiantes de los EAU con un atlas hecho en Dubái",
      fr: "Explorez l'évolution des paysages des EAU avec un atlas conçu à Dubaï",
      hi: "दुबई में बने एटलस के साथ यूएई के बदलते परिदृश्य देखें",
      ur: "دبئی میں بنے اٹلس کے ساتھ متحدہ عرب امارات کے بدلتے مناظر دیکھیں",
      zh: "借助一部迪拜制作的地图集，探索阿联酋不断变化的风貌",
    },
    line: {
      en: "Lets you compare satellite images of the UAE across decades",
      ru: "Позволяет сравнить спутниковые снимки ОАЭ за несколько десятилетий",
      ar: "يتيح مقارنة صور الأقمار الصناعية للإمارات عبر العقود",
      es: "Permite comparar imágenes de satélite de los EAU a lo largo de décadas",
      fr: "Permet de comparer des images satellite des EAU sur plusieurs décennies",
      hi: "दशकों के दौरान यूएई की उपग्रह तस्वीरों की तुलना करने देता है",
      ur: "دہائیوں پر محیط متحدہ عرب امارات کی سیٹلائٹ تصاویر کا موازنہ کرنے دیتا ہے",
      zh: "可以对比阿联酋几十年来的卫星影像",
    },
  },
  {
    outlet: same("Iranian UAE"),
    url: "https://iranianuae.ae/a/2mqjo/",
    date: "2026-12-02",
    area: "yas_island",
    original: { headline: "سفر به ۴۰ سال پیش امارات؛ با یک نقشه تعاملی، تغییرات محله‌تان را از سال ۱۹۸۶ تا امروز تماشا کنید", lang: "fa" },
    headline: {
      en: "A trip 40 years back in the UAE: watch your neighborhood change from 1986 to today on an interactive map",
      ru: "Путешествие на 40 лет назад: как менялся ваш район с 1986 года до сегодня на интерактивной карте",
      ar: "رحلة 40 عامًا إلى الوراء في الإمارات: شاهد تغيّر حيّك من 1986 حتى اليوم على خريطة تفاعلية",
      es: "Un viaje 40 años atrás en los EAU: mira cómo cambió tu barrio desde 1986 hasta hoy en un mapa interactivo",
      fr: "Un voyage 40 ans en arrière aux EAU : voyez votre quartier changer de 1986 à aujourd'hui sur une carte interactive",
      hi: "यूएई में 40 साल पीछे का सफ़र: इंटरैक्टिव नक्शे पर देखें कि 1986 से आज तक आपका इलाका कैसे बदला",
      ur: "متحدہ عرب امارات میں 40 سال پیچھے کا سفر: انٹرایکٹو نقشے پر دیکھیں کہ 1986 سے آج تک آپ کا محلہ کیسے بدلا",
      zh: "穿越回40年前的阿联酋：在互动地图上看你的街区从1986年到今天的变化",
    },
    line: {
      en: "A way to see how the UAE's cities and nature changed over four decades",
      ru: "Возможность увидеть, как менялись города и природа ОАЭ за четыре десятилетия",
      ar: "فرصة لمشاهدة تحوّلات مدن الإمارات وطبيعتها خلال أربعة عقود",
      es: "Una forma de ver cómo cambiaron las ciudades y la naturaleza de los EAU en cuatro décadas",
      fr: "Voir comment les villes et la nature des EAU ont changé en quatre décennies",
      hi: "चार दशकों में यूएई के शहरों और प्रकृति में आए बदलाव देखने का मौका",
      ur: "چار دہائیوں میں متحدہ عرب امارات کے شہروں اور فطرت میں آنے والی تبدیلیاں دیکھنے کا موقع",
      zh: "看到阿联酋的城市与自然在四十年间的变化",
    },
  },
];

/** Newest first. */
export const PRESS_POSTS: readonly PressPost[] = [
  {
    platform: "Telegram",
    outlet: { ru: "Дубай Петрович", other: "Dubai Petrovich" },
    url: "https://t.me/dubai_petrovich/16442",
    date: "2026-12-05",
    original: { headline: "Как выглядел Дубай 40 лет назад?", lang: "ru" },
    headline: {
      en: "What did Dubai look like 40 years ago?",
      ru: "Как выглядел Дубай 40 лет назад?",
      ar: "كيف كانت دبي قبل 40 عامًا؟",
      es: "¿Cómo era Dubái hace 40 años?",
      fr: "À quoi ressemblait Dubaï il y a 40 ans ?",
      hi: "40 साल पहले दुबई कैसा दिखता था?",
      ur: "40 سال پہلے دبئی کیسا دکھتا تھا؟",
      zh: "40年前的迪拜是什么样子？",
    },
  },
  {
    platform: "Telegram",
    outlet: { ru: "Новости Дубая | Dubai Highlights", other: "Dubai Highlights" },
    url: "https://t.me/dubaihighlights/6598",
    date: "2026-12-03",
    original: { headline: "Что было на месте вашего дома в 1986 году?", lang: "ru" },
    headline: {
      en: "What stood where your home is, back in 1986?",
      ru: "Что было на месте вашего дома в 1986 году?",
      ar: "ماذا كان مكان بيتك عام 1986؟",
      es: "¿Qué había donde está tu casa en 1986?",
      fr: "Qu'y avait-il à la place de votre maison en 1986 ?",
      hi: "1986 में आपके घर की जगह क्या था?",
      ur: "1986 میں آپ کے گھر کی جگہ کیا تھا؟",
      zh: "1986年，你家所在的地方是什么样子？",
    },
  },
  {
    platform: "Instagram",
    outlet: same("Dubai Highlights"),
    url: "https://www.instagram.com/p/DgfG-HiggDg/",
    date: "2026-12-03",
    original: { headline: "А что, если посмотреть на Дубай до того, как он стал Дубаем?", lang: "ru" },
    headline: {
      en: "What if you saw Dubai before it became Dubai?",
      ru: "А что, если посмотреть на Дубай до того, как он стал Дубаем?",
      ar: "ماذا لو رأيت دبي قبل أن تصبح دبي؟",
      es: "¿Y si vieras Dubái antes de que fuera Dubái?",
      fr: "Et si l'on regardait Dubaï avant qu'elle ne devienne Dubaï ?",
      hi: "क्या हो अगर आप दुबई को दुबई बनने से पहले देखें?",
      ur: "اگر آپ دبئی کو دبئی بننے سے پہلے دیکھیں تو؟",
      zh: "如果能看到迪拜成为迪拜之前的样子呢？",
    },
  },
  {
    platform: "Instagram",
    outlet: same("LIDE Emirates"),
    url: "https://www.instagram.com/p/Dge39jjAuBY/",
    date: "2026-12-03",
    original: { headline: "Um atlas digital gratuito e de código aberto, o SANDTOCITY, permite ver como os Emirados se transformaram nas últimas quatro décadas", lang: "pt" },
    headline: {
      en: "A free, open-source digital atlas shows how the Emirates changed over the last four decades",
      ru: "Бесплатный открытый цифровой атлас показывает, как Эмираты изменились за последние сорок лет",
      ar: "أطلس رقمي مجاني ومفتوح المصدر يُظهر كيف تغيّرت الإمارات خلال العقود الأربعة الماضية",
      es: "Un atlas digital gratuito y de código abierto muestra cómo han cambiado los Emiratos en las últimas cuatro décadas",
      fr: "Un atlas numérique gratuit et open source montre comment les Émirats ont changé en quarante ans",
      hi: "एक मुफ़्त, ओपन-सोर्स डिजिटल एटलस दिखाता है कि पिछले चार दशकों में अमीरात कैसे बदले",
      ur: "ایک مفت، اوپن سورس ڈیجیٹل اٹلس دکھاتا ہے کہ پچھلی چار دہائیوں میں امارات کیسے بدلے",
      zh: "一个免费开源的数字地图集，展示阿联酋在过去四十年里的变化",
    },
  },
  {
    platform: "Telegram",
    outlet: { ru: "Место под солнцем", other: "Sasha Yartseva" },
    url: "https://t.me/sasha_yartseva/785",
    date: "2026-12-02",
    original: { headline: "ОАЭ — 55 лет!", lang: "ru" },
    headline: {
      en: "The UAE turns 55!",
      ru: "ОАЭ — 55 лет!",
      ar: "الإمارات تبلغ 55 عامًا!",
      es: "¡Los EAU cumplen 55 años!",
      fr: "Les EAU ont 55 ans !",
      hi: "यूएई 55 साल का हुआ!",
      ur: "متحدہ عرب امارات 55 سال کا ہو گیا!",
      zh: "阿联酋55岁了！",
    },
  },
  {
    platform: "Telegram",
    outlet: { ru: "Дубай здорового человека", other: "Dubai Zdorovo" },
    url: "https://t.me/dubai_zdorovo/7143",
    date: "2026-12-02",
    original: { headline: "Что было на месте вашего дома в 1986 году? Скорее всего, песок", lang: "ru" },
    headline: {
      en: "What stood where your home is in 1986? Most likely, sand",
      ru: "Что было на месте вашего дома в 1986 году? Скорее всего, песок",
      ar: "ماذا كان مكان بيتك عام 1986؟ على الأرجح رمال",
      es: "¿Qué había donde está tu casa en 1986? Probablemente, arena",
      fr: "Qu'y avait-il à la place de votre maison en 1986 ? Sans doute du sable",
      hi: "1986 में आपके घर की जगह क्या था? शायद रेत",
      ur: "1986 میں آپ کے گھر کی جگہ کیا تھا؟ غالباً ریت",
      zh: "1986年你家所在的地方是什么？多半是沙子",
    },
  },
  {
    platform: "Telegram",
    outlet: { ru: "СысоевFM в Дубае", other: "SysoevFM Dubai" },
    url: "https://t.me/sysoevfmdubai/8000",
    date: "2026-12-01",
    original: { headline: "Отличный проект к Национальному дню ОАЭ", lang: "ru" },
    headline: {
      en: "A great project for UAE National Day",
      ru: "Отличный проект к Национальному дню ОАЭ",
      ar: "مشروع رائع بمناسبة عيد الاتحاد",
      es: "Un gran proyecto para el Día Nacional de los EAU",
      fr: "Un beau projet pour la fête nationale des EAU",
      hi: "यूएई राष्ट्रीय दिवस के लिए एक शानदार प्रोजेक्ट",
      ur: "یو اے ای کے قومی دن کے لیے ایک زبردست منصوبہ",
      zh: "为阿联酋国庆日献上的好项目",
    },
  },
];

/** The outlet's name as this page writes it. */
export function outletName(item: PressItem, locale: Locale): string {
  return locale === "ru" ? item.outlet.ru : item.outlet.other;
}

export type PressCopy = {
  kicker: string;
  title: string;
  sub: string;
  press: string;
  posts: string;
  /** Screen readers: the link opens the original on another site. */
  original: string;
  /** The line under the About title: "Written about in", then the outlets, then "6 channels". */
  featuredIn: string;
  channels: (n: number) => string;
  /** Under an article that also came out in the paper: "In print", its pages, and for screen readers what the link opens. */
  inPrint: string;
  pages: (pages: string) => string;
  printPhoto: string;
};

const COPY: Record<Locale, PressCopy> = {
  en: {
    kicker: "Media",
    title: "Written about us",
    sub: "the press and channels on SANDTOCITY",
    press: "Press",
    posts: "Telegram and Instagram",
    original: "opens the original",
    featuredIn: "Written about in",
    channels: (n: number) => `${n} channels`,
    inPrint: "In print",
    pages: (p: string) => `pages ${p}`,
    printPhoto: "opens a photo of the printed pages",
  },
  ru: {
    kicker: "Медиа",
    title: "О нас пишут",
    sub: "пресса и каналы о SANDTOCITY",
    press: "Пресса",
    posts: "Telegram и Instagram",
    original: "откроется оригинал",
    featuredIn: "О нас писали",
    channels: (n: number) => `${n} каналов`,
    inPrint: "В газете",
    pages: (p: string) => `страницы ${p}`,
    printPhoto: "откроется фото разворота",
  },
  ar: {
    kicker: "الإعلام",
    title: "كُتب عنّا",
    sub: "الصحافة والقنوات عن SANDTOCITY",
    press: "الصحافة",
    posts: "تيليغرام وإنستغرام",
    original: "يفتح المقال الأصلي",
    featuredIn: "كتبت عنّا",
    channels: (n: number) => `${n} قنوات`,
    inPrint: "النسخة المطبوعة",
    pages: (p: string) => `الصفحتان ${p}`,
    printPhoto: "تفتح صورة الصفحتين المطبوعتين",
  },
  es: {
    kicker: "Medios",
    title: "Hablan de nosotros",
    sub: "la prensa y los canales sobre SANDTOCITY",
    press: "Prensa",
    posts: "Telegram e Instagram",
    original: "abre el original",
    featuredIn: "Hablaron de nosotros",
    channels: (n: number) => `${n} canales`,
    inPrint: "Edición impresa",
    pages: (p: string) => `páginas ${p}`,
    printPhoto: "abre una foto de las páginas impresas",
  },
  fr: {
    kicker: "Médias",
    title: "Ils parlent de nous",
    sub: "la presse et les chaînes sur SANDTOCITY",
    press: "Presse",
    posts: "Telegram et Instagram",
    original: "ouvre l'original",
    featuredIn: "Ils en ont parlé",
    channels: (n: number) => `${n} chaînes`,
    inPrint: "Édition papier",
    pages: (p: string) => `pages ${p}`,
    printPhoto: "ouvre une photo des pages imprimées",
  },
  hi: {
    kicker: "मीडिया",
    title: "हमारे बारे में लिखा गया",
    sub: "SANDTOCITY पर प्रेस और चैनल",
    press: "प्रेस",
    posts: "टेलीग्राम और इंस्टाग्राम",
    original: "मूल लेख खुलेगा",
    featuredIn: "हमारे बारे में लिखा",
    channels: (n: number) => `${n} चैनल`,
    inPrint: "छपा संस्करण",
    pages: (p: string) => `पृष्ठ ${p}`,
    printPhoto: "छपे पन्नों की तस्वीर खुलेगी",
  },
  ur: {
    kicker: "میڈیا",
    title: "ہمارے بارے میں لکھا گیا",
    sub: "SANDTOCITY پر پریس اور چینلز",
    press: "پریس",
    posts: "ٹیلی گرام اور انسٹاگرام",
    original: "اصل مضمون کھلے گا",
    featuredIn: "ہمارے بارے میں لکھا",
    channels: (n: number) => `${n} چینلز`,
    inPrint: "چھپا ہوا شمارہ",
    pages: (p: string) => `صفحات ${p}`,
    printPhoto: "چھپے صفحات کی تصویر کھلے گی",
  },
  zh: {
    kicker: "媒体",
    title: "媒体报道",
    sub: "报刊与频道谈 SANDTOCITY",
    press: "报刊",
    posts: "Telegram 与 Instagram",
    original: "打开原文",
    featuredIn: "报道过我们的有",
    channels: (n: number) => `${n} 个频道`,
    inPrint: "印刷版",
    pages: (p: string) => `第 ${p} 版`,
    printPhoto: "打开印刷版面的照片",
  },
};

export function pressCopy(locale: Locale): PressCopy {
  return COPY[locale];
}

/** "2 Dec 2026" in the page's language, made on the server so the browser renders the same text. */
export function pressDate(locale: Locale, iso: string): string {
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
}

/** schema.org: the coverage as works about the website (merged into the site's node by its @id), headlines as published. */
export function pressStructured(siteUrl: string) {
  const work = (item: PressItem, type: string) => ({
    "@type": type,
    headline: item.original.headline,
    url: item.url,
    datePublished: item.date,
    inLanguage: item.original.lang,
    publisher: { "@type": "Organization", name: item.outlet.other },
  });
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    url: siteUrl,
    subjectOf: [...PRESS_ARTICLES.map((a) => work(a, "NewsArticle")), ...PRESS_POSTS.map((p) => work(p, "SocialMediaPosting"))],
  };
}
