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
  const height = header?.getBoundingClientRect().height ?? 240;
  // Below `md` the open site menu is a row of the header. What hangs under the header moves down with
  // it, the map does not: `fitTop` leaves the row out.
  const menu = window.matchMedia("(min-width: 48rem)").matches ? null : header?.querySelector("#site-menu");
  return {
    top: Math.ceil(height + 12),
    fitTop: Math.ceil(height - (menu?.getBoundingClientRect().height ?? 0) + 12),
    bottom: panelHidden ? shownBottom : measured,
  };
}

export function useChromeInset() {
  const [inset, setInset] = useState({ top: 272, fitTop: 272, bottom: 232 });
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

/** The photo card folded to one row on phones (photo-card.tsx): the map keeps what it frames above it. */
export const PHOTO_CARD_ROW = 84;

/** Every icon in the header and the map panel is this size. */
export const HEADER_ICON = 16;
/** An icon-only button on a bar: no frame, a faint wash on hover. Header search and menu, the panel's share, pins, hide. */
export const ICON_BUTTON =
  "grid size-9 shrink-0 place-items-center rounded-none text-white/70 transition hover:bg-white/[0.07] hover:text-white active:scale-95";
/** The solid bars at the top and bottom of the map: paper in the light theme, ink in the dark, one hairline. */
export const BAR = "bg-ink text-white";
/** A section link or a tab on a bar: small capitals, the current one underlined (like the text pages' nav). */
export const barLink = (current: boolean) =>
  `caps whitespace-nowrap underline-offset-[6px] transition ${
    current ? "text-white underline decoration-1" : "text-white/60 hover:text-white"
  }`;
