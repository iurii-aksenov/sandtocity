import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import Picture from "@/components/picture";

/**
 * The magazine spread that opens How it works and About: a text page on one side
 * (kicker, the title in the serif, an optional strip under it) and a square picture on the other.
 * On a phone the picture comes first, then the title. The picture box keeps the dark theme's text
 * colours (`.on-photo`), whatever the theme: its labels sit on photographs.
 */
export function Cover({
  kicker,
  title,
  aside,
  credit,
  children,
}: {
  kicker?: ReactNode;
  title: ReactNode;
  /** Under the title, at the foot of the text page: a strip of squares, a note. */
  aside?: ReactNode;
  credit?: string;
  /** The picture, drawn into a square. */
  children: ReactNode;
}) {
  return (
    <section className="grid border-y border-white/20 sm:border md:grid-cols-2">
      <div className="order-2 flex flex-col gap-8 px-4 pb-8 pt-6 sm:px-8 sm:pb-10 sm:pt-8 md:order-1 md:border-e md:border-white/20">
        {kicker && <div className="caps border-b border-white/20 pb-3 text-white/60">{kicker}</div>}
        <h1 className="font-display text-[2.9rem] leading-[0.95] text-white sm:text-6xl md:mt-auto lg:text-7xl">{title}</h1>
        {aside}
      </div>
      {/* At least a square; when the title runs taller on a desktop, the picture fills the height too. */}
      <div className="on-photo relative order-1 overflow-hidden bg-black text-white md:order-2">
        <div aria-hidden className="pb-[100%]" />
        {children}
        {credit && (
          <p className="pointer-events-none absolute end-3 bottom-3 z-[2] max-w-[70%] truncate bg-black/55 px-1.5 py-0.5 text-[10px] text-white/70">
            {credit}
          </p>
        )}
      </div>
    </section>
  );
}

/** The italic serif line under a cover title. */
export function CoverSub({ children }: { children: ReactNode }) {
  return <span className="font-sub mt-2 block text-[0.8em] leading-[1.05] text-white/70">{children}</span>;
}

/** A cover picture is a square: the whole width of a phone, half of a desktop, and tall frames fill it by width. */
export const COVER_SIZES = "(min-width: 1152px) 560px, (min-width: 768px) 50vw, 100vw";

/** A photo filling its box, with the slow zoom of a cover. */
export function CoverImage({ src, alt, position, className = "" }: { src: string; alt: string; position?: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      fetchPriority="high"
      decoding="async"
      className={`cover-drift absolute inset-0 size-full object-cover ${className}`}
      style={position ? { objectPosition: position } : undefined}
    />
  );
}

/**
 * The same place in two years, one over the other, cut by the brand's swipe line, which drifts
 * slowly from side to side (still when the reader asks for less motion). Time runs left to right in every language.
 */
export function SwipeCover({
  before,
  after,
  position,
}: {
  before: { src: string; srcSet?: string; avif?: string; year: number; alt: string };
  after: { src: string; srcSet?: string; avif?: string; year: number; alt: string };
  position?: string;
}) {
  const style: CSSProperties = position ? { objectPosition: position } : {};
  // Only transforms move: the earlier year sits in a sliding window with a counter-slide inside it,
  // so the browser composites each frame instead of repainting the picture (a clip-path redraws it).
  return (
    <div dir="ltr" className="absolute inset-0 overflow-hidden">
      <Picture src={after.src} srcSet={after.srcSet} avif={after.avif} sizes={COVER_SIZES} alt={after.alt} fetchPriority="high" className="absolute inset-0 size-full object-cover" style={style} />
      <div className="swipe-clip absolute inset-0 overflow-hidden">
        <Picture src={before.src} srcSet={before.srcSet} avif={before.avif} sizes={COVER_SIZES} alt={before.alt} className="swipe-unclip absolute inset-0 size-full object-cover" style={style} />
      </div>
      <div aria-hidden className="swipe-track pointer-events-none absolute inset-0 z-[1]">
        <div className="absolute inset-y-0 left-0 w-px bg-white">
          <span className="absolute top-1/2 left-1/2 grid size-9 -translate-1/2 place-items-center border border-white bg-black/60 text-xs text-white">‹›</span>
        </div>
      </div>
      <span aria-hidden className="font-display absolute start-4 top-3 z-[1] text-4xl leading-none [text-shadow:0_2px_16px_rgba(0,0,0,0.6)] sm:start-6 sm:top-5 sm:text-5xl">
        {before.year}
      </span>
      <span aria-hidden className="font-display absolute end-4 top-3 z-[1] text-4xl italic leading-none [text-shadow:0_2px_16px_rgba(0,0,0,0.6)] sm:end-6 sm:top-5 sm:text-5xl">
        {after.year}
      </span>
    </div>
  );
}

