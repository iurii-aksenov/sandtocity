import cover from "./places-cover.json";
import type { Locale } from "./locale";

/** The cover of Places, drawn by pipeline/scripts/places_cover.py (the numbers in the JSON are its output). */
type Triple = [x: number, y: number, r: number];
export type CoverCutData = {
  id: string;
  lng: number;
  lat: number;
  /** Radius of the circle on the ground. */
  km: number;
  date: string;
  metres: number;
  /** The place page it opens. */
  place: string;
  v: string;
  tint: string;
  /** Centre of the hole, percent of the map. */
  map: [number, number];
  /** Centre and radius in the pile, hundredths of the cover's width. */
  desk: Triple;
  phone: Triple;
};

const DATA = cover as unknown as {
  map: { v: string; date: string; ratio: number; phone: [number, number] };
  height: { desk: number; phone: number };
  cuts: CoverCutData[];
};

export const COVER_MAP = DATA.map;
export const COVER_HEIGHT = DATA.height;
export const COVER_CUTS = DATA.cuts;

type CutId =
  | "palm" | "world" | "burj" | "solar" | "hatta" | "abudhabi" | "jubail" | "yas" | "port" | "butinah" | "sirbaniyas" | "barakah"
  | "refinery" | "liwa" | "dunes" | "hafeet" | "faya" | "wheat" | "uaq" | "zorah" | "marjan" | "jais" | "tanks";

/** What each circle shows. Closer than the place's own name: the solar park, not the desert round it. */
const CUT_NAMES: Record<Locale, Record<CutId, string>> = {
  en: {
    palm: "Palm Jumeirah", world: "The World", burj: "Burj Khalifa", solar: "Noor Abu Dhabi solar plant", hatta: "Hatta Dam",
    abudhabi: "Abu Dhabi", jubail: "Jubail mangroves", yas: "Yas Island", port: "Khalifa Port", butinah: "Bu Tinah shoals",
    sirbaniyas: "Sir Bani Yas", barakah: "Barakah nuclear plant", refinery: "Ruwais refinery", liwa: "Liwa Oasis",
    dunes: "Umm Al Zumul dunes", hafeet: "Jebel Hafeet", faya: "Jebel Faya", wheat: "Mleiha wheat farm", uaq: "Umm Al Quwain lagoon",
    zorah: "Al Zorah, Ajman", marjan: "Al Marjan Island", jais: "Jebel Jais", tanks: "Fujairah oil terminal",
  },
  ru: {
    palm: "Палм-Джумейра", world: "Острова «Мир»", burj: "Бурдж-Халифа", solar: "Солнечная станция Нур Абу-Даби", hatta: "Плотина Хатта",
    abudhabi: "Абу-Даби", jubail: "Мангры Джубайля", yas: "Остров Яс", port: "Порт Халифа", butinah: "Отмели Бу-Тина",
    sirbaniyas: "Сир-Бани-Яс", barakah: "АЭС «Барака»", refinery: "НПЗ Рувайс", liwa: "Оазис Лива",
    dunes: "Дюны Умм-эз-Зумуль", hafeet: "Джебель-Хафит", faya: "Джебель-Файя", wheat: "Пшеничные поля Млейхи", uaq: "Лагуна Умм-эль-Кайвайна",
    zorah: "Аз-Зора, Аджман", marjan: "Остров Аль-Марджан", jais: "Джебель-Джейс", tanks: "Нефтяной терминал Фуджейры",
  },
  ar: {
    palm: "نخلة جميرا", world: "جزر العالم", burj: "برج خليفة", solar: "محطة نور أبوظبي للطاقة الشمسية", hatta: "سد حتا",
    abudhabi: "أبوظبي", jubail: "أشجار القرم في الجبيل", yas: "جزيرة ياس", port: "ميناء خليفة", butinah: "مياه بوطينة الضحلة",
    sirbaniyas: "صير بني ياس", barakah: "محطة براكة للطاقة النووية", refinery: "مصفاة الرويس", liwa: "واحة ليوا",
    dunes: "كثبان أم الزمول", hafeet: "جبل حفيت", faya: "جبل الفاية", wheat: "مزرعة قمح مليحة", uaq: "خور أم القيوين",
    zorah: "الزوراء، عجمان", marjan: "جزيرة المرجان", jais: "جبل جيس", tanks: "محطة الفجيرة النفطية",
  },
  es: {
    palm: "Palm Jumeirah", world: "The World", burj: "Burj Khalifa", solar: "Planta solar Noor Abu Dhabi", hatta: "Presa de Hatta",
    abudhabi: "Abu Dabi", jubail: "Manglares de Jubail", yas: "Isla de Yas", port: "Puerto Khalifa", butinah: "Bajíos de Bu Tinah",
    sirbaniyas: "Sir Bani Yas", barakah: "Central nuclear de Barakah", refinery: "Refinería de Ruwais", liwa: "Oasis de Liwa",
    dunes: "Dunas de Umm Al Zumul", hafeet: "Jebel Hafeet", faya: "Jebel Faya", wheat: "Trigales de Mleiha", uaq: "Laguna de Umm Al Quwain",
    zorah: "Al Zorah, Ajmán", marjan: "Isla Al Marjan", jais: "Jebel Jais", tanks: "Terminal petrolera de Fuyaira",
  },
  fr: {
    palm: "Palm Jumeirah", world: "The World", burj: "Burj Khalifa", solar: "Centrale solaire Noor Abu Dhabi", hatta: "Barrage de Hatta",
    abudhabi: "Abou Dabi", jubail: "Mangroves de Jubail", yas: "Île de Yas", port: "Port Khalifa", butinah: "Hauts-fonds de Bu Tinah",
    sirbaniyas: "Sir Bani Yas", barakah: "Centrale nucléaire de Barakah", refinery: "Raffinerie de Ruwais", liwa: "Oasis de Liwa",
    dunes: "Dunes d’Umm Al Zumul", hafeet: "Djebel Hafeet", faya: "Djebel Faya", wheat: "Champs de blé de Mleiha", uaq: "Lagune d’Oumm al Qaïwaïn",
    zorah: "Al Zorah, Ajman", marjan: "Île Al Marjan", jais: "Djebel Jais", tanks: "Terminal pétrolier de Fujaïrah",
  },
  hi: {
    palm: "पाम जुमेराह", world: "द वर्ल्ड", burj: "बुर्ज ख़लीफ़ा", solar: "नूर अबू धाबी सौर संयंत्र", hatta: "हत्ता बाँध",
    abudhabi: "अबू धाबी", jubail: "जुबैल मैंग्रोव", yas: "यास द्वीप", port: "ख़लीफ़ा बंदरगाह", butinah: "बू तिनाह का उथला समुद्र",
    sirbaniyas: "सर बनी यास", barakah: "बराकाह परमाणु संयंत्र", refinery: "रुवैस रिफ़ाइनरी", liwa: "लीवा नख़लिस्तान",
    dunes: "उम्म अल ज़ुमूल के टीले", hafeet: "जबल हफ़ीत", faya: "जबल फ़ाया", wheat: "म्लेहा के गेहूँ के खेत", uaq: "उम्म अल क़ुवैन लैगून",
    zorah: "अल ज़ोरा, अजमान", marjan: "अल मरजान द्वीप", jais: "जबल जैस", tanks: "फ़ुजैरा तेल टर्मिनल",
  },
  ur: {
    palm: "پام جمیرا", world: "دی ورلڈ", burj: "برج خلیفہ", solar: "نور ابوظبی شمسی پلانٹ", hatta: "حتا ڈیم",
    abudhabi: "ابوظبی", jubail: "جبیل کے مینگروو", yas: "جزیرہ یاس", port: "خلیفہ بندرگاہ", butinah: "بو طینہ کا اتھلا سمندر",
    sirbaniyas: "صیر بنی یاس", barakah: "براکہ ایٹمی بجلی گھر", refinery: "الرویس ریفائنری", liwa: "لیوا نخلستان",
    dunes: "ام الزمول کے ٹیلے", hafeet: "جبل حفیت", faya: "جبل الفایہ", wheat: "ملیحہ کے گندم کے کھیت", uaq: "ام القیوین کی جھیل",
    zorah: "الزوراء، عجمان", marjan: "جزیرہ المرجان", jais: "جبل جیس", tanks: "فجیرہ آئل ٹرمینل",
  },
  zh: {
    palm: "朱美拉棕榈岛", world: "世界群岛", burj: "哈利法塔", solar: "努尔阿布扎比太阳能电站", hatta: "哈塔大坝",
    abudhabi: "阿布扎比", jubail: "朱拜勒岛红树林", yas: "亚斯岛", port: "哈利法港", butinah: "布提纳浅滩",
    sirbaniyas: "萨巴尼亚斯岛", barakah: "巴拉卡核电站", refinery: "鲁韦斯炼油厂", liwa: "利瓦绿洲",
    dunes: "乌姆祖穆勒沙丘", hafeet: "哈菲特山", faya: "法亚山", wheat: "姆莱哈麦田", uaq: "乌姆盖万潟湖",
    zorah: "阿治曼佐拉", marjan: "马尔詹岛", jais: "杰贝尔杰斯山", tanks: "富查伊拉石油码头",
  },
};

