"use client";

import { useRef } from "react";
import type { FrameMeta } from "@/lib/catalog";

type Props = {
  frames: FrameMeta[];
  index: number;
  onPick: (index: number) => void;
  label: string;
};

/**
 * A timeline drawn to scale: each winter is a tick at its real year, so the
 * years with no clean picture show up as gaps instead of being hidden.
 */
export default function YearTrack({ frames, index, onPick, label }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const first = frames[0]?.year ?? 0;
  const last = frames.at(-1)?.year ?? first + 1;
  const span = Math.max(1, last - first);
  const pos = (year: number) => ((year - first) / span) * 100;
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
  for (let y = Math.ceil((first + 1) / 10) * 10; y < last - 3; y += 10) marks.push(y);
  marks.push(last);

  return (
    <div
      ref={track}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={first}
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
      {current && (
        <span
          className="absolute top-3.5 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink bg-sand shadow-[0_0_0_4px_rgba(228,196,138,0.25)] transition-[left] duration-200"
          style={{ left: `${pos(current.year)}%` }}
        />
      )}
      {marks.map((y, i) => (
        <span
          key={y}
          className={`absolute top-6 font-mono text-[10px] tabular-nums text-white/40 ${
            i === 0 ? "" : i === marks.length - 1 ? "-translate-x-full" : "-translate-x-1/2"
          }`}
          style={{ left: `${pos(y)}%` }}
        >
          {y}
        </span>
      ))}
    </div>
  );
}
