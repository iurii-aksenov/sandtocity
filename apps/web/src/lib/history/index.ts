import type { Locale } from "../locale";
import { ar } from "./ar";
import { en } from "./en";
import { es } from "./es";
import { fr } from "./fr";
import { hi } from "./hi";
import { ru } from "./ru";
import { HISTORY_IDS, type HistoryCopy, type HistoryId } from "./types";
import { ur } from "./ur";
import { zh } from "./zh";

/**
 * How the main places were built, year by year, with a source for every date. What an entry says of a frame
 * is what our own picture of that winter shows; nothing is written here that neither a source nor a frame shows.
 * Server only: kept out of messages.ts, which every visitor downloads.
 */

/** The page a date was checked on. Titles stay in the language of the page. */
const SOURCES = {
  golf: ["Wikipedia: Emirates Golf Club", "https://en.wikipedia.org/wiki/Emirates_Golf_Club"],
  marina_walls: ["Khaleej Times: marine walls at Dubai Marina completed", "https://www.khaleejtimes.com/business/construction-of-marine-walls-at-dubai-marina-completed"],
  marina: ["The National, 17 October 2025: when Dubai Marina was launched", "https://www.thenationalnews.com/lifestyle/2025/10/17/timeframe-when-dubai-marina-was-launched-25-years-ago"],
  palm: ["The National, 16 June 2023: when construction on Palm Jumeirah began", "https://www.thenationalnews.com/weekend/2023/06/16/timeframe-when-construction-on-palm-jumeirah-began-22-years-ago"],
  palm_gn: ["Gulf News: Palm Jumeirah", "https://gulfnews.com/business/property/palm-jumeirah-to-leave-an-indelible-impression-1.627251"],
  palm_nasa: ["NASA Earth Observatory: Palm Islands, Dubai", "https://science.nasa.gov/earth/earth-observatory/palm-islands-dubai-7040"],
  atlantis: ["Wikipedia: Atlantis, The Palm", "https://en.wikipedia.org/wiki/Atlantis,_The_Palm"],
  monorail: ["Wikipedia: Palm Jumeirah Monorail", "https://en.wikipedia.org/wiki/Palm_Jumeirah_Monorail"],
  bluewaters: ["Wikipedia: Bluewaters Island", "https://en.wikipedia.org/wiki/Bluewaters_Island"],
  ain: ["Wikipedia: Ain Dubai", "https://en.wikipedia.org/wiki/Ain_Dubai"],
  harbour: ["The National, May 2018: Dubai Harbour plans", "https://www.thenationalnews.com/uae/dubai-harbour-tourism-plans-reveal-new-home-for-superyachts-1.730537"],
  burj: ["The National, 29 April 2022: when Burj Khalifa was a construction site", "https://www.thenationalnews.com/weekend/2022/04/29/timeframe-when-burj-khalifa-was-still-a-construction-site"],
  som: ["SOM: Burj Khalifa", "https://www.som.com/projects/burj-khalifa/"],
  mall: ["Wikipedia: Dubai Mall", "https://en.wikipedia.org/wiki/Dubai_Mall"],
  fountain: ["Wikipedia: The Dubai Fountain", "https://en.wikipedia.org/wiki/The_Dubai_Fountain"],
  canal: ["Wikipedia: Dubai Canal", "https://en.wikipedia.org/wiki/Dubai_Canal"],
  creek: ["Gulf News: Dubai Creek in the 1950s", "https://gulfnews.com/uae/dubai-creek-in-the-1950s-a-glimpse-into-global-citys-humble-beginnings-1.500218048"],
  maktoum_bridge: ["Wikipedia: Al Maktoum Bridge", "https://en.wikipedia.org/wiki/Al_Maktoum_Bridge"],
  shindagha: ["Wikipedia: Al Shindagha Tunnel", "https://en.wikipedia.org/wiki/Al_Shindagha_Tunnel"],
  dxb: ["Wikipedia: Dubai International Airport", "https://en.wikipedia.org/wiki/Dubai_International_Airport"],
  ras_al_khor: ["Wikipedia: Ras Al Khor", "https://en.wikipedia.org/wiki/Ras_Al_Khor"],
  festival: ["Wikipedia: Dubai Festival City", "https://en.wikipedia.org/wiki/Dubai_Festival_City"],
  dubai_islands: ["Wikipedia: Dubai Islands", "https://en.wikipedia.org/wiki/Dubai_Islands"],
  creek_harbour: ["Dubai Holding, 2022: Emaar to acquire Dubai Creek Harbour", "https://www.dubaiholding.com/en/media-hub/press-releases/emaar-signs-a-deal-with-dubai-holding-to-fully-acquire-dubai-creek-harbour"],
  world_nasa: ["NASA Earth Observatory: artificial archipelagos, Dubai", "https://science.nasa.gov/earth/earth-observatory/artificial-archipelagos-dubai-united-arab-emirates-42477/"],
  world_2004: ["NASA Earth Observatory: The World archipelago, 2004 and 2009", "https://science.nasa.gov/earth/earth-observatory/the-world-archipelago-persian-gulf-37632/"],
  world_sand: ["NASA Earth Observatory: A New World Built of Sand", "https://science.nasa.gov/earth/earth-observatory/a-new-world-built-of-sand-149861/"],
  world: ["Wikipedia: The World (archipelago)", "https://en.wikipedia.org/wiki/The_World_(archipelago)"],
  city_walk: ["Wikipedia: City Walk, Dubai", "https://en.wikipedia.org/wiki/City_Walk,_Dubai"],
  arena: ["Wikipedia: Coca-Cola Arena", "https://en.wikipedia.org/wiki/Coca-Cola_Arena"],
  jebel_ali: ["Wikipedia: Palm Jebel Ali", "https://en.wikipedia.org/wiki/Palm_Jebel_Ali"],
  jebel_ali_nat: ["The National, 1 June 2023: Palm Jebel Ali", "https://www.thenationalnews.com/uae/2023/06/01/palm-jebel-ali-set-to-take-its-place-in-the-sun-21-years-on"],
  jebel_ali_2024: ["Dubai Media Office, 26 August 2024: Nakheel", "https://mediaoffice.ae/en/news/2024/august/26-08/nakheel"],
  jebel_ali_2025: ["Dubai Media Office, 16 June 2025: Palm Jebel Ali contracts", "https://mediaoffice.ae/en/news/2025/june/16-06/nakheel-awards-over-aed750-million-in-contracts-for-palm-jebel-ai"],
  dwc: ["Wikipedia: Al Maktoum International Airport", "https://en.wikipedia.org/wiki/Al_Maktoum_International_Airport"],
  dwc_flights: ["Dubai Airports: Dubai World Central", "https://media.dubaiairports.ae/dubai-world-central-dwc/"],
  dubai_south: ["Wikipedia: Dubai South", "https://en.wikipedia.org/wiki/Dubai_South"],
  expo: ["Wikipedia: Expo 2020", "https://en.wikipedia.org/wiki/Expo_2020"],
  dwc_2024: ["Dubai Media Office, 28 April 2024: Al Maktoum International Airport", "https://www.mediaoffice.ae/en/news/2024/april/28-04/al-maktoum-international-airport"],
  dwc_numbers: ["Gulf News: Al Maktoum airport, 10 key numbers", "https://gulfnews.com/business/aviation/al-maktoum-airport-10-key-numbers-uae-travellers-need-to-know-about-dubais-new-airport-1.500654003"],
  lulu: ["Wikipedia: Al Lulu Island", "https://en.wikipedia.org/wiki/Al_Lulu_Island"],
  lulu_2026: ["The National, 25 August 2026: Lulu Island", "https://www.thenationalnews.com/news/uae/2026/08/25/abu-dhabis-lulu-island-primed-for-revamp-as-development-plan-confirmed/"],
  corniche: ["Wikipedia: Corniche (Abu Dhabi)", "https://en.wikipedia.org/wiki/Corniche_(Abu_Dhabi)"],
  corniche_gn: ["Gulf News: Abu Dhabi Corniche", "https://gulfnews.com/uae/abu-dhabi-corniche-how-a-1950s-shoreline-transformed-into-a-modern-waterfront-1.500740714"],
  reem: ["Wikipedia: Al Reem Island", "https://en.wikipedia.org/wiki/Al_Reem_Island"],
  maryah: ["Wikipedia: Al Maryah Island", "https://en.wikipedia.org/wiki/Al_Maryah_Island"],
  saadiyat: ["Wikipedia: Saadiyat Island", "https://en.wikipedia.org/wiki/Saadiyat_Island"],
  khalifa_bridge: ["The National: Sheikh Khalifa Bridge opens", "https://www.thenationalnews.com/uae/transport/sheikh-khalifa-bridge-opens-1.564305"],
  louvre: ["Wikipedia: Louvre Abu Dhabi", "https://en.wikipedia.org/wiki/Louvre_Abu_Dhabi"],
  abrahamic: ["Wikipedia: Abrahamic Family House", "https://en.wikipedia.org/wiki/Abrahamic_Family_House"],
  natural_history: ["Wikipedia: Natural History Museum Abu Dhabi", "https://en.wikipedia.org/wiki/Natural_History_Museum_Abu_Dhabi"],
  zayed_museum: ["Wikipedia: Zayed National Museum", "https://en.wikipedia.org/wiki/Zayed_National_Museum"],
  guggenheim: ["Wikipedia: Guggenheim Abu Dhabi", "https://en.wikipedia.org/wiki/Guggenheim_Abu_Dhabi"],
  yas: ["Wikipedia: Yas Island", "https://en.wikipedia.org/wiki/Yas_Island"],
  circuit: ["The National, 20 May 2022: when Yas Island was but a bridge and four roads", "https://www.thenationalnews.com/weekend/2022/05/20/timeframe-when-yas-island-was-but-a-bridge-and-four-roads"],
  grand_prix: ["Wikipedia: 2009 Abu Dhabi Grand Prix", "https://en.wikipedia.org/wiki/2009_Abu_Dhabi_Grand_Prix"],
  ferrari: ["Wikipedia: Ferrari World Abu Dhabi", "https://en.wikipedia.org/wiki/Ferrari_World_Abu_Dhabi"],
  miral: ["Miral: Abu Dhabi's entertainment destinations", "https://miral.ae/inside-abu-dhabis-growing-portfolio-of-world-class-entertainment-destinations/"],
  yas_mall: ["Wikipedia: Yas Mall", "https://en.wikipedia.org/wiki/Yas_Mall"],
  warner: ["Wikipedia: Warner Bros. World Abu Dhabi", "https://en.wikipedia.org/wiki/Warner_Bros._World_Abu_Dhabi"],
  etihad_arena: ["Wikipedia: Etihad Arena", "https://en.wikipedia.org/wiki/Etihad_Arena"],
  seaworld: ["Wikipedia: SeaWorld Abu Dhabi", "https://en.wikipedia.org/wiki/SeaWorld_Abu_Dhabi"],
  disney: ["Wikipedia: Disneyland Abu Dhabi", "https://en.wikipedia.org/wiki/Disneyland_Abu_Dhabi"],
  khan_bridge: ["Gulf News: Sharjah's Al Khan Bridge, 1978–2025", "https://gulfnews.com/uae/sharjahs-al-khan-bridge-a-journey-of-change-19782025-1.500240592"],
  khalid: ["Sharjah24: Khalid Lagoon", "https://sharjah24.ae/en/Articles/2024/08/14/NJ268"],
  qasba: ["Wikipedia: Al Qasba, Sharjah", "https://en.wikipedia.org/wiki/Al_Qasba_Sharjah"],
  qasba_gn: ["Gulf News: Al Qasba canal", "https://gulfnews.com/uae/ruler-inaugurates-al-qasba-canal-complex-1.434561"],
  noor_island: ["Wikipedia: Al Noor Island", "https://en.wikipedia.org/wiki/Al_Noor_Island"],
  layyah: ["Gulf News: Al Layyah Canal inaugurated", "https://gulfnews.com/videos/news/watch-sharjah-ruler-inaugurates-al-layyah-canal-1.500049083"],
} as const satisfies Record<string, readonly [label: string, url: string]>;
type SourceId = keyof typeof SOURCES;

