import { CATALOG, mediaUrl, nearestFrame } from "./catalog";
import type { Locale } from "./locale";
import { LAST_YEAR } from "./site";

/** Arabic counted noun: 3-10 take the plural, 11 and up the singular. */
const arYears = (n: number) => (n === 1 ? "سنة واحدة" : n === 2 ? "سنتان" : n <= 10 ? `${n} سنوات` : `${n} سنة`);

/**
 * "My year": the visitor enters the year they arrived in the UAE (or were born here) and,
 * optionally, their home or office. The swipe then shows that winter against today, and the
 * share link carries `since=<year>` so the preview speaks in the first person.
 *
 * Texts other than en and ru were written without a native speaker (see docs/TODO.md).
 */
export type MyYearCopy = {
  /** The one entry question: on the floating button, the header and the sheet title. */
  cta: string;
  title: string;
  yearLabel: string;
  placeLabel: string;
  show: string;
  close: string;
  clear: string;
  /** Year left empty: only the place is wanted. */
  anyYear: string;
  /** Show pressed with neither a place nor a year. */
  needOne: string;
  headline: (since: number) => string;
  body: (years: number) => string;
  /** No frame for that winter: the nearest one is shown instead. */
  nearest: (frameYear: number) => string;
  shareTitle: (place: string, since: number) => string;
  shareDescription: (place: string, since: number) => string;
  /** Someone opened a friend's link: their year, not the viewer's. */
  theirHeadline: (since: number) => string;
  theirBody: string;
  /** The question that turns a viewer into the next sharer. */
  invite: string;
  shareMine: string;
  /** Download button for the "My year" card. */
  cardLabel: string;
  searching: string;
  /** About page: why the project exists. */
  aboutTitle: string;
  aboutBody: string[];
  aboutCta: string;
};

const ruYears = (n: number) => {
  const d = n % 10;
  const dd = n % 100;
  if (d === 1 && dd !== 11) return `${n} год`;
  if (d >= 2 && d <= 4 && (dd < 12 || dd > 14)) return `${n} года`;
  return `${n} лет`;
};

