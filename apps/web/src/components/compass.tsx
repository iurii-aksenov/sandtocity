"use client";

import { useEffect, useState, type CSSProperties } from "react";
import type { Map as MapLibreMap } from "maplibre-gl";

/**
 * North, as map apps show it: a needle that appears once the map is turned (two fingers on a phone,
 * a trackpad, right-drag) and points at north; a tap turns the map back.
 */
export default function Compass({ map, label, style }: { map: MapLibreMap | null; label: string; style?: CSSProperties }) {
  const [bearing, setBearing] = useState(0);
  useEffect(() => {
    if (!map) return;
    const update = () => setBearing(map.getBearing());
    update();
    map.on("rotate", update);
    return () => {
      map.off("rotate", update);
    };
  }, [map]);
  const turned = Math.abs(bearing) > 0.5;
  return (
    <button
      type="button"
      onClick={() => map?.easeTo({ bearing: 0, pitch: 0, duration: 400 })}
      aria-label={label}
      title={label}
      tabIndex={turned ? 0 : -1}
      aria-hidden={!turned}
      style={style}
      className={`absolute z-20 grid size-9 place-items-center rounded-full border border-white/20 bg-ink/75 shadow-[0_8px_24px_rgba(0,0,0,0.35)] backdrop-blur-md transition duration-200 hover:bg-ink active:scale-95 ${
        turned ? "pointer-events-auto opacity-100" : "pointer-events-none scale-75 opacity-0"
      }`}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden style={{ transform: `rotate(${-bearing}deg)` }}>
        <path d="M12 2.5 15.2 12H8.8Z" fill="#e0533d" />
        <path d="M12 21.5 8.8 12h6.4Z" fill="currentColor" className="text-white/55" />
        <circle cx="12" cy="12" r="1.4" fill="var(--ink)" />
      </svg>
    </button>
  );
}
