"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The emirates of a long page (Photos, Places), held under the site header as one scrolls: on a phone Dubai alone
 * was some fifty screens of photos, and the other emirates were out of reach. The emirate on screen is lit, and the
 * row slides sideways to keep it in view. The links are plain anchors, so it works before the script runs.
 */
export default function EmirateBar({ label, items }: { label: string; items: { id: string; name: string; count: number }[] }) {
  const nav = useRef<HTMLElement>(null);
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    const bar = nav.current;
    if (!bar) return;
    const sections = items.map((it) => document.getElementById(it.id)).filter((s) => s !== null);
    let frame = 0;
    const update = () => {
      frame = 0;
      // The header can be taller than its usual 61 px (a tall script, a wrapped row): stick right under it.
      const header = document.querySelector("header");
      if (header) bar.style.top = `${header.offsetHeight}px`;
      // The section whose heading has passed under the bar, with a little slack.
      const line = bar.getBoundingClientRect().bottom + 24;
      let on: string | null = null;
      for (const s of sections) if (s.getBoundingClientRect().top <= line) on = s.id;
      setCurrent(on);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [items]);

  useEffect(() => {
    const bar = nav.current;
    const chip = current ? bar?.querySelector<HTMLElement>(`[data-id="${current}"]`) : null;
    if (!bar || !chip) return;
    // By the row alone: scrollIntoView would also nudge the page, and Safari stops a fling when it does.
    const b = bar.getBoundingClientRect();
    const c = chip.getBoundingClientRect();
    if (c.left >= b.left && c.right <= b.right) return;
    bar.scrollBy({ left: c.left + c.width / 2 - (b.left + b.width / 2), behavior: "smooth" });
  }, [current]);

  return (
    <nav
      ref={nav}
      aria-label={label}
      className="sticky top-[61px] z-[9] -mx-4 mt-6 flex gap-1.5 overflow-x-auto border-b border-white/20 bg-background px-4 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {items.map((it) => (
        <a
          key={it.id}
          href={`#${it.id}`}
          data-id={it.id}
          aria-current={current === it.id ? "true" : undefined}
          className="shrink-0 rounded-none border border-white/20 px-3 py-1.5 caps text-white/80 transition-colors hover:border-white hover:text-white aria-[current=true]:border-white aria-[current=true]:bg-white aria-[current=true]:text-ink"
        >
          {it.name} · {it.count}
        </a>
      ))}
    </nav>
  );
}
