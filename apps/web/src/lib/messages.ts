import type { Locale } from "./locale";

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
  code: string;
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
    photoAlt: string;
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
  code: "Source code",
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
  aboutPage: {
    title: "About",
    lede: "Sand to City is a personal project by Yurii Aksenov, made with Arina Borovikova in Dubai.",
    ideaTitle: "Why we made it",
    idea:
      "Dubai went from sand to skyline within one lifetime. We wanted to see that change from space, in all seven emirates, on open data anyone can check: find a place, move through the years and watch it appear.",
    yuriiName: "Yurii Aksenov",
    yuriiRole: "Acting CTO, Emex DWC · Dubai",
    yuriiBio:
      "Software engineer in Dubai: ten years from backend systems to leading technology teams, now acting CTO at Emex DWC. Built the satellite pipeline and this site.",
    arinaName: "Arina Borovikova",
    arinaRole: "Architect, Loci architecture + design · Dubai",
    arinaBio:
      "Yurii’s partner, and the one who argued over every frame. Architect at Loci architecture + design in Dubai since 2023, after practice in Moscow; architecture degree from USPTU. She knows these buildings from her work, not from photos.",
    linkedin: "LinkedIn",
    photoAlt: "Yurii Aksenov",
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
  code: "Исходный код",
  photosCount: (n) => `${n} фото`,
  winters: (n) => {
    const m10 = n % 10;
    const m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return `${n} зима`;
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return `${n} зимы`;
    return `${n} зим`;
  },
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
  aboutPage: {
    title: "О проекте",
    lede: "Sand to City — личный проект Юрия Аксёнова, сделанный вместе с Ариной Боровиковой в Дубае.",
    ideaTitle: "Зачем",
    idea:
      "Дубай за одну жизнь прошёл путь от песка до небоскрёбов. Нам хотелось увидеть это из космоса, во всех семи эмиратах и на открытых данных, которые может проверить каждый: найти место, пройти по годам и посмотреть, как оно появляется.",
    yuriiName: "Юрий Аксёнов",
    yuriiRole: "Acting CTO, Emex DWC · Дубай",
    yuriiBio:
      "Инженер-программист в Дубае: десять лет от бэкенд-систем до руководства технологическими командами, сейчас acting CTO в Emex DWC. Сделал спутниковый конвейер и этот сайт.",
    arinaName: "Арина Боровикова",
    arinaRole: "Архитектор, Loci architecture + design · Дубай",
    arinaBio:
      "Партнёр Юрия и человек, который спорил о каждом кадре. Архитектор в Loci architecture + design в Дубае с 2023 года, до этого практика в Москве; архитектурное образование в USPTU. Эти здания она знает по работе, а не по фотографиям.",
    linkedin: "LinkedIn",
    photoAlt: "Юрий Аксёнов",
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
  code: "الشيفرة المصدرية",
  photosCount: (n) => `${n} صور`,
  winters: (n) => (n === 1 ? "شتاء واحد" : n === 2 ? "شتاءان" : `${n} فصول شتاء`),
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
  aboutPage: {
    title: "عن المشروع",
    lede: "من الرمل إلى المدينة مشروع شخصي ليوري أكسيونوف، صُنع مع أرينا بوروفيكوفا في دبي.",
    ideaTitle: "لماذا صنعناه",
    idea:
      "انتقلت دبي من الرمل إلى ناطحات السحاب خلال عمر واحد. أردنا أن نرى هذا التغيّر من الفضاء، في الإمارات السبع، وعلى بيانات مفتوحة يستطيع أي شخص التحقق منها: ابحث عن مكان، وتنقّل بين السنوات، وشاهده يظهر.",
    yuriiName: "يوري أكسيونوف",
    yuriiRole: "المدير التقني بالوكالة، Emex DWC · دبي",
    yuriiBio:
      "مهندس برمجيات في دبي: عشر سنوات من أنظمة الخلفية إلى قيادة فرق التقنية، والآن مدير تقني بالوكالة في Emex DWC. بنى معالجة صور القمر الصناعي وهذا الموقع.",
    arinaName: "أرينا بوروفيكوفا",
    arinaRole: "مهندسة معمارية، Loci architecture + design · دبي",
    arinaBio:
      "شريكة يوري، والتي ناقشت كل إطار. مهندسة معمارية في Loci architecture + design في دبي منذ 2023، بعد ممارسة في موسكو؛ شهادة في العمارة من USPTU. تعرف هذه المباني من عملها، لا من الصور.",
    linkedin: "لينكدإن",
    photoAlt: "يوري أكسيونوف",
    open: "افتح الخريطة",
  },
};

export const MESSAGES: Record<Locale, Messages> = { en, ru, ar };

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
};

export function emirateName(locale: Locale, id: string, fallback: string): string {
  return EMIRATE_NAMES[locale][id] ?? fallback;
}

export function areaName(locale: Locale, id: string, fallback: string): string {
  return AREA_NAMES[locale][id] ?? fallback;
}

