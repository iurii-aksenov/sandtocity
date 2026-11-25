"use client";

import { useEffect, useRef, useState } from "react";
import type { FrameMeta } from "@/lib/catalog";

type Props = {
  frames: FrameMeta[];
  index: number;
  onPick: (index: number) => void;
  label: string;
  /** The visitor's own year ("My year"), drawn as a teal tick with a caption. */
  marker?: { year: number; label: string } | null;
  /** A dashed end after the newest winter: what comes next. Tap shows the hint. */
  future?: { label: string; hint: string };
};

/** The knob and the line behind it move as one: the same time, the same curve. */
const MOVE = "duration-200 ease-out";

/**
 * A timeline drawn to scale: each winter is a tick at its real year, so the
 * years with no clean picture show up as gaps instead of being hidden.
 */
export default function YearTrack({ frames, index, onPick, label, marker = null, future }: Props) {
  const [hintOpen, setHintOpen] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  // Track width in px: decade labels are kept whenever they physically fit.
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const firstFrame = frames[0]?.year ?? 0;
  const first = Math.min(firstFrame, marker?.year ?? firstFrame);
  const last = frames.at(-1)?.year ?? first + 1;
  const span = Math.max(1, last - first);
  const pos = (year: number) => ((Math.min(last, Math.max(first, year)) - first) / span) * 100;
  const current = frames[index];

  const pickAt = (clientX: number) => {
    const el = track.current;
    if (!el || frames.length === 0) return;
    const r = el.getBoundingClientRect();
    const year = first + ((clientX - r.left) / r.width) * span;
    let best = 0;
    frames.forEach((f, i) => {
      if (Math.abs(f.year - year) < Math.abs(frames[best].year - year)) best = i;
    });
    if (best !== index) onPick(best);
  };

  const marks: number[] = [first];
  // Every decade whose label clears its neighbours. Every label, the first and last too, is centred
  // under its dot; the track keeps a margin at both ends for the half label that hangs over.
  const LABEL = 26; // px, a four-digit year at 10px
  const GAP = 14;
  for (let y = Math.ceil((first + 1) / 10) * 10; y < last; y += 10) {
    const fits = width
      ? ((y - first) / span) * width > LABEL + GAP && ((last - y) / span) * width > LABEL + GAP
      : y - first > span * 0.12 && last - y > span * 0.12; // before the first measure (SSR)
    if (fits) marks.push(y);
  }
  marks.push(last);
  // The "your year" caption sits on the label row: drop decade labels it would cover.
  const shownMarks = marker ? marks.filter((y, i) => i === 0 || i === marks.length - 1 || Math.abs(y - marker.year) > span * 0.08) : marks;

  // One geometry for the whole element: the line through the middle of the 36 px play button
  // (18 px), the dots and the knob centred on it, the years on one row under it.
  const onLine = "absolute top-[18px] -translate-x-1/2 -translate-y-1/2";

  return (
    <div className="flex">
      <div className="relative min-w-0 flex-1">
        <div
          ref={track}
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={firstFrame}
          aria-valuemax={last}
          aria-valuenow={current?.year}
          className="relative mx-3.5 h-9 cursor-pointer touch-none select-none rounded outline-none focus-visible:ring-2 focus-visible:ring-sand/60"
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            pickAt(e.clientX);
          }}
          onPointerMove={(e) => {
            if (dragging.current) pickAt(e.clientX);
          }}
          onPointerUp={() => {
            dragging.current = false;
          }}
          onPointerCancel={() => {
            dragging.current = false;
          }}
          onKeyDown={(e) => {
            const step = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
            if (step) {
              e.preventDefault();
              onPick(Math.min(frames.length - 1, Math.max(0, index + step)));
            } else if (e.key === "Home") onPick(0);
            else if (e.key === "End") onPick(frames.length - 1);
          }}
        >
          <div className="absolute inset-x-0 top-[17px] h-0.5 rounded-full bg-white/15" />
          {current && (
            <div
              className={`absolute start-0 top-[17px] h-0.5 rounded-full bg-sand/70 transition-[width] ${MOVE}`}
              style={{ width: `${pos(current.year)}%` }}
            />
          )}
          {/* A solid dot over each year label: an ink disc under the colour, so the line never shows through. */}
          {shownMarks.map((y) => (
            <span key={y} aria-hidden className={`${onLine} size-2 rounded-full bg-ink`} style={{ left: `${pos(y)}%` }}>
              <span className={`block size-full rounded-full transition-colors delay-100 duration-100 ${current && y <= current.year ? "bg-sand" : "bg-white/45"}`} />
            </span>
          ))}
          {marker && <span aria-hidden className={`${onLine} h-4 w-0.5 rounded-full bg-gulf`} style={{ left: `${pos(marker.year)}%` }} />}
          {current && (
            <span
              className={`${onLine} size-4 rounded-full border-2 border-ink bg-sand shadow-[0_0_0_4px_rgba(255,255,255,0.25)] transition-[left] ${MOVE}`}
              style={{ left: `${pos(current.year)}%` }}
            />
          )}
          {shownMarks.map((y) => (
            <span
              key={y}
              className="absolute top-[26px] -translate-x-1/2 font-num text-[10px] leading-none tabular-nums text-white/60"
              style={{ left: `${pos(y)}%` }}
            >
              {y}
            </span>
          ))}
          {marker && (
            <span
              className={`absolute top-[26px] whitespace-nowrap font-num text-[10px] leading-none text-gulf ${
                pos(marker.year) < 10 ? "" : pos(marker.year) > 90 ? "-translate-x-full" : "-translate-x-1/2"
              }`}
              style={{ left: `${pos(marker.year)}%` }}
            >
              {marker.label}
            </span>
          )}
        </div>
      </div>
      {future && (
        // Off the scale on purpose: the years after the newest winter are not drawn yet.
        // A dashed line on to an arrowhead, ∞ under it: no word, the sign says it.
        // It starts at the newest winter's dot, across the track's end margin.
        <div className="relative h-9 w-12 shrink-0">
          <button
            type="button"
            onClick={() => setHintOpen((v) => !v)}
            onBlur={() => setHintOpen(false)}
            aria-expanded={hintOpen}
            aria-label={`${future.label}: ${future.hint}`}
            title={future.label}
            className="group absolute inset-0 rounded outline-none focus-visible:ring-2 focus-visible:ring-sand/60"
          >
            <span aria-hidden className="absolute -start-2.5 end-1.5 top-[17px] border-t-2 border-dashed border-sand/35" />
            <svg
              aria-hidden
              width="10"
              height="10"
              viewBox="0 0 10 10"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="absolute end-0 top-[18px] -translate-y-1/2 text-sand/70 transition group-hover:text-sand"
            >
              <path d="M3.5 1.5 7 5l-3.5 3.5" />
            </svg>
            <span aria-hidden className="absolute end-0 top-[23px] font-num text-[14px] leading-none text-sand/75 group-hover:text-sand">
              ∞
            </span>
          </button>
          {hintOpen && (
            <span
              role="status"
              className="absolute bottom-full end-0 z-10 mb-1.5 whitespace-nowrap rounded-xl border border-sand/30 bg-ink/95 px-2.5 py-1.5 text-[11px] text-sand shadow-[0_8px_24px_rgba(0,0,0,0.4)] animate-fade"
            >
              {future.hint}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