const COPY: Record<Locale, MyYearCopy> = {
  en: {
    cta: "Where and since when?",
    title: "Where and since when?",
    yearLabel: "Since when: the year you arrived or were born here (optional)",
    placeLabel: "Where: a tower, community, Makani or coordinates (optional)",
    show: "Show me",
    close: "Close",
    clear: "Clear",
    anyYear: "Any year",
    needOne: "Pick a place, a year, or both.",
    headline: (since) => `Here since ${since}`,
    body: (n) =>
      n <= 0 ? "Left: this place this winter. Right: today." : `Left: this place back then. Right: today. ${n} ${n === 1 ? "year" : "years"} in between.`,
    nearest: (y) => `No clear picture that year, so this is the winter of ${y}.`,
    shareTitle: (place, since) => `In the UAE since ${since}. ${place}, then and now`,
    shareDescription: (place, since) => `${place} in ${since} next to today, from space. Enter your own year on Sand to City.`,
    theirHeadline: (since) => `In the UAE since ${since}`,
    theirBody: "Someone shared the place as it was in their first year here. Left: then. Right: today.",
    invite: "And you? Here since when?",
    shareMine: "Share my year",
    cardLabel: "My year card · JPG",
    searching: "Finding the address…",
    aboutTitle: "What was here in your first year",
    aboutBody: [
      "Google can show you an old satellite picture of almost any address. That is an archive. We wanted a story: the Emirates grew from sand into cities within one lifetime, and for most people who live here it was their lifetime.",
      "Everyone here has a year: the year they landed, or the year they were born. Tell us yours and your home or office, and the map puts that winter next to today. Then send it to the people who were here with you.",
    ],
    aboutCta: "Find my year",
  },
  ru: {
    cta: "Где и с какого года?",
    title: "Где и с какого года?",
    yearLabel: "С какого года: год приезда или рождения здесь (необязательно)",
    placeLabel: "Где: башня, район, номер Makani или координаты (необязательно)",
    show: "Показать",
    close: "Закрыть",
    clear: "Сбросить",
    anyYear: "Любой год",
    needOne: "Выберите место, год или и то и другое.",
    headline: (since) => `Вы здесь с ${since} года`,
    body: (n) =>
      n <= 0 ? "Слева — это место этой зимой. Справа — сегодня." : `Слева — это место тогда. Справа — сегодня. Между ними ${ruYears(n)}.`,
    nearest: (y) => `Ясного снимка за тот год нет, поэтому здесь зима ${y}.`,
    shareTitle: (place, since) => `Я в ОАЭ с ${since} года. ${place} тогда и сейчас`,
    shareDescription: (place, since) => `${place}: ${since} и сегодня, снимки из космоса. Введите свой год на Sand to City.`,
    theirHeadline: (since) => `В ОАЭ с ${since} года`,
    theirBody: "С вами поделились местом таким, каким оно было в первый год здесь. Слева — тогда, справа — сегодня.",
    invite: "А вы здесь с какого года?",
    shareMine: "Поделиться своим годом",
    cardLabel: "Карточка «Мой год» · JPG",
    searching: "Ищем адрес…",
    aboutTitle: "Что было здесь в ваш первый год",
    aboutBody: [
      "В Google можно найти старый спутниковый снимок почти любого адреса. Это архив. Нам хотелось истории: Эмираты выросли из песка в города за одну человеческую жизнь, и для многих, кто здесь живёт, это была их жизнь.",
      "У каждого здесь есть свой год: год приезда или год рождения. Назовите свой и укажите дом или работу, и карта поставит ту зиму рядом с сегодняшним днём. А потом отправьте это тем, кто был здесь с вами.",
    ],
    aboutCta: "Найти мой год",
  },
  ar: {
    cta: "أين ومنذ متى؟",
    title: "أين ومنذ متى؟",
    yearLabel: "منذ متى: سنة وصولك أو ولادتك هنا (اختياري)",
    placeLabel: "أين: برج أو منطقة أو رقم مكاني أو إحداثيات (اختياري)",
    show: "اعرض",
    close: "إغلاق",
    clear: "مسح",
    anyYear: "أي سنة",
    needOne: "اختر مكانًا أو سنة أو كليهما.",
    headline: (since) => `هنا منذ ${since}`,
    body: (n) => (n <= 0 ? "يسارًا: هذا المكان هذا الشتاء. يمينًا: اليوم." : `يسارًا: هذا المكان كما كان آنذاك. يمينًا: اليوم. الفارق بينهما ${arYears(n)}.`),
    nearest: (y) => `لا توجد صورة واضحة لتلك السنة، لذا هذا شتاء ${y}.`,
    shareTitle: (place, since) => `في الإمارات منذ ${since}. ${place} آنذاك واليوم`,
    shareDescription: (place, since) => `${place} من الفضاء في عام ${since} مقارنةً بالحاضر. أدخل سنتك، سواء كانت سنة وصولك أو ميلادك هنا، على Sand to City.`,
    theirHeadline: (since) => `في الإمارات منذ ${since}`,
    theirBody: "شارك أحدهم صورة هذا المكان كما كان في سنته الأولى هنا. يسارًا: الماضي. يمينًا: اليوم.",
    invite: "وأنت، منذ متى هنا؟",
    shareMine: "شارك سنتي",
    cardLabel: "بطاقة سنتي · JPG",
    searching: "جارٍ البحث عن العنوان…",
    aboutTitle: "ماذا كان هنا في سنتك الأولى",
    aboutBody: [
      "يمكن لـGoogle أن يعرض صورة قمر صناعي قديمة لأي عنوان تقريبًا. هذا أرشيف. أردنا قصة: نمت الإمارات من الرمل إلى مدن خلال عمر إنسان واحد، ولكثير ممن يعيشون هنا كان ذلك عمرهم.",
      "لكل من هنا سنة: سنة وصوله أو سنة ولادته. أخبرنا بسنتك وبمنزلك أو عملك، فتضع الخريطة ذلك الشتاء بجانب اليوم. ثم أرسلها لمن كانوا هنا معك.",
    ],
    aboutCta: "اعثر على سنتي",
  },
  es: {
    cta: "¿Dónde y desde cuándo?",
    title: "¿Dónde y desde cuándo?",
    yearLabel: "Desde cuándo: el año en que llegaste o naciste aquí (opcional)",
    placeLabel: "Dónde: una torre, un barrio, un número Makani o coordenadas (opcional)",
    show: "Ver",
    close: "Cerrar",
    clear: "Borrar",
    anyYear: "Cualquier año",
    needOne: "Elige un lugar, un año o ambos.",
    headline: (since) => `Aquí desde ${since}`,
    body: (n) =>
      n <= 0 ? "Izquierda: este lugar este invierno. Derecha: hoy." : `Izquierda: este lugar entonces. Derecha: hoy. ${n} ${n === 1 ? "año" : "años"} entre ambos.`,
    nearest: (y) => `No hay imagen clara de ese año; esta es la del invierno de ${y}.`,
    shareTitle: (place, since) => `En los EAU desde ${since}. ${place}, antes y ahora`,
    shareDescription: (place, since) => `${place} en ${since} junto a hoy, desde el espacio. Pon tu propio año en Sand to City.`,
    theirHeadline: (since) => `En los EAU desde ${since}`,
    theirBody: "Alguien compartió cómo era este lugar durante su primer año en los Emiratos. Izquierda: antes. Derecha: hoy.",
    invite: "¿Y tú, desde qué año?",
    shareMine: "Compartir mi año",
    cardLabel: "Tarjeta de mi año · JPG",
    searching: "Buscando la dirección…",
    aboutTitle: "Qué había aquí en tu primer año",
    aboutBody: [
      "Google puede mostrar una foto satelital antigua de casi cualquier dirección. Eso es un archivo. Queríamos una historia: los Emiratos pasaron de arena a ciudades en una sola vida, y para muchos de los que viven aquí fue su vida.",
      "Aquí todos tienen un año: el año en que llegaron o en que nacieron. Dinos el tuyo y tu casa o trabajo, y el mapa pone ese invierno junto a hoy. Luego envíalo a quienes estuvieron aquí contigo.",
    ],
    aboutCta: "Buscar mi año",
  },
  fr: {
    cta: "Où et depuis quand ?",
    title: "Où et depuis quand ?",
    yearLabel: "Depuis quand : l’année de votre arrivée ou de votre naissance ici (facultatif)",
    placeLabel: "Où : une tour, un quartier, un numéro Makani ou des coordonnées (facultatif)",
    show: "Voir",
    close: "Fermer",
    clear: "Effacer",
    anyYear: "N’importe quelle année",
    needOne: "Choisissez un lieu, une année ou les deux.",
    headline: (since) => `Ici depuis ${since}`,
    body: (n) =>
      n <= 0
        ? "À gauche : ce lieu cet hiver. À droite : aujourd’hui."
        : `À gauche : ce lieu à l’époque. À droite : aujourd’hui. ${n} ${n === 1 ? "an" : "ans"} d’écart.`,
    nearest: (y) => `Pas d’image claire cette année-là : voici l’hiver ${y}.`,
    shareTitle: (place, since) => `Aux Émirats depuis ${since}. ${place}, avant et aujourd’hui`,
    shareDescription: (place, since) => `${place} en ${since} face à aujourd’hui, vu de l’espace. Entrez votre année sur Sand to City.`,
    theirHeadline: (since) => `Aux Émirats depuis ${since}`,
    theirBody: "Une personne a partagé l’aspect de ce lieu lors de sa première année aux Émirats. À gauche\u00a0: à l’époque. À droite\u00a0: aujourd’hui.",
    invite: "Et vous, depuis quelle année\u00a0?",
    shareMine: "Partager mon année",
    cardLabel: "Carte de mon année · JPG",
    searching: "Recherche de l’adresse…",
    aboutTitle: "Ce qu’il y avait ici lors de votre première année",
    aboutBody: [
      "Google peut montrer une ancienne image satellite de presque n’importe quelle adresse. C’est une archive. Nous voulions une histoire\u00a0: les Émirats sont passés du sable aux villes en une seule vie, et pour beaucoup de ceux qui vivent ici, c’était la leur.",
      "Ici, chacun a son année\u00a0: celle de son arrivée ou de sa naissance. Indiquez la vôtre et votre domicile ou travail, et la carte place cet hiver à côté d’aujourd’hui. Puis envoyez-la à ceux qui étaient là avec vous.",
    ],
    aboutCta: "Trouver mon année",
  },
  hi: {
    cta: "कहाँ और कब से?",
    title: "कहाँ और कब से?",
    yearLabel: "कब से: जिस साल आप यहाँ आए या आपका जन्म यहीं हुआ (वैकल्पिक)",
    placeLabel: "कहाँ: टावर, इलाका, मकानी नंबर या निर्देशांक (वैकल्पिक)",
    show: "दिखाएँ",
    close: "बंद करें",
    clear: "हटाएँ",
    anyYear: "कोई भी वर्ष",
    needOne: "कोई जगह, वर्ष या दोनों चुनें।",
    headline: (since) => `${since} से यहाँ`,
    body: (n) => (n <= 0 ? "बाएँ: इस सर्दी यह जगह। दाएँ: आज।" : `बाएँ: तब यह जगह। दाएँ: आज। बीच में ${n} साल।`),
    nearest: (y) => `उस साल की साफ़ तस्वीर नहीं है, इसलिए यह ${y} की सर्दी है।`,
    shareTitle: (place, since) => `${since} से यूएई में। ${place}, तब और अब`,
    shareDescription: (place, since) => `${place}, ${since} और आज, अंतरिक्ष से। Sand to City पर अपना साल डालें।`,
    theirHeadline: (since) => `${since} से यूएई में`,
    theirBody: "किसी ने अपने यहाँ आने या यहीं पैदा होने के पहले साल में इस जगह की जैसी तस्वीर थी, उसे शेयर किया है। बाएँ: तब। दाएँ: अब।",
    invite: "और आप किस साल से यहाँ हैं?",
    shareMine: "मेरा साल शेयर करें",
    cardLabel: "मेरे साल का कार्ड · JPG",
    searching: "पता खोज रहे हैं…",
    aboutTitle: "आपके पहले साल में यहाँ क्या था",
    aboutBody: [
      "Google लगभग किसी भी पते की पुरानी सैटेलाइट तस्वीर दिखा सकता है। वह एक संग्रह है। हम एक कहानी चाहते थे: अमीरात एक ही जीवनकाल में रेत से शहर बने, और यहाँ रहने वाले बहुत से लोगों के लिए वह उनका ही जीवन था।",
      "यहाँ हर किसी का एक साल है: जिस साल वे आए या पैदा हुए। अपना साल और घर या दफ़्तर बताइए, और नक्शा उस सर्दी को आज के बगल में रख देगा। फिर इसे उन लोगों को भेजिए जो आपके साथ यहाँ थे।",
    ],
    aboutCta: "मेरा साल खोजें",
  },
  ur: {
    cta: "کہاں اور کب سے؟",
    title: "کہاں اور کب سے؟",
    yearLabel: "کب سے: جس سال آپ یہاں آئے یا پیدا ہوئے (اختیاری)",
    placeLabel: "کہاں: ٹاور، علاقہ، مکانی نمبر یا کوآرڈینیٹس (اختیاری)",
    show: "دکھائیں",
    close: "بند کریں",
    clear: "صاف کریں",
    anyYear: "کوئی بھی سال",
    needOne: "کوئی جگہ، سال یا دونوں چنیں۔",
    headline: (since) => `${since} سے یہاں`,
    body: (n) => (n <= 0 ? "بائیں: اس سردی یہ جگہ۔ دائیں: آج۔" : `بائیں: تب یہ جگہ۔ دائیں: آج۔ درمیان میں ${n} سال۔`),
    nearest: (y) => `اس سال کی صاف تصویر نہیں، اس لیے یہ ${y} کی سردی ہے۔`,
    shareTitle: (place, since) => `${since} سے امارات میں۔ ${place}، تب اور اب`,
    shareDescription: (place, since) => `${place}، ${since} اور آج، خلا سے۔ Sand to City پر اپنا سال درج کریں۔`,
    theirHeadline: (since) => `${since} سے امارات میں`,
    theirBody: "کسی نے اس جگہ کی تصویر شیئر کی ہے جیسی یہ امارات آنے یا یہیں پیدا ہونے کے پہلے سال میں تھی۔ بائیں: اُس وقت۔ دائیں: اب۔",
    invite: "اور آپ کس سال سے یہاں ہیں؟",
    shareMine: "میرا سال شیئر کریں",
    cardLabel: "میرے سال کا کارڈ · JPG",
    searching: "پتہ تلاش ہو رہا ہے…",
    aboutTitle: "آپ کے پہلے سال میں یہاں کیا تھا",
    aboutBody: [
      "Google تقریباً کسی بھی پتے کی پرانی سیٹلائٹ تصویر دکھا سکتا ہے۔ وہ ایک آرکائیو ہے۔ ہم ایک کہانی چاہتے تھے: امارات ایک ہی زندگی میں ریت سے شہر بنے، اور یہاں رہنے والے بہت سے لوگوں کے لیے وہ ان کی اپنی زندگی تھی۔",
      "یہاں ہر ایک کا ایک سال ہے: جس سال وہ آئے یا پیدا ہوئے۔ اپنا سال اور گھر یا دفتر بتائیں، اور نقشہ اس سردی کو آج کے ساتھ رکھ دے گا۔ پھر اسے ان لوگوں کو بھیجیں جو یہاں آپ کے ساتھ تھے۔",
    ],
    aboutCta: "میرا سال تلاش کریں",
  },
  zh: {
    cta: "在哪里？从哪一年开始？",
    title: "在哪里？从哪一年开始？",
    yearLabel: "从哪一年起：你来到这里或在这里出生的年份（可选）",
    placeLabel: "在哪里：楼宇、社区、Makani 编号或坐标（可选）",
    show: "查看",
    close: "关闭",
    clear: "清除",
    anyYear: "任意年份",
    needOne: "请选择地点、年份，或两者都选。",
    headline: (since) => `${since} 年起在这里`,
    body: (n) => (n <= 0 ? "左边：今年冬天的这里。右边：今天。" : `左边：当年的这里。右边：今天。相隔 ${n} 年。`),
    nearest: (y) => `那一年没有清晰的影像，这里是 ${y} 年冬季。`,
    shareTitle: (place, since) => `${since} 年起在阿联酋。${place}，当年与现在`,
    shareDescription: (place, since) => `从太空看 ${place}：${since} 年与今天。在 Sand to City 输入你自己的年份。`,
    theirHeadline: (since) => `${since} 年起在阿联酋`,
    theirBody: "有人分享了自己来到阿联酋或在这里出生的第一年，这个地点当时的样子。左边是当年，右边是现在。",
    invite: "那你是从哪一年起在这里的？",
    shareMine: "分享我的年份",
    cardLabel: "我的年份卡片 · JPG",
    searching: "正在查找地址…",
    aboutTitle: "你在这里的第一年，这里是什么样子",
    aboutBody: [
      "Google 可以显示几乎任何地址的旧卫星图。那是档案。我们想讲一个故事：阿联酋在一代人的时间里从沙漠长成城市，对许多住在这里的人来说，那就是他们的一生。",
      "这里的每个人都有一个年份：来到这里的那一年，或出生的那一年。告诉我们你的年份和你的家或工作地点，地图会把那年冬天和今天放在一起。然后把它发给当年和你一起在这里的人。",
    ],
    aboutCta: "找到我的年份",
  },
};

export function myYearCopy(locale: Locale): MyYearCopy {
  return COPY[locale];
}

/** Oldest year offered. Frames start in 1990; earlier arrivals see the oldest frame. */
export const MY_YEAR_FIRST = 1970;

/** Years in the picker, newest first: most visitors arrived recently. */
export const MY_YEAR_OPTIONS = Array.from({ length: LAST_YEAR - MY_YEAR_FIRST + 1 }, (_, i) => LAST_YEAR - i);

export function yearsSince(since: number): number {
  return LAST_YEAR - since;
}

/**
 * The "My year" link-preview card, or null when there is none (year before the place's first
 * frame, or nearest frame is the newest one). Same rule as mineYears() in scripts/og-images.mjs.
 */
export function ogMine(areaId: string, since: number): string | null {
  const area = CATALOG.areas.find((a) => a.id === areaId);
  if (!area || area.frames.length < 2) return null;
  const years = area.frames.map((f) => f.year).sort((a, b) => a - b);
  const last = years[years.length - 1];
  if (since < years[0] || since >= last) return null;
  if (nearestFrame(area, since).year === last) return null;
  return mediaUrl(`/og/${area.id}/me-${since}.jpg`);
}
