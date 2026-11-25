"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { howCopy } from "@/lib/how-copy";
import { Figure, useWidth } from "./how-visuals";
import { useI18n } from "./language";

/** scripts/pixel-history.mjs: the red of a grid of points in every yearly frame of one place. */
type History = { width: number; height: number; step: number; top: number; cols: number; rows: number; years: number[]; data: string };

const DIGITS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
/** The grid of scripts/pixel-history.mjs; here too, so the map is laid out before the data arrives. */
const GRID = { width: 302, height: 408, step: 6, top: 36, cols: 50, rows: 58 };
const BOX = { w: GRID.cols * GRID.step, h: GRID.rows * GRID.step };
/** Places worth a look, [column, row]: the Palm's trunk, Bluewaters, Jumeirah Islands, open sea. */
const STOPS: [number, number][] = [
  [28, 20],
  [17, 39],
  [38, 54],
  [5, 12],
];
/** A step smaller than this from one frame to the next is haze or the season, not a change of the ground. */
const CALM = 48;
/** Where open sea and inland dunes land on screen in every year, as in ColorMatchChart. */
const SEA_RED = 18;
const DUNE_RED = 222;

const clamp = (n: number, max: number) => Math.min(max, Math.max(0, n));
const same = (a: [number, number], b: [number, number]) => a[0] === b[0] && a[1] === b[1];

/** The frame before and after the largest step, if it is one. */
function biggestStep(values: number[]) {
  let at = 0;
  for (let i = 1; i < values.length; i++) {
    if (at === 0 || Math.abs(values[i] - values[i - 1]) > Math.abs(values[at] - values[at - 1])) at = i;
  }
  return at > 0 && Math.abs(values[at] - values[at - 1]) >= CALM ? at : null;
}

/**
 * "One pixel, forty years": point at the map and read that point in every frame. The frames are on
 * one colour scale, so sea stays dark, new sand jumps up and a district settles in between. Goes
 * round its four numbered points by itself until someone takes over.
 */
