import type { Locale } from "./locale";

/**
 * What search engines and AI answers read: page titles, descriptions and the texts of the emirate pages.
 * Written with the words people search for (the emirate's name, before and after, then and now, the years).
 * Server only: kept out of messages.ts, which every visitor downloads.
 */
type SearchCopy = {
  siteTitle: string;
  siteDescription: string;
  placesTitle: (first: number, last: number) => string;
  photosTitle: (first: number, last: number) => string;
  /** The list of photo pages at the foot of /photos. */
  photoStories: string;
  aboutTitle: string;
  aboutDescription: string;
  howTitle: string;
  howDescription: string;
  emirate: {
    title: (name: string, first: number, last: number) => string;
    description: (name: string, first: number, last: number, places: string) => string;
    h1: (name: string, first: number, last: number) => string;
    lede: (name: string, first: number, last: number) => string;
    places: (name: string) => string;
    photos: (name: string) => string;
    allPhotos: string;
    others: string;
    /** The link to the emirate's page from /places and from a place. */
    link: (name: string) => string;
  };
};

export const SEARCH: Record<Locale, SearchCopy> = {
  en: {
    siteTitle: "Dubai, Abu Dhabi and the UAE from space, 1986–2026 · SANDTOCITY",
    siteDescription:
      "Dubai, Abu Dhabi and all seven Emirates before and after: satellite pictures for every year since 1986. Swipe between then and now, play the timelapse, see old photos on the map.",
    placesTitle: (first, last) => `Dubai, Abu Dhabi and the UAE before and after, ${first}–${last}`,
    photosTitle: (first, last) => `Old photos of Dubai, Abu Dhabi and the UAE, ${first}–${last}`,
    photoStories: "Old photos, one by one",
    aboutTitle: "About SANDTOCITY, the map of Dubai and the UAE then and now",
    aboutDescription: "Who made SANDTOCITY, the map of how Dubai, Abu Dhabi and the UAE grew from sand to city: Yurii Aksenov and Arina Borovik, Dubai.",
    howTitle: "How the satellite map of Dubai and the UAE works",
    howDescription: "How the satellite map of Dubai, Abu Dhabi and the UAE is made: Landsat and Sentinel-2 pictures for every year since 1986, their resolution, coverage and licence.",
    emirate: {
      title: (name, first, last) => `${name} then and now: satellite before and after, ${first}–${last}`,
      description: (name, first, last, places) => `How ${name} changed from ${first} to ${last}, seen from space: before and after satellite pictures and timelapses of ${places}, and old photos on the map.`,
      h1: (name, first, last) => `${name} then and now: from space, ${first} to ${last}`,
      lede: (name, first, last) => `${name} in satellite pictures for every year from ${first} to ${last}. Open a place to compare any two years or play them all as a timelapse.`,
      places: (name) => `${name}: before and after`,
      photos: (name) => `Old photos of ${name}`,
      allPhotos: "All photos",
      others: "The other emirates",
      link: (name) => `${name} then and now`,
    },
  },
  ru: {
    siteTitle: "Дубай, Абу-Даби и ОАЭ из космоса, 1986–2026 · SANDTOCITY",
    siteDescription:
      "Дубай, Абу-Даби и все семь эмиратов до и после: спутниковые снимки за каждый год с 1986-го. Сравните «тогда» и «сейчас», включите таймлапс и найдите старые фото на карте.",
    placesTitle: (first, last) => `Дубай, Абу-Даби и ОАЭ до и после, ${first}–${last}`,
    photosTitle: (first, last) => `Старые фото Дубая, Абу-Даби и ОАЭ, ${first}–${last}`,
    photoStories: "Старые фото по одному",
    aboutTitle: "О проекте SANDTOCITY: карта Дубая и ОАЭ тогда и сейчас",
    aboutDescription: "Кто сделал SANDTOCITY, карту того, как Дубай, Абу-Даби и ОАЭ выросли из песка: Юрий Аксёнов и Арина Боровик, Дубай.",
    howTitle: "Как устроена спутниковая карта Дубая и ОАЭ",
    howDescription: "Как сделана спутниковая карта Дубая, Абу-Даби и ОАЭ: снимки Landsat и Sentinel-2 за каждый год с 1986-го, разрешение, покрытие и лицензия.",
    emirate: {
      title: (name, first, last) => `${name} тогда и сейчас: до и после из космоса, ${first}–${last}`,
      description: (name, first, last, places) => `${name} с ${first} по ${last} год из космоса: снимки «до и после» и таймлапсы (${places}) и старые фото на карте.`,
      h1: (name, first, last) => `${name} тогда и сейчас: из космоса, ${first}–${last}`,
      lede: (name, first, last) => `${name} на спутниковых снимках за каждый год с ${first} по ${last}. Откройте место, чтобы сравнить любые два года или посмотреть все годы подряд.`,
      places: (name) => `${name}: до и после`,
      photos: (name) => `${name}: старые фото`,
      allPhotos: "Все фото",
      others: "Другие эмираты",
      link: (name) => `${name} тогда и сейчас`,
    },
  },
  ar: {
    siteTitle: "دبي وأبوظبي والإمارات من الفضاء، 1986–2026 · SANDTOCITY",
    siteDescription:
      "دبي وأبوظبي والإمارات السبع قبل وبعد: صور الأقمار الصناعية لكل عام منذ 1986. قارن بين الماضي والحاضر، وشغّل العرض الزمني، وشاهد الصور القديمة على الخريطة.",
    placesTitle: (first, last) => `دبي وأبوظبي والإمارات قبل وبعد، ${first}–${last}`,
    photosTitle: (first, last) => `صور قديمة لدبي وأبوظبي والإمارات، ${first}–${last}`,
    photoStories: "الصور القديمة واحدة واحدة",
    aboutTitle: "عن SANDTOCITY، خريطة دبي والإمارات بين الماضي والحاضر",
    aboutDescription: "من أنشأ SANDTOCITY، خريطة تحوّل دبي وأبوظبي والإمارات من رمال إلى مدن: يوري أكسيونوف وأرينا بوروفيك، دبي.",
    howTitle: "كيف تعمل خريطة الأقمار الصناعية لدبي والإمارات",
    howDescription: "كيف أُنشئت خريطة الأقمار الصناعية لدبي وأبوظبي والإمارات: صور لاندسات وسنتينل-2 لكل عام منذ 1986، ودقتها ونطاقها وترخيصها.",
    emirate: {
      title: (name, first, last) => `${name} بين الماضي والحاضر: قبل وبعد من الفضاء، ${first}–${last}`,
      description: (name, first, last, places) => `${name} من الفضاء بين ${first} و${last}: صور قبل وبعد وفيديوهات زمنية متسارعة (${places})، وصور قديمة على الخريطة.`,
      h1: (name, first, last) => `${name} بين الماضي والحاضر: من الفضاء، ${first}–${last}`,
      lede: (name, first, last) => `${name} في صور الأقمار الصناعية لكل عام من ${first} إلى ${last}. افتح أي مكان لمقارنة عامين أو لمشاهدة كل الأعوام تباعًا.`,
      places: (name) => `${name}: قبل وبعد`,
      photos: (name) => `${name}: صور قديمة`,
      allPhotos: "كل الصور",
      others: "الإمارات الأخرى",
      link: (name) => `${name} بين الماضي والحاضر`,
    },
  },
  es: {
    siteTitle: "Dubái, Abu Dabi y los EAU desde el espacio, 1986–2026 · SANDTOCITY",
    siteDescription:
      "Dubái, Abu Dabi y los siete emiratos, antes y después: imágenes de satélite de cada año desde 1986. Compara antes y ahora, reproduce el timelapse y mira fotos antiguas en el mapa.",
    placesTitle: (first, last) => `Dubái, Abu Dabi y los EAU, antes y después, ${first}–${last}`,
    photosTitle: (first, last) => `Fotos antiguas de Dubái, Abu Dabi y los EAU, ${first}–${last}`,
    photoStories: "Fotos antiguas, una por una",
    aboutTitle: "Sobre SANDTOCITY, el mapa de Dubái y los EAU antes y ahora",
    aboutDescription: "Quién hizo SANDTOCITY, el mapa de cómo Dubái, Abu Dabi y los EAU pasaron de la arena a la ciudad: Yurii Aksenov y Arina Borovik, Dubái.",
    howTitle: "Cómo funciona el mapa de satélite de Dubái y los EAU",
    howDescription: "Cómo se hace el mapa de satélite de Dubái, Abu Dabi y los EAU: imágenes Landsat y Sentinel-2 de cada año desde 1986, su resolución, cobertura y licencia.",
    emirate: {
      title: (name, first, last) => `${name} antes y ahora: antes y después por satélite, ${first}–${last}`,
      description: (name, first, last, places) => `Cómo cambió ${name} de ${first} a ${last}, visto desde el espacio: antes y después por satélite y timelapses (${places}), y fotos antiguas en el mapa.`,
      h1: (name, first, last) => `${name} antes y ahora: desde el espacio, ${first}–${last}`,
      lede: (name, first, last) => `${name} en imágenes de satélite de cada año, de ${first} a ${last}. Abre un lugar para comparar dos años o verlos todos en un timelapse.`,
      places: (name) => `${name}: antes y después`,
      photos: (name) => `Fotos antiguas de ${name}`,
      allPhotos: "Todas las fotos",
      others: "Los otros emiratos",
      link: (name) => `${name} antes y ahora`,
    },
  },
  fr: {
    siteTitle: "Dubaï, Abou Dabi et les EAU vus de l’espace, 1986–2026 · SANDTOCITY",
    siteDescription:
      "Dubaï, Abou Dabi et les sept émirats avant et après\u00a0: des images satellite de chaque année depuis 1986. Comparez hier et aujourd’hui, lancez le timelapse, voyez de vieilles photos sur la carte.",
    placesTitle: (first, last) => `Dubaï, Abou Dabi et les EAU avant et après, ${first}–${last}`,
    photosTitle: (first, last) => `Photos anciennes de Dubaï, d’Abou Dabi et des EAU, ${first}–${last}`,
    photoStories: "Les photos anciennes, une par une",
    aboutTitle: "À propos de SANDTOCITY, la carte de Dubaï et des EAU hier et aujourd’hui",
    aboutDescription: "Qui a fait SANDTOCITY, la carte de Dubaï, d’Abou Dabi et des EAU passés du sable à la ville\u00a0: Yurii Aksenov et Arina Borovik, Dubaï.",
    howTitle: "Comment fonctionne la carte satellite de Dubaï et des EAU",
    howDescription: "Comment est faite la carte satellite de Dubaï, d’Abou Dabi et des EAU\u00a0: images Landsat et Sentinel-2 de chaque année depuis 1986, résolution, couverture et licence.",
    emirate: {
      title: (name, first, last) => `${name} hier et aujourd’hui\u00a0: avant et après par satellite, ${first}–${last}`,
      description: (name, first, last, places) => `${name} de ${first} à ${last}, vu de l’espace\u00a0: avant et après par satellite et timelapses (${places}), et photos anciennes sur la carte.`,
      h1: (name, first, last) => `${name} hier et aujourd’hui\u00a0: vu de l’espace, ${first}–${last}`,
      lede: (name, first, last) => `${name} en images satellite de chaque année, de ${first} à ${last}. Ouvrez un lieu pour comparer deux années ou les voir toutes en timelapse.`,
      places: (name) => `${name}\u00a0: avant et après`,
      photos: (name) => `${name}\u00a0: photos anciennes`,
      allPhotos: "Toutes les photos",
      others: "Les autres émirats",
      link: (name) => `${name} hier et aujourd’hui`,
    },
  },
  hi: {
    siteTitle: "अंतरिक्ष से दुबई, अबू धाबी और यूएई, 1986–2026 · SANDTOCITY",
    siteDescription:
      "दुबई, अबू धाबी और सातों अमीरात, पहले और बाद में: 1986 से हर साल की सैटेलाइट तस्वीरें। तब और अब की तुलना करें, टाइमलैप्स चलाएँ और नक्शे पर पुरानी तस्वीरें देखें।",
    placesTitle: (first, last) => `दुबई, अबू धाबी और यूएई पहले और बाद में, ${first}–${last}`,
    photosTitle: (first, last) => `दुबई, अबू धाबी और यूएई की पुरानी तस्वीरें, ${first}–${last}`,
    photoStories: "पुरानी तस्वीरें, एक-एक करके",
    aboutTitle: "SANDTOCITY के बारे में: दुबई और यूएई का तब और अब का नक्शा",
    aboutDescription: "SANDTOCITY किसने बनाया, यानी दुबई, अबू धाबी और यूएई के रेत से शहर बनने का नक्शा: यूरी अक्सेनोव और अरीना बोरोविक, दुबई।",
    howTitle: "दुबई और यूएई का सैटेलाइट नक्शा कैसे काम करता है",
    howDescription: "दुबई, अबू धाबी और यूएई का सैटेलाइट नक्शा कैसे बना: 1986 से हर साल की Landsat और Sentinel-2 तस्वीरें, रिज़ॉल्यूशन, कवरेज और लाइसेंस।",
    emirate: {
      title: (name, first, last) => `${name} तब और अब: अंतरिक्ष से पहले और बाद में, ${first}–${last}`,
      description: (name, first, last, places) => `अंतरिक्ष से ${name}, ${first} से ${last} तक: पहले और बाद की सैटेलाइट तस्वीरें और टाइमलैप्स (${places}), और नक्शे पर पुरानी तस्वीरें।`,
      h1: (name, first, last) => `${name} तब और अब: अंतरिक्ष से, ${first}–${last}`,
      lede: (name, first, last) => `${name}, ${first} से ${last} तक हर साल की सैटेलाइट तस्वीरों में। कोई जगह खोलें, दो सालों की तुलना करें या सभी साल टाइमलैप्स में देखें।`,
      places: (name) => `${name}: पहले और बाद में`,
      photos: (name) => `${name}: पुरानी तस्वीरें`,
      allPhotos: "सभी तस्वीरें",
      others: "बाकी अमीरात",
      link: (name) => `${name} तब और अब`,
    },
  },
  ur: {
    siteTitle: "خلا سے دبئی، ابوظہبی اور یو اے ای، 1986–2026 · SANDTOCITY",
    siteDescription:
      "دبئی، ابوظہبی اور ساتوں امارات، پہلے اور بعد میں: 1986 سے ہر سال کی سیٹلائٹ تصاویر۔ تب اور اب کا موازنہ کریں، ٹائم لیپس چلائیں اور نقشے پر پرانی تصاویر دیکھیں۔",
    placesTitle: (first, last) => `دبئی، ابوظہبی اور یو اے ای پہلے اور بعد میں، ${first}–${last}`,
    photosTitle: (first, last) => `دبئی، ابوظہبی اور یو اے ای کی پرانی تصاویر، ${first}–${last}`,
    photoStories: "پرانی تصاویر، ایک ایک کر کے",
    aboutTitle: "SANDTOCITY کے بارے میں: دبئی اور یو اے ای کا تب اور اب کا نقشہ",
    aboutDescription: "SANDTOCITY کس نے بنایا، یعنی دبئی، ابوظہبی اور یو اے ای کے ریت سے شہر بننے کا نقشہ: یوری اکسینوف اور ارینا بوروویک، دبئی۔",
    howTitle: "دبئی اور یو اے ای کا سیٹلائٹ نقشہ کیسے کام کرتا ہے",
    howDescription: "دبئی، ابوظہبی اور یو اے ای کا سیٹلائٹ نقشہ کیسے بنا: 1986 سے ہر سال کی Landsat اور Sentinel-2 تصاویر، ریزولوشن، کوریج اور لائسنس۔",
    emirate: {
      title: (name, first, last) => `${name} تب اور اب: خلا سے پہلے اور بعد میں، ${first}–${last}`,
      description: (name, first, last, places) => `خلا سے ${name}، ${first} سے ${last} تک: پہلے اور بعد کی سیٹلائٹ تصاویر اور ٹائم لیپس (${places})، اور نقشے پر پرانی تصاویر۔`,
      h1: (name, first, last) => `${name} تب اور اب: خلا سے، ${first}–${last}`,
      lede: (name, first, last) => `${name}، ${first} سے ${last} تک ہر سال کی سیٹلائٹ تصاویر میں۔ کوئی جگہ کھولیں، دو سالوں کا موازنہ کریں یا تمام سال ٹائم لیپس میں دیکھیں۔`,
      places: (name) => `${name}: پہلے اور بعد میں`,
      photos: (name) => `${name}: پرانی تصاویر`,
      allPhotos: "تمام تصاویر",
      others: "دیگر امارات",
      link: (name) => `${name} تب اور اب`,
    },
  },
  zh: {
    siteTitle: "从太空看迪拜、阿布扎比和阿联酋，1986–2026 · SANDTOCITY",
    siteDescription: "迪拜、阿布扎比和七个酋长国的今昔对比：自 1986 年起每年的卫星影像。对比过去与现在，播放延时动画，在地图上查看老照片。",
    placesTitle: (first, last) => `迪拜、阿布扎比和阿联酋今昔对比，${first}–${last}`,
    photosTitle: (first, last) => `迪拜、阿布扎比和阿联酋老照片，${first}–${last}`,
    photoStories: "老照片，一张一张看",
    aboutTitle: "关于 SANDTOCITY：迪拜和阿联酋今昔地图",
    aboutDescription: "谁做了 SANDTOCITY，这张记录迪拜、阿布扎比和阿联酋从沙漠到城市的地图：尤里·阿克谢诺夫和阿琳娜·博罗维克，迪拜。",
    howTitle: "迪拜和阿联酋卫星地图的工作原理",
    howDescription: "迪拜、阿布扎比和阿联酋的卫星地图是怎样制作的：自 1986 年起每年的 Landsat 和 Sentinel-2 影像、分辨率、覆盖范围和许可。",
    emirate: {
      title: (name, first, last) => `${name}今昔：太空中的前后对比，${first}–${last}`,
      description: (name, first, last, places) => `从太空看${name}，${first} 至 ${last} 年：卫星前后对比和延时动画（${places}），以及地图上的老照片。`,
      h1: (name, first, last) => `${name}今昔：从太空看，${first}–${last}`,
      lede: (name, first, last) => `${name}，${first} 至 ${last} 年每年的卫星影像。打开一个地点，对比任意两年，或以延时动画播放所有年份。`,
      places: (name) => `${name}：今昔对比`,
      photos: (name) => `${name}：老照片`,
      allPhotos: "全部照片",
      others: "其他酋长国",
      link: (name) => `${name}今昔`,
    },
  },
};
