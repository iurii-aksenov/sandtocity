"use client";

import { useEffect, useState } from "react";

/** Pixels the header and footer cover, plus a small gap so a frame is not tucked under them. */
export function readChromeInset() {
  const header = document.querySelector("header");
  const footer = document.querySelector("footer");
  return {
    top: Math.ceil((header?.getBoundingClientRect().height ?? 240) + 12),
    bottom: Math.ceil((footer?.getBoundingClientRect().height ?? 200) + 12),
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
