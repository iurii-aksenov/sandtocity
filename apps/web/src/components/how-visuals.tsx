"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { howCopy } from "@/lib/how-copy";
import { useI18n } from "./language";

/**
 * Pictures of the satellite pipeline for About and How it works. Every chart draws at the pixel
 * width of its box (no scaled-down viewBox), so labels stay readable on a phone.
 */

/** Width of a box, for charts drawn in real pixels. */
function useWidth<T extends HTMLElement>(fallback = 640) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setWidth(Math.max(280, Math.round(el.clientWidth)));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

const SERIES = ["var(--viz-1)", "var(--viz-2)", "var(--viz-3)"] as const;

function Legend({ items }: { items: { label: string; color?: string; mark?: ReactNode }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/70">
      {items.map((i) => (
        <li key={i.label} className="inline-flex items-center gap-1.5">
          {i.mark ?? <span aria-hidden className="size-2.5 rounded-[3px]" style={{ background: i.color }} />}
          {i.label}
        </li>
      ))}
    </ul>
  );
}

function Figure({ title, body, tag, children }: { title: string; body: string; tag?: string; children: ReactNode }) {
  return (
    <figure className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
      <div className="flex items-baseline gap-3">
        <h3 className="min-w-0 flex-1 font-display text-lg leading-tight text-white">{title}</h3>
        {tag && <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-white/40">{tag}</span>}
      </div>
      <div className="mt-3">{children}</div>
      <figcaption className="mt-3 text-sm leading-relaxed text-white/65">{body}</figcaption>
    </figure>
  );
}

/* ── The six steps ─────────────────────────────────────────────────────────── */

const STEP_ICONS: ReactNode[] = [
  // Passes: a satellite over a ground track.
  <>
    <rect x="9" y="5" width="6" height="6" rx="1" />
    <path d="M3 6.5h4M17 6.5h4M3 9.5h4M17 9.5h4M12 11v3" />
    <path d="M4 20c2.5-3 5-4.5 8-4.5s5.5 1.5 8 4.5" strokeDasharray="2 2" />
  </>,
  // Clouds out: a cloud, struck through.
  <>
    <path d="M7 17h10a4 4 0 0 0 .6-7.96A5.5 5.5 0 0 0 7.1 9.5 3.75 3.75 0 0 0 7 17Z" />
    <path d="M4 4l16 16" />
  </>,
  // One sensor: three curves meeting one.
  <>
    <path d="M3 18c4 0 6-12 9-12s5 12 9 12" />
    <path d="M3 15c4 0 6-6 9-6s5 6 9 6" opacity="0.5" />
    <path d="M12 3v3" />
  </>,
  // Median: stacked values, the middle one marked.
  <>
    <path d="M5 5h14M7 9h10M4 13h16M8 17h8M6 21h12" opacity="0.45" />
    <path d="M3 13h18" strokeWidth="2.6" />
  </>,
  // Colour match: a line through two anchors.
  <>
    <path d="M4 20 20 4" />
    <circle cx="7" cy="17" r="2" fill="currentColor" />
    <circle cx="17" cy="7" r="2" fill="currentColor" />
  </>,
  // Frame: a picture with a swipe line.
  <>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="M12 3v18" />
    <path d="m3 16 5-5 4 4" />
  </>,
];

/** The pipeline in six numbered steps. `compact`: two columns on About. */
export function PipelineSteps({ compact = false }: { compact?: boolean }) {
  const { locale } = useI18n();
  const c = howCopy(locale);
  return (
    <ol className={`grid gap-2.5 sm:grid-cols-2 ${compact ? "" : "lg:grid-cols-3"}`}>
      {c.steps.map(([title, body], i) => (
        <li key={title} className="relative flex gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
          <div className="flex shrink-0 flex-col items-center gap-1.5">
            <span className="grid size-9 place-items-center rounded-xl bg-sand/12 text-sand">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                {STEP_ICONS[i]}
              </svg>
            </span>
            <span dir="ltr" className="font-mono text-[10px] tabular-nums text-white/40">
              {String(i + 1).padStart(2, "0")}
            </span>
          </div>
          <div className="min-w-0">
            <p className="font-medium text-white">{title}</p>
            <p className="mt-0.5 text-sm leading-snug text-white/65">{body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/* ── Clear passes per winter ───────────────────────────────────────────────── */

/**
 * Dubai Marina + Palm Jumeirah, scenes under 20 % cloud per winter (docs/coverage-marina_palm.md):
 * [Landsat 4/5/7, Landsat 8/9, Sentinel-2 (Planetary Computer)].
 */
const SCENES: Record<number, [number, number, number]> = {
  1986: [3, 0, 0], 1987: [3, 0, 0], 1988: [9, 0, 0], 1989: [6, 0, 0], 1990: [3, 0, 0],
  1991: [4, 0, 0], 1992: [6, 0, 0], 1993: [7, 0, 0], 1994: [8, 0, 0], 1995: [5, 0, 0],
  1996: [5, 0, 0], 1997: [5, 0, 0], 1998: [6, 0, 0], 1999: [5, 0, 0], 2000: [10, 0, 0],
  2001: [7, 0, 0], 2002: [7, 0, 0], 2003: [0, 0, 0], 2004: [2, 0, 0], 2005: [0, 0, 0],
  2006: [1, 0, 0], 2007: [0, 0, 0], 2008: [0, 0, 0], 2009: [5, 0, 0], 2010: [0, 0, 0],
  2011: [1, 0, 0], 2012: [2, 0, 0], 2013: [1, 0, 0], 2014: [7, 9, 0], 2015: [6, 8, 0],
  2016: [6, 7, 18], 2017: [7, 3, 11], 2018: [5, 10, 41], 2019: [7, 6, 34], 2020: [7, 5, 29],
  2021: [6, 8, 48], 2022: [4, 15, 48], 2023: [4, 10, 52], 2024: [4, 16, 45], 2025: [0, 10, 42],
  2026: [0, 14, 46],
};
const SCENE_YEARS = Object.keys(SCENES).map(Number);

export function ScenesChart() {
  const { locale } = useI18n();
  const c = howCopy(locale);
  const [box, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const height = 220;
  const m = { l: 30, r: 6, t: 10, b: 24 };
  const plotW = width - m.l - m.r;
  const plotH = height - m.t - m.b;
  const max = 70;
  const step = plotW / SCENE_YEARS.length;
  const barW = Math.max(2, step - 2);
  const y = (v: number) => m.t + plotH - (v / max) * plotH;
  const hovered = hover != null ? SCENES[hover] : null;
  const hoverX = hover != null ? m.l + SCENE_YEARS.indexOf(hover) * step + step / 2 : 0;
  return (
    <Figure title={c.scenesTitle} body={c.scenesBody}>
      <Legend items={c.series.map((label, i) => ({ label, color: SERIES[i] }))} />
      <div ref={box} dir="ltr" className="relative mt-3 overflow-hidden" onPointerLeave={() => setHover(null)}>
        <svg width={width} height={height} className="block overflow-visible" role="img" aria-label={c.scenesTitle}>
          {[0, 20, 40, 60].map((v) => (
            <g key={v}>
              <line x1={m.l} x2={width - m.r} y1={y(v)} y2={y(v)} stroke="currentColor" className={v === 0 ? "text-white/25" : "text-white/8"} />
              <text x={m.l - 6} y={y(v)} dy="0.32em" textAnchor="end" className="fill-white/45 font-mono text-[10px]">
                {v}
              </text>
            </g>
          ))}
          {SCENE_YEARS.map((year, i) => {
            const x = m.l + i * step + (step - barW) / 2;
            let base = 0;
            const dim = hover != null && hover !== year;
            return (
              <g key={year} opacity={dim ? 0.45 : 1}>
                {SCENES[year].map((v, s) => {
                  if (!v) return null;
                  const top = y(base + v);
                  const bottom = y(base);
                  base += v;
                  // A 2px gap between stacked segments, in the surface colour.
                  const h = Math.max(1, bottom - top - (s > 0 ? 2 : 0));
                  return <rect key={s} x={x} y={top} width={barW} height={h} rx={Math.min(2, barW / 2)} fill={SERIES[s]} />;
                })}
              </g>
            );
          })}
          {[1990, 2000, 2010, 2020].map((year) => (
            <text
              key={year}
              x={m.l + SCENE_YEARS.indexOf(year) * step + step / 2}
              y={height - 6}
              textAnchor="middle"
              className="fill-white/45 font-mono text-[10px]"
            >
              {year}
            </text>
          ))}
          {SCENE_YEARS.map((year, i) => (
            <rect
              key={year}
              x={m.l + i * step}
              y={m.t}
              width={step}
              height={plotH}
              fill="transparent"
              onPointerEnter={() => setHover(year)}
              onPointerDown={() => setHover(year)}
            />
          ))}
        </svg>
        {hovered && hover != null && (
          <div
            className="pointer-events-none absolute top-0 z-10 w-max -translate-x-1/2 rounded-xl border border-white/12 bg-ink/95 px-2.5 py-1.5 text-[11px] shadow-[0_8px_24px_rgba(0,0,0,0.35)]"
            style={{ left: Math.min(Math.max(hoverX, 70), width - 70) }}
          >
            <p className="font-mono font-medium text-white">{hover}</p>
            {c.series.map((label, s) =>
              hovered[s] ? (
                <p key={label} className="flex items-center gap-1.5 text-white/75">
                  <span className="size-2 rounded-[2px]" style={{ background: SERIES[s] }} />
                  {label}: {c.scenes(hovered[s])}
                </p>
              ) : null,
            )}
            {!hovered.some(Boolean) && <p className="text-white/60">{c.scenes(0)}</p>}
          </div>
        )}
        <table className="sr-only">
          <caption>{c.scenesTitle}</caption>
          <thead>
            <tr>
              <th scope="col">Year</th>
              {c.series.map((s) => (
                <th key={s} scope="col">
                  {s}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SCENE_YEARS.map((year) => (
              <tr key={year}>
                <th scope="row">{year}</th>
                {SCENES[year].map((v, i) => (
                  <td key={i}>{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Figure>
  );
}

/* ── Why a median ──────────────────────────────────────────────────────────── */

/** One pixel through a winter, every 16 days (an illustration, not measured values). */
const PIXEL: { day: number; v: number; masked?: boolean }[] = [
  { day: 6, v: 0.31 },
  { day: 22, v: 0.68, masked: true },
  { day: 38, v: 0.3 },
  { day: 54, v: 0.33 },
  { day: 70, v: 0.74, masked: true },
  { day: 86, v: 0.09, masked: true },
  { day: 102, v: 0.32 },
  { day: 118, v: 0.37 },
  { day: 134, v: 0.58, masked: true },
  { day: 150, v: 0.29 },
];
const CLEAR = PIXEL.filter((p) => !p.masked)
  .map((p) => p.v)
  .sort((a, b) => a - b);
const MEDIAN = CLEAR.length % 2 ? CLEAR[(CLEAR.length - 1) / 2] : (CLEAR[CLEAR.length / 2 - 1] + CLEAR[CLEAR.length / 2]) / 2;

export function MedianChart() {
  const { locale } = useI18n();
  const c = howCopy(locale);
  const [box, width] = useWidth<HTMLDivElement>();
  const height = 190;
  const m = { l: 8, r: 8, t: 14, b: 24 };
  const plotW = width - m.l - m.r;
  const plotH = height - m.t - m.b;
  const x = (day: number) => m.l + (day / 151) * plotW;
  const y = (v: number) => m.t + plotH - (v / 0.8) * plotH;
  const hollow = (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
      <circle cx="6" cy="6" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-white/45" />
    </svg>
  );
  return (
    <Figure title={c.medianTitle} body={c.medianBody} tag={c.illustration}>
      <Legend
        items={[
          { label: c.clear, color: "var(--viz-3)", mark: <span aria-hidden className="size-2.5 rounded-full" style={{ background: "var(--viz-3)" }} /> },
          { label: c.masked, mark: hollow },
          { label: c.median, mark: <span aria-hidden className="h-0.5 w-4 rounded-full bg-sand" /> },
        ]}
      />
      <div ref={box} dir="ltr" className="mt-3 overflow-hidden">
        <svg width={width} height={height} className="block overflow-visible" role="img" aria-label={c.medianTitle}>
          <line x1={m.l} x2={width - m.r} y1={y(0)} y2={y(0)} stroke="currentColor" className="text-white/25" />
          {[0, 30, 61, 92, 120].map((day, i) => (
            <text key={day} x={x(day) + 2} y={height - 6} className="fill-white/45 font-mono text-[10px]">
              {c.months[i]}
            </text>
          ))}
          {/* From each pass down to the axis: one reading per pass. */}
          {PIXEL.map((p) => (
            <line key={`s${p.day}`} x1={x(p.day)} x2={x(p.day)} y1={y(0)} y2={y(p.v)} stroke="currentColor" className="text-white/8" />
          ))}
          <line x1={m.l} x2={width - m.r} y1={y(MEDIAN)} y2={y(MEDIAN)} stroke="var(--sand)" strokeWidth={2} />
          {PIXEL.map((p) =>
            p.masked ? (
              <g key={p.day} className="text-white/45">
                <circle cx={x(p.day)} cy={y(p.v)} r={5} fill="var(--background)" stroke="currentColor" strokeWidth={1.5} />
                <path
                  d={`M${x(p.day) - 2.5} ${y(p.v) - 2.5}l5 5M${x(p.day) + 2.5} ${y(p.v) - 2.5}l-5 5`}
                  stroke="currentColor"
                  strokeWidth={1.3}
                />
              </g>
            ) : (
              <circle key={p.day} cx={x(p.day)} cy={y(p.v)} r={5} fill="var(--viz-3)" stroke="var(--background)" strokeWidth={2} />
            ),
          )}
        </svg>
      </div>
    </Figure>
  );
}

/* ── One colour scale ──────────────────────────────────────────────────────── */

/**
 * Red reflectance of open sea and inland dunes per sensor, and where both land on screen
 * (pipeline/sandtocity/look.py: SEA_RGB and SAND_RGB, red channel).
 */
const MATCH: { sea: number; dunes: number }[] = [
  { sea: 0.035, dunes: 0.33 },
  { sea: 0.002, dunes: 0.36 },
  { sea: 0.012, dunes: 0.38 },
];
const SEA_RED = 18;
const DUNE_RED = 222;

export function ColorMatchChart() {
  const { locale } = useI18n();
  const c = howCopy(locale);
  const [box, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const height = 250;
  const m = { l: 48, r: 10, t: 12, b: 40 };
  const plotW = width - m.l - m.r;
  const plotH = height - m.t - m.b;
  const xMax = 0.42;
  const x = (v: number) => m.l + (v / xMax) * plotW;
  const y = (v: number) => m.t + plotH - (v / 255) * plotH;
  const line = (s: { sea: number; dunes: number }) => {
    const k = (DUNE_RED - SEA_RED) / (s.dunes - s.sea);
    const at = (v: number) => SEA_RED + k * (v - s.sea);
    // Clip to the plot: from red 0 (or reflectance 0) to red 255.
    const x0 = Math.max(0, s.sea - SEA_RED / k);
    const x1 = Math.min(xMax, s.sea + (255 - SEA_RED) / k);
    return { x0, y0: at(x0), x1, y1: at(x1) };
  };
  return (
    <Figure title={c.matchTitle} body={c.matchBody}>
      <Legend items={c.series.map((label, i) => ({ label, color: SERIES[i] }))} />
      <div ref={box} dir="ltr" className="relative mt-3 overflow-hidden" onPointerLeave={() => setHover(null)}>
        <svg width={width} height={height} className="block overflow-visible" role="img" aria-label={c.matchTitle}>
          {[0.1, 0.2, 0.3, 0.4].map((v) => (
            <g key={v}>
              <line x1={x(v)} x2={x(v)} y1={m.t} y2={m.t + plotH} stroke="currentColor" className="text-white/8" />
              <text x={x(v)} y={m.t + plotH + 14} textAnchor="middle" className="fill-white/45 font-mono text-[10px]">
                {v.toFixed(1)}
              </text>
            </g>
          ))}
          {[0, 128, 255].map((v) => (
            <text key={v} x={m.l - 6} y={y(v)} dy="0.32em" textAnchor="end" className="fill-white/45 font-mono text-[10px]">
              {v}
            </text>
          ))}
          <line x1={m.l} x2={width - m.r} y1={y(0)} y2={y(0)} stroke="currentColor" className="text-white/25" />
          {/* Where the sea and the dunes land on screen, whatever the sensor. Each label sits where
              the lines are not: the sea on the right, the dunes on the left. */}
          {[
            { v: SEA_RED, label: c.sea, end: true },
            { v: DUNE_RED, label: c.dunes, end: false },
          ].map((g) => (
            <g key={g.label}>
              <line x1={m.l} x2={width - m.r} y1={y(g.v)} y2={y(g.v)} stroke="var(--sand)" strokeDasharray="3 4" opacity={0.6} />
              <text
                x={g.end ? width - m.r : m.l + 6}
                y={y(g.v) - 5}
                textAnchor={g.end ? "end" : "start"}
                className="fill-sand font-mono text-[10px]"
              >
                {g.label} · {g.v}
              </text>
            </g>
          ))}
          {MATCH.map((s, i) => {
            const l = line(s);
            const dim = hover != null && hover !== i;
            return (
              <g key={i} opacity={dim ? 0.3 : 1}>
                <line x1={x(l.x0)} y1={y(l.y0)} x2={x(l.x1)} y2={y(l.y1)} stroke={SERIES[i]} strokeWidth={2} strokeLinecap="round" />
                {[
                  [s.sea, SEA_RED],
                  [s.dunes, DUNE_RED],
                ].map(([vx, vy]) => (
                  <g key={vx}>
                    <circle cx={x(vx)} cy={y(vy)} r={5} fill={SERIES[i]} stroke="var(--background)" strokeWidth={2} />
                    <circle
                      cx={x(vx)}
                      cy={y(vy)}
                      r={12}
                      fill="transparent"
                      onPointerEnter={() => setHover(i)}
                      onPointerDown={() => setHover(i)}
                    />
                  </g>
                ))}
              </g>
            );
          })}
          <text x={m.l + plotW / 2} y={height - 4} textAnchor="middle" className="fill-white/55 text-[11px]">
            {c.matchX}
          </text>
          <text transform={`translate(12 ${m.t + plotH / 2}) rotate(-90)`} textAnchor="middle" className="fill-white/55 text-[11px]">
            {c.matchY}
          </text>
        </svg>
        {hover != null && (
          <div className="pointer-events-none absolute end-2 bottom-12 z-10 rounded-xl border border-white/12 bg-ink/95 px-2.5 py-1.5 font-mono text-[11px] text-white/80 shadow-[0_8px_24px_rgba(0,0,0,0.35)]">
            <p className="flex items-center gap-1.5 font-sans font-medium text-white">
              <span className="size-2 rounded-[2px]" style={{ background: SERIES[hover] }} />
              {c.series[hover]}
            </p>
            <p>
              {c.sea}: {MATCH[hover].sea.toFixed(3)} → {SEA_RED}
            </p>
            <p>
              {c.dunes}: {MATCH[hover].dunes.toFixed(2)} → {DUNE_RED}
            </p>
          </div>
        )}
      </div>
    </Figure>
  );
}