/** `place`: Dubai Marina and the Palm, the place of scripts/pixel-history.mjs. */
export function PixelHistory({ place }: { place: { id: string; bbox: number[]; src: string; srcSet?: string } }) {
  const { locale, href } = useI18n();
  const c = howCopy(locale);
  const root = useRef<HTMLDivElement>(null);
  const [history, setHistory] = useState<History | null>(null);
  const [cell, setCell] = useState<[number, number]>(STOPS[0]);
  const [visible, setVisible] = useState(false);
  const [taken, setTaken] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const [box, width] = useWidth<HTMLDivElement>();

  // The numbers come when the figure is near the screen, not with the page.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let wanted = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting);
        if (!entry.isIntersecting || wanted) return;
        wanted = true;
        import("@/lib/pixel-history.json").then(
          (m) => setHistory(m.default as History),
          () => {
            wanted = false;
          },
        );
      },
      { rootMargin: "200px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || taken || !history || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setCell((now) => STOPS[(STOPS.findIndex((s) => same(s, now)) + 1) % STOPS.length]), 4500);
    return () => clearInterval(timer);
  }, [visible, taken, history]);

  const take = (next: [number, number]) => {
    setTaken(true);
    setCell((now) => (same(now, next) ? now : next));
  };
  const point = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    take([
      clamp(Math.floor(((e.clientX - r.left) / r.width) * GRID.cols), GRID.cols - 1),
      clamp(Math.floor(((e.clientY - r.top) / r.height) * GRID.rows), GRID.rows - 1),
    ]);
  };
  const keys = (e: KeyboardEvent<HTMLDivElement>) => {
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!move) return;
    e.preventDefault();
    take([clamp(cell[0] + move[0], GRID.cols - 1), clamp(cell[1] + move[1], GRID.rows - 1)]);
  };

  const [col, row] = cell;
  const px = (col + 0.5) * GRID.step;
  const py = GRID.top + (row + 0.5) * GRID.step;
  const [west, south, east, north] = place.bbox;
  const lng = west + (px / GRID.width) * (east - west);
  const lat = north - (py / GRID.height) * (north - south);

  const years = history?.years ?? [];
  const values = years.map((_, i) => DIGITS.indexOf(history!.data[(i * GRID.rows + row) * GRID.cols + col]) * 4);
  const step = biggestStep(values);
  const from = step === null ? 1986 : years[step - 1];

  // The chart, in real pixels.
  const first = 1986;
  const count = 2026 - first + 1;
  const height = 300;
  const m = { l: 30, r: 2, t: 12, b: 22 };
  const strip = 22;
  const plotW = width - m.l - m.r;
  const plotH = height - m.t - m.b - strip - 8;
  const slot = plotW / count;
  const x = (year: number) => m.l + (year - first) * slot;
  const y = (v: number) => m.t + plotH - (v / 255) * plotH;
  const at = hover === null ? -1 : years.indexOf(hover);

  return (
    <Figure title={c.pixelTitle} body={c.pixelBody}>
      <div ref={root} className="grid gap-x-10 gap-y-8 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div
          dir="ltr"
          role="group"
          tabIndex={0}
          aria-label={c.pixelTitle}
          onKeyDown={keys}
          onPointerDown={point}
          onPointerMove={point}
          className="relative w-full max-w-[26rem] cursor-crosshair touch-pan-y select-none overflow-hidden bg-[#1a1a1a] outline-offset-4"
          style={{ aspectRatio: `${BOX.w} / ${BOX.h}` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={place.src}
            srcSet={place.srcSet}
            sizes="(min-width: 768px) 26rem, 100vw"
            alt=""
            loading="lazy"
            draggable={false}
            className="absolute left-0 max-w-none grayscale"
            style={{ width: `${(GRID.width / BOX.w) * 100}%`, height: `${(GRID.height / BOX.h) * 100}%`, top: `${(-GRID.top / BOX.h) * 100}%` }}
          />
          <span aria-hidden className="absolute inset-y-0 w-px bg-[#fff]/45" style={{ left: `${((col + 0.5) / GRID.cols) * 100}%` }} />
          <span aria-hidden className="absolute inset-x-0 h-px bg-[#fff]/45" style={{ top: `${((row + 0.5) / GRID.rows) * 100}%` }} />
          <span
            aria-hidden
            className="absolute size-3 -translate-1/2 border border-[#0a0a0a] bg-[#fff]"
            style={{ left: `${((col + 0.5) / GRID.cols) * 100}%`, top: `${((row + 0.5) / GRID.rows) * 100}%` }}
          />
          {STOPS.map((stop, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={same(stop, cell)}
              onPointerDown={(e) => e.stopPropagation()}
              onPointerMove={(e) => e.stopPropagation()}
              onClick={() => take(stop)}
              className={`absolute grid size-6 [font-family:var(--font-body)] leading-none -translate-x-1/2 -translate-y-[135%] place-items-center rounded-full text-[11px] transition-colors ${
                same(stop, cell) ? "bg-[#fff] text-[#0a0a0a]" : "bg-[#0a0a0a]/75 text-[#fff]"
              }`}
              style={{ left: `${((stop[0] + 0.5) / GRID.cols) * 100}%`, top: `${((stop[1] + 0.5) / GRID.rows) * 100}%` }}
            >
              {i + 1}
            </button>
          ))}
        </div>

        <div className="flex min-w-0 flex-col">
          <p dir="ltr" className="font-num text-xs text-white/60 rtl:text-right">
            {lat.toFixed(4)}° N, {lng.toFixed(4)}° E
          </p>
          <p className="mt-1 min-h-[2.4rem] font-display text-2xl leading-tight text-white sm:text-3xl">
            {!history ? " " : step === null ? c.pixelCalm : (
              <>
                {c.pixelChange}:{" "}
                <span dir="ltr" className="whitespace-nowrap">
                  {years[step - 1]} → {years[step]}
                </span>
              </>
            )}
          </p>
          <div ref={box} dir="ltr" className="relative mt-4 overflow-hidden" onPointerLeave={() => setHover(null)}>
            <svg width={width} height={height} className="block" role="img" aria-label={`${c.matchY}, 1986–2026`}>
              {[0, 128, 255].map((v) => (
                <g key={v}>
                  <line x1={m.l} x2={width - m.r} y1={y(v)} y2={y(v)} stroke="currentColor" className={v === 0 ? "text-white/25" : "text-white/8"} />
                  <text x={m.l - 6} y={y(v)} dy="0.32em" textAnchor="end" className="fill-white/55 font-num text-[10px]">
                    {v}
                  </text>
                </g>
              ))}
              {values.map((v, i) => (
                <rect
                  key={years[i]}
                  x={x(years[i]) + 1}
                  y={m.t}
                  width={Math.max(2, slot - 2)}
                  height={plotH}
                  fill={i === step || at === i ? "var(--viz-1)" : "var(--viz-2)"}
                  className="pixel-bar"
                  style={{ transform: `scaleY(${Math.max(0.008, v / 255)})` }}
                />
              ))}
              {/* The same two levels as in the colour chart: what sea and dunes read in every year. */}
              {[SEA_RED, DUNE_RED].map((v) => (
                <line key={v} x1={m.l} x2={width - m.r} y1={y(v)} y2={y(v)} stroke="var(--viz-1)" strokeDasharray="1 4" />
              ))}
              {/* The pixel itself, in its own grey, year after year. */}
              {values.map((v, i) => (
                <rect key={years[i]} x={x(years[i])} y={m.t + plotH + 8} width={slot + 0.5} height={strip} fill={`rgb(${v} ${v} ${v})`} />
              ))}
              <rect x={m.l} y={m.t + plotH + 8} width={plotW} height={strip} fill="none" stroke="currentColor" className="text-white/25" />
              {[1990, 2000, 2010, 2020].map((year) => (
                <text key={year} x={x(year) + slot / 2} y={height - 5} textAnchor="middle" className="fill-white/55 font-num text-[10px]">
                  {year}
                </text>
              ))}
              {years.map((year) => (
                <rect
                  key={year}
                  x={x(year)}
                  y={0}
                  width={slot}
                  height={height}
                  fill="transparent"
                  onPointerEnter={() => setHover(year)}
                  onPointerDown={() => setHover(year)}
                />
              ))}
            </svg>
            {at >= 0 && (
              <p
                className="font-num pointer-events-none absolute top-0 z-10 -translate-x-1/2 border border-white/12 bg-ink/95 px-2 py-1 text-[11px] whitespace-nowrap text-white"
                style={{ left: Math.min(Math.max(x(years[at]) + slot / 2, 40), width - 40) }}
              >
                {years[at]}: {values[at]}
              </p>
            )}
            <table className="sr-only">
              <caption>{c.matchY}</caption>
              <tbody>
                {years.map((year, i) => (
                  <tr key={year}>
                    <th scope="row">{year}</th>
                    <td>{values[i]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-white/60">
            {c.matchY}
            <span className="inline-flex items-center gap-1.5">
              <svg width="22" height="4" viewBox="0 0 22 4" aria-hidden>
                <line x1="0" x2="22" y1="2" y2="2" stroke="var(--viz-1)" strokeDasharray="1 4" />
              </svg>
              {c.sea} {SEA_RED}, {c.dunes} {DUNE_RED}
            </span>
          </p>
          <Link
            href={href(`/?area=${place.id}&mode=swipe&year=${from}&after=2026&lat=${lat.toFixed(5)}&lng=${lng.toFixed(5)}`)}
            className="caps mt-5 self-start text-white underline decoration-white/40 underline-offset-[6px] hover:decoration-white"
          >
            {c.pixelOpen}{" "}
            <span aria-hidden className="inline-block rtl:rotate-180">
              →
            </span>
          </Link>
        </div>
      </div>
    </Figure>
  );
}
