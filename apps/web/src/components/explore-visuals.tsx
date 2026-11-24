"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { photoById, photoLarge, titleWithYears } from "@/lib/archive";
import { areaById, frameFor, viewSrc } from "@/lib/catalog";
import { howCopy } from "@/lib/how-copy";
import { dirFor } from "@/lib/locale";
import { areaName } from "@/lib/messages";
import { photoCopy } from "@/lib/photo-copy";
import { sensorFor } from "@/lib/site";
import { CoverSub } from "./cover";
import { useI18n } from "./language";

/**
 * The black and white pictures of About and How it works: the card index the map is put together
 * from, the swipe divider, and a photo's point of view. Time runs left to right in every language,
 * so the drawings do too.
 */

/* ── Type ──────────────────────────────────────────────────────────────────── */

/** The head of a chapter: a small label, the title large in the serif, the line under it in italic. */
export function SectionHead({ kicker, title, sub }: { kicker?: string; title: string; sub: string }) {
  return (
    <header>
      {kicker && <p className="caps mb-4 text-white/55">{kicker}</p>}
      <h2 className="font-display text-[2.6rem] leading-none text-white sm:text-6xl lg:text-7xl">
        {title}
        <span className="block text-[0.62em]">
          <CoverSub>{sub}</CoverSub>
        </span>
      </h2>
    </header>
  );
}

