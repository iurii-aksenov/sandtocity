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
    coverageBody: string;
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
  howPage: {
    title: "How it works",
    lede: "Every frame is a real satellite picture of one winter. Put two winters side by side, play them all in a row, or open old photos pinned to the spot where they were taken.",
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
    coverageBody:
      "Eleven places, at least one in every emirate: five in Dubai, the corniches of Abu Dhabi and Ajman, the creeks of Sharjah and Umm Al Quwain, the old town of Ras Al Khaimah and the port of Fujairah. The whole country comes next.",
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
  howPage: {
    title: "Как это устроено",
    lede: "Каждый кадр — настоящий спутниковый снимок одной зимы. Поставьте две зимы рядом, проиграйте все подряд или откройте старые фото там, где их сняли.",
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
    coverageBody:
      "Одиннадцать мест, хотя бы одно в каждом эмирате: пять в Дубае, корниши Абу-Даби и Аджмана, бухты Шарджи и Умм-эль-Кайвайна, старый город Рас-эль-Хаймы и порт Фуджейры. Следующий шаг — вся страна.",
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
  howPage: {
    title: "كيف يعمل",
    lede: "كل إطار صورة حقيقية من القمر الصناعي لشتاء واحد. ضع شتاءين جنبًا إلى جنب، أو شغّلها كلها بالترتيب، أو افتح صورًا قديمة في المكان الذي التُقطت فيه.",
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
    coverageBody:
      "أحد عشر مكانًا، واحد على الأقل في كل إمارة: خمسة في دبي، وكورنيش أبوظبي وعجمان، وخور الشارقة وأم القيوين، والبلدة القديمة في رأس الخيمة، وميناء الفجيرة. الدولة كاملة هي الخطوة التالية.",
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
  howPage: {
    title: "Cómo funciona",
    lede: "Cada imagen es una foto real de satélite de un invierno. Pon dos inviernos uno al lado del otro, míralos todos seguidos o abre fotos antiguas en el lugar donde se tomaron.",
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
    coverageBody:
      "Once lugares, al menos uno en cada emirato: cinco en Dubái, el paseo marítimo de Abu Dabi y el de Ajmán, las rías de Sharjah y Umm al Qaywayn, el casco antiguo de Ras al Jaima y el puerto de Fuyaira. Lo siguiente es el país entero.",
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
  howPage: {
    title: "Comment ça marche",
    lede: "Chaque image est une vraie photo satellite d’un hiver. Mettez deux hivers côte à côte, faites-les défiler l’un après l’autre ou ouvrez de vieilles photos à l’endroit où elles ont été prises.",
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
    coverageBody:
      "Onze lieux, au moins un par émirat\u00a0: cinq à Dubaï, les corniches d’Abou Dabi et d’Ajman, les criques de Charjah et d’Oumm al Qaïwaïn, la vieille ville de Ras el Khaïmah et le port de Foujaïrah. Le pays entier viendra ensuite.",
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

export const MESSAGES: Record<Locale, Messages> = { en, ru, ar, es, fr };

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
};

const AREA_NAMES: Record<Locale, Record<string, string>> = {
  en: {
    marina_palm: "Dubai Marina + Palm Jumeirah",
    dubai_south: "Dubai South",
    downtown: "Downtown Dubai",
    dubai_hills: "Dubai Hills",
    palm_jebel_ali: "Palm Jebel Ali",
    abu_dhabi_corniche: "Abu Dhabi Corniche",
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
    abu_dhabi_corniche: "Корниш Абу-Даби",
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
    abu_dhabi_corniche: "كورنيش أبوظبي",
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
    abu_dhabi_corniche: "Corniche de Abu Dabi",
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
    abu_dhabi_corniche: "Corniche d’Abou Dabi",
    sharjah_creek: "Crique de Charjah",
    ajman_corniche: "Corniche d’Ajman",
    uaq_creek: "Crique d’Oumm al Qaïwaïn",
    rak_old_town: "Vieille ville de Ras el Khaïmah",
    fujairah_port: "Port de Foujaïrah",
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
    abu_dhabi_corniche: "The seafront of Abu Dhabi island and the city grid behind the Corniche.",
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
    abu_dhabi_corniche: "Набережная острова Абу-Даби и городская сетка за Корнишем.",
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
    abu_dhabi_corniche: "الواجهة البحرية لجزيرة أبوظبي وشبكة شوارع المدينة خلف الكورنيش.",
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
    abu_dhabi_corniche: "El frente marítimo de la isla de Abu Dabi y la cuadrícula de calles detrás de la Corniche.",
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
    abu_dhabi_corniche: "Le front de mer de l’île d’Abou Dabi et le quadrillage de rues derrière la Corniche.",
    sharjah_creek: "La lagune Khalid et l’ancienne crique marchande au cœur de Charjah.",
    ajman_corniche: "La plage du plus petit émirat et la ville d’Ajman, qui s’étend le long de la côte.",
    uaq_creek: "La lagune et la crique d’Oumm al Qaïwaïn, l’une des côtes les moins bâties des EAU.",
    rak_old_town: "La vieille ville et la crique de Ras el Khaïmah, et la ville qui s’étend le long de l’eau.",
    fujairah_port: "Foujaïrah, sur le golfe d’Oman\u00a0: le port et les terminaux pétroliers au nord de la ville.",
  },
};

export function placeNote(locale: Locale, id: string): string {
  return PLACE_NOTES[locale][id] ?? PLACE_NOTES.en[id] ?? "";
}
