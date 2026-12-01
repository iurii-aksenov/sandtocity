/** What the drawings of About and How it works show; no data behind it, so a client component can import it. */

export type Folder = {
  /** One year, or the first year of a decade. */
  year: number;
  decade?: boolean;
  /** Where the tab starts, in percent of the folder. */
  tab: number;
  /** The print inside: an archive photo, or that year's satellite frame. */
  photo?: string;
  position?: string;
};

/** Back to front. Photographs before the first satellite year, satellite prints at both ends of the series. */
export const FOLDERS: Folder[] = [
  { year: 1960, decade: true, tab: 36, photo: "creek_1964", position: "50% 60%" },
  { year: 1986, tab: 8, position: "50% 12%" },
  { year: 1990, decade: true, tab: 33, photo: "creek_abra_1991", position: "50% 60%" },
  { year: 2000, decade: true, tab: 60, photo: "palm_fronds_2007", position: "50% 70%" },
  { year: 2010, decade: true, tab: 14, photo: "arina_2012_142" },
  { year: 2020, decade: true, tab: 40, photo: "arina_creek_upstream", position: "50% 65%" },
  { year: 2026, tab: 63, position: "50% 12%" },
];

export const SWIPE_YEARS = [2001, 2026] as const;

/**
 * How the swipe frames are laid in the 5:3 box: turned so the road south of JVC, there in both
 * years, runs level across the divider, with the circle above it. `x`, `y` is a point on the road
 * as a share of the frame; it lands `top` of the way down the box, at the middle. `width` is the
 * least that still covers the box once turned, with a little to spare.
 */
export const SWIPE_TURN = { degrees: 17.5, x: 0.44, y: 0.727, top: 0.76, width: 1.44 };

/** Prepared on the server (explore-data.ts), so these pages do not download every photo and every frame. */
export type ExploreData = {
  swipe: [string, string];
  view: { frame: string; photo: string; title: string; year?: number };
  prints: { src: string; caption: string }[];
};
