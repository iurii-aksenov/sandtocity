"use client";

import { useEffect, useState } from "react";

/** The footer's inset while the panel was last shown: hiding the panel must not move the map. */
let shownBottom: number | null = null;

/** Pixels the header and footer cover, plus a small gap so a frame is not tucked under them. */
export function readChromeInset() {
  const header = document.querySelector("header");
  const footer = document.querySelector("footer");
  const measured = Math.ceil((footer?.getBoundingClientRect().height ?? 200) + 12);
  const panelHidden = footer?.hasAttribute("data-panel-hidden") ?? false;
  if (!panelHidden || shownBottom == null) shownBottom = measured;
  return {
    top: Math.ceil((header?.getBoundingClientRect().height ?? 240) + 12),
    bottom: panelHidden ? shownBottom : measured,
  };
}

export function useChromeInset() {
  const [inset, setInset] = useState({ top: 272, bottom: 232 });
  useEffect(() => {
    const measure = () => setInset(readChromeInset());
    measure();
    const ro = new ResizeObserver(measure);
    const header = document.querySelector("header");
    const footer = document.querySelector("footer");
    if (header) ro.observe(header);
    if (footer) ro.observe(footer);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);
  return inset;
}

/**
 * One look for every control in the map header: the same glass, height, type and colour, so the
 * pills, round buttons and the language menu read as one row. Display (flex, hidden) is left to the caller.
 */
const GLASS =
  "border border-white/15 bg-ink/60 text-white/85 backdrop-blur-md transition hover:border-white/30 hover:text-white";
/** A pill with text: 36 px tall, 12 px medium type; a little tighter on phones so the wordmark fits. */
export const HEADER_PILL = `h-9 items-center gap-1.5 rounded-none px-3 sm:gap-2 sm:px-3.5 text-[11px] font-medium uppercase tracking-[0.08em] leading-none ${GLASS}`;
/** An icon-only square button, as tall as the pill. */
export const HEADER_ROUND = `grid size-9 shrink-0 place-items-center rounded-none ${GLASS}`;
/** Every icon in the header is this size. */
export const HEADER_ICON = 16;