/** When, the frame to look at, the pages the dates come from. The words are in the language files, in the same order. */
type Row = [when: string, frame: number | null, sources: SourceId[]];
const TIMELINE: Record<HistoryId, Row[]> = {
  marina_palm: [
    ["1988", 1988, ["golf"]],
    ["1998–2003", 2000, ["marina_walls", "marina"]],
    ["2001–2004", 2003, ["palm", "palm_gn"]],
    ["2006–2009", 2010, ["palm_nasa", "atlantis", "monorail"]],
    ["2013–2018", 2014, ["bluewaters"]],
    ["2018–2020", 2020, ["harbour"]],
    ["2021–2024", null, ["ain"]],
  ],
  downtown: [
    ["1986–2004", 2004, ["burj"]],
    ["2004–2006", 2006, ["burj"]],
    ["2007–2008", 2008, ["mall"]],
    ["2009–2010", 2010, ["burj", "som", "fountain"]],
    ["2013–2017", 2017, ["canal"]],
    ["2025–2026", 2026, ["fountain"]],
  ],
  dubai_creek: [
    ["1959–1975", null, ["creek", "dxb", "maktoum_bridge", "shindagha"]],
    ["1984–1998", 1994, ["dxb"]],
    ["1998–2007", 1998, ["ras_al_khor"]],
    ["2003–2007", 2007, ["festival"]],
    ["2004–2022", 2009, ["dubai_islands"]],
    ["2007–2022", 2011, ["creek_harbour"]],
    ["2009–2017", 2017, []],
  ],
  jumeirah_world: [
    ["2003–2004", 2004, ["world_nasa", "world_2004"]],
    ["2006–2009", 2009, ["world_nasa", "world"]],
    ["2009–2014", 2014, []],
    ["2012–2023", 2023, ["world_sand", "world"]],
    ["2016–2019", 2017, ["city_walk", "arena"]],
  ],
  palm_jebel_ali: [
    ["2002–2003", 2003, ["jebel_ali"]],
    ["2004–2006", 2006, ["jebel_ali", "jebel_ali_nat"]],
    ["2007–2009", 2009, []],
    ["2009–2024", 2024, ["jebel_ali_nat"]],
    ["2023–2025", null, ["jebel_ali", "jebel_ali_2024", "jebel_ali_2025"]],
    ["2026", 2026, []],
  ],
  dubai_south: [
    ["1986–2005", 2005, []],
    ["2006–2007", 2007, ["dwc"]],
    ["2010–2016", 2016, ["dwc_flights", "dubai_south"]],
    ["2013–2022", 2020, ["expo"]],
    ["2016–2020", 2019, []],
    ["2024", null, ["dwc_2024", "dwc_numbers"]],
    ["2026", 2026, []],
  ],
  abu_dhabi_corniche: [
    ["1986–1992", 1991, ["lulu", "lulu_2026"]],
    ["2001–2008", 2004, ["corniche", "corniche_gn"]],
    ["2004–2010", 2010, ["reem"]],
    ["2007–2012", 2012, ["maryah"]],
    ["2018–2024", 2024, ["reem"]],
    ["2026", 2026, ["lulu_2026"]],
  ],
  saadiyat: [
    ["1987–2006", 2006, []],
    ["2007", 2007, ["saadiyat"]],
    ["2009", 2009, ["khalifa_bridge"]],
    ["2011–2014", 2014, ["saadiyat"]],
    ["2017", 2017, ["louvre"]],
    ["2022–2026", 2025, []],
    ["2023–2026", 2026, ["abrahamic", "saadiyat", "natural_history", "zayed_museum", "guggenheim"]],
  ],
  yas_island: [
    ["1986–1991", 1989, []],
    ["2005–2006", 2005, ["yas"]],
    ["2007–2009", 2009, ["circuit", "grand_prix"]],
    ["2010", 2011, ["ferrari"]],
    ["2013–2018", 2017, ["miral", "yas_mall", "warner"]],
    ["2021–2023", 2023, ["etihad_arena", "seaworld"]],
    ["2025", null, ["disney"]],
  ],
  sharjah_creek: [
    ["1978–1986", 1986, ["khan_bridge", "khalid"]],
    ["1993–1998", 1998, []],
    ["1998–2001", 2001, ["qasba", "qasba_gn"]],
    ["2005–2015", 2012, ["khan_bridge", "khalid", "noor_island"]],
    ["2025", 2025, ["layyah"]],
  ],
};

export const HISTORY: Record<Locale, HistoryCopy> = { en, ru, ar, es, fr, hi, ur, zh };

export type HistoryEntry = { when: string; frame: number | null; text: string; sources: number[] };
export type PlaceHistory = { lede: string; entries: HistoryEntry[]; sources: { label: string; url: string }[] };

/** The history of a place, its sources numbered in the order they are first cited. */
export function placeHistory(areaId: string, locale: Locale): PlaceHistory | null {
  const id = HISTORY_IDS.find((h) => h === areaId);
  if (!id) return null;
  const { lede, items } = HISTORY[locale].places[id];
  const rows = TIMELINE[id];
  if (items.length !== rows.length) throw new Error(`history/${locale}: ${id} has ${items.length} entries, the timeline ${rows.length}`);
  const cited = [...new Set(rows.flatMap(([, , sources]) => sources))];
  return {
    lede,
    entries: rows.map(([when, frame, sources], i) => ({ when, frame, text: items[i], sources: sources.map((s) => cited.indexOf(s) + 1) })),
    sources: cited.map((s) => ({ label: SOURCES[s][0], url: SOURCES[s][1] })),
  };
}
