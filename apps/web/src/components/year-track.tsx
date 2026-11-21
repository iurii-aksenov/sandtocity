"use client";

import { useRef, useState } from "react";
import type { FrameMeta } from "@/lib/catalog";

/** A photo of this place on the timeline: a dot at its year, tap to open it. */
export type TrackDot = { key: string; year: number; label: string; color: string; onPick: () => void };

type Props = {
  frames: FrameMeta[];
  index: number;
  onPick: (index: number) => void;
  label: string;
  /** Start the scale earlier than the first winter, e.g. at the oldest photo of the place. */
  min?: number;
  dots?: TrackDot[];
  /** The visitor's own year ("My year"), drawn as a teal tick with a caption. */
  marker?: { year: number; label: string } | null;
  /** A dashed end after the newest winter: what comes next. Tap shows the hint. */
  future?: { label: string; hint: string };
};

/**
 * A timeline drawn to scale: each winter is a tick at its real year, so the
 * years with no clean picture show up as gaps instead of being hidden.
 */
export default function YearTrack({ frames, index, onPick, label, min, dots = [], marker = null, future }: Props) {
  const [hintOpen, setHintOpen] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const firstFrame = frames[0]?.year ?? 0;
  const first = Math.min(firstFrame, min ?? firstFrame, marker?.year ?? firstFrame);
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
  // Decades, minus any too close to the end labels to fit beside them on a phone.
  for (let y = Math.ceil((first + 1) / 10) * 10; y < last; y += 10) {
    // The "Future" end makes the scale narrower: keep more room before the last label.
    if (y - first > span * 0.12 && last - y > span * (future ? 0.2 : 0.12)) marks.push(y);
  }
  marks.push(last);
  // The "your year" caption sits on the label row: drop decade labels it would cover.
  const shownMarks = marker ? marks.filter((y, i) => i === 0 || i === marks.length - 1 || Math.abs(y - marker.year) > span * 0.08) : marks;

  return (
    <div className={`flex ${dots.length ? "pt-2.5" : ""}`}>
      <div className="relative min-w-0 flex-1">
        {dots.length > 0 && (
          <div className="pointer-events-none absolute inset-x-0 -top-2.5 h-2.5">
            {dots.map((d) => (
              <button
                key={d.key}
                type="button"
                title={d.label}
                aria-label={d.label}
                onClick={d.onPick}
                className="pointer-events-auto absolute top-0 size-2.5 -translate-x-1/2 rounded-full border border-ink/70 transition hover:scale-125 focus-visible:outline-2 focus-visible:outline-gulf"
                style={{ left: `${pos(d.year)}%`, background: d.color }}
              />
            ))}
          </div>
        )}
        <div
          ref={track}
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={firstFrame}
          aria-valuemax={last}
          aria-valuenow={current?.year}
          className="relative h-9 cursor-pointer touch-none select-none rounded outline-none focus-visible:ring-2 focus-visible:ring-sand/60"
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
          <div className="absolute inset-x-0 top-3 h-0.5 rounded-full bg-white/15" />
          {current && (
            <div className="absolute start-0 top-3 h-0.5 rounded-full bg-sand/70" style={{ width: `${pos(current.year)}%` }} />
          )}
          {frames.map((f, i) => (
            <span
              key={f.year}
              className={`absolute top-3.5 h-2.5 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${
                i <= index ? "bg-sand" : "bg-white/50"
              }`}
              style={{ left: `${pos(f.year)}%` }}
            />
          ))}
          {marker && (
            <span
              aria-hidden
              className="absolute top-3.5 h-4 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gulf"
              style={{ left: `${pos(marker.year)}%` }}
            />
          )}
          {current && (
            <span
              className="absolute top-3.5 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink bg-sand shadow-[0_0_0_4px_rgba(228,196,138,0.25)] transition-[left] duration-200"
              style={{ left: `${pos(current.year)}%` }}
            />
          )}
          {shownMarks.map((y, i) => (
            <span
              key={y}
              className={`absolute top-6 font-mono text-[10px] tabular-nums text-white/40 ${
                i === 0 ? "" : i === shownMarks.length - 1 ? "-translate-x-full" : "-translate-x-1/2"
              }`}
              style={{ left: `${pos(y)}%` }}
            >
              {y}
            </span>
          ))}
          {marker && (
            <span
              className={`absolute top-6 whitespace-nowrap font-mono text-[10px] text-gulf ${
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
        <div className="relative h-9 w-14 shrink-0">
          <button
            type="button"
            onClick={() => setHintOpen((v) => !v)}
            onBlur={() => setHintOpen(false)}
            aria-expanded={hintOpen}
            aria-label={`${future.label}: ${future.hint}`}
            className="group absolute inset-0 rounded outline-none focus-visible:ring-2 focus-visible:ring-sand/60"
          >
            <span aria-hidden className="absolute inset-x-0 top-3 border-t-2 border-dashed border-sand/35" />
            <span
              aria-hidden
              className="absolute end-0.5 top-3.5 size-2.5 -translate-y-1/2 rounded-full border border-sand/70 bg-ink transition group-hover:bg-sand/40"
            />
            <span className="absolute end-0 top-6 whitespace-nowrap font-mono text-[10px] text-sand/75 group-hover:text-sand">
              {future.label}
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
