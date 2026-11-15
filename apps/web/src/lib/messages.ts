import type { Locale } from "./locale";
import { SITE } from "./site";

function ruPlural(n: number, one: string, few: string, many: string): string {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

const ruWinters = (n: number) => `${n} ${ruPlural(n, "зима", "зимы", "зим")}`;
const arWinters = (n: number) => (n === 1 ? "شتاء واحد" : n === 2 ? "شتاءان" : `${n} فصول شتاء`);

export type Messages = {
  srTitle: string;
  modes: { swipe: string; animate: string; photos: string };
  allUae: string;
  uae: string;
  photosHint: string;
  downloadGif: string;
  downloadImage: (year: number) => string;
  downloadPhoto: string;
  play: string;
  pause: string;
  scrub: string;
  compare: string;
  mapLabel: string;
  dashed: string;
  openOriginal: string;
  how: string;
  about: string;
  places: string;
  photoCredit: string;
  close: string;
  shotFrom: string;
  lookingAt: string;
  credit: string;
  video: string;
  watch: string;
  source: string;
  back: string;
  notAffiliated: string;
  photosCount: (n: number) => string;
  winters: (n: number) => string;
  searchPlaceholder: string;
  searchButton: string;
  searching: string;
  searchOpen: string;
  noMatches: string;
  severalMatches: string;
  poBox: string;
  makaniMiss: string;
  yourPlace: string;
  outsideTile: string;
  openNearest: string;
  share: string;
  shareTitle: string;
  shareVia: string;
  copy: string;
  copied: string;
  shareCopyText: string;
  shareCopiedText: string;
  shareCopyCoords: string;
  shareMaps: string;
  shareOsm: string;
  shareInstagram: string;
  shareInstagramHint: string;
  shareEmail: string;
  shareDownload: string;
  shareCredits: string;
  zoomIn: string;
  zoomOut: string;
  zoomReset: string;
  now: string;
  nowOption: string;
  swapSides: string;
  leftSide: string;
  rightSide: string;
  dragHint: string;
  /** Short unit after a pixel size: "m", "м", "米". */
  metreUnit: string;
  howPage: {
    title: string;
    lede: string;
    modesTitle: string;
    swipe: string;
    animate: string;
    photos: string;
    search: string;
    sourcesTitle: string;
    srcLandsat: string;
    srcSentinel: string;
    srcNow: string;
    srcPhotos: string;
    yearTitle: string;
    yearBody: string;
    sharpTitle: string;
    sharpBody: string;
    coverageTitle: string;
    /** Counted from the catalogue, so it stays true as tiles are added. */
    coverageBody: (places: number, dubai: number) => string;
    reuseTitle: string;
    reuseBody: string;
    open: string;
  };
  /** Titles, descriptions and alt text for search and link previews. */
  seo: {
    siteTitle: string;
    siteDescription: string;
    ogAlt: string;
    aboutDescription: string;
    howDescription: string;
    /** FAQ questions for /how-it-works: sources, frame year, sharpness, coverage, reuse. */
    faq: [string, string, string, string, string];
    placeTitle: (name: string, first: number, last: number) => string;
    placeDescription: (name: string, emirate: string, winters: number, first: number, last: number) => string;
    placeImageAlt: (name: string, first: number, last: number) => string;
    shareDescription: (name: string, emirate: string, before: number, last: number, first: number) => string;
  };
  placesPage: {
    title: (places: number, first: number, last: number) => string;
    description: string;
    cardAlt: (name: string, emirate: string, year: number) => string;
    h1: (name: string, first: number, last: number) => string;
    lede: (winters: number, emirate: string) => string;
    frameAlt: (name: string, emirate: string, year: number, label: string, metres: number) => string;
    metres: (n: number) => string;
    swipe: (before: number, after: number) => string;
    play: string;
    downloadGif: string;
    everyWinter: string;
    compareWith: (last: number) => string;
    facts: string;
    emirate: string;
    centre: string;
    years: string;
    landsat: string;
    sentinel: string;
    frameYear: string;
    frameYearBody: (last: number) => string;
    more: string;
    open: string;
  };
  aboutPage: {
    title: string;
    lede: string;
    ideaTitle: string;
    idea: string;
    /** Why the site is in many languages. */
    languages: string;
    yuriiName: string;
    yuriiRole: string;
    yuriiBio: string;
    arinaName: string;
    arinaRole: string;
    arinaBio: string;
    linkedin: string;
    open: string;
  };
};

const en: Messages = {
  srTitle: "Sand to City — all seven Emirates from space, then and now",
  modes: { swipe: "Swipe", animate: "Animate", photos: "Photos" },
  allUae: "All UAE",
  uae: "United Arab Emirates",
  photosHint: "All 7 Emirates · tap a pin for camera → subject",
  downloadGif: "Timelapse · GIF",
  downloadImage: (year) => `Frame ${year} · JPG`,
  downloadPhoto: "Photo · JPG",
  play: "Play",
  pause: "Pause",
  scrub: "Timeline",
  compare: "Before and after comparison",
  mapLabel: "Map of photo places across the UAE",
  dashed: "Dashed line = camera → subject.",
  openOriginal: "Open original",
  how: "How it works",
  about: "About",
  places: "Places",
  photoCredit: "Photos © their authors",
  close: "Close",
  shotFrom: "Shot from",
  lookingAt: "Looking at",
  credit: "Credit",
  video: "Video",
  watch: "Watch on Wikimedia Commons",
  source: "Source on Wikimedia Commons",
  back: "Back to the map",
  notAffiliated: "Not affiliated with any government body.",
  photosCount: (n) => `${n} photos`,
  winters: (n) => (n === 1 ? "1 winter" : `${n} winters`),
  searchPlaceholder: "Tower, community, Makani, or coordinates",
  searchButton: "Find",
  searching: "Searching…",
  searchOpen: "Search a place",
  noMatches: "Nothing in the UAE under that name.",
  severalMatches: "A few places match. Pick the right one.",
  poBox: "A PO Box is not a place. Try the building, tower, or community.",
  makaniMiss: "That Makani number was not found.",
  yourPlace: "Your place on this frame",
  outsideTile: "No winter frames here yet. The live picture still shows this address.",
  openNearest: "Nearest frames",
  share: "Share",
  shareTitle: "Share or download",
  shareVia: "Share via…",
  copy: "Copy",
  copied: "Copied",
  shareCopyText: "Copy caption",
  shareCopiedText: "Caption copied",
  shareCopyCoords: "Copy coordinates",
  shareMaps: "Google Maps",
  shareOsm: "OpenStreetMap",
  shareInstagram: "Instagram",
  shareInstagramHint: "Instagram takes no links. The caption is copied: download the frame and paste the caption with it.",
  shareEmail: "Email",
  shareDownload: "Download",
  shareCredits: "Credit line to keep with the picture",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  zoomReset: "Reset zoom",
  now: "Now",
  nowOption: "Now · 0.5 m",
  swapSides: "Swap sides",
  leftSide: "Left side",
  rightSide: "Right side",
  dragHint: "drag the line",
  metreUnit: "m",
  howPage: {
    title: "How it works",
    lede: "Every frame is made from real satellite pictures of one winter. Put two winters side by side or play them all in a row. Old photos of the same places are in a separate mode.",
    modesTitle: "Three ways to look",
    swipe: "Swipe. The left side is an old winter, the right side is today. Drag the line across the picture. Change either year in the panel at the bottom.",
    animate: "Animate. Every winter in order, from 1990 to 2026. Press play or drag along the timeline. A gap on the timeline is a year with no clean picture.",
    photos: "Photos. Historical photos from all seven emirates, each pinned where it was taken. The dashed line runs from the camera to what it shows.",
    search: "Search takes a tower, community, Makani number or coordinates and drops a pin on the frames.",
    sourcesTitle: "Where the pictures come from",
    srcLandsat: "1990–2015: Landsat 5, 7 and 8 (NASA / USGS). One pixel is 30 m, about a villa with its garden.",
    srcSentinel: "2016–2026: Copernicus Sentinel-2 (ESA). One pixel is 10 m, enough for streets and blocks.",
    srcNow: "“Now”: Esri World Imagery, about 0.5 m in cities. It loads live from Esri and is not stored on this site.",
    srcPhotos: "Photos: Wikimedia Commons and NASA, all under open licences. The author and licence are on every card.",
    yearTitle: "What a frame year means",
    yearBody:
      "A frame is the median of every clear picture from 1 November to 31 March, when there is the least dust and cloud. The year is the March the winter ends in: 2026 means November 2025 to March 2026. Winter 2027 started on 1 November 2026 and is not in yet.",
    sharpTitle: "Why old years look soft",
    sharpBody:
      "A 30 m pixel cannot show a single house, only the shape of a district, a road or a new island. Landsat 7 pictures from 2004 to 2012 also carry faint stripes over the sea: the satellite’s scan corrector failed in 2003, and the gaps are filled from other passes of the same winter.",
    coverageTitle: "What it covers",
    coverageBody: (places, dubai) =>
      `${places} places, at least one in every emirate, ${dubai} of them in Dubai: the coast, the creeks and old towns, and the districts that grew out of empty sand. The whole country comes next.`,
    reuseTitle: "Using the pictures",
    reuseBody:
      "Download any frame or timelapse and post it. Keep the credit line with it: Landsat courtesy of NASA / USGS, contains modified Copernicus Sentinel data. The “Now” picture belongs to Esri and its partners: link to it, do not copy it.",
    open: "Open the map",
  },
  seo: {
    siteTitle: SITE.title,
    siteDescription: SITE.description,
    ogAlt: "Dubai Marina and Palm Jumeirah from space, then and now side by side",
    aboutDescription: "Who made Sand to City and why: Yurii Aksenov and Arina Borovik, Dubai.",
    howDescription: "Coverage, resolution and what Sand to City can show across the UAE.",
    faq: [
      "Where do the satellite pictures come from?",
      "What does a frame year mean?",
      "Why do the old years look blurry?",
      "Which places in the UAE does Sand to City cover?",
      "Can I reuse the pictures?",
    ],
    placeTitle: (name, first, last) => `${name} from space, ${first} vs ${last}`,
    placeDescription: (name, emirate, winters, first, last) =>
      `Satellite before/after and timelapse of ${name}, ${emirate}: ${winters} winters from ${first} to ${last}. Landsat 30 m until 2015, Sentinel-2 10 m from 2016. Free to share.`,
    placeImageAlt: (name, first, last) => `${name} from space, ${first} and ${last} side by side`,
    shareDescription: (name, emirate, before, last, first) =>
      `Drag the line to compare ${name}, ${emirate}, in ${before} and ${last}. Real satellite pictures of every winter since ${first}.`,
  },
  placesPage: {
    title: (places, first, last) => `UAE from space: ${places} places, ${first} to ${last}`,
    description:
      "Satellite before/after and timelapse of Dubai Marina, Palm Jumeirah, Downtown Dubai, Abu Dhabi, Sharjah, Ajman, Umm Al Quwain, Ras Al Khaimah and Fujairah. Every winter since 1990.",
    cardAlt: (name, emirate, year) => `${name}, ${emirate}, from space in ${year}`,
    h1: (name, first, last) => `${name} from space, ${first} to ${last}`,
    lede: (winters, emirate) => `${winters} cloud-free winters of real satellite pictures, ${emirate}, United Arab Emirates.`,
    frameAlt: (name, emirate, year, label, metres) =>
      `${name}, ${emirate}, satellite picture of winter ${year} (${label}, ${metres} m per pixel)`,
    metres: (n) => `${n} m`,
    swipe: (before, after) => `Swipe ${before} ↔ ${after}`,
    play: "Play the timelapse",
    downloadGif: "Download GIF",
    everyWinter: "Every winter on the map",
    compareWith: (last) => `Compare any year with ${last}.`,
    facts: "Facts",
    emirate: "Emirate",
    centre: "Centre",
    years: "Years",
    landsat: "Landsat (30 m)",
    sentinel: "Sentinel-2 (10 m)",
    frameYear: "Frame year",
    frameYearBody: (last) => `Median of clear pictures from 1 November to 31 March; ${last} means Nov ${last - 1} – Mar ${last}.`,
    more: "More places in the UAE",
    open: "Open the map",
  },
  aboutPage: {
    title: "About",
    lede: "Sand to City is a project by Yurii Aksenov and Arina Borovik. We live in Dubai. Yurii works in IT, Arina is an architect, and we wanted to make something together that needs both.",
    ideaTitle: "Why we made it",
    idea:
      "Dubai grew from sand into a city within one lifetime. We wanted to see that from space, in all seven emirates, using open satellite data that anyone can check. Pick a place, move through the years and watch it being built.",
    languages: "The site is in eight languages so that everyone who lives in the UAE can see for themselves how much the Emirates have built.",
    yuriiName: "Yurii Aksenov",
    yuriiRole: "Acting CTO, Emex DWC · Dubai",
    yuriiBio:
      "Software engineer with ten years in backend development and engineering management. Acting CTO at Emex DWC. Built the satellite pipeline and the site.",
    arinaName: "Arina Borovik",
    arinaRole: "Architecture Specialist, Loci architecture + design · Dubai",
    arinaBio:
      "Architecture Specialist at Loci architecture + design in Dubai since 2023, before that worked in Moscow. Studied architecture at USPTU. Went through every frame and knows many of these buildings from work.",
    linkedin: "LinkedIn",
    open: "Open the map",
  },
};

const ru: Messages = {
  srTitle: "Sand to City — все семь эмиратов из космоса, тогда и сейчас",
  modes: { swipe: "Сравнение", animate: "Ролик", photos: "Фото" },
  allUae: "Все ОАЭ",
  uae: "Объединённые Арабские Эмираты",
  photosHint: "Все 7 эмиратов · нажмите пин: камера → объект",
  downloadGif: "Ролик · GIF",
  downloadImage: (year) => `Кадр ${year} · JPG`,
  downloadPhoto: "Фото · JPG",
  play: "Пуск",
  pause: "Пауза",
  scrub: "Шкала лет",
  compare: "Сравнение «до» и «после»",
  mapLabel: "Карта мест съёмки по ОАЭ",
  dashed: "Пунктир — от камеры к объекту.",
  openOriginal: "Оригинал",
  how: "Как это устроено",
  about: "О проекте",
  places: "Места",
  photoCredit: "Фото © авторов",
  close: "Закрыть",
  shotFrom: "Откуда",
  lookingAt: "Куда",
  credit: "Автор",
  video: "Видео",
  watch: "Смотреть на Wikimedia Commons",
  source: "Источник на Wikimedia Commons",
  back: "К карте",
  notAffiliated: "Не связано ни с одним государственным органом.",
  photosCount: (n) => `${n} фото`,
  winters: ruWinters,
  searchPlaceholder: "Башня, район, Makani или координаты",
  searchButton: "Найти",
  searching: "Ищем…",
  searchOpen: "Найти место",
  noMatches: "В ОАЭ так ничего не нашлось.",
  severalMatches: "Подходит несколько мест. Выберите нужное.",
  poBox: "Абонентский ящик — это не точка на карте. Напишите башню, район или сообщество.",
  makaniMiss: "Такой номер Makani не найден.",
  yourPlace: "Ваше место на этом кадре",
  outsideTile: "Зимних кадров здесь пока нет. Живой снимок это место показывает.",
  openNearest: "Ближайшие кадры",
  share: "Поделиться",
  shareTitle: "Поделиться или скачать",
  shareVia: "Отправить через…",
  copy: "Копировать",
  copied: "Скопировано",
  shareCopyText: "Скопировать подпись",
  shareCopiedText: "Подпись скопирована",
  shareCopyCoords: "Скопировать координаты",
  shareMaps: "Google Карты",
  shareOsm: "OpenStreetMap",
  shareInstagram: "Instagram",
  shareInstagramHint: "Instagram не принимает ссылки. Подпись скопирована: скачайте кадр и вставьте подпись к нему.",
  shareEmail: "Почта",
  shareDownload: "Скачать",
  shareCredits: "Подпись об источниках, которую нужно оставить",
  zoomIn: "Приблизить",
  zoomOut: "Отдалить",
  zoomReset: "Сбросить масштаб",
  now: "Сейчас",
  nowOption: "Сейчас · 0,5 м",
  swapSides: "Поменять местами",
  leftSide: "Слева",
  rightSide: "Справа",
  dragHint: "тяните линию",
  metreUnit: "м",
  howPage: {
    title: "Как это устроено",
    lede: "Каждый кадр собран из настоящих спутниковых снимков одной зимы. Поставьте две зимы рядом или проиграйте все подряд. Старые фото тех же мест — в отдельном режиме.",
    modesTitle: "Три способа смотреть",
    swipe: "Сравнение. Слева старая зима, справа сегодняшний день. Тяните линию по снимку. Любой из двух годов меняется в панели внизу.",
    animate: "Ролик. Все зимы по порядку, с 1990 по 2026. Нажмите пуск или ведите по шкале. Пропуск на шкале — год без чистого снимка.",
    photos: "Фото. Исторические снимки из всех семи эмиратов, каждый на месте съёмки. Пунктир идёт от камеры к тому, что на фото.",
    search: "Поиск понимает башню, район, номер Makani или координаты и ставит пин на кадры.",
    sourcesTitle: "Откуда снимки",
    srcLandsat: "1990–2015: Landsat 5, 7 и 8 (NASA / USGS). Один пиксель — 30 м, примерно вилла с участком.",
    srcSentinel: "2016–2026: Copernicus Sentinel-2 (ESA). Один пиксель — 10 м, видно улицы и кварталы.",
    srcNow: "«Сейчас»: Esri World Imagery, в городах около 0,5 м. Грузится напрямую с Esri и на этом сайте не хранится.",
    srcPhotos: "Фото: Wikimedia Commons и NASA, все под открытыми лицензиями. Автор и лицензия указаны на каждой карточке.",
    yearTitle: "Что значит год кадра",
    yearBody:
      "Кадр — медиана всех ясных снимков с 1 ноября по 31 марта, когда меньше всего пыли и облаков. Год — это март, которым кончается зима: 2026 — это ноябрь 2025 – март 2026. Зима 2027 началась 1 ноября 2026 и ещё не собрана.",
    sharpTitle: "Почему старые годы мягче",
    sharpBody:
      "Пиксель 30 м не покажет отдельный дом, только форму района, дорогу или новый остров. На снимках Landsat 7 за 2004–2012 над морем видны слабые полосы: в 2003 году у спутника сломался корректор сканирования, и пропуски заполнены другими пролётами той же зимы.",
    coverageTitle: "Что покрыто",
    coverageBody: (places, dubai) =>
      `${places} ${ruPlural(places, "место", "места", "мест")}, хотя бы одно в каждом эмирате, из них ${dubai} в Дубае: побережье, бухты и старые города, а ещё районы, выросшие на пустом песке. Следующий шаг — вся страна.`,
    reuseTitle: "Как использовать снимки",
    reuseBody:
      "Любой кадр и ролик можно скачать и выложить. Оставьте рядом подпись: Landsat courtesy of NASA / USGS, contains modified Copernicus Sentinel data. Снимок «Сейчас» принадлежит Esri и партнёрам: на него можно дать ссылку, копировать нельзя.",
    open: "Открыть карту",
  },
  seo: {
    siteTitle: "Sand to City — все 7 эмиратов из космоса",
    siteDescription:
      "«До и после» и таймлапс по всем ОАЭ. Бесплатные снимки Landsat (30 м) и Sentinel-2 (10 м) и настоящие исторические фото на месте съёмки.",
    ogAlt: "Дубай Марина и Палм-Джумейра из космоса: тогда и сейчас рядом",
    aboutDescription: "Кто и зачем сделал Sand to City: Юрий Аксёнов и Арина Боровик, Дубай.",
    howDescription: "Покрытие, разрешение и что Sand to City может показать по всем ОАЭ.",
    faq: [
      "Откуда берутся спутниковые снимки?",
      "Что значит год кадра?",
      "Почему старые годы выглядят размыто?",
      "Какие места в ОАЭ есть на Sand to City?",
      "Можно ли использовать снимки?",
    ],
    placeTitle: (name, first, last) => `${name} из космоса, ${first} и ${last}`,
    placeDescription: (name, emirate, winters, first, last) =>
      `Спутниковые снимки «до и после» и таймлапс: ${name}, ${emirate}. ${ruWinters(winters)} с ${first} по ${last}. Landsat 30 м до 2015, Sentinel-2 10 м с 2016. Можно свободно делиться.`,
    placeImageAlt: (name, first, last) => `${name} из космоса: ${first} и ${last} рядом`,
    shareDescription: (name, emirate, before, last, first) =>
      `${name}, ${emirate}: тяните линию, чтобы сравнить ${before} и ${last} год. Настоящие спутниковые снимки каждой зимы с ${first} года.`,
  },
  placesPage: {
    title: (places, first, last) => `ОАЭ из космоса: ${places} ${ruPlural(places, "место", "места", "мест")}, ${first}–${last}`,
    description:
      "Спутниковые снимки «до и после» и таймлапсы Дубай Марины, Палм-Джумейры, Даунтауна, Абу-Даби, Шарджи, Аджмана, Умм-эль-Кайвайна, Рас-эль-Хаймы и Фуджейры. Каждая зима с 1990 года.",
    cardAlt: (name, emirate, year) => `${name}, ${emirate}, из космоса в ${year} году`,
    h1: (name, first, last) => `${name} из космоса, ${first}–${last}`,
    lede: (winters, emirate) => `${ruWinters(winters)} без облаков на настоящих спутниковых снимках, ${emirate}, Объединённые Арабские Эмираты.`,
    frameAlt: (name, emirate, year, label, metres) =>
      `${name}, ${emirate}: спутниковый снимок зимы ${year} (${label}, ${metres} м на пиксель)`,
    metres: (n) => `${n} м`,
    swipe: (before, after) => `Сравнить ${before} ↔ ${after}`,
    play: "Смотреть таймлапс",
    downloadGif: "Скачать GIF",
    everyWinter: "Каждая зима на карте",
    compareWith: (last) => `Сравните любой год с ${last}.`,
    facts: "Факты",
    emirate: "Эмират",
    centre: "Центр",
    years: "Годы",
    landsat: "Landsat (30 м)",
    sentinel: "Sentinel-2 (10 м)",
    frameYear: "Год кадра",
    frameYearBody: (last) => `Медиана ясных снимков с 1 ноября по 31 марта; ${last} — это ноябрь ${last - 1} – март ${last}.`,
    more: "Другие места в ОАЭ",
    open: "Открыть карту",
  },
  aboutPage: {
    title: "О проекте",
    lede: "Sand to City — проект Юрия Аксёнова и Арины Боровик. Мы живём в Дубае. Юрий работает в ИТ, Арина — архитектор, и нам захотелось сделать вместе что-то на стыке этих двух областей.",
    ideaTitle: "Зачем",
    idea:
      "Дубай за одну жизнь вырос из песка в город. Мы хотели посмотреть на это из космоса во всех семи эмиратах, на открытых спутниковых данных, которые может проверить любой. Выберите место, листайте годы и смотрите, как его строят.",
    languages: "Сайт на восьми языках, чтобы каждый, кто живёт в ОАЭ, мог своими глазами увидеть, как много построили Эмираты.",
    yuriiName: "Юрий Аксёнов",
    yuriiRole: "Acting CTO, Emex DWC · Дубай",
    yuriiBio:
      "Программист, десять лет в бэкенд-разработке и управлении командами. Acting CTO в Emex DWC. Сделал обработку спутниковых снимков и сайт.",
    arinaName: "Арина Боровик",
    arinaRole: "Architecture Specialist, Loci architecture + design · Дубай",
    arinaBio:
      "Architecture Specialist в Loci architecture + design в Дубае с 2023 года, до этого работала в Москве. Училась архитектуре в USPTU. Просмотрела каждый кадр, многие из этих зданий знает по работе.",
    linkedin: "LinkedIn",
    open: "Открыть карту",
  },
};

const ar: Messages = {
  srTitle: "من الرمل إلى المدينة — الإمارات السبع من الفضاء، آنذاك والآن",
  modes: { swipe: "مقارنة", animate: "تحريك", photos: "صور" },
  allUae: "كل الإمارات",
  uae: "الإمارات العربية المتحدة",
  photosHint: "الإمارات السبع · اضغط الدبوس: الكاميرا ← الموضوع",
  downloadGif: "فيديو قصير · GIF",
  downloadImage: (year) => `إطار ${year} · JPG`,
  downloadPhoto: "الصورة · JPG",
  play: "تشغيل",
  pause: "إيقاف",
  scrub: "الخط الزمني",
  compare: "مقارنة قبل وبعد",
  mapLabel: "خريطة مواقع الصور في الإمارات",
  dashed: "الخط المتقطع = الكاميرا ← الموضوع.",
  openOriginal: "الأصل",
  how: "كيف يعمل",
  about: "عن المشروع",
  places: "الأماكن",
  photoCredit: "الصور © أصحابها",
  close: "إغلاق",
  shotFrom: "من أين",
  lookingAt: "إلى أين",
  credit: "المصدر",
  video: "فيديو",
  watch: "شاهد على ويكيميديا كومنز",
  source: "المصدر على ويكيميديا كومنز",
  back: "العودة إلى الخريطة",
  notAffiliated: "غير تابع لأي جهة حكومية.",
  photosCount: (n) => `${n} صور`,
  winters: arWinters,
  searchPlaceholder: "برج أو منطقة أو مكاني أو إحداثيات",
  searchButton: "ابحث",
  searching: "جارٍ البحث…",
  searchOpen: "ابحث عن مكان",
  noMatches: "لا نتيجة بهذا الاسم في الإمارات.",
  severalMatches: "عدة أماكن تطابق. اختر الصحيح.",
  poBox: "صندوق البريد ليس مكانًا. جرّب البرج أو المنطقة.",
  makaniMiss: "رقم مكاني هذا غير موجود.",
  yourPlace: "مكانك على هذا الإطار",
  outsideTile: "لا إطارات شتوية هنا بعد. الصورة المباشرة ما زالت تُظهر هذا العنوان.",
  openNearest: "أقرب إطارات",
  share: "شارك",
  shareTitle: "شارك أو نزّل",
  shareVia: "شارك عبر…",
  copy: "نسخ",
  copied: "تم النسخ",
  shareCopyText: "انسخ النص",
  shareCopiedText: "تم نسخ النص",
  shareCopyCoords: "انسخ الإحداثيات",
  shareMaps: "خرائط غوغل",
  shareOsm: "OpenStreetMap",
  shareInstagram: "إنستغرام",
  shareInstagramHint: "إنستغرام لا يقبل الروابط. نُسخ النص: نزّل الإطار والصق النص معه.",
  shareEmail: "بريد",
  shareDownload: "تنزيل",
  shareCredits: "سطر المصادر الذي يبقى مع الصورة",
  zoomIn: "تكبير",
  zoomOut: "تصغير",
  zoomReset: "إعادة الضبط",
  now: "الآن",
  nowOption: "الآن · 0.5 م",
  swapSides: "تبديل الجانبين",
  leftSide: "اليسار",
  rightSide: "اليمين",
  dragHint: "اسحب الخط",
  metreUnit: "م",
  howPage: {
    title: "كيف يعمل",
    lede: "كل إطار مركّب من صور حقيقية التقطتها الأقمار الصناعية في شتاء واحد. ضع شتاءين جنبًا إلى جنب أو شغّلها كلها بالترتيب. الصور القديمة للأماكن نفسها في وضع منفصل.",
    modesTitle: "ثلاث طرق للمشاهدة",
    swipe: "مقارنة. على اليسار شتاء قديم، وعلى اليمين اليوم. اسحب الخط فوق الصورة. غيّر أيًّا من السنتين من اللوحة في الأسفل.",
    animate: "تحريك. كل فصول الشتاء بالترتيب من 1990 إلى 2026. اضغط تشغيل أو اسحب على الخط الزمني. الفجوة في الخط الزمني سنة بلا صورة صافية.",
    photos: "صور. لقطات تاريخية من الإمارات السبع، كل واحدة في مكان التقاطها. الخط المتقطع يمتد من الكاميرا إلى ما تُظهره.",
    search: "البحث يقبل برجًا أو منطقة أو رقم مكاني أو إحداثيات، ويضع دبوسًا على الإطارات.",
    sourcesTitle: "من أين تأتي الصور",
    srcLandsat: "1990–2015: لاندسات 5 و7 و8 (ناسا / هيئة المسح الجيولوجي الأمريكية). البكسل الواحد 30 م، أي فيلا بحديقتها تقريبًا.",
    srcSentinel: "2016–2026: كوبرنيكوس سنتينل-2 (وكالة الفضاء الأوروبية). البكسل الواحد 10 م، يكفي للشوارع والأحياء.",
    srcNow: "«الآن»: صور Esri World Imagery، نحو 0.5 م في المدن. تُحمَّل مباشرة من Esri ولا تُخزَّن على هذا الموقع.",
    srcPhotos: "الصور: ويكيميديا كومنز وناسا، كلها برخص مفتوحة. اسم المؤلف والرخصة على كل بطاقة.",
    yearTitle: "ماذا تعني سنة الإطار",
    yearBody:
      "الإطار هو الوسيط لكل الصور الصافية من 1 نوفمبر إلى 31 مارس، حين يقل الغبار والغيوم. السنة هي مارس الذي ينتهي فيه الشتاء: 2026 تعني نوفمبر 2025 إلى مارس 2026. شتاء 2027 بدأ في 1 نوفمبر 2026 ولم يُضَف بعد.",
    sharpTitle: "لماذا تبدو السنوات القديمة أقل حدة",
    sharpBody:
      "بكسل بحجم 30 م لا يُظهر بيتًا واحدًا، بل شكل الحي أو الطريق أو الجزيرة الجديدة. صور لاندسات 7 من 2004 إلى 2012 تحمل أيضًا خطوطًا خفيفة فوق البحر: تعطّل مصحح المسح في القمر عام 2003، وتُملأ الفجوات من مرورات أخرى في الشتاء نفسه.",
    coverageTitle: "ما الذي يغطيه",
    coverageBody: (places, dubai) =>
      `${places <= 10 ? `${places} أماكن` : `${places} مكانًا`}، مكان واحد على الأقل في كل إمارة، منها ${dubai} في دبي: الساحل والأخوار والبلدات القديمة، والأحياء التي نشأت على رمال خالية. الخطوة التالية هي الدولة كلها.`,
    reuseTitle: "استخدام الصور",
    reuseBody:
      "نزّل أي إطار أو فيديو قصير وانشره، مع إبقاء سطر المصادر: Landsat courtesy of NASA / USGS, contains modified Copernicus Sentinel data. صورة «الآن» ملك Esri وشركائها: ضع رابطًا إليها ولا تنسخها.",
    open: "افتح الخريطة",
  },
  seo: {
    siteTitle: "من الرمل إلى المدينة — الإمارات السبع من الفضاء",
    siteDescription:
      "قبل وبعد وفيديو متسارع في كل الإمارات. صور لاندسات (30 م) وسنتينل-2 (10 م) المجانية، وصور تاريخية حقيقية في أماكن التقاطها.",
    ogAlt: "دبي مارينا ونخلة جميرا من الفضاء، آنذاك والآن جنبًا إلى جنب",
    aboutDescription: "من صنع «من الرمل إلى المدينة» ولماذا: يوري أكسيونوف وأرينا بوروفيك، دبي.",
    howDescription: "التغطية والدقة وما يمكن أن يُظهره «من الرمل إلى المدينة» في الإمارات.",
    faq: [
      "من أين تأتي صور الأقمار الصناعية؟",
      "ماذا تعني سنة الإطار؟",
      "لماذا تبدو السنوات القديمة ضبابية؟",
      "ما الأماكن التي يغطيها الموقع في الإمارات؟",
      "هل يمكنني إعادة استخدام الصور؟",
    ],
    placeTitle: (name, first, last) => `${name} من الفضاء، ${first} مقابل ${last}`,
    placeDescription: (name, emirate, winters, first, last) =>
      `صور قبل وبعد وفيديو متسارع من الأقمار الصناعية لـ${name}، ${emirate}: ${arWinters(winters)} من ${first} إلى ${last}. لاندسات 30 م حتى 2015، وسنتينل-2 10 م منذ 2016. مجانية للمشاركة.`,
    placeImageAlt: (name, first, last) => `${name} من الفضاء، ${first} و${last} جنبًا إلى جنب`,
    shareDescription: (name, emirate, before, last, first) =>
      `اسحب الخط لمقارنة ${name}، ${emirate}، بين ${before} و${last}. صور حقيقية من الأقمار الصناعية لكل شتاء منذ ${first}.`,
  },
  placesPage: {
    title: (places, first, last) => `الإمارات من الفضاء: ${places} مكانًا، من ${first} إلى ${last}`,
    description:
      "صور قبل وبعد وفيديوهات متسارعة من الأقمار الصناعية لدبي مارينا ونخلة جميرا ووسط دبي وأبوظبي والشارقة وعجمان وأم القيوين ورأس الخيمة والفجيرة. كل شتاء منذ 1990.",
    cardAlt: (name, emirate, year) => `${name}، ${emirate}، من الفضاء عام ${year}`,
    h1: (name, first, last) => `${name} من الفضاء، من ${first} إلى ${last}`,
    lede: (winters, emirate) => `${arWinters(winters)} بلا غيوم في صور حقيقية من الأقمار الصناعية، ${emirate}، الإمارات العربية المتحدة.`,
    frameAlt: (name, emirate, year, label, metres) =>
      `${name}، ${emirate}: صورة القمر الصناعي لشتاء ${year} (${label}، ${metres} م لكل بكسل)`,
    metres: (n) => `${n} م`,
    swipe: (before, after) => `قارن ${before} ↔ ${after}`,
    play: "شغّل الفيديو المتسارع",
    downloadGif: "نزّل GIF",
    everyWinter: "كل شتاء على الخريطة",
    compareWith: (last) => `قارن أي سنة بعام ${last}.`,
    facts: "حقائق",
    emirate: "الإمارة",
    centre: "المركز",
    years: "السنوات",
    landsat: "لاندسات (30 م)",
    sentinel: "سنتينل-2 (10 م)",
    frameYear: "سنة الإطار",
    frameYearBody: (last) => `الوسيط للصور الصافية من 1 نوفمبر إلى 31 مارس؛ ${last} تعني نوفمبر ${last - 1} إلى مارس ${last}.`,
    more: "أماكن أخرى في الإمارات",
    open: "افتح الخريطة",
  },
  aboutPage: {
    title: "عن المشروع",
    lede: "من الرمل إلى المدينة مشروع يوري أكسيونوف وأرينا بوروفيك. نعيش في دبي. يوري يعمل في تقنية المعلومات، وأرينا مهندسة معمارية، وأردنا أن نصنع معًا شيئًا يحتاج إلى المجالين.",
    ideaTitle: "لماذا صنعناه",
    idea:
      "تحوّلت دبي من رمل إلى مدينة خلال عمر واحد. أردنا أن نرى ذلك من الفضاء في الإمارات السبع، ببيانات أقمار صناعية مفتوحة يستطيع أي شخص التحقق منها. اختر مكانًا وتنقّل بين السنوات وشاهده وهو يُبنى.",
    languages: "الموقع متاح بثماني لغات ليرى كل من يعيش في الدولة بعينيه حجم ما بنته الإمارات.",
    yuriiName: "يوري أكسيونوف",
    yuriiRole: "المدير التقني بالوكالة، Emex DWC · دبي",
    yuriiBio:
      "مهندس برمجيات، عشر سنوات في تطوير الأنظمة الخلفية وإدارة الفرق التقنية. مدير تقني بالوكالة في Emex DWC. بنى معالجة صور الأقمار الصناعية والموقع.",
    arinaName: "أرينا بوروفيك",
    arinaRole: "أخصائية عمارة، Loci architecture + design · دبي",
    arinaBio:
      "أخصائية عمارة في Loci architecture + design في دبي منذ 2023، وعملت قبل ذلك في موسكو. درست العمارة في USPTU. راجعت كل إطار، وتعرف كثيرًا من هذه المباني من عملها.",
    linkedin: "لينكدإن",
    open: "افتح الخريطة",
  },
};

const esWinters = (n: number) => (n === 1 ? "1 invierno" : `${n} inviernos`);
const frWinters = (n: number) => (n <= 1 ? `${n} hiver` : `${n} hivers`);

const es: Messages = {
  srTitle: "Sand to City — los siete emiratos desde el espacio, antes y ahora",
  modes: { swipe: "Comparar", animate: "Animación", photos: "Fotos" },
  allUae: "Todos los EAU",
  uae: "Emiratos Árabes Unidos",
  photosHint: "Los 7 emiratos · toca un marcador: cámara → lugar",
  downloadGif: "Timelapse · GIF",
  downloadImage: (year) => `Imagen ${year} · JPG`,
  downloadPhoto: "Foto · JPG",
  play: "Reproducir",
  pause: "Pausa",
  scrub: "Línea de tiempo",
  compare: "Comparación del antes y el después",
  mapLabel: "Mapa de los lugares de las fotos en los EAU",
  dashed: "Línea discontinua = cámara → lugar.",
  openOriginal: "Ver original",
  how: "Cómo funciona",
  about: "Acerca de",
  places: "Lugares",
  photoCredit: "Fotos © sus autores",
  close: "Cerrar",
  shotFrom: "Tomada desde",
  lookingAt: "Hacia",
  credit: "Autor",
  video: "Vídeo",
  watch: "Ver en Wikimedia Commons",
  source: "Fuente en Wikimedia Commons",
  back: "Volver al mapa",
  notAffiliated: "Sin relación con ningún organismo gubernamental.",
  photosCount: (n) => (n === 1 ? "1 foto" : `${n} fotos`),
  winters: esWinters,
  searchPlaceholder: "Torre, barrio, Makani o coordenadas",
  searchButton: "Buscar",
  searching: "Buscando…",
  searchOpen: "Buscar un lugar",
  noMatches: "No hay nada con ese nombre en los EAU.",
  severalMatches: "Hay varios lugares con ese nombre. Elige el correcto.",
  poBox: "Un apartado postal no es un lugar. Prueba con el edificio, la torre o el barrio.",
  makaniMiss: "No se encontró ese número Makani.",
  yourPlace: "Tu lugar en esta imagen",
  outsideTile: "Aquí todavía no hay imágenes de invierno. La imagen actual sí muestra esta dirección.",
  openNearest: "Imágenes más cercanas",
  share: "Compartir",
  shareTitle: "Compartir o descargar",
  shareVia: "Compartir con…",
  copy: "Copiar",
  copied: "Copiado",
  shareCopyText: "Copiar el texto",
  shareCopiedText: "Texto copiado",
  shareCopyCoords: "Copiar coordenadas",
  shareMaps: "Google Maps",
  shareOsm: "OpenStreetMap",
  shareInstagram: "Instagram",
  shareInstagramHint: "Instagram no admite enlaces. El texto ya está copiado: descarga la imagen y pega el texto al publicarla.",
  shareEmail: "Correo",
  shareDownload: "Descargar",
  shareCredits: "Créditos que deben acompañar a la imagen",
  zoomIn: "Acercar",
  zoomOut: "Alejar",
  zoomReset: "Restablecer el zoom",
  now: "Hoy",
  nowOption: "Hoy · 0,5 m",
  swapSides: "Intercambiar lados",
  leftSide: "Lado izquierdo",
  rightSide: "Lado derecho",
  dragHint: "arrastra la línea",
  metreUnit: "m",
  howPage: {
    title: "Cómo funciona",
    lede: "Cada imagen se compone de fotos reales de satélite de un invierno. Pon dos inviernos uno al lado del otro o míralos todos seguidos. Las fotos antiguas de esos mismos lugares están en un modo aparte.",
    modesTitle: "Tres formas de mirar",
    swipe: "Comparar. A la izquierda, un invierno antiguo; a la derecha, el de hoy. Arrastra la línea sobre la imagen. Puedes cambiar cualquiera de los dos años en el panel de abajo.",
    animate: "Animación. Todos los inviernos en orden, de 1990 a 2026. Pulsa reproducir o desliza por la línea de tiempo. Un hueco en la línea es un año sin ninguna imagen despejada.",
    photos: "Fotos. Fotos históricas de los siete emiratos, cada una en el lugar donde se tomó. La línea discontinua va de la cámara a lo que muestra la foto.",
    search: "La búsqueda acepta una torre, un barrio, un número Makani o coordenadas, y marca el punto en las imágenes.",
    sourcesTitle: "De dónde salen las imágenes",
    srcLandsat: "1990–2015: Landsat 5, 7 y 8 (NASA / USGS). Un píxel mide 30 m, más o menos una villa con su jardín.",
    srcSentinel: "2016–2026: Copernicus Sentinel-2 (ESA). Un píxel mide 10 m, suficiente para ver calles y manzanas.",
    srcNow: "«Hoy»: Esri World Imagery, unos 0,5 m en las ciudades. Se carga en directo desde Esri y no se guarda en este sitio.",
    srcPhotos: "Fotos: Wikimedia Commons y NASA, todas con licencias abiertas. El autor y la licencia aparecen en cada ficha.",
    yearTitle: "Qué significa el año de una imagen",
    yearBody:
      "Cada imagen es la mediana de todas las fotos despejadas del 1 de noviembre al 31 de marzo, cuando hay menos polvo y nubes. El año es el del mes de marzo en que termina el invierno: 2026 significa de noviembre de 2025 a marzo de 2026. El invierno de 2027 empezó el 1 de noviembre de 2026 y todavía no está incluido.",
    sharpTitle: "Por qué los años antiguos se ven borrosos",
    sharpBody:
      "Un píxel de 30 m no muestra una casa concreta, solo la forma de un barrio, una carretera o una isla nueva. Las imágenes de Landsat 7 de 2004 a 2012 tienen además unas rayas tenues sobre el mar: en 2003 se averió el corrector de líneas de barrido del satélite, y los huecos se rellenan con otras pasadas del mismo invierno.",
    coverageTitle: "Qué incluye",
    coverageBody: (places, dubai) =>
      `${places} lugares, al menos uno en cada emirato, ${dubai} de ellos en Dubái: la costa, las rías y los cascos antiguos, y los barrios que crecieron sobre arena vacía. Lo siguiente es el país entero.`,
    reuseTitle: "Cómo usar las imágenes",
    reuseBody:
      "Puedes descargar y publicar cualquier imagen o timelapse. Mantén estos créditos junto a la imagen: Landsat courtesy of NASA / USGS, contains modified Copernicus Sentinel data. La imagen «Hoy» pertenece a Esri y sus socios: puedes enlazarla, pero no copiarla.",
    open: "Abrir el mapa",
  },
  seo: {
    siteTitle: "Sand to City — los 7 emiratos desde el espacio",
    siteDescription:
      "Antes y después y timelapse de todos los EAU. Imágenes gratuitas de Landsat (30 m) y Sentinel-2 (10 m), y fotos históricas reales en el lugar donde se tomaron.",
    ogAlt: "Dubai Marina y Palm Jumeirah desde el espacio: antes y ahora, en paralelo",
    aboutDescription: "Quién hizo Sand to City y por qué: Yurii Aksenov y Arina Borovik, Dubái.",
    howDescription: "Cobertura, resolución y qué puede mostrar Sand to City en todos los EAU.",
    faq: [
      "¿De dónde salen las imágenes de satélite?",
      "¿Qué significa el año de una imagen?",
      "¿Por qué los años antiguos se ven borrosos?",
      "¿Qué lugares de los EAU incluye Sand to City?",
      "¿Puedo reutilizar las imágenes?",
    ],
    placeTitle: (name, first, last) => `${name} desde el espacio, ${first} y ${last}`,
    placeDescription: (name, emirate, winters, first, last) =>
      `Antes y después por satélite y timelapse de ${name}, ${emirate}: ${esWinters(winters)} de ${first} a ${last}. Landsat 30 m hasta 2015, Sentinel-2 10 m desde 2016. Libre para compartir.`,
    placeImageAlt: (name, first, last) => `${name} desde el espacio: ${first} y ${last} en paralelo`,
    shareDescription: (name, emirate, before, last, first) =>
      `Arrastra la línea para comparar ${name}, ${emirate}, en ${before} y en ${last}. Imágenes reales de satélite de cada invierno desde ${first}.`,
  },
  placesPage: {
    title: (places, first, last) => `Los EAU desde el espacio: ${places} lugares, ${first}–${last}`,
    description:
      "Antes y después por satélite y timelapse de Dubai Marina, Palm Jumeirah, Downtown Dubai, Abu Dabi, Sharjah, Ajmán, Umm al Qaywayn, Ras al Jaima y Fuyaira. Cada invierno desde 1990.",
    cardAlt: (name, emirate, year) => `${name}, ${emirate}, desde el espacio en ${year}`,
    h1: (name, first, last) => `${name} desde el espacio, ${first}–${last}`,
    lede: (winters, emirate) => `${esWinters(winters)} sin nubes en imágenes reales de satélite, ${emirate}, Emiratos Árabes Unidos.`,
    frameAlt: (name, emirate, year, label, metres) =>
      `${name}, ${emirate}: imagen de satélite del invierno de ${year} (${label}, ${metres} m por píxel)`,
    metres: (n) => `${n} m`,
    swipe: (before, after) => `Comparar ${before} ↔ ${after}`,
    play: "Ver el timelapse",
    downloadGif: "Descargar GIF",
    everyWinter: "Todos los inviernos en el mapa",
    compareWith: (last) => `Compara cualquier año con ${last}.`,
    facts: "Datos",
    emirate: "Emirato",
    centre: "Centro",
    years: "Años",
    landsat: "Landsat (30 m)",
    sentinel: "Sentinel-2 (10 m)",
    frameYear: "Año de la imagen",
    frameYearBody: (last) =>
      `Mediana de las imágenes despejadas del 1 de noviembre al 31 de marzo; ${last} significa de noviembre de ${last - 1} a marzo de ${last}.`,
    more: "Más lugares en los EAU",
    open: "Abrir el mapa",
  },
  aboutPage: {
    title: "Acerca de",
    lede: "Sand to City es un proyecto de Yurii Aksenov y Arina Borovik. Vivimos en Dubái. Yurii trabaja en tecnología, Arina es arquitecta, y queríamos hacer juntos un proyecto que necesitara las dos profesiones.",
    ideaTitle: "Por qué lo hicimos",
    idea:
      "Dubái pasó de la arena a la ciudad en lo que dura una vida. Queríamos verlo desde el espacio, en los siete emiratos, con datos abiertos de satélite que cualquiera puede comprobar. Elige un lugar, recorre los años y mira cómo se construye.",
    languages: "El sitio está en ocho idiomas para que cualquiera que viva en los EAU pueda ver con sus propios ojos todo lo que han construido los Emiratos.",
    yuriiName: "Yurii Aksenov",
    yuriiRole: "CTO en funciones, Emex DWC · Dubái",
    yuriiBio:
      "Ingeniero de software con diez años en desarrollo backend y dirección de equipos de ingeniería. CTO en funciones en Emex DWC. Hizo el procesamiento de las imágenes de satélite y el sitio web.",
    arinaName: "Arina Borovik",
    arinaRole: "Especialista en arquitectura, Loci architecture + design · Dubái",
    arinaBio:
      "Especialista en arquitectura en Loci architecture + design, en Dubái, desde 2023; antes trabajó en Moscú. Estudió arquitectura en la USPTU. Revisó cada imagen y conoce muchos de estos edificios por su trabajo.",
    linkedin: "LinkedIn",
    open: "Abrir el mapa",
  },
};

// French typography: no-break space before ":" and «», narrow no-break space before ; ? !
const fr: Messages = {
  srTitle: "Sand to City — les sept émirats vus de l’espace, hier et aujourd’hui",
  modes: { swipe: "Comparer", animate: "Animation", photos: "Photos" },
  allUae: "Tous les EAU",
  uae: "Émirats arabes unis",
  photosHint: "Les 7 émirats · touchez un repère\u00a0: appareil → sujet",
  downloadGif: "Timelapse · GIF",
  downloadImage: (year) => `Image ${year} · JPG`,
  downloadPhoto: "Photo · JPG",
  play: "Lecture",
  pause: "Pause",
  scrub: "Chronologie",
  compare: "Comparaison avant / après",
  mapLabel: "Carte des lieux de prise de vue aux EAU",
  dashed: "Pointillés = appareil → sujet.",
  openOriginal: "Voir l’original",
  how: "Comment ça marche",
  about: "À propos",
  places: "Lieux",
  photoCredit: "Photos © leurs auteurs",
  close: "Fermer",
  shotFrom: "Prise depuis",
  lookingAt: "Vers",
  credit: "Auteur",
  video: "Vidéo",
  watch: "Voir sur Wikimedia Commons",
  source: "Source sur Wikimedia Commons",
  back: "Retour à la carte",
  notAffiliated: "Aucun lien avec un organisme gouvernemental.",
  photosCount: (n) => (n <= 1 ? `${n} photo` : `${n} photos`),
  winters: frWinters,
  searchPlaceholder: "Tour, quartier, Makani ou coordonnées",
  searchButton: "Chercher",
  searching: "Recherche…",
  searchOpen: "Chercher un lieu",
  noMatches: "Aucun lieu de ce nom aux EAU.",
  severalMatches: "Plusieurs lieux correspondent. Choisissez le bon.",
  poBox: "Une boîte postale n’est pas un lieu. Essayez le bâtiment, la tour ou le quartier.",
  makaniMiss: "Ce numéro Makani est introuvable.",
  yourPlace: "Votre lieu sur cette image",
  outsideTile: "Pas encore d’images d’hiver ici. L’image actuelle montre tout de même cette adresse.",
  openNearest: "Images les plus proches",
  share: "Partager",
  shareTitle: "Partager ou télécharger",
  shareVia: "Partager via…",
  copy: "Copier",
  copied: "Copié",
  shareCopyText: "Copier la légende",
  shareCopiedText: "Légende copiée",
  shareCopyCoords: "Copier les coordonnées",
  shareMaps: "Google Maps",
  shareOsm: "OpenStreetMap",
  shareInstagram: "Instagram",
  shareInstagramHint:
    "Instagram n’accepte pas les liens. La légende est copiée\u00a0: téléchargez l’image et collez la légende en la publiant.",
  shareEmail: "E-mail",
  shareDownload: "Télécharger",
  shareCredits: "Mention de source à garder avec l’image",
  zoomIn: "Zoom avant",
  zoomOut: "Zoom arrière",
  zoomReset: "Réinitialiser le zoom",
  now: "Aujourd’hui",
  nowOption: "Aujourd’hui · 0,5\u00a0m",
  swapSides: "Inverser les côtés",
  leftSide: "Côté gauche",
  rightSide: "Côté droit",
  dragHint: "faites glisser la ligne",
  metreUnit: "m",
  howPage: {
    title: "Comment ça marche",
    lede: "Chaque image est composée de vraies vues satellite d’un hiver. Mettez deux hivers côte à côte ou faites-les défiler l’un après l’autre. Les vieilles photos des mêmes lieux sont dans un mode à part.",
    modesTitle: "Trois façons de regarder",
    swipe: "Comparer. À gauche, un hiver ancien\u202f; à droite, aujourd’hui. Faites glisser la ligne sur l’image. Vous pouvez changer l’une ou l’autre année dans le panneau du bas.",
    animate: "Animation. Tous les hivers dans l’ordre, de 1990 à 2026. Appuyez sur lecture ou faites glisser le long de la chronologie. Un trou dans la chronologie correspond à une année sans image dégagée.",
    photos: "Photos. Des photos historiques des sept émirats, chacune placée là où elle a été prise. Les pointillés vont de l’appareil à ce que montre la photo.",
    search: "La recherche accepte une tour, un quartier, un numéro Makani ou des coordonnées, et place un repère sur les images.",
    sourcesTitle: "D’où viennent les images",
    srcLandsat: "1990–2015\u00a0: Landsat 5, 7 et 8 (NASA / USGS). Un pixel fait 30\u00a0m, à peu près une villa avec son jardin.",
    srcSentinel: "2016–2026\u00a0: Copernicus Sentinel-2 (ESA). Un pixel fait 10\u00a0m, assez pour voir les rues et les pâtés de maisons.",
    srcNow:
      "«\u00a0Aujourd’hui\u00a0»\u00a0: Esri World Imagery, environ 0,5\u00a0m en ville. L’image est chargée en direct depuis Esri et n’est pas stockée sur ce site.",
    srcPhotos: "Photos\u00a0: Wikimedia Commons et NASA, toutes sous licence libre. L’auteur et la licence figurent sur chaque fiche.",
    yearTitle: "Ce que signifie l’année d’une image",
    yearBody:
      "Une image est la médiane de toutes les vues dégagées du 1er novembre au 31 mars, quand il y a le moins de poussière et de nuages. L’année est celle du mois de mars où l’hiver se termine\u00a0: 2026 veut dire de novembre 2025 à mars 2026. L’hiver 2027 a commencé le 1er novembre 2026 et n’est pas encore inclus.",
    sharpTitle: "Pourquoi les années anciennes sont floues",
    sharpBody:
      "Un pixel de 30\u00a0m ne montre pas une maison, seulement la forme d’un quartier, d’une route ou d’une nouvelle île. Les images Landsat 7 de 2004 à 2012 portent aussi de légères rayures sur la mer\u00a0: le correcteur de lignes de balayage du satellite est tombé en panne en 2003, et les trous sont comblés par d’autres passages du même hiver.",
    coverageTitle: "Ce qui est couvert",
    coverageBody: (places, dubai) =>
      `${places}\u00a0lieux, au moins un par émirat, dont ${dubai} à Dubaï\u00a0: la côte, les criques et les vieilles villes, et les quartiers sortis du sable. Le pays entier viendra ensuite.`,
    reuseTitle: "Réutiliser les images",
    reuseBody:
      "Vous pouvez télécharger et publier n’importe quelle image ou timelapse. Gardez cette mention de source avec l’image\u00a0: Landsat courtesy of NASA / USGS, contains modified Copernicus Sentinel data. L’image «\u00a0Aujourd’hui\u00a0» appartient à Esri et à ses partenaires\u00a0: vous pouvez faire un lien vers elle, mais pas la copier.",
    open: "Ouvrir la carte",
  },
  seo: {
    siteTitle: "Sand to City — les 7 émirats vus de l’espace",
    siteDescription:
      "Avant / après et timelapse sur tous les EAU. Images gratuites Landsat (30\u00a0m) et Sentinel-2 (10\u00a0m), et vraies photos historiques à l’endroit de la prise de vue.",
    ogAlt: "Dubai Marina et Palm Jumeirah vus de l’espace, hier et aujourd’hui côte à côte",
    aboutDescription: "Qui a fait Sand to City et pourquoi\u00a0: Yurii Aksenov et Arina Borovik, Dubaï.",
    howDescription: "Couverture, résolution et ce que Sand to City peut montrer sur tous les EAU.",
    faq: [
      "D’où viennent les images satellite\u202f?",
      "Que signifie l’année d’une image\u202f?",
      "Pourquoi les années anciennes sont-elles floues\u202f?",
      "Quels lieux des EAU Sand to City couvre-t-il\u202f?",
      "Puis-je réutiliser les images\u202f?",
    ],
    placeTitle: (name, first, last) => `${name} depuis l’espace, ${first} et ${last}`,
    placeDescription: (name, emirate, winters, first, last) =>
      `Avant / après satellite et timelapse\u00a0: ${name}, ${emirate}. ${frWinters(winters)} de ${first} à ${last}. Landsat 30\u00a0m jusqu’en 2015, Sentinel-2 10\u00a0m depuis 2016. À partager librement.`,
    placeImageAlt: (name, first, last) => `${name} depuis l’espace\u00a0: ${first} et ${last} côte à côte`,
    shareDescription: (name, emirate, before, last, first) =>
      `Faites glisser la ligne pour comparer ${name}, ${emirate}, en ${before} et en ${last}. De vraies images satellite de chaque hiver depuis ${first}.`,
  },
  placesPage: {
    title: (places, first, last) => `Les EAU depuis l’espace\u00a0: ${places} lieux, ${first}–${last}`,
    description:
      "Avant / après satellite et timelapse de Dubai Marina, Palm Jumeirah, Downtown Dubai, Abou Dabi, Charjah, Ajman, Oumm al Qaïwaïn, Ras el Khaïmah et Foujaïrah. Chaque hiver depuis 1990.",
    cardAlt: (name, emirate, year) => `${name}, ${emirate}, depuis l’espace en ${year}`,
    h1: (name, first, last) => `${name} depuis l’espace, ${first}–${last}`,
    lede: (winters, emirate) => `${frWinters(winters)} sans nuages, en vraies images satellite, ${emirate}, Émirats arabes unis.`,
    frameAlt: (name, emirate, year, label, metres) =>
      `${name}, ${emirate}\u00a0: image satellite de l’hiver ${year} (${label}, ${metres}\u00a0m par pixel)`,
    metres: (n) => `${n}\u00a0m`,
    swipe: (before, after) => `Comparer ${before} ↔ ${after}`,
    play: "Voir le timelapse",
    downloadGif: "Télécharger le GIF",
    everyWinter: "Chaque hiver sur la carte",
    compareWith: (last) => `Comparez n’importe quelle année avec ${last}.`,
    facts: "En bref",
    emirate: "Émirat",
    centre: "Centre",
    years: "Années",
    landsat: "Landsat (30\u00a0m)",
    sentinel: "Sentinel-2 (10\u00a0m)",
    frameYear: "Année de l’image",
    frameYearBody: (last) =>
      `Médiane des vues dégagées du 1er novembre au 31 mars\u202f; ${last} correspond à la période de novembre ${last - 1} à mars ${last}.`,
    more: "Autres lieux aux EAU",
    open: "Ouvrir la carte",
  },
  aboutPage: {
    title: "À propos",
    lede: "Sand to City est un projet de Yurii Aksenov et Arina Borovik. Nous vivons à Dubaï. Yurii travaille dans l’informatique, Arina est architecte, et nous voulions faire ensemble un projet qui demande les deux métiers.",
    ideaTitle: "Pourquoi ce projet",
    idea:
      "En une vie, Dubaï est passée du sable à la ville. Nous voulions voir cela depuis l’espace, dans les sept émirats, avec des données satellite ouvertes que chacun peut vérifier. Choisissez un lieu, parcourez les années et regardez-le se construire.",
    languages: "Le site existe en huit langues pour que chaque personne qui vit aux EAU puisse voir de ses propres yeux tout ce que les Émirats ont construit.",
    yuriiName: "Yurii Aksenov",
    yuriiRole: "CTO par intérim, Emex DWC · Dubaï",
    yuriiBio:
      "Ingénieur logiciel, dix ans de développement backend et de management d’équipes techniques. CTO par intérim chez Emex DWC. A développé le traitement des images satellite et le site.",
    arinaName: "Arina Borovik",
    arinaRole: "Spécialiste en architecture, Loci architecture + design · Dubaï",
    arinaBio:
      "Spécialiste en architecture chez Loci architecture + design à Dubaï depuis 2023, auparavant en poste à Moscou. A étudié l’architecture à l’USPTU. A passé en revue chaque image et connaît beaucoup de ces bâtiments par son travail.",
    linkedin: "LinkedIn",
    open: "Ouvrir la carte",
  },
};

const hiWinters = (n: number) => (n === 1 ? "1 सर्दी" : `${n} सर्दियाँ`);
const urWinters = (n: number) => (n === 1 ? "1 سردی" : `${n} سردیاں`);
const zhWinters = (n: number) => `${n} 个冬季`;

const hi: Messages = {
  srTitle: "Sand to City — अंतरिक्ष से सातों अमीरात, तब और अब",
  modes: { swipe: "तुलना", animate: "टाइमलैप्स", photos: "तस्वीरें" },
  allUae: "पूरा यूएई",
  uae: "संयुक्त अरब अमीरात",
  photosHint: "सभी 7 अमीरात · पिन दबाएँ: कैमरा → दृश्य",
  downloadGif: "टाइमलैप्स · GIF",
  downloadImage: (year) => `फ़्रेम ${year} · JPG`,
  downloadPhoto: "तस्वीर · JPG",
  play: "चलाएँ",
  pause: "रोकें",
  scrub: "समयरेखा",
  compare: "पहले और बाद की तुलना",
  mapLabel: "यूएई में तस्वीरों की जगहों का नक्शा",
  dashed: "बिंदीदार रेखा = कैमरा → दृश्य।",
  openOriginal: "मूल देखें",
  how: "यह कैसे काम करता है",
  about: "हमारे बारे में",
  places: "जगहें",
  photoCredit: "तस्वीरें © उनके लेखक",
  close: "बंद करें",
  shotFrom: "कहाँ से ली गई",
  lookingAt: "किस ओर",
  credit: "लेखक",
  video: "वीडियो",
  watch: "Wikimedia Commons पर देखें",
  source: "Wikimedia Commons पर स्रोत",
  back: "नक्शे पर वापस",
  notAffiliated: "किसी भी सरकारी संस्था से संबद्ध नहीं।",
  photosCount: (n) => (n === 1 ? "1 तस्वीर" : `${n} तस्वीरें`),
  winters: hiWinters,
  searchPlaceholder: "टावर, इलाका, Makani या निर्देशांक",
  searchButton: "खोजें",
  searching: "खोज रहे हैं…",
  searchOpen: "जगह खोजें",
  noMatches: "यूएई में इस नाम से कुछ नहीं मिला।",
  severalMatches: "कई जगहें मिलती हैं। सही वाली चुनें।",
  poBox: "PO Box कोई जगह नहीं है। इमारत, टावर या इलाके का नाम लिखें।",
  makaniMiss: "यह Makani नंबर नहीं मिला।",
  yourPlace: "इस फ़्रेम पर आपकी जगह",
  outsideTile: "यहाँ अभी सर्दियों के फ़्रेम नहीं हैं। आज की तस्वीर में यह पता फिर भी दिखता है।",
  openNearest: "सबसे पास के फ़्रेम",
  share: "शेयर करें",
  shareTitle: "शेयर करें या डाउनलोड करें",
  shareVia: "इसके ज़रिए शेयर करें…",
  copy: "कॉपी करें",
  copied: "कॉपी हो गया",
  shareCopyText: "कैप्शन कॉपी करें",
  shareCopiedText: "कैप्शन कॉपी हो गया",
  shareCopyCoords: "निर्देशांक कॉपी करें",
  shareMaps: "Google Maps",
  shareOsm: "OpenStreetMap",
  shareInstagram: "Instagram",
  shareInstagramHint: "Instagram लिंक नहीं लेता। कैप्शन कॉपी हो गया है: फ़्रेम डाउनलोड करें और उसके साथ कैप्शन पेस्ट करें।",
  shareEmail: "ईमेल",
  shareDownload: "डाउनलोड",
  shareCredits: "तस्वीर के साथ रखी जाने वाली क्रेडिट लाइन",
  zoomIn: "ज़ूम इन",
  zoomOut: "ज़ूम आउट",
  zoomReset: "ज़ूम रीसेट करें",
  now: "आज",
  nowOption: "आज · 0.5 मी",
  swapSides: "दोनों तरफ़ बदलें",
  leftSide: "बायाँ हिस्सा",
  rightSide: "दायाँ हिस्सा",
  dragHint: "रेखा खींचें",
  metreUnit: "मी",
  howPage: {
    title: "यह कैसे काम करता है",
    lede: "हर फ़्रेम एक सर्दी की असली सैटेलाइट तस्वीरों से बना है। दो सर्दियों को साथ-साथ रखें या सभी को क्रम से चलाएँ। इन्हीं जगहों की पुरानी तस्वीरें एक अलग मोड में हैं।",
    modesTitle: "देखने के तीन तरीके",
    swipe: "तुलना। बाईं ओर पुरानी सर्दी है, दाईं ओर आज। तस्वीर पर रेखा खींचें। नीचे के पैनल में दोनों में से कोई भी साल बदल सकते हैं।",
    animate: "टाइमलैप्स। 1990 से 2026 तक हर सर्दी क्रम से। चलाएँ दबाएँ या समयरेखा पर खींचें। समयरेखा में ख़ाली जगह का मतलब है कि उस साल कोई साफ़ तस्वीर नहीं है।",
    photos: "तस्वीरें। सातों अमीरात की ऐतिहासिक तस्वीरें, हर एक उसी जगह पर जहाँ वह ली गई थी। बिंदीदार रेखा कैमरे से उस चीज़ तक जाती है जो तस्वीर में है।",
    search: "खोज में टावर, इलाका, Makani नंबर या निर्देशांक लिखें; फ़्रेम पर पिन लग जाएगा।",
    sourcesTitle: "तस्वीरें कहाँ से आती हैं",
    srcLandsat: "1990–2015: Landsat 5, 7 और 8 (NASA / USGS)। एक पिक्सेल 30 मीटर का है, लगभग बगीचे वाला एक विला।",
    srcSentinel: "2016–2026: Copernicus Sentinel-2 (ESA)। एक पिक्सेल 10 मीटर का है, सड़कें और ब्लॉक देखने के लिए काफ़ी।",
    srcNow: "“आज”: Esri World Imagery, शहरों में लगभग 0.5 मीटर। यह सीधे Esri से लोड होती है और इस साइट पर सेव नहीं होती।",
    srcPhotos: "तस्वीरें: Wikimedia Commons और NASA, सभी खुले लाइसेंस के तहत। हर कार्ड पर लेखक और लाइसेंस लिखा है।",
    yearTitle: "फ़्रेम के साल का मतलब",
    yearBody:
      "फ़्रेम 1 नवंबर से 31 मार्च तक की सभी साफ़ तस्वीरों का मीडियन है, जब धूल और बादल सबसे कम होते हैं। साल वह मार्च है जिसमें सर्दी ख़त्म होती है: 2026 का मतलब नवंबर 2025 से मार्च 2026। 2027 की सर्दी 1 नवंबर 2026 को शुरू हुई और अभी शामिल नहीं है।",
    sharpTitle: "पुराने साल धुंधले क्यों दिखते हैं",
    sharpBody:
      "30 मीटर का पिक्सेल एक घर नहीं दिखा सकता, सिर्फ़ इलाके, सड़क या नए द्वीप का आकार। 2004 से 2012 तक की Landsat 7 तस्वीरों में समुद्र पर हल्की धारियाँ भी हैं: 2003 में सैटेलाइट का स्कैन लाइन करेक्टर ख़राब हो गया था, और ख़ाली जगहें उसी सर्दी की दूसरी तस्वीरों से भरी गई हैं।",
    coverageTitle: "क्या शामिल है",
    coverageBody: (places, dubai) =>
      `${places} जगहें, हर अमीरात में कम से कम एक, इनमें से ${dubai} दुबई में: तट, क्रीक और पुराने शहर, और ख़ाली रेत पर उभरे इलाके। आगे पूरा देश आएगा।`,
    reuseTitle: "तस्वीरों का इस्तेमाल",
    reuseBody:
      "कोई भी फ़्रेम या टाइमलैप्स डाउनलोड करके पोस्ट कर सकते हैं। उसके साथ यह क्रेडिट रखें: Landsat courtesy of NASA / USGS, contains modified Copernicus Sentinel data. “आज” वाली तस्वीर Esri और उसके पार्टनरों की है: उसका लिंक दें, कॉपी न करें।",
    open: "नक्शा खोलें",
  },
  seo: {
    siteTitle: "Sand to City — अंतरिक्ष से सभी 7 अमीरात",
    siteDescription:
      "पूरे यूएई की पहले/बाद की तस्वीरें और टाइमलैप्स। मुफ़्त Landsat (30 मी) और Sentinel-2 (10 मी) तस्वीरें, और असली ऐतिहासिक तस्वीरें उसी जगह पर जहाँ वे ली गईं।",
    ogAlt: "अंतरिक्ष से दुबई मरीना और पाम जुमेराह, तब और अब साथ-साथ",
    aboutDescription: "Sand to City किसने और क्यों बनाया: यूरी अक्सेनोव और अरीना बोरोविक, दुबई।",
    howDescription: "कवरेज, रिज़ॉल्यूशन और Sand to City पूरे यूएई में क्या दिखा सकता है।",
    faq: [
      "सैटेलाइट तस्वीरें कहाँ से आती हैं?",
      "फ़्रेम के साल का क्या मतलब है?",
      "पुराने साल धुंधले क्यों दिखते हैं?",
      "Sand to City यूएई की किन जगहों को दिखाता है?",
      "क्या मैं ये तस्वीरें दोबारा इस्तेमाल कर सकता हूँ?",
    ],
    placeTitle: (name, first, last) => `अंतरिक्ष से ${name}, ${first} और ${last}`,
    placeDescription: (name, emirate, winters, first, last) =>
      `${name}, ${emirate} की सैटेलाइट पहले/बाद की तस्वीरें और टाइमलैप्स: ${first} से ${last} तक ${hiWinters(winters)}। 2015 तक Landsat 30 मी, 2016 से Sentinel-2 10 मी। शेयर करने के लिए मुफ़्त।`,
    placeImageAlt: (name, first, last) => `अंतरिक्ष से ${name}: ${first} और ${last} साथ-साथ`,
    shareDescription: (name, emirate, before, last, first) =>
      `${name}, ${emirate} को ${before} और ${last} में देखने के लिए रेखा खींचें। ${first} से हर सर्दी की असली सैटेलाइट तस्वीरें।`,
  },
  placesPage: {
    title: (places, first, last) => `अंतरिक्ष से यूएई: ${places} जगहें, ${first}–${last}`,
    description:
      "दुबई मरीना, पाम जुमेराह, डाउनटाउन दुबई, अबू धाबी, शारजाह, अजमान, उम्म अल क़ुवैन, रास अल ख़ैमा और फ़ुजैरा की सैटेलाइट पहले/बाद की तस्वीरें और टाइमलैप्स। 1990 से हर सर्दी।",
    cardAlt: (name, emirate, year) => `अंतरिक्ष से ${name}, ${emirate}, ${year} में`,
    h1: (name, first, last) => `अंतरिक्ष से ${name}, ${first}–${last}`,
    lede: (winters, emirate) => `असली सैटेलाइट तस्वीरों में बिना बादलों की ${hiWinters(winters)}, ${emirate}, संयुक्त अरब अमीरात।`,
    frameAlt: (name, emirate, year, label, metres) =>
      `${name}, ${emirate}: ${year} की सर्दी की सैटेलाइट तस्वीर (${label}, ${metres} मी प्रति पिक्सेल)`,
    metres: (n) => `${n} मी`,
    swipe: (before, after) => `तुलना करें ${before} ↔ ${after}`,
    play: "टाइमलैप्स देखें",
    downloadGif: "GIF डाउनलोड करें",
    everyWinter: "नक्शे पर हर सर्दी",
    compareWith: (last) => `किसी भी साल की तुलना ${last} से करें।`,
    facts: "तथ्य",
    emirate: "अमीरात",
    centre: "केंद्र",
    years: "साल",
    landsat: "Landsat (30 मी)",
    sentinel: "Sentinel-2 (10 मी)",
    frameYear: "फ़्रेम का साल",
    frameYearBody: (last) => `1 नवंबर से 31 मार्च तक की साफ़ तस्वीरों का मीडियन; ${last} का मतलब नवंबर ${last - 1} – मार्च ${last}।`,
    more: "यूएई में और जगहें",
    open: "नक्शा खोलें",
  },
  aboutPage: {
    title: "हमारे बारे में",
    lede: "Sand to City यूरी अक्सेनोव और अरीना बोरोविक का प्रोजेक्ट है। हम दुबई में रहते हैं। यूरी आईटी में काम करते हैं, अरीना आर्किटेक्ट हैं, और हम साथ मिलकर ऐसा प्रोजेक्ट बनाना चाहते थे जिसमें दोनों पेशों की ज़रूरत हो।",
    ideaTitle: "हमने इसे क्यों बनाया",
    idea:
      "दुबई एक ही जीवनकाल में रेत से शहर बन गया। हम इसे अंतरिक्ष से देखना चाहते थे, सातों अमीरात में, ऐसे खुले सैटेलाइट डेटा पर जिसे कोई भी जाँच सके। कोई जगह चुनें, सालों में आगे-पीछे जाएँ और उसे बनते हुए देखें।",
    languages: "यह साइट आठ भाषाओं में है, ताकि यूएई में रहने वाला हर व्यक्ति अपनी आँखों से देख सके कि अमीरात ने कितना कुछ बनाया है।",
    yuriiName: "यूरी अक्सेनोव",
    yuriiRole: "एक्टिंग CTO, Emex DWC · दुबई",
    yuriiBio:
      "सॉफ़्टवेयर इंजीनियर, बैकएंड डेवलपमेंट और इंजीनियरिंग टीमों के प्रबंधन में दस साल का अनुभव। Emex DWC में एक्टिंग CTO। सैटेलाइट तस्वीरों की प्रोसेसिंग और यह साइट बनाई।",
    arinaName: "अरीना बोरोविक",
    arinaRole: "आर्किटेक्चर स्पेशलिस्ट, Loci architecture + design · दुबई",
    arinaBio:
      "2023 से दुबई में Loci architecture + design में आर्किटेक्चर स्पेशलिस्ट, इससे पहले मॉस्को में काम किया। USPTU से आर्किटेक्चर की पढ़ाई की। हर फ़्रेम को जाँचा और इनमें से कई इमारतों को अपने काम से जानती हैं।",
    linkedin: "LinkedIn",
    open: "नक्शा खोलें",
  },
};

const ur: Messages = {
  srTitle: "Sand to City — خلا سے ساتوں امارات، تب اور اب",
  modes: { swipe: "موازنہ", animate: "ٹائم لیپس", photos: "تصاویر" },
  allUae: "پورا یو اے ای",
  uae: "متحدہ عرب امارات",
  photosHint: "تمام 7 امارات · پن دبائیں: کیمرا ← منظر",
  downloadGif: "ٹائم لیپس · GIF",
  downloadImage: (year) => `فریم ${year} · JPG`,
  downloadPhoto: "تصویر · JPG",
  play: "چلائیں",
  pause: "روکیں",
  scrub: "ٹائم لائن",
  compare: "پہلے اور بعد کا موازنہ",
  mapLabel: "یو اے ای میں تصاویر کے مقامات کا نقشہ",
  dashed: "نقطہ دار لکیر = کیمرا ← منظر۔",
  openOriginal: "اصل دیکھیں",
  how: "یہ کیسے کام کرتا ہے",
  about: "ہمارے بارے میں",
  places: "مقامات",
  photoCredit: "تصاویر © ان کے مصنفین",
  close: "بند کریں",
  shotFrom: "کہاں سے لی گئی",
  lookingAt: "کس طرف",
  credit: "مصنف",
  video: "ویڈیو",
  watch: "Wikimedia Commons پر دیکھیں",
  source: "Wikimedia Commons پر ماخذ",
  back: "نقشے پر واپس",
  notAffiliated: "کسی سرکاری ادارے سے وابستہ نہیں۔",
  photosCount: (n) => (n === 1 ? "1 تصویر" : `${n} تصاویر`),
  winters: urWinters,
  searchPlaceholder: "ٹاور، علاقہ، Makani یا کوآرڈینیٹس",
  searchButton: "تلاش کریں",
  searching: "تلاش جاری ہے…",
  searchOpen: "جگہ تلاش کریں",
  noMatches: "یو اے ای میں اس نام سے کچھ نہیں ملا۔",
  severalMatches: "کئی جگہیں ملتی ہیں۔ صحیح جگہ چنیں۔",
  poBox: "PO Box کوئی جگہ نہیں ہے۔ عمارت، ٹاور یا علاقے کا نام لکھیں۔",
  makaniMiss: "یہ Makani نمبر نہیں ملا۔",
  yourPlace: "اس فریم پر آپ کی جگہ",
  outsideTile: "یہاں ابھی سردیوں کے فریم نہیں ہیں۔ آج کی تصویر میں یہ پتہ پھر بھی نظر آتا ہے۔",
  openNearest: "قریب ترین فریم",
  share: "شیئر کریں",
  shareTitle: "شیئر کریں یا ڈاؤن لوڈ کریں",
  shareVia: "اس کے ذریعے شیئر کریں…",
  copy: "کاپی کریں",
  copied: "کاپی ہو گیا",
  shareCopyText: "کیپشن کاپی کریں",
  shareCopiedText: "کیپشن کاپی ہو گیا",
  shareCopyCoords: "کوآرڈینیٹس کاپی کریں",
  shareMaps: "Google Maps",
  shareOsm: "OpenStreetMap",
  shareInstagram: "Instagram",
  shareInstagramHint: "Instagram لنک قبول نہیں کرتا۔ کیپشن کاپی ہو گیا ہے: فریم ڈاؤن لوڈ کریں اور اس کے ساتھ کیپشن پیسٹ کریں۔",
  shareEmail: "ای میل",
  shareDownload: "ڈاؤن لوڈ",
  shareCredits: "تصویر کے ساتھ رکھنے والی کریڈٹ لائن",
  zoomIn: "زوم اِن",
  zoomOut: "زوم آؤٹ",
  zoomReset: "زوم ری سیٹ کریں",
  now: "آج",
  nowOption: "آج · 0.5 میٹر",
  swapSides: "اطراف بدلیں",
  leftSide: "بائیں طرف",
  rightSide: "دائیں طرف",
  dragHint: "لکیر کھینچیں",
  metreUnit: "میٹر",
  howPage: {
    title: "یہ کیسے کام کرتا ہے",
    lede: "ہر فریم ایک سردی کی اصل سیٹلائٹ تصاویر سے بنا ہے۔ دو سردیوں کو ساتھ ساتھ رکھیں یا سب کو ترتیب سے چلائیں۔ انہی جگہوں کی پرانی تصاویر ایک الگ موڈ میں ہیں۔",
    modesTitle: "دیکھنے کے تین طریقے",
    swipe: "موازنہ۔ بائیں طرف پرانی سردی ہے، دائیں طرف آج۔ تصویر پر لکیر کھینچیں۔ نیچے کے پینل میں دونوں میں سے کوئی بھی سال بدل سکتے ہیں۔",
    animate: "ٹائم لیپس۔ 1990 سے 2026 تک ہر سردی ترتیب سے۔ چلائیں دبائیں یا ٹائم لائن پر کھینچیں۔ ٹائم لائن میں خالی جگہ کا مطلب ہے کہ اس سال کوئی صاف تصویر نہیں ہے۔",
    photos: "تصاویر۔ ساتوں امارات کی تاریخی تصاویر، ہر ایک اسی جگہ پر جہاں وہ لی گئی تھی۔ نقطہ دار لکیر کیمرے سے اس چیز تک جاتی ہے جو تصویر میں ہے۔",
    search: "تلاش میں ٹاور، علاقہ، Makani نمبر یا کوآرڈینیٹس لکھیں؛ فریموں پر پن لگ جائے گا۔",
    sourcesTitle: "تصاویر کہاں سے آتی ہیں",
    srcLandsat: "1990–2015: Landsat 5، 7 اور 8 (NASA / USGS)۔ ایک پکسل 30 میٹر کا ہے، تقریباً باغ والا ایک ولا۔",
    srcSentinel: "2016–2026: Copernicus Sentinel-2 (ESA)۔ ایک پکسل 10 میٹر کا ہے، سڑکیں اور بلاک دیکھنے کے لیے کافی۔",
    srcNow: "«آج»: Esri World Imagery، شہروں میں تقریباً 0.5 میٹر۔ یہ براہِ راست Esri سے لوڈ ہوتی ہے اور اس سائٹ پر محفوظ نہیں ہوتی۔",
    srcPhotos: "تصاویر: Wikimedia Commons اور NASA، سب کھلے لائسنس کے تحت۔ ہر کارڈ پر مصنف اور لائسنس درج ہے۔",
    yearTitle: "فریم کے سال کا مطلب",
    yearBody:
      "فریم 1 نومبر سے 31 مارچ تک کی تمام صاف تصاویر کا میڈین ہے، جب دھول اور بادل سب سے کم ہوتے ہیں۔ سال وہ مارچ ہے جس میں سردی ختم ہوتی ہے: 2026 کا مطلب نومبر 2025 سے مارچ 2026۔ 2027 کی سردی 1 نومبر 2026 کو شروع ہوئی اور ابھی شامل نہیں ہے۔",
    sharpTitle: "پرانے سال دھندلے کیوں لگتے ہیں",
    sharpBody:
      "30 میٹر کا پکسل ایک گھر نہیں دکھا سکتا، صرف علاقے، سڑک یا نئے جزیرے کی شکل۔ 2004 سے 2012 تک کی Landsat 7 تصاویر میں سمندر پر ہلکی دھاریاں بھی ہیں: 2003 میں سیٹلائٹ کا اسکین لائن کریکٹر خراب ہو گیا تھا، اور خالی جگہیں اسی سردی کی دوسری تصاویر سے بھری گئی ہیں۔",
    coverageTitle: "کیا شامل ہے",
    coverageBody: (places, dubai) =>
      `${places} مقامات، ہر امارت میں کم از کم ایک، ان میں سے ${dubai} دبئی میں: ساحل، کریک اور پرانے شہر، اور خالی ریت پر ابھرے علاقے۔ آگے پورا ملک آئے گا۔`,
    reuseTitle: "تصاویر کا استعمال",
    reuseBody:
      "کوئی بھی فریم یا ٹائم لیپس ڈاؤن لوڈ کر کے پوسٹ کر سکتے ہیں۔ اس کے ساتھ یہ کریڈٹ رکھیں: Landsat courtesy of NASA / USGS, contains modified Copernicus Sentinel data. «آج» والی تصویر Esri اور اس کے شراکت داروں کی ہے: اس کا لنک دیں، کاپی نہ کریں۔",
    open: "نقشہ کھولیں",
  },
  seo: {
    siteTitle: "Sand to City — خلا سے تمام 7 امارات",
    siteDescription:
      "پورے یو اے ای کی پہلے/بعد کی تصاویر اور ٹائم لیپس۔ مفت Landsat (30 میٹر) اور Sentinel-2 (10 میٹر) تصاویر، اور اصل تاریخی تصاویر اسی جگہ پر جہاں وہ لی گئیں۔",
    ogAlt: "خلا سے دبئی مرینا اور پام جمیرا، تب اور اب ساتھ ساتھ",
    aboutDescription: "Sand to City کس نے اور کیوں بنایا: یوری اکسینوف اور ارینا بوروویک، دبئی۔",
    howDescription: "کوریج، ریزولوشن اور Sand to City پورے یو اے ای میں کیا دکھا سکتا ہے۔",
    faq: [
      "سیٹلائٹ تصاویر کہاں سے آتی ہیں؟",
      "فریم کے سال کا کیا مطلب ہے؟",
      "پرانے سال دھندلے کیوں لگتے ہیں؟",
      "Sand to City یو اے ای کی کون سی جگہیں دکھاتا ہے؟",
      "کیا میں یہ تصاویر دوبارہ استعمال کر سکتا ہوں؟",
    ],
    placeTitle: (name, first, last) => `خلا سے ${name}، ${first} اور ${last}`,
    placeDescription: (name, emirate, winters, first, last) =>
      `${name}، ${emirate} کی سیٹلائٹ پہلے/بعد کی تصاویر اور ٹائم لیپس: ${first} سے ${last} تک ${urWinters(winters)}۔ 2015 تک Landsat 30 میٹر، 2016 سے Sentinel-2 10 میٹر۔ شیئر کرنے کے لیے مفت۔`,
    placeImageAlt: (name, first, last) => `خلا سے ${name}: ${first} اور ${last} ساتھ ساتھ`,
    shareDescription: (name, emirate, before, last, first) =>
      `${name}، ${emirate} کو ${before} اور ${last} میں دیکھنے کے لیے لکیر کھینچیں۔ ${first} سے ہر سردی کی اصل سیٹلائٹ تصاویر۔`,
  },
  placesPage: {
    title: (places, first, last) => `خلا سے یو اے ای: ${places} مقامات، ${first}–${last}`,
    description:
      "دبئی مرینا، پام جمیرا، ڈاؤن ٹاؤن دبئی، ابوظہبی، شارجہ، عجمان، ام القوین، راس الخیمہ اور فجیرہ کی سیٹلائٹ پہلے/بعد کی تصاویر اور ٹائم لیپس۔ 1990 سے ہر سردی۔",
    cardAlt: (name, emirate, year) => `خلا سے ${name}، ${emirate}، ${year} میں`,
    h1: (name, first, last) => `خلا سے ${name}، ${first}–${last}`,
    lede: (winters, emirate) => `اصل سیٹلائٹ تصاویر میں بغیر بادلوں کی ${urWinters(winters)}، ${emirate}، متحدہ عرب امارات۔`,
    frameAlt: (name, emirate, year, label, metres) =>
      `${name}، ${emirate}: ${year} کی سردی کی سیٹلائٹ تصویر (${label}، ${metres} میٹر فی پکسل)`,
    metres: (n) => `${n} میٹر`,
    swipe: (before, after) => `موازنہ ${before} ↔ ${after}`,
    play: "ٹائم لیپس دیکھیں",
    downloadGif: "GIF ڈاؤن لوڈ کریں",
    everyWinter: "نقشے پر ہر سردی",
    compareWith: (last) => `کسی بھی سال کا موازنہ ${last} سے کریں۔`,
    facts: "حقائق",
    emirate: "امارت",
    centre: "مرکز",
    years: "سال",
    landsat: "Landsat (30 میٹر)",
    sentinel: "Sentinel-2 (10 میٹر)",
    frameYear: "فریم کا سال",
    frameYearBody: (last) => `1 نومبر سے 31 مارچ تک کی صاف تصاویر کا میڈین؛ ${last} کا مطلب نومبر ${last - 1} – مارچ ${last}۔`,
    more: "یو اے ای میں مزید مقامات",
    open: "نقشہ کھولیں",
  },
  aboutPage: {
    title: "ہمارے بارے میں",
    lede: "Sand to City یوری اکسینوف اور ارینا بوروویک کا پروجیکٹ ہے۔ ہم دبئی میں رہتے ہیں۔ یوری آئی ٹی میں کام کرتے ہیں، ارینا آرکیٹیکٹ ہیں، اور ہم مل کر ایسا پروجیکٹ بنانا چاہتے تھے جس میں دونوں پیشوں کی ضرورت ہو۔",
    ideaTitle: "ہم نے اسے کیوں بنایا",
    idea:
      "دبئی ایک ہی زندگی میں ریت سے شہر بن گیا۔ ہم یہ خلا سے دیکھنا چاہتے تھے، ساتوں امارات میں، ایسے کھلے سیٹلائٹ ڈیٹا پر جسے کوئی بھی جانچ سکے۔ کوئی جگہ چنیں، سالوں میں آگے پیچھے جائیں اور اسے بنتے ہوئے دیکھیں۔",
    languages: "یہ سائٹ آٹھ زبانوں میں ہے تاکہ متحدہ عرب امارات میں رہنے والا ہر شخص اپنی آنکھوں سے دیکھ سکے کہ امارات نے کتنا کچھ تعمیر کیا ہے۔",
    yuriiName: "یوری اکسینوف",
    yuriiRole: "قائم مقام CTO، Emex DWC · دبئی",
    yuriiBio:
      "سافٹ ویئر انجینئر، بیک اینڈ ڈیولپمنٹ اور انجینئرنگ ٹیموں کی قیادت میں دس سال کا تجربہ۔ Emex DWC میں قائم مقام CTO۔ سیٹلائٹ تصاویر کی پروسیسنگ اور یہ سائٹ بنائی۔",
    arinaName: "ارینا بوروویک",
    arinaRole: "آرکیٹیکچر اسپیشلسٹ، Loci architecture + design · دبئی",
    arinaBio:
      "2023 سے دبئی میں Loci architecture + design میں آرکیٹیکچر اسپیشلسٹ، اس سے پہلے ماسکو میں کام کیا۔ USPTU سے آرکیٹیکچر کی تعلیم حاصل کی۔ ہر فریم کو جانچا اور ان میں سے کئی عمارتوں کو اپنے کام سے جانتی ہیں۔",
    linkedin: "LinkedIn",
    open: "نقشہ کھولیں",
  },
};

const zh: Messages = {
  srTitle: "Sand to City — 从太空看七个酋长国的今昔",
  modes: { swipe: "对比", animate: "延时", photos: "照片" },
  allUae: "阿联酋全境",
  uae: "阿拉伯联合酋长国",
  photosHint: "全部 7 个酋长国 · 点击图钉：相机 → 拍摄对象",
  downloadGif: "延时动画 · GIF",
  downloadImage: (year) => `${year} 年画面 · JPG`,
  downloadPhoto: "照片 · JPG",
  play: "播放",
  pause: "暂停",
  scrub: "时间轴",
  compare: "前后对比",
  mapLabel: "阿联酋各地照片拍摄地点地图",
  dashed: "虚线 = 相机 → 拍摄对象。",
  openOriginal: "查看原图",
  how: "工作原理",
  about: "关于",
  places: "地点",
  photoCredit: "照片 © 原作者",
  close: "关闭",
  shotFrom: "拍摄位置",
  lookingAt: "拍摄对象",
  credit: "作者",
  video: "视频",
  watch: "在维基共享资源上观看",
  source: "维基共享资源上的来源",
  back: "返回地图",
  notAffiliated: "与任何政府机构无关。",
  photosCount: (n) => `${n} 张照片`,
  winters: zhWinters,
  searchPlaceholder: "楼宇、社区、Makani 编号或坐标",
  searchButton: "搜索",
  searching: "正在搜索…",
  searchOpen: "搜索地点",
  noMatches: "在阿联酋没有找到这个名称。",
  severalMatches: "有几个地点符合，请选择正确的一个。",
  poBox: "邮政信箱不是一个地点。请输入楼宇、塔楼或社区名称。",
  makaniMiss: "没有找到这个 Makani 编号。",
  yourPlace: "您在这一画面中的位置",
  outsideTile: "这里还没有冬季画面。今天的影像仍然显示这个地址。",
  openNearest: "最近的画面",
  share: "分享",
  shareTitle: "分享或下载",
  shareVia: "通过…分享",
  copy: "复制",
  copied: "已复制",
  shareCopyText: "复制文案",
  shareCopiedText: "文案已复制",
  shareCopyCoords: "复制坐标",
  shareMaps: "Google 地图",
  shareOsm: "OpenStreetMap",
  shareInstagram: "Instagram",
  shareInstagramHint: "Instagram 不支持链接。文案已复制：请下载画面，发布时一起粘贴文案。",
  shareEmail: "电子邮件",
  shareDownload: "下载",
  shareCredits: "须随图片保留的署名",
  zoomIn: "放大",
  zoomOut: "缩小",
  zoomReset: "重置缩放",
  now: "今天",
  nowOption: "今天 · 0.5 米",
  swapSides: "左右互换",
  leftSide: "左侧",
  rightSide: "右侧",
  dragHint: "拖动分割线",
  metreUnit: "米",
  howPage: {
    title: "工作原理",
    lede: "每个画面都由同一个冬季的真实卫星影像合成。可以把两个冬季并排对比，或按顺序播放全部年份。这些地点的老照片在单独的模式里。",
    modesTitle: "三种浏览方式",
    swipe: "对比：左边是过去的冬季，右边是今天。在画面上拖动分割线。两侧的年份都可以在底部面板里更改。",
    animate: "延时：从 1990 年到 2026 年，按顺序播放每个冬季。点击播放或拖动时间轴。时间轴上的空缺表示那一年没有清晰的影像。",
    photos: "照片：七个酋长国的历史照片，每张都标在拍摄地点。虚线从相机指向照片里的对象。",
    search: "搜索支持楼宇、社区、Makani 编号或坐标，并在画面上放置图钉。",
    sourcesTitle: "影像来源",
    srcLandsat: "1990–2015 年：Landsat 5、7、8（NASA / USGS）。一个像素为 30 米，大约是一栋带花园的别墅。",
    srcSentinel: "2016–2026 年：哥白尼 Sentinel-2（ESA）。一个像素为 10 米，足以看清街道和街区。",
    srcNow: "“今天”：Esri World Imagery，城市地区约 0.5 米。影像直接从 Esri 加载，不保存在本网站。",
    srcPhotos: "照片：维基共享资源和 NASA，均为开放许可。每张卡片上都注明作者和许可。",
    yearTitle: "画面年份的含义",
    yearBody:
      "每个画面是 11 月 1 日至 3 月 31 日所有晴朗影像的中位数合成，这段时间沙尘和云最少。年份指冬季结束时的那个 3 月：2026 表示 2025 年 11 月至 2026 年 3 月。2027 年冬季已于 2026 年 11 月 1 日开始，尚未收录。",
    sharpTitle: "为什么早年的画面比较模糊",
    sharpBody:
      "30 米的像素看不出单栋房子，只能看出街区、道路或新岛屿的轮廓。2004–2012 年的 Landsat 7 影像在海面上还有淡淡的条纹：卫星的扫描行校正器在 2003 年发生故障，缺口用同一冬季的其他过境影像填补。",
    coverageTitle: "覆盖范围",
    coverageBody: (places, dubai) =>
      `共 ${places} 个地点，每个酋长国至少一个，其中 ${dubai} 个在迪拜：海岸、海湾和老城，以及在空旷沙地上兴起的城区。下一步是覆盖整个国家。`,
    reuseTitle: "如何使用这些影像",
    reuseBody:
      "任何画面或延时动画都可以下载并发布，请随附署名：Landsat courtesy of NASA / USGS, contains modified Copernicus Sentinel data。“今天”影像属于 Esri 及其合作伙伴：可以链接，不要复制。",
    open: "打开地图",
  },
  seo: {
    siteTitle: "Sand to City — 从太空看全部 7 个酋长国",
    siteDescription:
      "阿联酋全境的前后对比和延时动画。免费的 Landsat（30 米）和 Sentinel-2（10 米）影像，以及标注在拍摄地点的真实历史照片。",
    ogAlt: "从太空看迪拜码头和朱美拉棕榈岛，今昔并排对比",
    aboutDescription: "谁做了 Sand to City，为什么：尤里·阿克谢诺夫和阿琳娜·博罗维克，迪拜。",
    howDescription: "Sand to City 在阿联酋的覆盖范围、分辨率和能展示的内容。",
    faq: [
      "卫星影像从哪里来？",
      "画面年份是什么意思？",
      "为什么早年的画面比较模糊？",
      "Sand to City 覆盖阿联酋哪些地点？",
      "我可以再次使用这些影像吗？",
    ],
    placeTitle: (name, first, last) => `从太空看${name}，${first} 与 ${last}`,
    placeDescription: (name, emirate, winters, first, last) =>
      `${name}（${emirate}）的卫星前后对比和延时动画：${first}–${last} 年共 ${zhWinters(winters)}。2015 年前为 Landsat 30 米，2016 年起为 Sentinel-2 10 米。可自由分享。`,
    placeImageAlt: (name, first, last) => `从太空看${name}：${first} 年与 ${last} 年并排`,
    shareDescription: (name, emirate, before, last, first) =>
      `拖动分割线，对比${name}（${emirate}）${before} 年和 ${last} 年的样子。${first} 年以来每个冬季的真实卫星影像。`,
  },
  placesPage: {
    title: (places, first, last) => `从太空看阿联酋：${places} 个地点，${first}–${last}`,
    description:
      "迪拜码头、朱美拉棕榈岛、迪拜市中心、阿布扎比、沙迦、阿治曼、乌姆盖万、哈伊马角和富查伊拉的卫星前后对比和延时动画。1990 年以来的每个冬季。",
    cardAlt: (name, emirate, year) => `${year} 年从太空看${name}（${emirate}）`,
    h1: (name, first, last) => `从太空看${name}，${first}–${last}`,
    lede: (winters, emirate) => `${zhWinters(winters)}的无云真实卫星影像，${emirate}，阿拉伯联合酋长国。`,
    frameAlt: (name, emirate, year, label, metres) =>
      `${name}（${emirate}）${year} 年冬季卫星影像（${label}，每像素 ${metres} 米）`,
    metres: (n) => `${n} 米`,
    swipe: (before, after) => `对比 ${before} ↔ ${after}`,
    play: "观看延时动画",
    downloadGif: "下载 GIF",
    everyWinter: "在地图上查看每个冬季",
    compareWith: (last) => `可将任意年份与 ${last} 年对比。`,
    facts: "概况",
    emirate: "酋长国",
    centre: "中心点",
    years: "年份",
    landsat: "Landsat（30 米）",
    sentinel: "Sentinel-2（10 米）",
    frameYear: "画面年份",
    frameYearBody: (last) => `11 月 1 日至 3 月 31 日晴朗影像的中位数；${last} 表示 ${last - 1} 年 11 月至 ${last} 年 3 月。`,
    more: "阿联酋的更多地点",
    open: "打开地图",
  },
  aboutPage: {
    title: "关于",
    lede: "Sand to City 是尤里·阿克谢诺夫和阿琳娜·博罗维克的项目。我们住在迪拜。尤里从事 IT 工作，阿琳娜是建筑师，我们想一起做一个同时需要这两种专业的项目。",
    ideaTitle: "为什么做这个项目",
    idea:
      "迪拜在一代人的时间里从沙漠变成了城市。我们想从太空看这个过程，覆盖七个酋长国，使用任何人都能核实的开放卫星数据。选择一个地点，在年份之间切换，看它如何建起来。",
    languages: "网站提供八种语言，让每一位生活在阿联酋的人都能亲眼看到阿联酋建设了多少。",
    yuriiName: "尤里·阿克谢诺夫",
    yuriiRole: "代理首席技术官，Emex DWC · 迪拜",
    yuriiBio: "软件工程师，十年后端开发和技术团队管理经验。Emex DWC 代理首席技术官。负责卫星影像处理和网站开发。",
    arinaName: "阿琳娜·博罗维克",
    arinaRole: "建筑专员，Loci architecture + design · 迪拜",
    arinaBio:
      "自 2023 年起在迪拜 Loci architecture + design 担任建筑专员，此前在莫斯科工作。在 USPTU 学习建筑。逐一检查了每个画面，并通过工作熟悉其中许多建筑。",
    linkedin: "LinkedIn",
    open: "打开地图",
  },
};

export const MESSAGES: Record<Locale, Messages> = { en, ru, ar, es, fr, hi, ur, zh };

const EMIRATE_NAMES: Record<Locale, Record<string, string>> = {
  en: {
    dubai: "Dubai",
    abu_dhabi: "Abu Dhabi",
    sharjah: "Sharjah",
    ajman: "Ajman",
    umm_al_quwain: "Umm Al Quwain",
    ras_al_khaimah: "Ras Al Khaimah",
    fujairah: "Fujairah",
  },
  ru: {
    dubai: "Дубай",
    abu_dhabi: "Абу-Даби",
    sharjah: "Шарджа",
    ajman: "Аджман",
    umm_al_quwain: "Умм-эль-Кайвайн",
    ras_al_khaimah: "Рас-эль-Хайма",
    fujairah: "Фуджейра",
  },
  ar: {
    dubai: "دبي",
    abu_dhabi: "أبوظبي",
    sharjah: "الشارقة",
    ajman: "عجمان",
    umm_al_quwain: "أم القيوين",
    ras_al_khaimah: "رأس الخيمة",
    fujairah: "الفجيرة",
  },
  es: {
    dubai: "Dubái",
    abu_dhabi: "Abu Dabi",
    sharjah: "Sharjah",
    ajman: "Ajmán",
    umm_al_quwain: "Umm al Qaywayn",
    ras_al_khaimah: "Ras al Jaima",
    fujairah: "Fuyaira",
  },
  fr: {
    dubai: "Dubaï",
    abu_dhabi: "Abou Dabi",
    sharjah: "Charjah",
    ajman: "Ajman",
    umm_al_quwain: "Oumm al Qaïwaïn",
    ras_al_khaimah: "Ras el Khaïmah",
    fujairah: "Foujaïrah",
  },
  hi: {
    dubai: "दुबई",
    abu_dhabi: "अबू धाबी",
    sharjah: "शारजाह",
    ajman: "अजमान",
    umm_al_quwain: "उम्म अल क़ुवैन",
    ras_al_khaimah: "रास अल ख़ैमा",
    fujairah: "फ़ुजैरा",
  },
  ur: {
    dubai: "دبئی",
    abu_dhabi: "ابوظہبی",
    sharjah: "شارجہ",
    ajman: "عجمان",
    umm_al_quwain: "ام القوین",
    ras_al_khaimah: "راس الخیمہ",
    fujairah: "فجیرہ",
  },
  zh: {
    dubai: "迪拜",
    abu_dhabi: "阿布扎比",
    sharjah: "沙迦",
    ajman: "阿治曼",
    umm_al_quwain: "乌姆盖万",
    ras_al_khaimah: "哈伊马角",
    fujairah: "富查伊拉",
  },
};

const AREA_NAMES: Record<Locale, Record<string, string>> = {
  en: {
    marina_palm: "Dubai Marina + Palm Jumeirah",
    dubai_south: "Dubai South",
    downtown: "Downtown Dubai",
    dubai_hills: "Dubai Hills",
    palm_jebel_ali: "Palm Jebel Ali",
    dubai_creek: "Dubai Creek + Creek Harbour",
    sobha_hartland: "Sobha Hartland + Meydan",
    jumeirah_world: "City Walk, La Mer + The World",
    jvc: "Jumeirah Village Circle",
    abu_dhabi_corniche: "Abu Dhabi Corniche",
    saadiyat: "Saadiyat Island",
    yas_island: "Yas Island",
    al_ain: "Al Ain",
    sharjah_aljada: "University City + Aljada",
    al_zorah: "Al Zorah",
    rak_marjan: "Al Marjan Island",
    sharjah_creek: "Sharjah Creek",
    ajman_corniche: "Ajman Corniche",
    uaq_creek: "Umm Al Quwain Creek",
    rak_old_town: "Ras Al Khaimah Old Town",
    fujairah_port: "Fujairah Port",
  },
  ru: {
    marina_palm: "Дубай Марина и Палм-Джумейра",
    dubai_south: "Дубай Саут",
    downtown: "Даунтаун Дубай",
    dubai_hills: "Дубай Хиллз",
    palm_jebel_ali: "Палм-Джебель-Али",
    dubai_creek: "Дубай-Крик и Крик-Харбор",
    sobha_hartland: "Собха Хартленд и Мейдан",
    jumeirah_world: "Сити Волк, Ла Мер и острова Мир",
    jvc: "Джумейра Вилладж Серкл",
    abu_dhabi_corniche: "Корниш Абу-Даби",
    saadiyat: "Остров Саадият",
    yas_island: "Остров Яс",
    al_ain: "Аль-Айн",
    sharjah_aljada: "Университетский городок и Альджада",
    al_zorah: "Аль-Зора",
    rak_marjan: "Остров Аль-Марджан",
    sharjah_creek: "Бухта Шарджи",
    ajman_corniche: "Корниш Аджмана",
    uaq_creek: "Бухта Умм-эль-Кайвайна",
    rak_old_town: "Старый город Рас-эль-Хаймы",
    fujairah_port: "Порт Фуджейры",
  },
  ar: {
    marina_palm: "دبي مارينا ونخلة جميرا",
    dubai_south: "دبي الجنوب",
    downtown: "وسط دبي",
    dubai_hills: "دبي هيلز",
    palm_jebel_ali: "نخلة جبل علي",
    dubai_creek: "خور دبي ودبي كريك هاربر",
    sobha_hartland: "شوبا هارتلاند وميدان",
    jumeirah_world: "سيتي ووك ولامير وجزر العالم",
    jvc: "قرية جميرا الدائرية",
    abu_dhabi_corniche: "كورنيش أبوظبي",
    saadiyat: "جزيرة السعديات",
    yas_island: "جزيرة ياس",
    al_ain: "العين",
    sharjah_aljada: "المدينة الجامعية والجادة",
    al_zorah: "الزوراء",
    rak_marjan: "جزيرة المرجان",
    sharjah_creek: "خور الشارقة",
    ajman_corniche: "كورنيش عجمان",
    uaq_creek: "خور أم القيوين",
    rak_old_town: "رأس الخيمة القديمة",
    fujairah_port: "ميناء الفجيرة",
  },
  es: {
    marina_palm: "Dubai Marina y Palm Jumeirah",
    dubai_south: "Dubai South",
    downtown: "Downtown Dubai",
    dubai_hills: "Dubai Hills",
    palm_jebel_ali: "Palm Jebel Ali",
    dubai_creek: "Ría de Dubái y Dubai Creek Harbour",
    sobha_hartland: "Sobha Hartland y Meydan",
    jumeirah_world: "City Walk, La Mer y The World",
    jvc: "Jumeirah Village Circle",
    abu_dhabi_corniche: "Corniche de Abu Dabi",
    saadiyat: "Isla de Saadiyat",
    yas_island: "Isla de Yas",
    al_ain: "Al Ain",
    sharjah_aljada: "Ciudad Universitaria y Aljada",
    al_zorah: "Al Zorah",
    rak_marjan: "Isla Al Marjan",
    sharjah_creek: "Ría de Sharjah",
    ajman_corniche: "Corniche de Ajmán",
    uaq_creek: "Ría de Umm al Qaywayn",
    rak_old_town: "Casco antiguo de Ras al Jaima",
    fujairah_port: "Puerto de Fuyaira",
  },
  fr: {
    marina_palm: "Dubai Marina et Palm Jumeirah",
    dubai_south: "Dubai South",
    downtown: "Downtown Dubai",
    dubai_hills: "Dubai Hills",
    palm_jebel_ali: "Palm Jebel Ali",
    dubai_creek: "Crique de Dubaï et Dubai Creek Harbour",
    sobha_hartland: "Sobha Hartland et Meydan",
    jumeirah_world: "City Walk, La Mer et The World",
    jvc: "Jumeirah Village Circle",
    abu_dhabi_corniche: "Corniche d’Abou Dabi",
    saadiyat: "Île de Saadiyat",
    yas_island: "Île de Yas",
    al_ain: "Al Aïn",
    sharjah_aljada: "Cité universitaire et Aljada",
    al_zorah: "Al Zorah",
    rak_marjan: "Île d’Al Marjan",
    sharjah_creek: "Crique de Charjah",
    ajman_corniche: "Corniche d’Ajman",
    uaq_creek: "Crique d’Oumm al Qaïwaïn",
    rak_old_town: "Vieille ville de Ras el Khaïmah",
    fujairah_port: "Port de Foujaïrah",
  },
  hi: {
    marina_palm: "दुबई मरीना और पाम जुमेराह",
    dubai_south: "दुबई साउथ",
    downtown: "डाउनटाउन दुबई",
    dubai_hills: "दुबई हिल्स",
    palm_jebel_ali: "पाम जेबेल अली",
    dubai_creek: "दुबई क्रीक और क्रीक हार्बर",
    sobha_hartland: "शोभा हार्टलैंड और मैदान",
    jumeirah_world: "सिटी वॉक, ला मेर और द वर्ल्ड",
    jvc: "जुमेराह विलेज सर्कल",
    abu_dhabi_corniche: "अबू धाबी कॉर्निश",
    saadiyat: "सादियात द्वीप",
    yas_island: "यास द्वीप",
    al_ain: "अल ऐन",
    sharjah_aljada: "यूनिवर्सिटी सिटी और अलजादा",
    al_zorah: "अल ज़ोरा",
    rak_marjan: "अल मरजान द्वीप",
    sharjah_creek: "शारजाह क्रीक",
    ajman_corniche: "अजमान कॉर्निश",
    uaq_creek: "उम्म अल क़ुवैन क्रीक",
    rak_old_town: "रास अल ख़ैमा का पुराना शहर",
    fujairah_port: "फ़ुजैरा बंदरगाह",
  },
  ur: {
    marina_palm: "دبئی مرینا اور پام جمیرا",
    dubai_south: "دبئی ساؤتھ",
    downtown: "ڈاؤن ٹاؤن دبئی",
    dubai_hills: "دبئی ہلز",
    palm_jebel_ali: "پام جبل علی",
    dubai_creek: "دبئی کریک اور کریک ہاربر",
    sobha_hartland: "شوبھا ہارٹ لینڈ اور میدان",
    jumeirah_world: "سٹی واک، لا میر اور دی ورلڈ",
    jvc: "جمیرا ولیج سرکل",
    abu_dhabi_corniche: "ابوظہبی کورنیش",
    saadiyat: "سعدیات جزیرہ",
    yas_island: "یاس جزیرہ",
    al_ain: "العین",
    sharjah_aljada: "یونیورسٹی سٹی اور الجادہ",
    al_zorah: "الزوراء",
    rak_marjan: "المرجان جزیرہ",
    sharjah_creek: "شارجہ کریک",
    ajman_corniche: "عجمان کورنیش",
    uaq_creek: "ام القوین کریک",
    rak_old_town: "راس الخیمہ کا پرانا شہر",
    fujairah_port: "فجیرہ بندرگاہ",
  },
  zh: {
    marina_palm: "迪拜码头和朱美拉棕榈岛",
    dubai_south: "迪拜南城",
    downtown: "迪拜市中心",
    dubai_hills: "迪拜山庄",
    palm_jebel_ali: "杰贝阿里棕榈岛",
    dubai_creek: "迪拜河与迪拜溪港",
    sobha_hartland: "索巴哈特兰与梅丹",
    jumeirah_world: "City Walk、La Mer 与世界群岛",
    jvc: "朱美拉环形村",
    abu_dhabi_corniche: "阿布扎比滨海大道",
    saadiyat: "萨迪亚特岛",
    yas_island: "亚斯岛",
    al_ain: "艾因",
    sharjah_aljada: "沙迦大学城与阿尔贾达",
    al_zorah: "阿尔佐拉",
    rak_marjan: "马尔詹岛",
    sharjah_creek: "沙迦海湾",
    ajman_corniche: "阿治曼滨海大道",
    uaq_creek: "乌姆盖万海湾",
    rak_old_town: "哈伊马角老城",
    fujairah_port: "富查伊拉港",
  },
};

export function emirateName(locale: Locale, id: string, fallback: string): string {
  return EMIRATE_NAMES[locale][id] ?? fallback;
}

export function areaName(locale: Locale, id: string, fallback: string): string {
  return AREA_NAMES[locale][id] ?? fallback;
}


/** One line per place: what changes in the frames. Shown on /places, /places/[slug] and in llms.txt (EN). */
const PLACE_NOTES: Record<Locale, Record<string, string>> = {
  en: {
    marina_palm:
      "Palm Jumeirah was reclaimed from the sea between 2001 and 2006, and the Dubai Marina canal was dug into the desert shore in the early 2000s.",
    dubai_south:
      "Open desert around Al Maktoum International Airport (Dubai World Central), which opened to cargo flights in 2010.",
    downtown: "The district around Burj Khalifa, opened in 2010, and the Business Bay canal.",
    dubai_hills: "Dubai Hills Estate, a master-planned community built on open desert from the mid-2010s.",
    palm_jebel_ali:
      "The second palm island: reclaimed from 2002 to 2008, left untouched for years, and under construction again since 2023.",
    dubai_creek: "The old Creek between Deira and Bur Dubai, Dubai Creek Harbour rising on the Ras Al Khor shore since 2016, and Dubai Islands reclaimed off the Deira coast.",
    sobha_hartland: "Meydan Racecourse, opened in 2010, and Sobha Hartland, a community of villas and towers built beside it from the mid-2010s.",
    jumeirah_world: "The World islands, reclaimed from 2003 to 2008, and on the shore City Walk, La Mer and Jumeirah Bay, all built in the 2010s.",
    jvc: "Jumeirah Village Circle: plots laid out on open desert in the mid-2000s and filled with buildings through the 2010s.",
    abu_dhabi_corniche: "The seafront of Abu Dhabi island and the city grid behind the Corniche.",
    saadiyat: "Mostly empty sand until the late 2000s. The Louvre Abu Dhabi opened here in 2017, among beach villas, hotels and the museums still being built around it.",
    yas_island: "Yas Marina Circuit held its first Formula 1 race in 2009 and Ferrari World opened in 2010. Yas Mall, Warner Bros. World and housing followed.",
    al_ain: "The inland garden city on the Omani border: the old oases with their date palms and the low neighbourhoods spreading around them.",
    sharjah_aljada: "University City, laid out in the late 1990s, and Aljada, a new district built on open land beside it since 2017.",
    al_zorah: "A mangrove lagoon north of Ajman city, where a golf course, hotels and villas have been built since the mid-2010s.",
    rak_marjan: "Four coral-shaped islands reclaimed from 2007, now lined with resort hotels, with the Wynn resort under construction.",
    sharjah_creek: "Khalid Lagoon and the old trading creek at the centre of Sharjah city.",
    ajman_corniche: "The beachfront of the smallest emirate and Ajman city growing along the coast.",
    uaq_creek: "The lagoon and creek of Umm Al Quwain, one of the least built-up coasts in the UAE.",
    rak_old_town: "The old town and creek of Ras Al Khaimah, and the city spreading along the water.",
    fujairah_port: "Fujairah on the Gulf of Oman: the port and the oil terminals north of the city.",
  },
  ru: {
    marina_palm:
      "Палм-Джумейру намыли в море в 2001–2006 годах, а канал Дубай Марины прорыли в пустынном берегу в начале 2000-х.",
    dubai_south:
      "Открытая пустыня вокруг международного аэропорта Аль-Мактум (Dubai World Central), который принял первые грузовые рейсы в 2010 году.",
    downtown: "Район вокруг Бурдж-Халифы, открытой в 2010 году, и канал Бизнес-Бэй.",
    dubai_hills: "Dubai Hills Estate — спланированный жилой район, построенный в пустыне с середины 2010-х.",
    palm_jebel_ali:
      "Второй пальмовый остров: намыт в 2002–2008 годах, годами стоял нетронутым, с 2023 года строится снова.",
    dubai_creek: "Старый Крик между Дейрой и Бур-Дубаем, Крик-Харбор, который строят на берегу Рас-эль-Хора с 2016 года, и острова Dubai Islands, намытые у берега Дейры.",
    sobha_hartland: "Ипподром Мейдан, открытый в 2010 году, и Собха Хартленд — район вилл и башен, который строят рядом с середины 2010-х.",
    jumeirah_world: "Острова Мир, намытые в 2003–2008 годах, а на берегу Сити Волк, Ла Мер и Джумейра-Бэй, построенные в 2010-х.",
    jvc: "Джумейра Вилладж Серкл: участки разметили в пустыне в середине 2000-х, а застроили в 2010-х.",
    abu_dhabi_corniche: "Набережная острова Абу-Даби и городская сетка за Корнишем.",
    saadiyat: "До конца 2000-х почти пустой песок. В 2017 году здесь открылся Лувр Абу-Даби, вокруг — виллы у пляжа, отели и музеи, которые ещё строятся.",
    yas_island: "Трасса Яс Марина приняла первую гонку «Формулы-1» в 2009 году, Ferrari World открылся в 2010-м. Потом появились Yas Mall, Warner Bros. World и жильё.",
    al_ain: "Город-сад вглубь страны, у границы с Оманом: старые оазисы с финиковыми пальмами и малоэтажные кварталы, которые расходятся вокруг них.",
    sharjah_aljada: "Университетский городок, заложенный в конце 1990-х, и Альджада — новый район, который строят на пустой земле рядом с 2017 года.",
    al_zorah: "Мангровая лагуна к северу от Аджмана, где с середины 2010-х построили гольф-поле, отели и виллы.",
    rak_marjan: "Четыре острова в форме коралла, намытые с 2007 года. Теперь здесь курортные отели, и строится курорт Wynn.",
    sharjah_creek: "Лагуна Халид и старая торговая бухта в центре Шарджи.",
    ajman_corniche: "Пляжная набережная самого маленького эмирата и Аджман, растущий вдоль берега.",
    uaq_creek: "Лагуна и бухта Умм-эль-Кайвайна, одного из наименее застроенных побережий ОАЭ.",
    rak_old_town: "Старый город и бухта Рас-эль-Хаймы и город, растущий вдоль воды.",
    fujairah_port: "Фуджейра на берегу Оманского залива: порт и нефтяные терминалы к северу от города.",
  },
  ar: {
    marina_palm:
      "رُدمت نخلة جميرا في البحر بين 2001 و2006، وحُفرت قناة دبي مارينا في الساحل الصحراوي في أوائل الألفية.",
    dubai_south: "صحراء مفتوحة حول مطار آل مكتوم الدولي (دبي وورلد سنترال)، الذي استقبل أولى رحلات الشحن عام 2010.",
    downtown: "المنطقة المحيطة ببرج خليفة الذي افتُتح عام 2010، وقناة الخليج التجاري.",
    dubai_hills: "دبي هيلز استيت، مجتمع سكني مخطط بُني على صحراء مفتوحة منذ منتصف العقد الثاني من القرن الحادي والعشرين.",
    palm_jebel_ali: "جزيرة النخلة الثانية: رُدمت بين 2002 و2008، وبقيت على حالها سنوات، ويُعاد البناء فيها منذ 2023.",
    dubai_creek: "الخور القديم بين ديرة وبر دبي، ودبي كريك هاربر الذي يُبنى على ضفة رأس الخور منذ 2016، وجزر دبي المردومة قبالة ساحل ديرة.",
    sobha_hartland: "مضمار ميدان الذي افتُتح عام 2010، وشوبا هارتلاند، مجتمع فلل وأبراج يُبنى بجواره منذ منتصف العقد الثاني من القرن الحادي والعشرين.",
    jumeirah_world: "جزر العالم التي رُدمت بين 2003 و2008، وعلى الساحل سيتي ووك ولامير وخليج جميرا، وكلها بُنيت في العقد الثاني من القرن الحادي والعشرين.",
    jvc: "قرية جميرا الدائرية: قُسّمت قطعها على صحراء مفتوحة في منتصف العقد الأول من القرن الحادي والعشرين، وامتلأت بالمباني خلال العقد الثاني.",
    abu_dhabi_corniche: "الواجهة البحرية لجزيرة أبوظبي وشبكة شوارع المدينة خلف الكورنيش.",
    saadiyat: "رمال شبه خالية حتى أواخر العقد الأول من القرن الحادي والعشرين. افتُتح هنا متحف اللوفر أبوظبي عام 2017، وحوله فلل على الشاطئ وفنادق ومتاحف لا تزال قيد الإنشاء.",
    yas_island: "استضافت حلبة مرسى ياس أول سباق فورمولا 1 عام 2009، وافتُتح عالم فيراري عام 2010، ثم تبعها ياس مول وعالم وارنر براذرز والمساكن.",
    al_ain: "مدينة الحدائق الداخلية على الحدود مع عُمان: الواحات القديمة بنخيلها والأحياء المنخفضة التي تتسع حولها.",
    sharjah_aljada: "المدينة الجامعية التي خُططت في أواخر التسعينيات، والجادة، حي جديد يُبنى على أرض مفتوحة بجوارها منذ 2017.",
    al_zorah: "بحيرة مانغروف شمال مدينة عجمان، بُني فيها ملعب غولف وفنادق وفلل منذ منتصف العقد الثاني من القرن الحادي والعشرين.",
    rak_marjan: "أربع جزر على شكل مرجان رُدمت منذ 2007، تصطف عليها الآن فنادق المنتجعات، ومنتجع وين قيد الإنشاء.",
    sharjah_creek: "بحيرة خالد والخور التجاري القديم في قلب مدينة الشارقة.",
    ajman_corniche: "شاطئ أصغر الإمارات، ومدينة عجمان تمتد على طول الساحل.",
    uaq_creek: "بحيرة وخور أم القيوين، من أقل سواحل الإمارات عمرانًا.",
    rak_old_town: "البلدة القديمة وخور رأس الخيمة، والمدينة تتمدد على طول الماء.",
    fujairah_port: "الفجيرة على خليج عُمان: الميناء ومحطات النفط شمال المدينة.",
  },
  es: {
    marina_palm: "Palm Jumeirah se ganó al mar entre 2001 y 2006, y el canal de Dubai Marina se excavó en la costa del desierto a principios de los años 2000.",
    dubai_south: "Desierto abierto alrededor del Aeropuerto Internacional Al Maktoum (Dubai World Central), que se abrió a los vuelos de carga en 2010.",
    downtown: "El barrio alrededor del Burj Khalifa, inaugurado en 2010, y el canal de Business Bay.",
    dubai_hills: "Dubai Hills Estate, una urbanización planificada que se construyó sobre el desierto desde mediados de la década de 2010.",
    palm_jebel_ali: "La segunda isla con forma de palmera: ganada al mar entre 2002 y 2008, parada durante años y otra vez en obras desde 2023.",
    dubai_creek: "La antigua ría entre Deira y Bur Dubái, Dubai Creek Harbour, en obras en la orilla de Ras Al Khor desde 2016, y Dubai Islands, ganadas al mar frente a Deira.",
    sobha_hartland: "El hipódromo de Meydan, inaugurado en 2010, y Sobha Hartland, una urbanización de villas y torres que se construye a su lado desde mediados de la década de 2010.",
    jumeirah_world: "Las islas The World, ganadas al mar entre 2003 y 2008, y en la costa City Walk, La Mer y Jumeirah Bay, todas construidas en la década de 2010.",
    jvc: "Jumeirah Village Circle: parcelas trazadas sobre el desierto a mediados de los años 2000 y llenas de edificios a lo largo de la década de 2010.",
    abu_dhabi_corniche: "El frente marítimo de la isla de Abu Dabi y la cuadrícula de calles detrás de la Corniche.",
    saadiyat: "Casi solo arena hasta finales de los años 2000. Aquí abrió el Louvre Abu Dhabi en 2017, entre villas de playa, hoteles y museos que todavía se están construyendo.",
    yas_island: "El circuito de Yas Marina acogió su primera carrera de Fórmula 1 en 2009 y Ferrari World abrió en 2010. Después llegaron Yas Mall, Warner Bros. World y las viviendas.",
    al_ain: "La ciudad jardín del interior, junto a la frontera con Omán: los antiguos oasis con sus palmeras datileras y los barrios bajos que se extienden a su alrededor.",
    sharjah_aljada: "La Ciudad Universitaria, trazada a finales de los años noventa, y Aljada, un barrio nuevo que se construye en el terreno vacío de al lado desde 2017.",
    al_zorah: "Una laguna de manglares al norte de la ciudad de Ajmán, donde desde mediados de la década de 2010 se han construido un campo de golf, hoteles y villas.",
    rak_marjan: "Cuatro islas con forma de coral ganadas al mar desde 2007, hoy llenas de hoteles de playa y con el complejo Wynn en obras.",
    sharjah_creek: "La laguna de Khalid y la antigua ría comercial en el centro de la ciudad de Sharjah.",
    ajman_corniche: "La playa del emirato más pequeño y la ciudad de Ajmán, que crece a lo largo de la costa.",
    uaq_creek: "La laguna y la ría de Umm al Qaywayn, una de las costas menos urbanizadas de los EAU.",
    rak_old_town: "El casco antiguo y la ría de Ras al Jaima, y la ciudad que se extiende junto al agua.",
    fujairah_port: "Fuyaira, en el golfo de Omán: el puerto y las terminales petroleras al norte de la ciudad.",
  },
  fr: {
    marina_palm: "Palm Jumeirah a été gagnée sur la mer entre 2001 et 2006, et le canal de Dubai Marina a été creusé dans la côte désertique au début des années 2000.",
    dubai_south: "Le désert autour de l’aéroport international Al Maktoum (Dubai World Central), ouvert aux vols cargo en 2010.",
    downtown: "Le quartier autour de Burj Khalifa, inaugurée en 2010, et le canal de Business Bay.",
    dubai_hills: "Dubai Hills Estate, un quartier planifié construit sur le désert à partir du milieu des années 2010.",
    palm_jebel_ali: "La deuxième île en forme de palmier\u00a0: gagnée sur la mer de 2002 à 2008, laissée en l’état pendant des années, de nouveau en chantier depuis 2023.",
    dubai_creek: "L’ancienne crique entre Deira et Bur Dubaï, Dubai Creek Harbour, en chantier sur la rive de Ras Al Khor depuis 2016, et Dubai Islands, gagnées sur la mer au large de Deira.",
    sobha_hartland: "L’hippodrome de Meydan, inauguré en 2010, et Sobha Hartland, un quartier de villas et de tours construit à côté depuis le milieu des années 2010.",
    jumeirah_world: "Les îles The World, gagnées sur la mer de 2003 à 2008, et sur la côte City Walk, La Mer et Jumeirah Bay, toutes construites dans les années 2010.",
    jvc: "Jumeirah Village Circle\u00a0: des parcelles tracées dans le désert au milieu des années 2000, puis bâties au fil des années 2010.",
    abu_dhabi_corniche: "Le front de mer de l’île d’Abou Dabi et le quadrillage de rues derrière la Corniche.",
    saadiyat: "Presque uniquement du sable jusqu’à la fin des années 2000. Le Louvre Abu Dhabi y a ouvert en 2017, entouré de villas en bord de plage, d’hôtels et de musées encore en chantier.",
    yas_island: "Le circuit de Yas Marina a accueilli son premier Grand Prix de Formule 1 en 2009 et Ferrari World a ouvert en 2010. Yas Mall, Warner Bros. World et des logements ont suivi.",
    al_ain: "La ville-jardin de l’intérieur, à la frontière omanaise\u00a0: les anciennes oasis et leurs palmiers dattiers, et les quartiers bas qui s’étendent autour.",
    sharjah_aljada: "La cité universitaire, tracée à la fin des années 1990, et Aljada, un nouveau quartier construit sur un terrain vide à côté depuis 2017.",
    al_zorah: "Une lagune de mangroves au nord de la ville d’Ajman, où un golf, des hôtels et des villas ont été construits depuis le milieu des années 2010.",
    rak_marjan: "Quatre îles en forme de corail gagnées sur la mer depuis 2007, aujourd’hui bordées d’hôtels de séjour, avec le complexe Wynn en chantier.",
    sharjah_creek: "La lagune Khalid et l’ancienne crique marchande au cœur de Charjah.",
    ajman_corniche: "La plage du plus petit émirat et la ville d’Ajman, qui s’étend le long de la côte.",
    uaq_creek: "La lagune et la crique d’Oumm al Qaïwaïn, l’une des côtes les moins bâties des EAU.",
    rak_old_town: "La vieille ville et la crique de Ras el Khaïmah, et la ville qui s’étend le long de l’eau.",
    fujairah_port: "Foujaïrah, sur le golfe d’Oman\u00a0: le port et les terminaux pétroliers au nord de la ville.",
  },
  hi: {
    marina_palm: "पाम जुमेराह 2001 से 2006 के बीच समुद्र में भराई करके बनाया गया, और दुबई मरीना की नहर 2000 के दशक की शुरुआत में रेगिस्तानी तट में खोदी गई।",
    dubai_south: "अल मकतूम अंतरराष्ट्रीय हवाई अड्डे (दुबई वर्ल्ड सेंट्रल) के आसपास खुला रेगिस्तान, जहाँ 2010 में पहली कार्गो उड़ानें शुरू हुईं।",
    downtown: "2010 में खुले बुर्ज ख़लीफ़ा के आसपास का इलाका और बिज़नेस बे की नहर।",
    dubai_hills: "दुबई हिल्स एस्टेट, 2010 के दशक के मध्य से खुले रेगिस्तान पर बसाई गई योजनाबद्ध बस्ती।",
    palm_jebel_ali: "दूसरा पाम द्वीप: 2002 से 2008 तक समुद्र में बनाया गया, बरसों तक वैसे ही पड़ा रहा, और 2023 से फिर निर्माण चल रहा है।",
    dubai_creek: "देइरा और बर दुबई के बीच पुरानी क्रीक, 2016 से रास अल ख़ोर के किनारे बन रहा दुबई क्रीक हार्बर, और देइरा के तट के सामने समुद्र में बनाए गए दुबई आइलैंड्स।",
    sobha_hartland: "2010 में खुला मैदान रेसकोर्स, और उसके पास 2010 के दशक के मध्य से बन रही विला और टावरों की बस्ती शोभा हार्टलैंड।",
    jumeirah_world: "2003 से 2008 तक समुद्र में बनाए गए द वर्ल्ड द्वीप, और तट पर सिटी वॉक, ला मेर और जुमेराह बे, जो सब 2010 के दशक में बने।",
    jvc: "जुमेराह विलेज सर्कल: 2000 के दशक के मध्य में खुले रेगिस्तान पर प्लॉट काटे गए और 2010 के दशक में इमारतें बनीं।",
    abu_dhabi_corniche: "अबू धाबी द्वीप का समुद्री किनारा और कॉर्निश के पीछे शहर की सड़कों का जाल।",
    saadiyat: "2000 के दशक के आख़िर तक लगभग ख़ाली रेत। 2017 में यहाँ लूव्र अबू धाबी खुला, और उसके आसपास समुद्र तट के विला, होटल और अभी बन रहे संग्रहालय हैं।",
    yas_island: "यास मरीना सर्किट पर 2009 में पहली फ़ॉर्मूला 1 रेस हुई और 2010 में फ़ेरारी वर्ल्ड खुला। उसके बाद यास मॉल, वॉर्नर ब्रदर्स वर्ल्ड और घर बने।",
    al_ain: "ओमान की सीमा पर भीतरी इलाके का बाग़ों वाला शहर: खजूर के पेड़ों वाले पुराने ओएसिस और उनके चारों ओर फैलते कम ऊँचाई वाले मोहल्ले।",
    sharjah_aljada: "1990 के दशक के आख़िर में बसाई गई यूनिवर्सिटी सिटी, और उसके पास ख़ाली ज़मीन पर 2017 से बन रहा नया इलाका अलजादा।",
    al_zorah: "अजमान शहर के उत्तर में मैंग्रोव वाला लैगून, जहाँ 2010 के दशक के मध्य से गोल्फ़ कोर्स, होटल और विला बने हैं।",
    rak_marjan: "2007 से समुद्र में बनाए गए मूंगे के आकार के चार द्वीप। अब यहाँ रिज़ॉर्ट होटल हैं, और विन रिज़ॉर्ट बन रहा है।",
    sharjah_creek: "शारजाह शहर के बीच ख़ालिद लैगून और पुरानी व्यापारिक क्रीक।",
    ajman_corniche: "सबसे छोटे अमीरात का समुद्र तट और तट के साथ बढ़ता अजमान शहर।",
    uaq_creek: "उम्म अल क़ुवैन का लैगून और क्रीक, यूएई के सबसे कम बसे तटों में से एक।",
    rak_old_town: "रास अल ख़ैमा का पुराना शहर और क्रीक, और पानी के किनारे फैलता शहर।",
    fujairah_port: "ओमान की खाड़ी पर फ़ुजैरा: बंदरगाह और शहर के उत्तर में तेल टर्मिनल।",
  },
  ur: {
    marina_palm: "پام جمیرا 2001 سے 2006 کے درمیان سمندر میں بھرائی کر کے بنایا گیا، اور دبئی مرینا کی نہر 2000 کی دہائی کے آغاز میں صحرائی ساحل میں کھودی گئی۔",
    dubai_south: "آل مکتوم انٹرنیشنل ایئرپورٹ (دبئی ورلڈ سینٹرل) کے اردگرد کھلا صحرا، جہاں 2010 میں پہلی کارگو پروازیں شروع ہوئیں۔",
    downtown: "2010 میں کھلنے والے برج خلیفہ کے اردگرد کا علاقہ اور بزنس بے کی نہر۔",
    dubai_hills: "دبئی ہلز اسٹیٹ، 2010 کی دہائی کے وسط سے کھلے صحرا پر بسائی گئی منصوبہ بند بستی۔",
    palm_jebel_ali: "دوسرا پام جزیرہ: 2002 سے 2008 تک سمندر میں بنایا گیا، برسوں ویسے ہی پڑا رہا، اور 2023 سے پھر تعمیر جاری ہے۔",
    dubai_creek: "دیرہ اور بر دبئی کے درمیان پرانی کریک، 2016 سے راس الخور کے کنارے بنتا دبئی کریک ہاربر، اور دیرہ کے ساحل کے سامنے سمندر میں بنائے گئے دبئی آئی لینڈز۔",
    sobha_hartland: "2010 میں کھلنے والا میدان ریس کورس، اور اس کے ساتھ 2010 کی دہائی کے وسط سے بنتی ولاز اور ٹاورز کی بستی شوبھا ہارٹ لینڈ۔",
    jumeirah_world: "2003 سے 2008 تک سمندر میں بنائے گئے دی ورلڈ جزائر، اور ساحل پر سٹی واک، لا میر اور جمیرا بے، جو سب 2010 کی دہائی میں بنے۔",
    jvc: "جمیرا ولیج سرکل: 2000 کی دہائی کے وسط میں کھلے صحرا پر پلاٹ بنائے گئے اور 2010 کی دہائی میں عمارتیں کھڑی ہوئیں۔",
    abu_dhabi_corniche: "ابوظہبی جزیرے کا سمندری کنارہ اور کورنیش کے پیچھے شہر کی سڑکوں کا جال۔",
    saadiyat: "2000 کی دہائی کے آخر تک تقریباً خالی ریت۔ 2017 میں یہاں لوور ابوظہبی کھلا، اور اس کے اردگرد ساحلی ولاز، ہوٹل اور ابھی زیرِ تعمیر عجائب گھر ہیں۔",
    yas_island: "یاس مرینا سرکٹ پر 2009 میں پہلی فارمولا 1 ریس ہوئی اور 2010 میں فیراری ورلڈ کھلا۔ اس کے بعد یاس مال، وارنر برادرز ورلڈ اور مکانات بنے۔",
    al_ain: "عمان کی سرحد پر اندرونی علاقے کا باغوں والا شہر: کھجور کے درختوں والے پرانے نخلستان اور ان کے گرد پھیلتے کم اونچائی والے محلے۔",
    sharjah_aljada: "1990 کی دہائی کے آخر میں بسائی گئی یونیورسٹی سٹی، اور اس کے ساتھ خالی زمین پر 2017 سے بنتا نیا علاقہ الجادہ۔",
    al_zorah: "عجمان شہر کے شمال میں مینگرووز والا لیگون، جہاں 2010 کی دہائی کے وسط سے گولف کورس، ہوٹل اور ولاز بنے ہیں۔",
    rak_marjan: "2007 سے سمندر میں بنائے گئے مرجان کی شکل کے چار جزیرے۔ اب یہاں ریزورٹ ہوٹل ہیں، اور وِن ریزورٹ زیرِ تعمیر ہے۔",
    sharjah_creek: "شارجہ شہر کے بیچ خالد لیگون اور پرانی تجارتی کریک۔",
    ajman_corniche: "سب سے چھوٹی امارت کا ساحل اور ساحل کے ساتھ بڑھتا عجمان شہر۔",
    uaq_creek: "ام القوین کا لیگون اور کریک، یو اے ای کے سب سے کم آباد ساحلوں میں سے ایک۔",
    rak_old_town: "راس الخیمہ کا پرانا شہر اور کریک، اور پانی کے کنارے پھیلتا شہر۔",
    fujairah_port: "خلیج عمان پر فجیرہ: بندرگاہ اور شہر کے شمال میں تیل کے ٹرمینل۔",
  },
  zh: {
    marina_palm: "朱美拉棕榈岛于 2001–2006 年在海上填筑而成，迪拜码头的运河于 2000 年代初在沙漠海岸开挖。",
    dubai_south: "阿勒马克图姆国际机场（迪拜世界中心）周边的开阔沙漠，机场于 2010 年开通货运航班。",
    downtown: "2010 年落成的哈利法塔周边城区，以及商业湾运河。",
    dubai_hills: "迪拜山庄，自 2010 年代中期起在开阔沙漠上建设的规划社区。",
    palm_jebel_ali: "第二座棕榈岛：2002–2008 年填海造成，此后多年闲置，2023 年起重新施工。",
    dubai_creek: "德拉与布尔迪拜之间的老迪拜河，2016 年起在拉斯阿尔霍尔岸边兴建的迪拜溪港，以及德拉外海填筑的迪拜群岛。",
    sobha_hartland: "2010 年启用的梅丹赛马场，以及 2010 年代中期起在旁边兴建的别墅和高楼社区索巴哈特兰。",
    jumeirah_world: "2003–2008 年填海造成的世界群岛，以及海岸上的 City Walk、La Mer 和朱美拉湾，都建于 2010 年代。",
    jvc: "朱美拉环形村：2000 年代中期在开阔沙漠上划出地块，2010 年代陆续建满楼房。",
    abu_dhabi_corniche: "阿布扎比岛的海滨，以及滨海大道后面的城市街网。",
    saadiyat: "2000 年代末以前几乎是一片空沙地。阿布扎比卢浮宫于 2017 年在此开馆，周围是海滨别墅、酒店和仍在建设中的博物馆。",
    yas_island: "亚斯码头赛道于 2009 年举办首场一级方程式比赛，法拉利世界于 2010 年开业，之后又建起了亚斯购物中心、华纳兄弟世界和住宅区。",
    al_ain: "位于阿曼边境的内陆花园城市：种满椰枣树的古老绿洲，以及在其周围扩展的低层街区。",
    sharjah_aljada: "1990 年代末规划的沙迦大学城，以及 2017 年起在旁边空地上兴建的新城区阿尔贾达。",
    al_zorah: "阿治曼城北的红树林泻湖，自 2010 年代中期起在这里建起了高尔夫球场、酒店和别墅。",
    rak_marjan: "自 2007 年起填海造成的四座珊瑚形岛屿，如今布满度假酒店，永利度假村正在建设中。",
    sharjah_creek: "沙迦市中心的哈立德泻湖和古老的商贸海湾。",
    ajman_corniche: "最小酋长国的海滩，以及沿海岸扩展的阿治曼城。",
    uaq_creek: "乌姆盖万的泻湖和海湾，是阿联酋开发最少的海岸之一。",
    rak_old_town: "哈伊马角的老城和海湾，以及沿水岸扩展的城市。",
    fujairah_port: "阿曼湾畔的富查伊拉：港口和城北的石油码头。",
  },
};

export function placeNote(locale: Locale, id: string): string {
  return PLACE_NOTES[locale][id] ?? PLACE_NOTES.en[id] ?? "";
}
