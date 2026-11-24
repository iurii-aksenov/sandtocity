import type { Locale } from "./locale";

/**
 * The line under the About and How it works titles, and the words of the pipeline pictures on
 * those pages (components/how-visuals.tsx). Numbers in the charts come from the pipeline:
 * docs/coverage-marina_palm.md and pipeline/sandtocity/look.py.
 */
export type HowCopy = {
  aboutSubtitle: string;
  /** The two points of view on the About cover: Yurii's, then Arina's. */
  aboutViews: [string, string];
  howSubtitle: string;
  pipelineTitle: string;
  pipelineLede: string;
  /** Six steps, each [title, one line]. */
  steps: [string, string][];
  scenesTitle: string;
  scenesBody: string;
  /** Landsat 4–7, Landsat 8–9, Sentinel-2. */
  series: [string, string, string];
  scenes: (n: number) => string;
  medianTitle: string;
  medianBody: string;
  clear: string;
  masked: string;
  median: string;
  /** Nov … Mar. */
  months: [string, string, string, string, string];
  matchTitle: string;
  matchBody: string;
  matchX: string;
  matchY: string;
  sea: string;
  dunes: string;
  illustration: string;
};

const en: HowCopy = {
  aboutSubtitle: "two people in Dubai, one map of forty years",
  aboutViews: ["IT", "Architecture"],
  howSubtitle: "from satellite passes to one picture a year",
  pipelineTitle: "From scenes to a frame",
  pipelineLede: "Every frame on the map is put together from dozens of satellite passes over one winter. Six steps, the same for every year and every place.",
  steps: [
    ["Passes", "Every Landsat and Sentinel-2 pass over the place, November to March."],
    ["Clouds out", "Each scene's quality band marks cloud and shadow; those pixels are dropped."],
    ["One sensor", "Older Landsat colours are converted to Landsat 8, so the satellites agree."],
    ["Median", "Per pixel, the middle value of every clear pass: haze, boats and cars drop out."],
    ["Colour match", "Open sea and inland dunes nobody built on pin every year to one colour scale."],
    ["Frame", "One picture per year: swipe, timelapse and download."],
  ],
  scenesTitle: "Clear passes per winter",
  scenesBody: "Dubai Marina and Palm Jumeirah, scenes under 20 % cloud. Landsat 7 broke in 2003, so the winters until 2013 are thin: their frames take the whole year.",
  series: ["Landsat 4–7", "Landsat 8–9", "Sentinel-2"],
  scenes: (n) => (n === 1 ? "1 scene" : `${n} scenes`),
  medianTitle: "Why a median",
  medianBody: "One pixel through one winter. Clouds read bright and shadows dark; the quality band drops them, and the median of what is left ignores the haze it missed.",
  clear: "clear pass",
  masked: "cloud or shadow, dropped",
  median: "median",
  months: ["Nov", "Dec", "Jan", "Feb", "Mar"],
  matchTitle: "One colour scale for 40 years",
  matchBody: "The same sea and sand read differently on each sensor. A straight line through two patches nobody built on, open sea and inland dunes, puts every year on one scale.",
  matchX: "Red reflectance measured by the satellite",
  matchY: "Red on screen",
  sea: "sea",
  dunes: "dunes",
  illustration: "Illustration",
};

