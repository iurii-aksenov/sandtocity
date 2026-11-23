import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

/**
 * The magazine spread that opens Places, Photos, How it works and About: a text page on one side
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
  before: { src: string; year: number; alt: string };
  after: { src: string; year: number; alt: string };
  position?: string;
}) {
  const style: CSSProperties = position ? { objectPosition: position } : {};
  // Only transforms move: the earlier year sits in a sliding window with a counter-slide inside it,
  // so the browser composites each frame instead of repainting the picture (a clip-path redraws it).
  return (
    <div dir="ltr" className="absolute inset-0 overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={after.src} alt={after.alt} fetchPriority="high" className="absolute inset-0 size-full object-cover" style={style} />
      <div className="swipe-clip absolute inset-0 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={before.src} alt={before.alt} fetchPriority="high" className="swipe-unclip absolute inset-0 size-full object-cover" style={style} />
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
 */
export function Department({
  id,
  index,
  title,
  count,
  children,
}: {
  id: string;
  index: number;
  title: string;
  count: number;
  children: ReactNode;
}) {
  return (
    <section id={id} className="mt-14 scroll-mt-20 border-t border-white/25 pt-4 md:grid md:grid-cols-[12rem_1fr] md:gap-8">
      <div className="flex items-baseline gap-3 self-start md:sticky md:top-20 md:block">
        <span className="font-num text-sm text-white/50">{String(index).padStart(2, "0")}</span>
        <h2 className="font-display text-3xl leading-none text-white sm:text-4xl md:mt-2">{title}</h2>
        <span className="font-num ms-auto text-sm text-white/50 md:ms-0 md:mt-3 md:block">({count})</span>
      </div>
      <div className="mt-6 md:mt-0">{children}</div>
    </section>
  );
}

/**
 * The same place in several years side by side, each year a vertical band of one shared frame,
 * like a contact sheet: how a place is put together winter by winter. Bands open left to right.
 */
export function StripCover({ frames, label, position }: { frames: { src: string; year: number }[]; label: string; position?: string }) {
  const n = frames.length;
  return (
    <div dir="ltr" role="img" aria-label={label} className="absolute inset-0">
      {frames.map((f, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={f.year}
          src={f.src}
          alt=""
          fetchPriority="high"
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

export type MosaicTile = { href: string; src: string; alt: string; name: string; position?: string };

/**
 * The cover of Places: the map cut into squares, nine places from above in their latest winter,
 * set edge to edge with a hairline between them like prints on a light table. Each square opens its
 * place; its name shows on hover. The squares come up one after another.
 */
export function MapMosaic({ tiles }: { tiles: MosaicTile[] }) {
  return (
    <ul dir="ltr" className="absolute inset-0 grid grid-cols-3 grid-rows-3 gap-px bg-black">
      {tiles.map((tile, i) => (
        <li key={tile.href} className="relative overflow-hidden">
          <Link href={tile.href} className="group block size-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={tile.src}
              alt={tile.alt}
              fetchPriority={i < 3 ? "high" : "auto"}
              decoding="async"
              className="strip-band absolute inset-0 size-full object-cover transition-transform duration-[1.6s] ease-out group-hover:scale-[1.06]"
              style={{ objectPosition: tile.position, animationDelay: `${i * 90}ms` }}
            />
            <span className="caps absolute bottom-2 start-2 bg-black/60 px-1.5 py-0.5 text-[10px] text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
              {tile.name}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * The opening statement under a cover, as an editorial page sets it: a small label in its own
 * column, the statement large in the serif beside it, the fine print set small and pushed right.
 * Same columns as Department, so the page reads down one grid.
 */
export function Lede({ label, children, note }: { label: string; children: ReactNode; note?: ReactNode }) {
  return (
    <div className="md:grid md:grid-cols-[12rem_1fr] md:gap-8">
      <p className="caps pt-2 text-white/50">{label}</p>
      <div>
        <p className="mt-3 max-w-3xl font-display text-[1.7rem] leading-[1.15] text-white sm:text-4xl md:mt-0">{children}</p>
        {note && <div className="mt-6 max-w-md text-xs leading-relaxed text-white/50 md:ms-auto">{note}</div>}
      </div>
    </div>
  );
}

/**
 * The shapes a journal page cycles its pictures through: portrait, landscape, square. Card i takes
 * RHYTHM[i % RHYTHM.length]; in a column layout the heights differ, so the columns fall out of step.
 */
export const RHYTHM = ["aspect-[4/5]", "aspect-[4/3]", "aspect-square", "aspect-[3/4]", "aspect-square", "aspect-[4/3]"];
