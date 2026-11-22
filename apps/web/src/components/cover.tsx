import type { CSSProperties, ReactNode } from "react";

/**
 * The magazine cover that opens Places, Photos and About: a picture first, the title set over it.
 * Always dark (`.on-photo` pins the text colours), whatever the theme: the text sits on a photograph.
 */
export function Cover({ children, credit, className = "" }: { children: ReactNode; credit?: string; className?: string }) {
  return (
    <section className={`on-photo relative isolate overflow-hidden bg-[#07100b] text-white sm:rounded-3xl ${className}`}>
      {children}
      {credit && (
        <p className="pointer-events-none absolute end-3 top-3 z-20 max-w-[60%] truncate text-[10px] text-white/55 sm:end-4 sm:top-4">
          {credit}
        </p>
      )}
    </section>
  );
}

/** The title block at the foot of a cover, on a dark fade so it reads over any picture. */
export function CoverTitle({ kicker, children }: { kicker?: ReactNode; children: ReactNode }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-5 pb-6 pt-28 sm:px-10 sm:pb-10">
      {kicker && <div className="caps pointer-events-auto mb-3 text-white/75">{kicker}</div>}
      <h1 className="max-w-4xl font-display text-[2.7rem] leading-[0.95] [text-shadow:0_2px_24px_rgba(0,0,0,0.45)] sm:text-7xl">{children}</h1>
    </div>
  );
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
        <div className="absolute inset-y-0 left-0 w-px bg-[#d3b98a] shadow-[0_0_18px_rgba(211,185,138,0.8)]">
          <span className="absolute top-1/2 left-1/2 grid size-9 -translate-1/2 place-items-center rounded-full border border-[#d3b98a] bg-black/55 text-xs text-[#d3b98a]">
            ‹›
          </span>
        </div>
      </div>
      <span aria-hidden className="font-num absolute start-4 top-4 z-[1] text-4xl leading-none [text-shadow:0_2px_16px_rgba(0,0,0,0.6)] sm:start-8 sm:top-7 sm:text-6xl">
        {before.year}
      </span>
      <span aria-hidden className="font-num absolute end-4 top-4 z-[1] text-4xl leading-none text-[#d3b98a] [text-shadow:0_2px_16px_rgba(0,0,0,0.6)] sm:end-8 sm:top-7 sm:text-6xl">
        {after.year}
      </span>
    </div>
  );
}

/** Numbered section head, the way a magazine runs its departments: "01 — Dubai ……… 13". */
export function SectionHead({ index, title, count }: { index: number; title: string; count?: number }) {
  return (
    <div className="flex items-baseline gap-3 border-t border-white/12 pt-4">
      <span className="font-num text-sm text-sand">{String(index).padStart(2, "0")}</span>
      <h2 className="font-display text-3xl tracking-tight sm:text-4xl">{title}</h2>
      {count !== undefined && <span className="font-num ms-auto text-sm text-white/45">{count}</span>}
    </div>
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
        <span key={f.year} aria-hidden className="absolute inset-y-0 z-[1] w-px bg-black/50" style={{ left: `${((i + 1) * 100) / n}%` }} />
      ))}
      {frames.map((f, i) => (
        <span
          key={f.year}
          aria-hidden
          className={`font-num absolute top-3 z-[1] text-sm [text-shadow:0_1px_10px_rgba(0,0,0,0.7)] sm:top-6 sm:text-2xl ${i === n - 1 ? "text-[#d3b98a]" : "text-white"}`}
          style={{ left: `calc(${(i * 100) / n}% + 0.6rem)` }}
        >
          {f.year}
        </span>
      ))}
    </div>
  );
}
