"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { FIRST_YEAR, LAST_YEAR, sensorFor } from "@/lib/site";

const MapView = dynamic(() => import("./map-view"), {
  ssr: false,
  loading: () => <div className="absolute inset-0 animate-pulse bg-sand/30" />,
});

export default function Explorer() {
  const [year, setYear] = useState(LAST_YEAR);
  const [playing, setPlaying] = useState(false);
  const [picked, setPicked] = useState<{ lng: number; lat: number } | null>(null);

  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => {
      setYear((y) => (y >= LAST_YEAR ? FIRST_YEAR : y + 1));
    }, 600);
    return () => clearInterval(t);
  }, [playing]);

  const sensor = sensorFor(year);

  return (
    <div className="relative h-dvh w-full overflow-hidden">
      <MapView year={year} onPick={setPicked} />

      <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center p-4">
        <input
          type="search"
          disabled
          placeholder="Find your neighbourhood (coming soon)"
          className="pointer-events-auto w-full max-w-md rounded-full border border-black/10 bg-white/90 px-5 py-3 text-base text-stone-900 shadow-lg backdrop-blur"
        />
      </div>

      {picked && (
        <div className="absolute left-4 top-20 max-w-xs rounded-xl bg-white/95 p-4 text-sm text-stone-900 shadow-lg">
          <div className="font-medium">
            {picked.lat.toFixed(4)}, {picked.lng.toFixed(4)}
          </div>
          <div className="text-stone-600">Built-up year: available after the first data release.</div>
          <button className="mt-2 text-accent underline" onClick={() => setPicked(null)}>
            Close
          </button>
        </div>
      )}

      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4 pb-12 text-white">
        <div className="mx-auto flex max-w-3xl items-center gap-4">
          <button
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? "Pause" : "Play"}
            className="grid size-12 shrink-0 place-items-center rounded-full bg-white text-xl text-stone-900 shadow"
          >
            {playing ? "❚❚" : "▶"}
          </button>
          <div className="flex-1">
            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-semibold tabular-nums">{year}</span>
              <span className="text-xs opacity-80">
                {sensor.name} · {sensor.metres} m
              </span>
            </div>
            <input
              type="range"
              min={FIRST_YEAR}
              max={LAST_YEAR}
              value={year}
              onChange={(e) => {
                setPlaying(false);
                setYear(Number(e.target.value));
              }}
              className="w-full accent-sand"
              aria-label="Year"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
