"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { Map as MapLibreMap } from "maplibre-gl";

/**
 * North, as map apps show it: a needle under the +/- buttons, in the same column, that appears once the map
 * is turned (two fingers on a phone, a trackpad, right-drag) and points at north; a tap turns the map back.
 * It lives in the map's own control corner, so it lines up with the zoom buttons wherever they move.
 */
export default function Compass({ map, label }: { map: MapLibreMap | null; label: string }) {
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
  // The map builds this corner with its zoom buttons, before the map reaches us.
  const corner = map?.getContainer().querySelector(".maplibregl-ctrl-top-right");
  if (!(corner instanceof HTMLElement)) return null;
  const turned = Math.abs(bearing) > 0.5;
  // Hidden, it still holds its place, so the zoom buttons above do not jump when it appears.
  // The same square box as the +/- group (globals.css): one hairline frame, ink on paper.
  return createPortal(
    <div
      className={`maplibregl-ctrl maplibregl-ctrl-group transition duration-200 ${turned ? "opacity-100" : "scale-75 opacity-0"}`}
      style={{ marginTop: "0.375rem", pointerEvents: "none" }}
    >
      <button
        type="button"
        onClick={() => map?.easeTo({ bearing: 0, pitch: 0, duration: 400 })}
        aria-label={label}
        title={label}
        tabIndex={turned ? 0 : -1}
        aria-hidden={!turned}
        className={turned ? "pointer-events-auto" : "pointer-events-none"}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden className="text-white" style={{ transform: `rotate(${-bearing}deg)` }}>
          <path d="M12 2.5 15.2 12H8.8Z" fill="currentColor" />
          <path d="M12 21.5 8.8 12h6.4Z" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" opacity="0.5" />
        </svg>
      </button>
    </div>,
    corner,
  );
}