export function cutName(locale: Locale, id: string): string {
  return CUT_NAMES[locale][id as CutId];
}

/** Under the map: whose picture it is, and what the circles are. */
const CUTOUTS: Record<Locale, (n: number) => string> = {
  en: (n) => `${n} cut-outs, each from its place on the map`,
  ru: (n) => `${n} вырезов, каждый со своего места на карте`,
  ar: (n) => `${n} قصاصة، كل منها من مكانها على الخريطة`,
  es: (n) => `${n} recortes, cada uno de su lugar en el mapa`,
  fr: (n) => `${n} découpes, chacune à sa place sur la carte`,
  hi: (n) => `${n} टुकड़े, हर एक नक़्शे पर अपनी जगह से`,
  ur: (n) => `${n} تراشے، ہر ایک نقشے پر اپنی جگہ سے`,
  zh: (n) => `${n} 个圆形取景，各自来自地图上的位置`,
};

function years(metres: number): string {
  const list = COVER_CUTS.filter((c) => c.metres === metres).map((c) => c.date.slice(0, 4)).sort();
  const first = list[0];
  const last = list[list.length - 1];
  return first === last ? first : `${first}–${last}`;
}

/** The credit the licences ask for: names of satellites and archives stay in Latin. */
export function coverCaption(locale: Locale): { what: string; credit: string } {
  // The credit is Latin in every language, so its date is too.
  const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${COVER_MAP.date}T00:00:00Z`),
  );
  return {
    what: CUTOUTS[locale](COVER_CUTS.length),
    credit: `NASA Terra / MODIS, ${day} · Copernicus Sentinel-2, ${years(10)} · Satellogic EarthView (CC BY 4.0), ${years(1)}`,
  };
}
