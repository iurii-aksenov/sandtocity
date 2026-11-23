"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export type CarouselItem = { id: string; href: string; src: string; srcSet: string; alt: string; caption: string };

/**
 * The cover of Photos: the title centred on a black band, and under it one row of photos that
 * slides sideways, oldest on the left. It opens on the middle photo, so the band is full on both
 * sides; that one is lit, its neighbours dimmed. Under it only a counter and two arrows. Native scroll with snap points, so a swipe or a trackpad moves it too.
 * Always dark, whatever the theme.
 */
export function Carousel({ title, items, prev, next }: { title: ReactNode; items: CarouselItem[]; prev: string; next: string }) {
  const track = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(Math.floor(items.length / 2));
  // Where an arrow is sliding to. Until the band gets there the scroll does not move the counter,
  // so quick clicks add up instead of aiming at the same photo twice.
  const target = useRef<number | null>(null);
  const release = useRef<ReturnType<typeof setTimeout>>(undefined);

  // The lit photo is the one whose centre is nearest the centre of the band.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const mid = el.scrollLeft + el.clientWidth / 2;
        let best = 0;
        let bestD = Infinity;
        Array.from(el.children).forEach((li, i) => {
          const c = li as HTMLElement;
          const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid);
          if (d < bestD) {
            bestD = d;
            best = i;
          }
        });
        if (target.current !== null && best !== target.current) return;
        target.current = null;
        setActive(best);
      });
    };
    // Open on the middle photo without an animated slide.
    const start = el.children[Math.floor(el.children.length / 2)] as HTMLElement | undefined;
    if (start) el.scrollLeft = start.offsetLeft - (el.clientWidth - start.offsetWidth) / 2;
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
      clearTimeout(release.current);
    };
  }, []);

  const go = (i: number) => {
    const el = track.current;
    const to = Math.max(0, Math.min(items.length - 1, i));
    const li = el?.children[to] as HTMLElement | undefined;
    if (!el || !li) return;
    target.current = to;
    setActive(to);
    // A hand on the band mid-slide may stop it short: give the counter back to the scroll soon.
    clearTimeout(release.current);
    release.current = setTimeout(() => (target.current = null), 1200);
    el.scrollTo({ left: li.offsetLeft - (el.clientWidth - li.offsetWidth) / 2, behavior: "smooth" });
  };

  const pad = (n: number) => String(n).padStart(2, "0");
  const mid = Math.floor(items.length / 2);
  const arrow = "grid size-9 place-items-center text-base text-white/60 transition-colors hover:text-white disabled:text-white/20";

  return (
    // One width for a photo, shared by the band and the controls under it.
    <section className="on-photo relative isolate overflow-hidden bg-[#0a0a0a] pb-10 pt-12 text-white [--item:72vw] sm:pb-14 sm:pt-16 sm:[--item:34vw] lg:[--item:22vw]">
      <h1 className="mx-auto max-w-4xl px-4 text-center font-display text-[2.6rem] uppercase leading-[0.95] tracking-[0.01em] sm:text-6xl lg:text-7xl">{title}</h1>
      <ul
        ref={track}
        dir="ltr"
        className="mt-10 flex snap-x snap-mandatory gap-3 overflow-x-auto px-[calc(50%-var(--item)/2)] [scrollbar-width:none] sm:mt-14 sm:gap-6 [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item, i) => (
          <li key={item.id} className="w-(--item) shrink-0 snap-center">
            <a
              href={item.href}
              title={item.alt}
              className={`group block transition-opacity duration-500 ease-out ${i === active ? "opacity-100" : "opacity-40 hover:opacity-70"}`}
            >
              <div className="aspect-[4/5] overflow-hidden bg-neutral-900">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.src}
                  srcSet={item.srcSet}
                  sizes="(min-width: 1024px) 22vw, (min-width: 640px) 34vw, 72vw"
                  alt={item.alt}
                  decoding="async"
                  loading={Math.abs(i - mid) <= 2 ? "eager" : "lazy"}
                  fetchPriority={Math.abs(i - mid) <= 1 ? "high" : "auto"}
                  className="size-full object-cover transition duration-1000 ease-out group-hover:scale-[1.03]"
                />
              </div>
              <p dir="auto" className="mt-3 truncate text-[13px] text-white/70">{item.caption}</p>
            </a>
          </li>
        ))}
      </ul>
      <div dir="ltr" className="mx-auto mt-6 flex w-(--item) items-center">
        <span className="font-num me-auto text-xs text-white/50">
          <span className="text-white">{pad(active + 1)}</span> / {pad(items.length)}
        </span>
        <button type="button" onClick={() => go(active - 1)} disabled={active === 0} aria-label={prev} className={arrow}>
          ←
        </button>
        <button type="button" onClick={() => go(active + 1)} disabled={active === items.length - 1} aria-label={next} className={`${arrow} -me-2.5`}>
          →
        </button>
      </div>
    </section>
  );
}