/**
 * A department of the archive, the way an architecture bureau lists its years: a hairline, the
 * number and name in a column of their own (sticky on a desktop), the squares beside them.
 * With a link, the name itself leads on, with a thin arrow after it.
 */
export function Department({
  id,
  index,
  title,
  count,
  link,
  underBar = false,
  children,
}: {
  id: string;
  index: number;
  title: string;
  count: number;
  /** Where the name leads, and the words for it (a tooltip). */
  link?: { href: string; label: string };
  /** Below an EmirateBar held under the header: jump to it and stick the name lower, clear of the bar. */
  underBar?: boolean;
  children: ReactNode;
}) {
  const cut = Math.max(title.lastIndexOf(" "), title.lastIndexOf("-")) + 1;
  const head = title.slice(0, cut);
  const tail = title.slice(cut);
  return (
    <section id={id} className={`mt-14 border-t border-white/25 pt-4 md:grid md:grid-cols-[12rem_1fr] md:gap-8 ${underBar ? "scroll-mt-32" : "scroll-mt-20"}`}>
      <div className={`flex items-baseline gap-3 self-start md:sticky md:block ${underBar ? "md:top-36" : "md:top-20"}`}>
        <span className="font-num text-sm text-white/60">{String(index).padStart(2, "0")}</span>
        <h2 className="font-display text-3xl leading-none text-white sm:text-4xl md:mt-2">
          {link ? (
            <Link href={link.href} title={link.label} prefetch={false} className="group">
              {/* The arrow stays with the last word, never on a line of its own. */}
              {head}
              <span className="whitespace-nowrap">
                {tail}
                <span aria-hidden className="ms-[0.5em] inline-block font-sans text-[0.55em] text-white/60 transition duration-300 ease-out group-hover:translate-x-1 group-hover:text-white rtl:-scale-x-100 rtl:group-hover:-translate-x-1">
                  →
                </span>
              </span>
            </Link>
          ) : (
            title
          )}
        </h2>
        <span className="font-num ms-auto text-sm text-white/60 md:ms-0 md:mt-3 md:block">({count})</span>
      </div>
      <div className="mt-6 md:mt-0">{children}</div>
    </section>
  );
}

export type CoverFrame = { src: string; srcSet?: string; year: number };

/**
 * The same place in several years side by side, each year a vertical band of one shared frame,
 * like a contact sheet: how a place is put together winter by winter. Bands open left to right.
 */
export function StripCover({ frames, label, position }: { frames: CoverFrame[]; label: string; position?: string }) {
  const n = frames.length;
  return (
    <div dir="ltr" role="img" aria-label={label} className="absolute inset-0">
      {frames.map((f, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={f.year}
          src={f.src}
          srcSet={f.srcSet}
          sizes={COVER_SIZES}
          alt=""
          className="strip-band absolute inset-0 size-full object-cover"
          style={{
            objectPosition: position,
            clipPath: `inset(0 ${((n - i - 1) * 100) / n}% 0 ${(i * 100) / n}%)`,
            animationDelay: `${i * 140}ms`,
          }}
        />
      ))}
      {frames.slice(1).map((f, i) => (
        <span key={f.year} aria-hidden className="absolute inset-y-0 z-[1] w-px bg-black/60" style={{ left: `${((i + 1) * 100) / n}%` }} />
      ))}
      {frames.map((f, i) => (
        <span
          key={f.year}
          aria-hidden
          className={`font-num absolute top-3 z-[1] text-xs text-white [text-shadow:0_1px_10px_rgba(0,0,0,0.7)] sm:top-5 sm:text-base ${i === n - 1 ? "font-semibold" : ""}`}
          style={{ left: `calc(${(i * 100) / n}% + 0.5rem)` }}
        >
          {f.year}
        </span>
      ))}
    </div>
  );
}