const ru: HowCopy = {
  aboutSubtitle: "два человека в Дубае и карта сорока лет",
  aboutViews: ["ИТ", "Архитектура"],
  howSubtitle: "от пролётов спутника к одному снимку в год",
  pipelineTitle: "Как из пролётов получается кадр",
  pipelineLede: "Каждый кадр на карте собран из десятков пролётов спутника за одну зиму. Шесть шагов, одинаковых для каждого года и каждого места.",
  steps: [
    ["Пролёты", "Все пролёты Landsat и Sentinel-2 над местом с ноября по март."],
    ["Без облаков", "Канал качества каждого снимка отмечает облака и тени — эти пиксели отбрасываются."],
    ["Один сенсор", "Цвета старых Landsat переводятся к Landsat 8, чтобы спутники совпадали."],
    ["Медиана", "Для каждого пикселя — среднее значение всех чистых пролётов: дымка, лодки и машины исчезают."],
    ["Подгонка цвета", "Открытое море и дюны, где никто не строил, приводят каждый год к одной шкале цвета."],
    ["Кадр", "Один снимок на год: сравнение, ролик и скачивание."],
  ],
  scenesTitle: "Чистые пролёты за зиму",
  scenesBody: "Дубай Марина и Пальма Джумейра, снимки с облачностью меньше 20 %. Landsat 7 сломался в 2003 году, и до 2013-го зимы бедные: их кадры собраны за весь год.",
  series: ["Landsat 4–7", "Landsat 8–9", "Sentinel-2"],
  scenes: (n) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? "снимок" : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? "снимка" : "снимков"}`,
  medianTitle: "Зачем медиана",
  medianBody: "Один пиксель за одну зиму. Облака светлые, тени тёмные; канал качества их отбрасывает, а медиана оставшегося не замечает дымку, которую он пропустил.",
  clear: "чистый пролёт",
  masked: "облако или тень, отброшено",
  median: "медиана",
  months: ["ноя", "дек", "янв", "фев", "мар"],
  matchTitle: "Одна шкала цвета на 40 лет",
  matchBody: "Одно и то же море и песок каждый сенсор видит по-своему. Прямая через два участка, где никто не строил, — открытое море и дюны, — ставит каждый год на одну шкалу.",
  matchX: "Отражение в красном канале, как его мерит спутник",
  matchY: "Красный на экране",
  sea: "море",
  dunes: "дюны",
  illustration: "Иллюстрация",
};

const ar: HowCopy = {
  aboutSubtitle: "شخصان في دبي وخريطة لأربعين عامًا",
  aboutViews: ["تقنية المعلومات", "العمارة"],
  howSubtitle: "من مرور القمر الصناعي إلى صورة واحدة لكل سنة",
  pipelineTitle: "من المشاهد إلى الإطار",
  pipelineLede: "كل إطار على الخريطة مُركَّب من عشرات مرات مرور الأقمار الصناعية خلال شتاء واحد. ست خطوات، هي نفسها لكل سنة ولكل مكان.",
  steps: [
    ["المرور", "كل مرور لـ Landsat وSentinel-2 فوق المكان من نوفمبر إلى مارس."],
    ["إزالة السحب", "تحدد طبقة الجودة في كل مشهد السحب والظلال، فتُحذف تلك البكسلات."],
    ["مستشعر واحد", "تُحوَّل ألوان Landsat الأقدم إلى ألوان Landsat 8 لتتطابق الأقمار."],
    ["الوسيط", "لكل بكسل القيمة الوسطى من كل مرور صافٍ: يختفي الغبار والقوارب والسيارات."],
    ["مطابقة الألوان", "البحر المفتوح والكثبان التي لم يُبنَ عليها شيء تضع كل سنة على مقياس ألوان واحد."],
    ["الإطار", "صورة واحدة لكل سنة: مقارنة وفيديو وتنزيل."],
  ],
  scenesTitle: "مرات المرور الصافية في كل شتاء",
  scenesBody: "دبي مارينا ونخلة جميرا، مشاهد بنسبة سحب أقل من 20 %. تعطل Landsat 7 في 2003، فجاءت فصول الشتاء حتى 2013 فقيرة: إطاراتها مأخوذة من السنة كلها.",
  series: ["Landsat 4–7", "Landsat 8–9", "Sentinel-2"],
  scenes: (n) => `${n} مشهد`,
  medianTitle: "لماذا الوسيط",
  medianBody: "بكسل واحد عبر شتاء واحد. السحب ساطعة والظلال داكنة؛ تحذفها طبقة الجودة، ووسيط ما تبقى يتجاهل ما فاتها من غبار.",
  clear: "مرور صافٍ",
  masked: "سحابة أو ظل، محذوف",
  median: "الوسيط",
  months: ["نوفمبر", "ديسمبر", "يناير", "فبراير", "مارس"],
  matchTitle: "مقياس ألوان واحد لأربعين عامًا",
  matchBody: "يرى كل مستشعر البحر والرمل نفسيهما بشكل مختلف. خط مستقيم عبر بقعتين لم يُبنَ عليهما شيء، البحر المفتوح والكثبان، يضع كل سنة على مقياس واحد.",
  matchX: "الانعكاس الأحمر كما يقيسه القمر الصناعي",
  matchY: "الأحمر على الشاشة",
  sea: "البحر",
  dunes: "الكثبان",
  illustration: "توضيح",
};

const es: HowCopy = {
  aboutSubtitle: "dos personas en Dubái, un mapa de cuarenta años",
  aboutViews: ["TI", "Arquitectura"],
  howSubtitle: "de las pasadas del satélite a una imagen por año",
  pipelineTitle: "De las escenas al fotograma",
  pipelineLede: "Cada fotograma del mapa se compone de decenas de pasadas de satélite durante un invierno. Seis pasos, iguales para cada año y cada lugar.",
  steps: [
    ["Pasadas", "Todas las pasadas de Landsat y Sentinel-2 sobre el lugar, de noviembre a marzo."],
    ["Sin nubes", "La banda de calidad de cada escena marca nubes y sombras; esos píxeles se descartan."],
    ["Un sensor", "Los colores de los Landsat antiguos se convierten a Landsat 8 para que coincidan."],
    ["Mediana", "En cada píxel, el valor central de las pasadas limpias: la bruma, los barcos y los coches desaparecen."],
    ["Ajuste de color", "El mar abierto y las dunas donde nadie construyó llevan cada año a una sola escala de color."],
    ["Fotograma", "Una imagen por año: comparar, timelapse y descargar."],
  ],
  scenesTitle: "Pasadas limpias por invierno",
  scenesBody: "Dubai Marina y Palm Jumeirah, escenas con menos del 20 % de nubes. Landsat 7 se averió en 2003 y los inviernos hasta 2013 son escasos: sus fotogramas usan el año entero.",
  series: ["Landsat 4–7", "Landsat 8–9", "Sentinel-2"],
  scenes: (n) => (n === 1 ? "1 escena" : `${n} escenas`),
  medianTitle: "Por qué la mediana",
  medianBody: "Un píxel a lo largo de un invierno. Las nubes salen claras y las sombras oscuras; la banda de calidad las descarta, y la mediana de lo que queda ignora la bruma que se le escapó.",
  clear: "pasada limpia",
  masked: "nube o sombra, descartada",
  median: "mediana",
  months: ["nov", "dic", "ene", "feb", "mar"],
  matchTitle: "Una escala de color para 40 años",
  matchBody: "Cada sensor ve el mismo mar y la misma arena de forma distinta. Una recta entre dos zonas donde nadie construyó, el mar abierto y las dunas, pone cada año en la misma escala.",
  matchX: "Reflectancia en rojo medida por el satélite",
  matchY: "Rojo en pantalla",
  sea: "mar",
  dunes: "dunas",
  illustration: "Ilustración",
};

const fr: HowCopy = {
  aboutSubtitle: "deux personnes à Dubaï, une carte de quarante ans",
  aboutViews: ["Informatique", "Architecture"],
  howSubtitle: "des passages du satellite à une image par an",
  pipelineTitle: "Des scènes à l’image",
  pipelineLede: "Chaque image de la carte est assemblée à partir de dizaines de passages satellite au cours d’un hiver. Six étapes, les mêmes pour chaque année et chaque lieu.",
  steps: [
    ["Passages", "Tous les passages de Landsat et de Sentinel-2 au-dessus du lieu, de novembre à mars."],
    ["Sans nuages", "La bande de qualité de chaque scène signale nuages et ombres ; ces pixels sont écartés."],
    ["Un capteur", "Les couleurs des anciens Landsat sont converties vers Landsat 8 pour que les satellites concordent."],
    ["Médiane", "Pour chaque pixel, la valeur du milieu des passages nets : brume, bateaux et voitures disparaissent."],
    ["Calage des couleurs", "La mer ouverte et les dunes où personne n’a construit ramènent chaque année à une seule échelle de couleurs."],
    ["Image", "Une image par an : comparaison, timelapse et téléchargement."],
  ],
  scenesTitle: "Passages nets par hiver",
  scenesBody: "Dubai Marina et Palm Jumeirah, scènes à moins de 20 % de nuages. Landsat 7 est tombé en panne en 2003, et les hivers jusqu’en 2013 sont maigres : leurs images couvrent toute l’année.",
  series: ["Landsat 4–7", "Landsat 8–9", "Sentinel-2"],
  scenes: (n) => (n <= 1 ? `${n} scène` : `${n} scènes`),
  medianTitle: "Pourquoi la médiane",
  medianBody: "Un pixel au fil d’un hiver. Les nuages sont clairs et les ombres sombres ; la bande de qualité les écarte, et la médiane du reste ignore la brume qu’elle a manquée.",
  clear: "passage net",
  masked: "nuage ou ombre, écarté",
  median: "médiane",
  months: ["nov.", "déc.", "janv.", "févr.", "mars"],
  matchTitle: "Une échelle de couleurs pour 40 ans",
  matchBody: "Chaque capteur voit la même mer et le même sable différemment. Une droite passant par deux zones où personne n’a construit, la mer ouverte et les dunes, place chaque année sur la même échelle.",
  matchX: "Réflectance dans le rouge mesurée par le satellite",
  matchY: "Rouge à l’écran",
  sea: "mer",
  dunes: "dunes",
  illustration: "Illustration",
};

const hi: HowCopy = {
  aboutSubtitle: "दुबई में दो लोग, चालीस साल का एक नक्शा",
  aboutViews: ["आईटी", "वास्तुकला"],
  howSubtitle: "उपग्रह के गुज़रने से हर साल की एक तस्वीर तक",
  pipelineTitle: "दृश्यों से फ़्रेम तक",
  pipelineLede: "नक्शे का हर फ़्रेम एक सर्दी में उपग्रह के दर्जनों चक्करों से बनता है। छह क़दम, हर साल और हर जगह के लिए एक जैसे।",
  steps: [
    ["चक्कर", "नवंबर से मार्च तक उस जगह के ऊपर Landsat और Sentinel-2 का हर चक्कर।"],
    ["बादल हटाना", "हर दृश्य का गुणवत्ता बैंड बादल और छाया चिह्नित करता है; वे पिक्सेल हटा दिए जाते हैं।"],
    ["एक सेंसर", "पुराने Landsat के रंग Landsat 8 के रंगों में बदले जाते हैं ताकि उपग्रह मेल खाएँ।"],
    ["माध्यिका", "हर पिक्सेल के लिए सभी साफ़ चक्करों का बीच का मान: धुंध, नावें और कारें हट जाती हैं।"],
    ["रंग मिलान", "खुला समुद्र और वे टीले जहाँ कुछ नहीं बना, हर साल को एक ही रंग पैमाने पर लाते हैं।"],
    ["फ़्रेम", "हर साल की एक तस्वीर: तुलना, टाइमलैप्स और डाउनलोड।"],
  ],
  scenesTitle: "हर सर्दी के साफ़ चक्कर",
  scenesBody: "दुबई मरीना और पाम जुमेराह, 20 % से कम बादल वाले दृश्य। Landsat 7 2003 में ख़राब हुआ, इसलिए 2013 तक की सर्दियाँ कम हैं: उनके फ़्रेम पूरे साल से बने हैं।",
  series: ["Landsat 4–7", "Landsat 8–9", "Sentinel-2"],
  scenes: (n) => `${n} दृश्य`,
  medianTitle: "माध्यिका क्यों",
  medianBody: "एक सर्दी में एक पिक्सेल। बादल चमकीले और छाया गहरी दिखती है; गुणवत्ता बैंड उन्हें हटाता है, और बचे हुए की माध्यिका छूटी हुई धुंध को नज़रअंदाज़ करती है।",
  clear: "साफ़ चक्कर",
  masked: "बादल या छाया, हटाया गया",
  median: "माध्यिका",
  months: ["नवं", "दिसं", "जन", "फ़र", "मार्च"],
  matchTitle: "40 साल के लिए एक रंग पैमाना",
  matchBody: "हर सेंसर वही समुद्र और रेत अलग तरह देखता है। ऐसी दो जगहों से गुज़रती सीधी रेखा जहाँ कुछ नहीं बना, खुला समुद्र और टीले, हर साल को एक ही पैमाने पर रखती है।",
  matchX: "उपग्रह द्वारा मापा गया लाल परावर्तन",
  matchY: "स्क्रीन पर लाल",
  sea: "समुद्र",
  dunes: "टीले",
  illustration: "उदाहरण",
};

const ur: HowCopy = {
  aboutSubtitle: "دبئی میں دو لوگ، چالیس سال کا ایک نقشہ",
  aboutViews: ["آئی ٹی", "فن تعمیر"],
  howSubtitle: "سیٹلائٹ کے گزرنے سے ہر سال کی ایک تصویر تک",
  pipelineTitle: "مناظر سے فریم تک",
  pipelineLede: "نقشے کا ہر فریم ایک سردی میں سیٹلائٹ کے درجنوں چکروں سے بنتا ہے۔ چھ مراحل، ہر سال اور ہر مقام کے لیے ایک جیسے۔",
  steps: [
    ["چکر", "نومبر سے مارچ تک اس مقام کے اوپر Landsat اور Sentinel-2 کا ہر چکر۔"],
    ["بادل ہٹانا", "ہر منظر کا معیار بینڈ بادل اور سائے کی نشاندہی کرتا ہے؛ وہ پکسل ہٹا دیے جاتے ہیں۔"],
    ["ایک سینسر", "پرانے Landsat کے رنگ Landsat 8 کے رنگوں میں بدلے جاتے ہیں تاکہ سیٹلائٹ میل کھائیں۔"],
    ["وسطانیہ", "ہر پکسل کے لیے تمام صاف چکروں کی درمیانی قدر: دھند، کشتیاں اور گاڑیاں غائب ہو جاتی ہیں۔"],
    ["رنگ ملانا", "کھلا سمندر اور وہ ٹیلے جہاں کچھ نہیں بنا، ہر سال کو ایک ہی رنگ پیمانے پر لاتے ہیں۔"],
    ["فریم", "ہر سال کی ایک تصویر: موازنہ، ٹائم لیپس اور ڈاؤن لوڈ۔"],
  ],
  scenesTitle: "ہر سردی کے صاف چکر",
  scenesBody: "دبئی مرینا اور پام جمیرا، 20 % سے کم بادل والے مناظر۔ Landsat 7 2003 میں خراب ہوا، اس لیے 2013 تک کی سردیاں کم ہیں: ان کے فریم پورے سال سے بنے ہیں۔",
  series: ["Landsat 4–7", "Landsat 8–9", "Sentinel-2"],
  scenes: (n) => `${n} مناظر`,
  medianTitle: "وسطانیہ کیوں",
  medianBody: "ایک سردی میں ایک پکسل۔ بادل روشن اور سائے گہرے دکھتے ہیں؛ معیار بینڈ انہیں ہٹاتا ہے، اور باقی کا وسطانیہ چھوٹ جانے والی دھند کو نظرانداز کرتا ہے۔",
  clear: "صاف چکر",
  masked: "بادل یا سایہ، ہٹایا گیا",
  median: "وسطانیہ",
  months: ["نومبر", "دسمبر", "جنوری", "فروری", "مارچ"],
  matchTitle: "40 سال کے لیے ایک رنگ پیمانہ",
  matchBody: "ہر سینسر وہی سمندر اور ریت مختلف دیکھتا ہے۔ ایسی دو جگہوں سے گزرتی سیدھی لکیر جہاں کچھ نہیں بنا، کھلا سمندر اور ٹیلے، ہر سال کو ایک ہی پیمانے پر رکھتی ہے۔",
  matchX: "سیٹلائٹ کا ناپا ہوا سرخ انعکاس",
  matchY: "اسکرین پر سرخ",
  sea: "سمندر",
  dunes: "ٹیلے",
  illustration: "مثال",
};

const zh: HowCopy = {
  aboutSubtitle: "迪拜的两个人，一张四十年的地图",
  aboutViews: ["信息技术", "建筑"],
  howSubtitle: "从卫星过境到每年一张影像",
  pipelineTitle: "从场景到画面",
  pipelineLede: "地图上的每一帧都由一个冬季里数十次卫星过境合成。六个步骤，每一年、每个地点都一样。",
  steps: [
    ["过境", "11 月至次年 3 月，Landsat 和 Sentinel-2 经过该地点的每一次过境。"],
    ["去云", "每景影像的质量波段标出云和阴影，这些像元被剔除。"],
    ["统一传感器", "旧的 Landsat 颜色换算到 Landsat 8，使各颗卫星一致。"],
    ["中位数", "每个像元取所有晴空过境的中间值：雾霾、船只和汽车随之消失。"],
    ["颜色匹配", "无人建设的开阔海面和内陆沙丘，把每一年对齐到同一色阶。"],
    ["画面", "每年一张影像：对比、延时视频和下载。"],
  ],
  scenesTitle: "每个冬季的晴空过境次数",
  scenesBody: "迪拜码头与朱美拉棕榈岛，云量低于 20% 的影像。Landsat 7 于 2003 年故障，因此 2013 年以前的冬季影像稀少：这些年份的画面取自全年。",
  series: ["Landsat 4–7", "Landsat 8–9", "Sentinel-2"],
  scenes: (n) => `${n} 景`,
  medianTitle: "为什么用中位数",
  medianBody: "一个像元在一个冬季里的数值。云偏亮、阴影偏暗；质量波段将其剔除，剩余数值的中位数还能忽略漏掉的雾霾。",
  clear: "晴空过境",
  masked: "云或阴影，已剔除",
  median: "中位数",
  months: ["11月", "12月", "1月", "2月", "3月"],
  matchTitle: "40 年同一色阶",
  matchBody: "不同传感器看到的同一片海和沙并不相同。一条穿过两处无人建设区域（开阔海面和沙丘）的直线，把每一年放到同一色阶上。",
  matchX: "卫星测得的红光反射率",
  matchY: "屏幕上的红色",
  sea: "海面",
  dunes: "沙丘",
  illustration: "示意",
};

const COPY: Record<Locale, HowCopy> = { en, ru, ar, es, fr, hi, ur, zh };

export function howCopy(locale: Locale): HowCopy {
  return COPY[locale] ?? en;
}
