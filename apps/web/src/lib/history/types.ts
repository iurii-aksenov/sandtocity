/** The places with a dated history on their page. */
export const HISTORY_IDS = [
  "marina_palm",
  "downtown",
  "dubai_creek",
  "jumeirah_world",
  "palm_jebel_ali",
  "dubai_south",
  "abu_dhabi_corniche",
  "saadiyat",
  "yas_island",
  "sharjah_creek",
] as const;
export type HistoryId = (typeof HISTORY_IDS)[number];

export type HistoryCopy = {
  title: (name: string) => string;
  /** The link to the frame an entry speaks of. */
  frame: (year: number) => string;
  sources: string;
  /** Where the dates come from and what a frame year means. */
  method: string;
  /** The same entries in the same order as TIMELINE in ./index. */
  places: Record<HistoryId, { lede: string; items: string[] }>;
};