/**
 * Widths (vw on a desktop, ×1.8 on a phone) and drops: large squares, close in size, a little out
 * of line. Ten steps, so ten photos never meet the same pairing twice in one pass.
 */
const COLLAGE_LAYOUT = [
  { w: 19, y: 8 },
  { w: 22, y: 0 },
  { w: 18, y: 14 },
  { w: 23.5, y: 3 },
  { w: 20, y: 11 },
  { w: 22.5, y: -2 },
  { w: 18.5, y: 12 },
  { w: 21, y: 4 },
  { w: 19.5, y: 10 },
  { w: 22, y: 1 },
];

export type CollageItem = { id: string; href: string; src: string; srcSet: string; alt: string };

/**
 * The cover of Photos: the title centred on a black band, and under it a row of large square
 * photos, nearly the same size, overlapping a little, at slightly different heights, no words on
 * them. The row drifts left without end (two copies side by side, the second picks up where the
 * first leaves off) and stops under the pointer. Always dark, whatever the theme; still when the
 * reader asks for less motion.
 */
export function CollageLoop({ title, items }: { title: ReactNode; items: CollageItem[] }) {
  const row = (copy: number) =>
    items.map((item, i) => {
      const { w, y } = COLLAGE_LAYOUT[i % COLLAGE_LAYOUT.length];
      const twin = copy > 0;
      return (
        <li
          key={`${copy}-${item.id}`}
          aria-hidden={twin || undefined}
          className="relative shrink-0 transition-transform duration-500 ease-out hover:z-30 hover:-translate-y-2 [margin-top:calc(var(--y)*0.27vw)] [width:calc(var(--w)*1.8vw)] sm:[margin-top:calc(var(--y)*0.15vw)] sm:[width:calc(var(--w)*1vw)]"
          // The larger the photo, the higher it lies, so the smaller ones tuck under their neighbours.
          style={{ ["--w" as string]: w, ["--y" as string]: y, marginInline: "-1.4vw", zIndex: Math.round(w * 2) }}
        >
          <a href={item.href} title={item.alt} tabIndex={twin ? -1 : undefined} className="group block aspect-square overflow-hidden bg-neutral-900 shadow-[0_24px_50px_rgba(0,0,0,0.6)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.src}
              srcSet={item.srcSet}
              sizes="(min-width: 640px) 24vw, 42vw"
              alt={twin ? "" : item.alt}
              // Only what is on screen first; the rest of the belt, and its twin, come as they drift in.
              loading={twin || i > 3 ? "lazy" : undefined}
              fetchPriority={!twin && i < 2 ? "high" : undefined}
              decoding="async"
              className="size-full object-cover transition duration-700 ease-out group-hover:scale-[1.04]"
            />
          </a>
        </li>
      );
    });
  return (
    <section className="on-photo relative isolate overflow-hidden bg-[#0a0a0a] pb-12 pt-12 text-white sm:pb-16 sm:pt-16">
      <h1 className="mx-auto max-w-4xl px-4 text-center font-display text-[2.6rem] uppercase leading-[0.95] tracking-[0.01em] sm:text-6xl lg:text-7xl">{title}</h1>
      {/* Left to right in every language: a right-to-left page would pin the row to its right edge. */}
      <div dir="ltr" className="mt-10 sm:mt-14">
        <ul className="collage-loop flex w-max items-start">
          {row(0)}
          {row(1)}
        </ul>
      </div>
    </section>
  );
}

/**
 * The opening statement under a cover, as an editorial page sets it: a small label in its own
 * column, the statement large in the serif beside it, the fine print set small and pushed right.
 * Same columns as Department, so the page reads down one grid.
 */
/**
 * A section's small label, as a link to the section itself when it has an id: click it and the
 * address bar holds a link straight to this part of the page. The # shows it is a link.
 */
export function AnchorLabel({ anchor, children }: { anchor?: string; children: string }) {
  if (!anchor) return <>{children}</>;
  return (
    <a href={`#${anchor}`} className="group/anchor hover:text-white">
      {children}
      <span aria-hidden className="ms-2 text-white/35 group-hover/anchor:text-white">
        #
      </span>
    </a>
  );
}

