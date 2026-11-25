"use client";

import Link from "next/link";
import { useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { mediaUrl } from "@/lib/media";
import { COVER_CUTS, COVER_HEIGHT, COVER_MAP } from "@/lib/places-cover";
import "./places-cover.css";

export type CoverCut = { id: string; name: string; href: string };

const file = (name: string, v: string) => `${mediaUrl(`/samples/places-cover/${name}.webp`)}?v=${v}`;

const [PHONE_FROM, PHONE_TO] = COVER_MAP.phone;
const PHONE_SPAN = (PHONE_TO - PHONE_FROM) / 100;

/** Where a circle and its hole are, in hundredths of the cover's width: must agree with the stylesheet. */
function ends(cut: (typeof COVER_CUTS)[number], shape: "desk" | "phone") {
  const [x, y] = cut[shape];
  const desk = shape === "desk";
  const mapW = desk ? 100 : 100 / PHONE_SPAN;
  const left = desk ? 0 : (-PHONE_FROM / 100) * mapW;
  const top = COVER_HEIGHT[shape] + (desk ? 3 : 6);
  const mapH = mapW / COVER_MAP.ratio;
  return { x, y, hx: left + (cut.map[0] / 100) * mapW, hy: top + (cut.map[1] / 100) * mapH, height: top + mapH };
}

function Line({ cut, shape }: { cut: (typeof COVER_CUTS)[number]; shape: "desk" | "phone" }) {
  const { x, y, hx, hy, height } = ends(cut, shape);
  // From rim to rim, both at their size under the pointer.
  const r = cut[shape][2] * 1.08;
  const hole = cut[shape][2] * (shape === "desk" ? 0.12 : 0.1) * 1.5;
  const d = Math.hypot(hx - x, hy - y);
  return (
    <svg aria-hidden viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" className={`pc-line pc-${shape}`}>
      <line x1={x + ((hx - x) / d) * r} y1={y + ((hy - y) / d) * r} x2={hx - ((hx - x) / d) * hole} y2={hy - ((hy - y) / d) * hole} />
    </svg>
  );
}

/**
 * The cover of Places: round cut-outs of the country scattered over the map they were cut from, each
 * hole where its circle was. On arrival the circles rise out of their holes. Pointing at a circle
 * (or a hole) shows where it belongs and its name; a click opens the place. On a touch screen the
 * first tap shows, the second opens.
 */
export default function PlacesCover({ title, cuts, caption }: { title: ReactNode; cuts: CoverCut[]; caption: ReactNode }) {
  const [active, setActive] = useState<{ id: string; at: "cut" | "hole" } | null>(null);
  // What was shown before this tap: a tap focuses the link first, which shows it.
  const shown = useRef<string | null>(null);
  const touch = useRef(false);

  const names = new Map(cuts.map((c) => [c.id, c]));
  const on = active && COVER_CUTS.find((c) => c.id === active.id);

  const place = (cut: (typeof COVER_CUTS)[number], i: number) =>
    ({
      "--px": cut.phone[0],
      "--py": cut.phone[1],
      "--pr": cut.phone[2],
      "--dx": cut.desk[0],
      "--dy": cut.desk[1],
      "--dr": cut.desk[2],
      "--mx": cut.map[0],
      "--my": cut.map[1],
      "--i": i,
      // On the way up the circles cross: the smaller lies over the larger.
      "--z": Math.round(30 - cut.desk[2] * 3),
      "--tint": cut.tint,
      "--side": Math.round(cut.desk[0]),
    }) as CSSProperties;

  const handlers = (id: string, at: "cut" | "hole") => ({
    onPointerEnter: (e: React.PointerEvent) => {
      if (e.pointerType === "mouse") setActive({ id, at });
    },
    onPointerLeave: (e: React.PointerEvent) => {
      if (e.pointerType === "mouse") setActive(null);
    },
    onPointerDown: (e: React.PointerEvent) => {
      touch.current = e.pointerType !== "mouse";
      shown.current = active?.id ?? null;
    },
  });

  const open = (id: string) => (e: MouseEvent) => {
    if (!touch.current || shown.current === id) return;
    e.preventDefault();
    setActive({ id, at: "cut" });
  };

  return (
    <section
      className="overflow-hidden pt-7 sm:pt-9"
      onClick={(e) => {
        if (!(e.target as Element).closest("[data-cut]")) setActive(null);
      }}
    >
      <h1 className="mx-auto max-w-5xl text-balance px-4 text-center font-display text-[2.9rem] leading-[0.95] text-white sm:text-6xl lg:text-7xl">{title}</h1>
      {/* Left to right in every language: it is a map. */}
      <div dir="ltr" className="pc-stage mt-6 sm:mt-7">
        <div
          className="pc-inner"
          data-active={active ? "" : undefined}
          style={
            {
              "--ph": COVER_HEIGHT.phone,
              "--dh": COVER_HEIGHT.desk,
              "--ratio": COVER_MAP.ratio,
              "--from": PHONE_FROM / 100,
              "--span": PHONE_SPAN,
            } as CSSProperties
          }
        >
          <div className="pc-map">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={file("map", COVER_MAP.v)}
              srcSet={`${file("map-m", COVER_MAP.v)} 960w, ${file("map-s", COVER_MAP.v)} 1440w, ${file("map", COVER_MAP.v)} 2880w`}
              sizes={`(min-width: 640px) 100vw, ${Math.round(100 / PHONE_SPAN)}vw`}
              alt=""
              fetchPriority="high"
              decoding="async"
            />
          </div>
          {COVER_CUTS.map((cut, i) => (
            <span
              key={cut.id}
              aria-hidden
              data-cut
              data-on={active?.id === cut.id ? "" : undefined}
              className="pc-hole"
              style={place(cut, i)}
              {...handlers(cut.id, "hole")}
              onClick={() => setActive({ id: cut.id, at: "hole" })}
            />
          ))}
          <ul>
            {COVER_CUTS.map((cut, i) => {
              const { name, href } = names.get(cut.id)!;
              return (
                <li key={cut.id}>
                  <Link
                    href={href}
                    prefetch={false}
                    data-cut
                    data-on={active?.id === cut.id ? "" : undefined}
                    className="pc-cut"
                    style={place(cut, i)}
                    {...handlers(cut.id, "cut")}
                    onFocus={(e) => {
                      if (e.currentTarget.matches(":focus-visible")) setActive({ id: cut.id, at: "cut" });
                    }}
                    onBlur={() => setActive((a) => (a?.id === cut.id ? null : a))}
                    onClick={open(cut.id)}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={file(cut.id, cut.v)}
                      srcSet={`${file(`${cut.id}-xs`, cut.v)} 160w, ${file(`${cut.id}-s`, cut.v)} 320w, ${file(cut.id, cut.v)} 640w`}
                      sizes={`(min-width: 640px) ${Math.round(cut.desk[2] * 2)}vw, ${Math.round(cut.phone[2] * 2)}vw`}
                      alt={name}
                      fetchPriority="low"
                      decoding="async"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
          {on && (
            <>
              <Line cut={on} shape="phone" />
              <Line cut={on} shape="desk" />
              <p aria-hidden dir="auto" data-at={active.at} className="pc-chip caps text-[11px]" style={place(on, 0)}>
                {names.get(on.id)!.name}
              </p>
            </>
          )}
        </div>
      </div>
      {caption}
    </section>
  );
}