/** Numbered steps down a page, a hairline under each. */
export function StepRows({ steps, compact = false }: { steps: [string, string][]; compact?: boolean }) {
  return (
    <ol>
      {steps.map(([title, body], i) => (
        <li key={title} className={`grid grid-cols-[2.5rem_1fr] border-b border-white/20 sm:grid-cols-[3.5rem_1fr] ${compact ? "py-4 first:pt-0" : "py-6 first:pt-0"}`}>
          <span dir="ltr" className={`font-num text-xs text-white/50 rtl:text-right ${compact ? "pt-1.5" : "pt-3"}`}>
            {String(i + 1).padStart(2, "0")}
          </span>
          <div>
            <h3 className={`font-display leading-none text-white ${compact ? "text-2xl" : "text-3xl sm:text-4xl"}`}>{title}</h3>
            <p className={`mt-2 text-white/80 ${compact ? "text-sm leading-snug" : ""}`}>{body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/* ── Motion ────────────────────────────────────────────────────────────────── */

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * A number that breathes between `from` and `to` in the CSS variable `--v` (a percentage) while the
 * element is on screen, and follows the pointer instead while there is one. With less motion asked
 * for it rests in the middle and only follows the pointer.
 */
function useSway({ from, to, seconds, pick }: { from: number; to: number; seconds: number; pick: (x: number, y: number) => number }) {
  const ref = useRef<HTMLDivElement>(null);
  const goal = useRef<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const middle = (from + to) / 2;
    const still = reducedMotion();
    let value = middle;
    let phase = 0;
    let last = 0;
    let frame = 0;
    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
      last = now;
      if (goal.current === null && !still) phase += dt;
      const target = goal.current ?? (still ? middle : middle + ((to - from) / 2) * Math.sin((phase / seconds) * 2 * Math.PI));
      value += (target - value) * (1 - Math.exp(-dt * 9));
      el.style.setProperty("--v", `${value.toFixed(2)}%`);
      frame = requestAnimationFrame(step);
    };
    const io = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (!entry.isIntersecting) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [from, to, seconds]);

  const follow = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    goal.current = pick(((e.clientX - box.left) / box.width) * 100, ((e.clientY - box.top) / box.height) * 100);
  };
  const release = () => {
    goal.current = null;
  };
  return {
    ref,
    onPointerDown: follow,
    onPointerMove: follow,
    onPointerLeave: release,
    onPointerCancel: release,
  };
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/* ── Two ways to move through time ─────────────────────────────────────────── */

const SWIPE_AREA = areaById("marina_palm");
const SWIPE_YEARS = [2001, 2026] as const;
const VIEW_AREA = areaById("dubai_creek");
/** Public domain dedication (CC0); taken from the Bur Dubai abra station in November 1991. */
const VIEW_PHOTO = "creek_abra_1991";

const frameSrc = (area: typeof SWIPE_AREA, year: number) => {
  const frame = frameFor(area, year);
  return frame ? viewSrc(frame) : "";
};

/**
 * The same shore in two winters: sand and water as a negative on black, and as a plan on paper.
 * Only transforms move (the window slides, its picture slides back), as in SwipeCover.
 */
export function SwipeDiagram() {
  const { locale } = useI18n();
  const c = howCopy(locale);
  const sway = useSway({ from: 24, to: 76, seconds: 9, pick: (x) => clamp(x, 8, 92) });
  return (
    <div
      {...sway}
      dir="ltr"
      role="img"
      aria-label={`${c.compareTitle} ${SWIPE_YEARS.join(" / ")}`}
      className="diagram relative aspect-[5/3] cursor-ew-resize touch-pan-y select-none overflow-hidden"
      style={{ "--v": "50%" } as CSSProperties}
    >
      <div className="absolute inset-0 bg-[#f2f1ed]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={frameSrc(SWIPE_AREA, SWIPE_YEARS[1])} alt="" loading="lazy" draggable={false} className="diagram-plan absolute inset-0 size-full object-cover object-[50%_13%]" />
        <span className="font-num absolute top-[7%] right-[5%] text-sm tracking-[0.12em] text-[#0a0a0a] sm:text-lg">{SWIPE_YEARS[1]}</span>
      </div>
      {/* A pixel taller than the box, so no hairline of the plan shows along its edges. */}
      <div className="absolute inset-x-0 -inset-y-px overflow-hidden will-change-transform [transform:translateX(calc(var(--v)-100%))]">
        <div className="absolute inset-0 bg-[#0a0a0a] will-change-transform [transform:translateX(calc(100%-var(--v)))]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={frameSrc(SWIPE_AREA, SWIPE_YEARS[0])} alt="" loading="lazy" draggable={false} className="diagram-negative absolute inset-0 size-full object-cover object-[50%_13%]" />
          <span className="font-num absolute top-[calc(7%+1px)] left-[5%] text-sm tracking-[0.12em] text-[#fff] sm:text-lg">{SWIPE_YEARS[0]}</span>
        </div>
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-0 will-change-transform [transform:translateX(var(--v))]">
        <span className="absolute top-1/2 left-0 grid size-11 -translate-1/2 place-items-center rounded-full bg-[#fff] text-[#0a0a0a] shadow-[0_0_0_1px_rgba(10,10,10,0.1)] sm:size-[3.75rem]">
          <svg viewBox="0 0 32 16" fill="none" stroke="currentColor" strokeWidth="2.2" className="w-[55%]">
            <path d="M9 2 3 8l6 6M23 2l6 6-6 6" />
          </svg>
        </span>
      </div>
    </div>
  );
}

/** A camera on the map and what it saw: the view opens and closes, and the photograph with it. */
export function ViewDiagram() {
  const { locale } = useI18n();
  const c = howCopy(locale);
  const photo = photoById(VIEW_PHOTO);
  // Half the height of the opening, as a share of the picture's height.
  const sway = useSway({ from: 9, to: 35, seconds: 7.5, pick: (_x, y) => clamp(Math.abs(y - 50), 7, 37) });
  return (
    <div
      {...sway}
      dir="ltr"
      role="img"
      aria-label={`${c.discoverTitle} ${photoCopy(locale, VIEW_PHOTO)?.title ?? photo?.title ?? ""}`}
      className="diagram relative aspect-[5/3] touch-pan-y select-none overflow-hidden bg-[#f2f1ed]"
      style={{ "--v": "30%" } as CSSProperties}
    >
      <div className="absolute inset-y-0 left-0 w-1/2 overflow-hidden bg-[#0a0a0a]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={frameSrc(VIEW_AREA, 1991)} alt="" loading="lazy" draggable={false} className="diagram-negative absolute inset-0 size-full object-cover object-[0%_22%]" />
        <span className="caps absolute top-[8%] left-[9%] text-[10px] text-[#fff] sm:text-[11px]">{c.pointOfView}</span>
        <div className="absolute inset-0 bg-[#fff] [clip-path:polygon(31%_50%,100%_calc(50%-var(--v)),100%_calc(50%+var(--v)))]" />
        <span className="absolute top-1/2 left-[31%] size-3 -translate-1/2 rounded-full bg-[#fff] sm:size-4" />
      </div>
      <div className="absolute inset-y-0 right-0 w-1/2 overflow-hidden [clip-path:inset(calc(50%-var(--v))_0)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo ? photoLarge(photo) : ""}
          alt=""
          loading="lazy"
          draggable={false}
          className="absolute inset-x-0 top-[12%] h-[76%] w-full object-cover object-[58%_50%] grayscale"
        />
      </div>
      <span className="caps absolute bottom-[4%] left-[54.5%] text-[10px] text-[#0a0a0a] sm:text-[11px]">
        {c.archival} <span className="font-num">{photo?.year}</span>
      </span>
    </div>
  );
}

/** A diagram with its number, title and words. */
function ExploreFigure({ n, label, title, children, body }: { n: string; label: string; title: string; body: ReactNode; children: ReactNode }) {
  return (
    <figure className="min-w-0">
      {children}
      <figcaption className="mt-5">
        <p className="caps text-white/55">
          <span className="font-num">{n}</span> / {label}
        </p>
        <h3 className="mt-2 font-display text-3xl leading-none text-white sm:text-4xl">{title}</h3>
        <p className="mt-3 max-w-md leading-relaxed text-white/80">{body}</p>
      </figcaption>
    </figure>
  );
}

/** The two diagrams side by side. How it works has longer words for them. */
export function ExploreFigures({ compare, discover }: { compare?: string; discover?: string }) {
  const { locale } = useI18n();
  const c = howCopy(locale);
  return (
    <div className="grid gap-12 md:grid-cols-2 md:gap-8 lg:gap-12">
      <ExploreFigure n="01" label={c.compareLabel} title={c.compareTitle} body={compare ?? c.compareBody}>
        <SwipeDiagram />
      </ExploreFigure>
      <ExploreFigure n="02" label={c.discoverLabel} title={c.discoverTitle} body={discover ?? c.discoverBody}>
        <ViewDiagram />
      </ExploreFigure>
    </div>
  );
}

/* ── The card index ────────────────────────────────────────────────────────── */

type Folder = {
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
const FOLDERS: Folder[] = [
  { year: 1960, decade: true, tab: 36, photo: "creek_1964", position: "50% 60%" },
  { year: 1986, tab: 8, position: "50% 12%" },
  { year: 1990, decade: true, tab: 33, photo: "creek_abra_1991", position: "50% 60%" },
  { year: 2000, decade: true, tab: 60, photo: "palm_fronds_2007", position: "50% 70%" },
  { year: 2010, decade: true, tab: 14, photo: "arina_2012_142" },
  { year: 2020, decade: true, tab: 40, photo: "arina_creek_upstream", position: "50% 65%" },
  { year: 2026, tab: 63, position: "50% 12%" },
];
const FRONT = FOLDERS.length - 1;

// The drawing in its own units: 540 wide, each folder a little narrower and lower than the one behind.
const BOX = { w: 540, h: 592 };
const STEP = 44;
const TAB_H = 24;
const TAB_W = 26;
const pct = (n: number, of: number) => `${((n / of) * 100).toFixed(3)}%`;

function folderShape(i: number) {
  const inset = i * 4;
  const height = i === FRONT ? 166 : 122;
  const t = FOLDERS[i].tab;
  const y = ((TAB_H / height) * 100).toFixed(2);
  return {
    style: { left: pct(inset, BOX.w), right: pct(inset, BOX.w), top: pct(i * STEP, BOX.h), height: pct(height, BOX.h) } satisfies CSSProperties,
    path: `M0 ${y}H${t}L${t + 2.6} 0H${t + TAB_W - 2.6}L${t + TAB_W} ${y}H100V100H0Z`,
    label: { left: `${t}%`, width: `${TAB_W}%`, height: pct(TAB_H, height) } satisfies CSSProperties,
  };
}

/** A postage stamp's edge: half-round bites along all four sides. */
function stampEdge(w: number, h: number, bite: number) {
  const r = bite * 0.36;
  const side = (n: number, dx: number, dy: number) => {
    const gap = (bite - 2 * r) / 2;
    return Array.from({ length: n }, () => `l${dx * gap} ${dy * gap}a${r} ${r} 0 0 0 ${dx * 2 * r} ${dy * 2 * r}l${dx * gap} ${dy * gap}`).join("");
  };
  const nx = w / bite;
  const ny = h / bite;
  return `M0 0${side(nx, 1, 0)}${side(ny, 0, 1)}${side(nx, -1, 0)}${side(ny, 0, -1)}Z`;
}
const STAMP = { w: 380, h: 270, bite: 10 };
const STAMP_PATH = stampEdge(STAMP.w, STAMP.h, STAMP.bite);

/**
 * The archive as a card index: a folder for the first satellite year, the decades and today, and
 * the print from the open folder, trimmed like a postage stamp. The folders open in turn by
 * themselves; a pointer on a tab, or a tap, opens that one.
 */
export function CardIndex() {
  const { locale } = useI18n();
  const c = howCopy(locale);
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(0);
  const [visible, setVisible] = useState(false);
  const [held, setHeld] = useState(false);
  const [picked, setPicked] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || held || picked || reducedMotion()) return;
    const timer = setInterval(() => setOpen((i) => (i + 1) % FOLDERS.length), 3200);
    return () => clearInterval(timer);
  }, [visible, held, picked]);

  const prints = FOLDERS.map((f) => {
    const photo = f.photo ? photoById(f.photo) : undefined;
    if (photo) {
      const title = titleWithYears(photoCopy(locale, photo.id)?.title ?? photo.title, photo, " · ", dirFor(locale) === "rtl");
      const credit = photo.license.startsWith("CC") ? `${photo.credit}, ${photo.license}` : photo.credit;
      return { src: photoLarge(photo), caption: `${title} · ${credit}` };
    }
    const sensor = sensorFor(f.year);
    return { src: frameSrc(VIEW_AREA, f.year), caption: `${areaName(locale, VIEW_AREA.id, VIEW_AREA.title)}, ${f.year} · ${sensor.name}` };
  });

  return (
    <div
      ref={ref}
      dir="ltr"
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      className="mx-auto w-full max-w-[34rem]"
    >
      <div className="relative" style={{ aspectRatio: `${BOX.w} / ${BOX.h}` }}>
        <div role="group" aria-label={c.madeKicker}>
          {FOLDERS.map((f, i) => {
            const shape = folderShape(i);
            const dark = i === open || i === FRONT;
            const name = f.decade ? c.decade(f.year) : String(f.year);
            return (
              <div key={f.year} className="folder-rise pointer-events-none absolute" style={shape.style}>
                {/* Only the drawn shape takes the pointer, so the space beside a tab belongs to the folder behind. */}
                <button
                  type="button"
                  aria-pressed={i === open}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(i)}
                  onClick={() => {
                    setOpen(i);
                    setPicked(true);
                  }}
                  className={`group absolute inset-0 transition-transform duration-500 ease-out focus-visible:outline-none ${i === open ? "-translate-y-[0.6rem]" : ""}`}
                >
                  <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
                    <path
                      d={shape.path}
                      vectorEffect="non-scaling-stroke"
                      strokeWidth="1"
                      className={`pointer-events-auto cursor-pointer stroke-foreground transition-[fill] duration-500 ${dark ? "fill-foreground" : "fill-background"}`}
                    />
                  </svg>
                  <span
                    className={`font-num absolute top-0 grid place-items-center text-[10px] leading-none tracking-[0.1em] underline-offset-4 transition-colors duration-500 group-focus-visible:underline sm:text-xs ${dark ? "text-background" : "text-foreground"}`}
                    style={shape.label}
                  >
                    {name}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
        <div
          className="pointer-events-none absolute left-1/2 -translate-x-1/2"
          style={{ width: pct(STAMP.w, BOX.w), top: pct(BOX.h - STAMP.h, BOX.h), height: pct(STAMP.h, BOX.h) }}
        >
          {/* Keyed by the open folder: each print is drawn up out of it anew. */}
          <div key={open} className="stamp-in absolute inset-0">
            <svg aria-hidden viewBox={`0 0 ${STAMP.w} ${STAMP.h}`} className="absolute inset-0 size-full overflow-visible">
              <path d={STAMP_PATH} vectorEffect="non-scaling-stroke" strokeWidth="1" className="fill-background stroke-foreground" />
            </svg>
            <div className="absolute inset-[4.6%_3.3%] overflow-hidden bg-foreground">
              {prints.map((p, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={p.src}
                  src={p.src}
                  alt={i === open ? p.caption : ""}
                  loading="lazy"
                  decoding="async"
                  className={`absolute inset-0 size-full object-cover grayscale ${i === open ? "" : "opacity-0"}`}
                  style={{ objectPosition: FOLDERS[i].position }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
      {/* Two lines kept, so the page does not jump as the prints change. */}
      <p dir={dirFor(locale)} className="mx-auto mt-3 min-h-[2.6rem] text-center text-xs leading-snug text-white/60" style={{ width: pct(STAMP.w, BOX.w) }}>
        {prints[open].caption}
      </p>
    </div>
  );
}