export function Lede({ label, children, note, anchor }: { label: string; children: ReactNode; note?: ReactNode; anchor?: string }) {
  return (
    <div className="md:grid md:grid-cols-[12rem_1fr] md:gap-8">
      <p className="caps pt-2 text-white/60">
        <AnchorLabel anchor={anchor}>{label}</AnchorLabel>
      </p>
      <div>
        <p className="mt-3 max-w-3xl font-display text-[1.7rem] leading-[1.15] text-white sm:text-4xl md:mt-0">{children}</p>
        {note && <div className="mt-6 max-w-md text-xs leading-relaxed text-white/60 md:ms-auto">{note}</div>}
      </div>
    </div>
  );
}

/** One column of the zigzag: how far it starts down, and its three heights (both in card widths). */
const ZIGZAG = [
  { start: 0, heights: [1.25, 0.75, 1] },
  { start: 0.32, heights: [0.75, 1, 1.25] },
  { start: 0.12, heights: [1, 1.25, 0.75] },
  { start: 0.4, heights: [0.75, 1.25, 1] },
];

function zigzagCell(i: number, cols: number) {
  const { start, heights } = ZIGZAG[i % cols];
  const row = Math.floor(i / cols) % heights.length;
  const height = heights[row];
  // How far the cards above have pushed this one from its place in an even row.
  const top = start + heights.slice(0, row).reduce((sum, h) => sum + h - 1, 0);
  const percent = (n: number) => `${Math.round(n * 100)}%`;
  return { aspect: `1 / ${height}`, top: percent(top), bottom: percent(1 - top - height) };
}

/**
 * Card i of a zigzag in order: two columns on a phone, three (or four) from `sm`. The columns hang at different
 * heights and their cards differ in shape, as in a journal, yet every row stays a row: the three
 * heights of a column add up to three squares, and the margins (a percentage of the card's width) take
 * each card from its even place to its own. Left to right, row by row, the order never breaks.
 * Use it as the style of a ZIGZAG_CARD inside a ZIGZAG_GRID (ZIGZAG_GRID_4 for four), the picture being
 * a ZIGZAG_PICTURE.
 */
export function zigzag(i: number, cols: 3 | 4 = 3): CSSProperties {
  const phone = zigzagCell(i, 2);
  const wide = zigzagCell(i, cols);
  return {
    ["--za" as string]: phone.aspect,
    ["--zt" as string]: phone.top,
    ["--zb" as string]: phone.bottom,
    ["--wa" as string]: wide.aspect,
    ["--wt" as string]: wide.top,
    ["--wb" as string]: wide.bottom,
  };
}

/** The padding holds the cards of the last row, which hang below it. */
export const ZIGZAG_GRID = "grid grid-cols-2 items-start gap-x-3 gap-y-7 pb-[20%] sm:grid-cols-3 sm:gap-x-5 sm:gap-y-9 sm:pb-[12%]";
export const ZIGZAG_GRID_4 = "grid grid-cols-2 items-start gap-x-3 gap-y-7 pb-[20%] sm:grid-cols-4 sm:gap-x-5 sm:gap-y-9 sm:pb-[10%]";
export const ZIGZAG_CARD = "[margin-top:var(--zt)] [margin-bottom:var(--zb)] sm:[margin-top:var(--wt)] sm:[margin-bottom:var(--wb)]";
export const ZIGZAG_PICTURE = "[aspect-ratio:var(--za)] sm:[aspect-ratio:var(--wa)]";
/** The same three columns, but only from `lg`: for cards with a title and a note, too narrow in three on a tablet. */
export const ZIGZAG_LG = {
  grid: "grid grid-cols-2 items-start gap-x-3 gap-y-8 pb-[20%] sm:gap-x-5 sm:gap-y-10 lg:grid-cols-3 lg:pb-[12%]",
  card: "[margin-top:var(--zt)] [margin-bottom:var(--zb)] lg:[margin-top:var(--wt)] lg:[margin-bottom:var(--wb)]",
  picture: "[aspect-ratio:var(--za)] lg:[aspect-ratio:var(--wa)]",
};
